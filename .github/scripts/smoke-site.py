#!/usr/bin/env python3
"""Compare a served v1 site with its assembled files: a local server by default, the deployed site with --url."""
import argparse
import concurrent.futures
import functools
import http.client
import http.server
import json
from pathlib import Path
import re
import threading
import time
import urllib.error
import urllib.request
from urllib.parse import quote, unquote, urljoin, urlsplit

PAGES = ("/index.html", "/storybook/index.html", "/storybook/iframe.html", "/conformance.html", "/conformance-layered.html")
SCRIPT = ("text/javascript", "application/javascript")
TYPES = {".html": ("text/html",), ".js": SCRIPT, ".mjs": SCRIPT, ".css": ("text/css",),
         ".json": ("application/json",), ".svg": ("image/svg+xml",), ".png": ("image/png",),
         ".webp": ("image/webp",), ".ico": ("image/vnd.microsoft.icon", "image/x-icon"), ".woff2": ("font/woff2",)}
WORKERS = 8
RETRY_DELAY = 5
PATIENCE = 120


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    # Python only knows these from the system's own list.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".woff2": "font/woff2", ".webp": "image/webp"}

    def log_message(self, *args):
        pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def difference(served, expected):
    at = next((i for i, (a, b) in enumerate(zip(served, expected)) if a != b), min(len(served), len(expected)))
    return "content difference at byte %d (%d bytes served, %d expected): served %r, expected %r" % (
        at, len(served), len(expected), served[at:at + 80], expected[at:at + 80])


def check_build(site, sha, run_id, repository):
    """Return the scripts and stylesheets the pages link, by URL as a browser requests them."""
    linked = {}
    release = json.loads((site / "release.json").read_text("utf-8"))
    check(release == {"sha": sha, "run_id": run_id, "repository": repository}, "Unexpected release: %s" % release)
    for page in PAGES:
        html = (site / page[1:]).read_text("utf-8")
        assets = re.findall(r'(?:src|href)=["\']([^"\']+\.(?:js|css)(?:\?[^"\']*)?)["\']', html)
        check("<html" in html.lower() and assets, "No page or static assets in " + page)
        for asset in assets:
            url = urlsplit(urljoin("https://site.invalid" + page, asset))
            check(url.netloc == "site.invalid", page + " references another origin: " + asset)
            local = (site / unquote(url.path).lstrip("/")).resolve()
            check(local.is_relative_to(site) and local.is_file(), "%s references %s, which is not in the assembled site" % (page, asset))
            linked[url.path + ("?" + url.query if url.query else "")] = local
    media = sorted(p.relative_to(site).as_posix() for p in site.rglob("ods-*.svg"))
    for owner in ("", "storybook/"):
        check(any(m.startswith(owner) and "/" not in m[len(owner):] for m in media), "No owned media at /" + owner)
    names = "|".join(sorted({re.escape(Path(m).name) for m in media}))
    rooted = re.compile(r"[\"'(`]/(?!storybook/)(?:[\w.-]+/)*(?:%s)" % names)
    for path in (site / "storybook").rglob("*"):
        if path.suffix in (".js", ".css", ".html"):
            check(not rooted.search(path.read_text("utf-8", "replace")), "storybook/%s requests the gallery's media" % path.name)
    return linked


def verify(base, site, sha, run_id, repository, patience=0):
    site = Path(site).resolve()
    linked = check_build(site, sha, run_id, repository)
    opener = urllib.request.build_opener(NoRedirect)
    deadline = time.monotonic() + patience

    def fresh(path):
        return quote(path) + "?sha=" + sha

    def fetch(path):
        # Browser integrity checks can reject urllib's default agent.
        request = urllib.request.Request(base + path, headers={"User-Agent": "ods-site-check"})
        try:
            response = opener.open(request, timeout=30)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            headers = response.headers
            check("cf-mitigated" not in headers, "%s was blocked by a Cloudflare %s (HTTP %d, ray %s); its content was not compared"
                  % (path, headers["cf-mitigated"], response.status, headers["cf-ray"]))
            return response.status, headers, response.read()

    def matches(path, local):
        code, headers, data = fetch(path)
        check(code == 200, "%s returned HTTP %d (location %s, ray %s)" % (path, code, headers["Location"], headers["cf-ray"]))
        expected = local.read_bytes()
        check(data == expected, path + ": " + difference(data, expected))
        types = TYPES.get(local.suffix)
        check(types is None or headers.get_content_type() in types, "%s is served as %s" % (path, headers["Content-Type"]))

    def redirects(path, query=""):
        code, headers, _ = fetch(path + query)
        target = urlsplit(urljoin(base + path, headers["Location"] or ""))._replace(query="").geturl()
        check(code in (301, 302, 307, 308) and target == base + path + "/",
              "%s must redirect to %s/, got %s %s" % (path, path, code, headers["Location"]))

    def is_missing(path):
        code = fetch(path)[0]
        check(code == 404, "%s must be a 404, got %d" % (path, code))

    def settled(test, *args):
        while True:
            try:
                return test(*args)
            except (RuntimeError, OSError, http.client.HTTPException) as error:
                if time.monotonic() + RETRY_DELAY > deadline:
                    raise RuntimeError(str(error) if isinstance(error, RuntimeError) else "%s: %r" % (args[0], error)) from error
                time.sleep(RETRY_DELAY)

    settled(matches, fresh("/release.json"), site / "release.json")
    files = sorted(path for path in site.rglob("*") if path.is_file())
    tests = [(matches, fresh("/" + path.relative_to(site).as_posix()), path) for path in files]
    # The URLs visitors use, without the cache-buster.
    canonical = {**linked, **{quote("/" + path.relative_to(site).as_posix()): path for path in files},
                 **{directory: site / directory[1:] / "index.html" for directory in ("/", "/storybook/")}}
    tests += [(matches, path, local) for path, local in canonical.items()]
    tests += [(is_missing, fresh("/%sods-missing-%s%s" % (directory, sha, suffix)))
              for directory, suffix in (("", ""), ("assets/", ".js"), ("storybook/assets/", ".js"))]
    tests += [(redirects, "/storybook"), (redirects, "/storybook", "?sha=" + sha)]
    with concurrent.futures.ThreadPoolExecutor(WORKERS) as pool:
        try:
            for done in concurrent.futures.as_completed([pool.submit(settled, *test) for test in tests]):
                done.result()
        except RuntimeError:
            pool.shutdown(cancel_futures=True)
            raise
    print("smoke-site: all %d files and %d canonical URLs match at %s" % (len(files), len(canonical), base))


def serve_and_verify(site, *identity, **options):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=site))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        verify("http://127.0.0.1:%d" % server.server_address[1], site, *identity, **options)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("--url")
    parser.add_argument("--sha", required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--repository", required=True)
    args = parser.parse_args()
    identity = (args.sha, args.run_id, args.repository)
    if args.url:
        verify(args.url.rstrip("/"), args.site, *identity, patience=PATIENCE)
    else:
        serve_and_verify(args.site, *identity)
