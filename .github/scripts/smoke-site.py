#!/usr/bin/env python3
"""Compare a served v1 site with its assembled files: a local server by default, the deployed site with --url."""
import argparse
import functools
import http.server
import json
from pathlib import Path
import re
import threading
import urllib.error
import urllib.request
from urllib.parse import urljoin, urlsplit

PAGES = ("/index.html", "/storybook/index.html", "/storybook/iframe.html", "/conformance.html", "/conformance-layered.html")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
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


def verify(base, site, sha, run_id, repository):
    site = Path(site).resolve()
    opener = urllib.request.build_opener(NoRedirect)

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

    def get(path):
        code, headers, data = fetch(path)
        check(code == 200, "%s returned HTTP %d (location %s, ray %s)" % (path, code, headers["Location"], headers["cf-ray"]))
        return data

    def verified_file(path, query=""):
        local = (site / urlsplit(path).path.lstrip("/")).resolve()
        check(local.is_relative_to(site) and local.is_file(), path + " is not in the assembled site")
        data, expected = get(path + query), local.read_bytes()
        check(data == expected, path + ": " + difference(data, expected))
        return data

    release = json.loads(get("/release.json?sha=" + sha))
    check(release == {"sha": sha, "run_id": run_id, "repository": repository}, "Unexpected release: %s" % release)

    checked = set()
    for page in PAGES:
        html = verified_file(page, "?sha=" + sha).decode("utf-8")
        assets = re.findall(r'(?:src|href)=["\']([^"\']+\.(?:js|css)(?:\?[^"\']*)?)["\']', html)
        check("<html" in html.lower() and assets, "No page or static assets in " + page)
        for asset in assets:
            url = urlsplit(urljoin(base + page, asset))
            check(url.scheme + "://" + url.netloc == base, page + " references another origin: " + asset)
            verified_file(url.path + ("?" + url.query if url.query else ""))
            checked.add(url.path)
    for directory in ("/", "/storybook/"):
        data, expected = get(directory), (site / directory.lstrip("/") / "index.html").read_bytes()
        check(data == expected, directory + ": " + difference(data, expected))

    code, headers, _ = fetch("/storybook")
    location = headers["Location"]
    check(code in (301, 302, 307, 308) and urljoin(base + "/storybook", location or "") == base + "/storybook/",
          "/storybook must redirect to /storybook/, got %s %s" % (code, location))
    for path in ("/assets/", "/storybook/assets/", "/"):
        missing = path + "ods-missing-" + sha + (".js" if path != "/" else "")
        code = fetch(missing)[0]
        check(code == 404, "%s must be a 404, got %d" % (missing, code))

    media = sorted(p.relative_to(site).as_posix() for p in site.rglob("ods-*.svg"))
    for owner in ("", "storybook/"):
        check(any(m.startswith(owner) and "/" not in m[len(owner):] for m in media), "No owned media at /" + owner)
    for name in media:
        verified_file("/" + name)
    names = "|".join(sorted({re.escape(Path(m).name) for m in media}))
    rooted = re.compile(r"[\"'(`]/(?!storybook/)(?:[\w.-]+/)*(?:%s)" % names)
    for path in (site / "storybook").rglob("*"):
        if path.suffix in (".js", ".css", ".html"):
            check(not rooted.search(path.read_text("utf-8", "replace")), "storybook/%s requests the gallery's media" % path.name)
    print("smoke-site: %d pages, %d assets and %d media match at %s" % (len(PAGES), len(checked), len(media), base))


def serve_and_verify(site, *identity):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=site))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        verify("http://127.0.0.1:%d" % server.server_address[1], site, *identity)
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
        verify(args.url.rstrip("/"), args.site, *identity)
    else:
        serve_and_verify(args.site, *identity)
