"""Stdlib regression fixtures for the v1 site artifact, smoke test and forced-command boundary."""
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import pwd
import re
import subprocess
import sys
import tarfile
import tempfile
import unittest
from unittest.mock import patch


def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


receiver = load("receive-ds")
assembler = load("assemble-site")
smoke = load("smoke-site")
waiter = load("wait-ci")
SHA = "a" * 40
RUN = "123"
COMMAND = "deploy-ds " + SHA + " " + RUN


def fixture(sha=SHA, run_id=RUN, repository=receiver.site.REPOSITORY):
    files = {name: b"<!doctype html><html>fixture</html>" for name in receiver.REQUIRED}
    files.update({"assets/new-abc123.js": b"gallery", "storybook/assets/manager.js": b"catalog"})
    files["release.json"] = json.dumps({"sha": sha, "run_id": run_id, "repository": repository}).encode()
    manifest(files)
    return files


def manifest(files):
    files["SHA256SUMS"] = "".join(hashlib.sha256(data).hexdigest() + "  " + name + "\n"
                                 for name, data in sorted(files.items()) if name != "SHA256SUMS").encode()


def archive(files, extra=()):
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:gz") as tar:
        root = tarfile.TarInfo(".")
        root.type = tarfile.DIRTYPE
        tar.addfile(root)
        for name, data in files.items():
            entry = tarfile.TarInfo("./" + name)
            entry.size = len(data)
            entry.mode = 0o777
            tar.addfile(entry, io.BytesIO(data))
        for entry, data in extra:
            tar.addfile(entry, io.BytesIO(data) if data is not None else None)
    buffer.seek(0)
    return buffer


class DsReceiverTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        (self.base / "releases").mkdir()

    def receive(self, files=None, extra=(), command=COMMAND):
        return receiver.receive(command, archive(fixture() if files is None else files, extra), self.base)

    def reject(self, files=None, extra=(), command=COMMAND):
        with self.assertRaises((ValueError, OSError, tarfile.TarError, EOFError)):
            self.receive(files, extra, command)
        self.assertFalse((self.base / "current").exists())
        self.assertEqual(list((self.base / "releases").iterdir()), [])

    def test_isolated_from_the_stable_site(self):
        home = Path(pwd.getpwuid(os.getuid()).pw_dir)
        with patch.dict(os.environ, {"HOME": "/elsewhere"}):
            self.assertEqual(load("receive-ds").BASE, home / "public_html")
        stable = load("receive-site")
        self.assertNotEqual(receiver.BASE, stable.BASE)
        with self.assertRaisesRegex(ValueError, "Only deploy <sha>"):
            stable.receive(COMMAND, archive(fixture()), self.base)

    def test_valid_upload_and_permissions(self):
        release = self.receive()
        self.assertEqual((self.base / "current").resolve(), release)
        self.assertEqual(json.loads((release / "release.json").read_text())["sha"], SHA)
        for path in release.rglob("*"):
            self.assertEqual(path.stat().st_mode & 0o777, 0o755 if path.is_dir() else 0o644)

    def test_release_identity(self):
        for files in (fixture(sha="b" * 40), fixture(run_id="124"), fixture(repository="other/repo")):
            with self.subTest(identity=files["release.json"]):
                self.reject(files)

    def test_renamed_repository_is_accepted(self):
        self.receive(fixture(repository="Osmova/design-system"))

    def test_bad_checksum_and_unlisted_entries(self):
        files = fixture()
        files["index.html"] = b"tampered"
        self.reject(files)
        files = fixture()
        files["extra.js"] = b"unlisted"
        self.reject(files)

    def test_required_pages(self):
        for name in receiver.REQUIRED | {"release.json", "SHA256SUMS"}:
            with self.subTest(name=name):
                files = fixture()
                del files[name]
                if name != "SHA256SUMS":
                    manifest(files)
                self.reject(files)

    def test_unsafe_paths(self):
        for name in ("../escape", "/absolute", "a/../../escape", "a\\b", "a\nb", ".ssh/key", "index.html"):
            with self.subTest(name=name):
                entry = tarfile.TarInfo(name)
                entry.size = 1
                self.reject(extra=[(entry, b"x")])

    def test_only_static_file_types_are_accepted(self):
        for name in ("x.php", "assets/x.phtml", "x.cgi", "x.shtml", "x.js.php", "X.PHP", "noextension"):
            with self.subTest(name=name):
                files = fixture()
                files[name] = b"<?php"
                manifest(files)
                self.reject(files)

    def test_links_and_special_entries(self):
        for kind in (tarfile.SYMTYPE, tarfile.LNKTYPE, tarfile.CHRTYPE, tarfile.FIFOTYPE):
            with self.subTest(kind=kind):
                entry = tarfile.TarInfo("special")
                entry.type = kind
                entry.linkname = "index.html"
                self.reject(extra=[(entry, None)])

    def test_bounds(self):
        for constant, value in (("COMPRESSED_LIMIT", 32), ("EXPANDED_LIMIT", 1024), ("MEMBER_LIMIT", 2)):
            with self.subTest(limit=constant), patch.object(receiver.site, constant, value):
                self.reject()

    def test_only_the_ds_command_is_accepted(self):
        for command in ("", COMMAND + "\n", COMMAND + "; id", "deploy " + SHA + " " + RUN,
                        "deploy-ds " + "A" * 40 + " 1", "deploy-ds " + SHA + " -1"):
            with self.subTest(command=command):
                self.reject(command=command)
        result = subprocess.run([sys.executable, receiver.__file__, "--base", self.temp.name],
                                input=b"", capture_output=True, env={**os.environ, "SSH_ORIGINAL_COMMAND": COMMAND})
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"CLI arguments are not accepted", result.stderr)

    def test_atomic_promotion_keeps_previous_release_and_one_asset_generation(self):
        releases = []
        for number, letter in enumerate("abc", 1):
            files = fixture(sha=letter * 40, run_id=str(number))
            del files["assets/new-abc123.js"]
            files["assets/" + letter + "-hash.js"] = letter.encode()
            manifest(files)
            releases.append(self.receive(files, command="deploy-ds " + letter * 40 + " " + str(number)))
            expected = set("abc"[max(0, number - 2):number])
            self.assertEqual({p.name for p in (releases[-1] / "assets").iterdir()}, {e + "-hash.js" for e in expected})
            self.assertEqual({p.name for p in (releases[-1] / "storybook/assets").iterdir()}, {"manager.js"})
        self.assertTrue(all(release.is_dir() for release in releases))
        bad = fixture()
        bad["index.html"] = b"corrupt"
        with self.assertRaises(ValueError):
            self.receive(bad)
        self.assertEqual((self.base / "current").resolve(), releases[-1])

    def test_promotion_failure_keeps_current(self):
        old = self.receive()
        original_replace = os.replace
        def fail_current(source, dest):
            if Path(dest) == self.base / "current":
                raise OSError("simulated promotion failure")
            return original_replace(source, dest)
        with patch.object(receiver.site.os, "replace", side_effect=fail_current), self.assertRaises(OSError):
            self.receive()
        self.assertEqual((self.base / "current").resolve(), old)
        self.assertFalse(list(self.base.glob(".current-*")))


class DsAssemblyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.gallery = self.root / "gallery"
        self.storybook = self.root / "book"
        for name, data in fixture().items():
            if name in ("release.json", "SHA256SUMS"):
                continue
            target = (self.storybook / name.removeprefix("storybook/")) if name.startswith("storybook/") \
                else self.gallery / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        self.output = self.root / "site"

    def assemble(self):
        assembler.assemble(self.gallery, self.storybook, self.output, SHA, RUN, receiver.site.REPOSITORY, histoire=False)

    def test_exact_build_and_receiver_round_trip(self):
        self.assemble()
        files = {path.relative_to(self.output).as_posix(): path.read_bytes()
                 for path in self.output.rglob("*") if path.is_file()}
        self.assertEqual(set(files), set(fixture()))
        for name in set(files) - {"release.json", "SHA256SUMS"}:
            self.assertEqual(files[name], fixture()[name])
        base = self.root / "server"
        (base / "releases").mkdir(parents=True)
        receiver.receive(COMMAND, archive(files), base)
        self.assertTrue((base / "current/storybook/index.html").is_file())

    def test_symlink_hidden_and_reserved_build_paths(self):
        for name in (".secret", "release.json", "SHA256SUMS", "storybook"):
            path = self.gallery / name
            path.write_bytes(b"unexpected")
            with self.subTest(name=name), self.assertRaises(ValueError):
                self.assemble()
            path.unlink()
        (self.gallery / "link").symlink_to(self.gallery / "index.html")
        with self.assertRaises(ValueError):
            self.assemble()

    def test_missing_pages_and_existing_output(self):
        (self.storybook / "index.html").unlink()
        with self.assertRaises(ValueError):
            self.assemble()
        with self.assertRaises(ValueError):
            self.assemble()

    def test_invalid_identity(self):
        with self.assertRaises(ValueError):
            assembler.assemble(self.gallery, self.storybook, self.output, "A" * 40, RUN, receiver.site.REPOSITORY)


class DsSmokeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.site = Path(self.temp.name)
        html = b'<!doctype html><html><script src="%s"></script></html>'
        files = {name: html % (b"/assets/new-abc123.js" if "storybook" not in name else b"./assets/manager.js")
                 for name in receiver.REQUIRED}
        files.update({"assets/new-abc123.js": b"gallery", "storybook/assets/manager.js": b"catalog",
                      "ods-media.svg": b"<svg/>", "storybook/ods-media.svg": b"<svg/>",
                      "storybook/index.json": b"{}", "storybook/sb-manager/runtime.js": b"runtime"})
        files["release.json"] = json.dumps({"sha": SHA, "run_id": RUN, "repository": "r"}).encode()
        for name, data in files.items():
            (self.site / name).parent.mkdir(parents=True, exist_ok=True)
            (self.site / name).write_bytes(data)

    def smoke(self, run_id=RUN, **options):
        with patch("builtins.print"):
            smoke.serve_and_verify(self.site, SHA, run_id, "r", **options)

    def serving(self, override):
        """Patch the local server: override(handler, path) returns True once it has answered."""
        original = smoke.QuietHandler.do_GET
        def do_get(handler):
            if not override(handler, smoke.urlsplit(handler.path).path):
                original(handler)
        return patch.object(smoke.QuietHandler, "do_GET", do_get)

    def test_assembled_site_passes(self):
        self.smoke()

    def test_wrong_release_and_broken_references(self):
        with self.assertRaisesRegex(RuntimeError, "Unexpected release"):
            self.smoke(run_id="124")
        for asset in (b"/next/assets/new-abc123.js", b"https://example.com/x.js"):
            (self.site / "index.html").write_bytes(b'<html><script src="%s"></script></html>' % asset)
            with self.subTest(asset=asset), self.assertRaisesRegex(RuntimeError, "not in the assembled|another origin"):
                self.smoke()

    def test_storybook_must_use_its_own_media(self):
        (self.site / "storybook/assets/manager.js").write_bytes(b'fetch("/ods-media.svg")')
        with self.assertRaisesRegex(RuntimeError, "requests the gallery's media"):
            self.smoke()

    def test_served_bytes_fallbacks_and_redirects(self):
        original = smoke.QuietHandler.translate_path
        served = self.site / "served"
        served.write_bytes(b"other")
        cases = (("/assets/new-abc123.js", r"content difference at byte 0 \(5 bytes served, 7 expected\)"), ("/ods-missing-" + SHA, "must be a 404"),
                 ("/storybook", "must redirect"), ("/storybook/index.json", r"/storybook/index.json(\?sha=a+)?: content difference"),
                 ("/storybook/sb-manager/runtime.js", r"/storybook/sb-manager/runtime.js(\?sha=a+)?: content difference"))
        for target, message in cases:
            def translate(handler, path):
                return str(served) if smoke.urlsplit(path).path == target else original(handler, path)
            with self.subTest(target=target), patch.object(smoke.QuietHandler, "translate_path", translate), \
                    self.assertRaisesRegex(RuntimeError, message):
                self.smoke()

    def test_cloudflare_challenge_is_not_reported_as_a_content_difference(self):
        def challenge(handler, path):
            handler.send_response(403)
            handler.send_header("cf-mitigated", "challenge")
            handler.send_header("cf-ray", "ray-1")
            handler.end_headers()
            return True
        with self.serving(challenge), \
                self.assertRaisesRegex(RuntimeError, r"blocked by a Cloudflare challenge \(HTTP 403, ray ray-1\)"):
            self.smoke()

    def test_server_errors_name_the_path_and_status(self):
        with patch.object(smoke.QuietHandler, "do_GET", lambda handler: handler.send_error(502)), \
                self.assertRaisesRegex(RuntimeError, r"/release.json\?sha=a+ returned HTTP 502"):
            self.smoke()

    def test_content_types(self):
        for suffix in (".css", ".png", ".webp", ".ico", ".woff2"):
            (self.site / ("file" + suffix)).write_bytes(b"data")
        self.smoke()
        for suffix in smoke.TYPES.keys() - {".mjs"}:
            types = {**smoke.QuietHandler.extensions_map, suffix: "text/plain"}
            with self.subTest(suffix=suffix), patch.object(smoke.QuietHandler, "extensions_map", types), \
                    self.assertRaisesRegex(RuntimeError, re.escape(suffix) + r"(\?sha=a+)? is served as text/plain|/ is served as text/plain"):
                self.smoke()

    def test_every_file_is_requested_with_and_without_the_release_sha(self):
        requested = set()
        with self.serving(lambda handler, path: requested.add(handler.path)):
            self.smoke()
        files = {"/" + path.relative_to(self.site).as_posix() for path in self.site.rglob("*") if path.is_file()}
        self.assertLessEqual({path + "?sha=" + SHA for path in files}, requested)
        self.assertEqual({path for path in requested if "?" not in path}, {"/", "/storybook/", "/storybook", *files})

    def test_canonical_urls_must_work_without_the_cache_buster(self):
        files = ["/" + path.relative_to(self.site).as_posix() for path in self.site.rglob("*") if path.is_file()]
        for broken in ("/", "/storybook/", *files):
            def unavailable(handler, path):
                if handler.path == broken:
                    handler.send_error(503)
                    return True
            with self.subTest(broken=broken), self.serving(unavailable), \
                    self.assertRaisesRegex(RuntimeError, "^" + re.escape(broken) + " returned HTTP 503"):
                self.smoke()

    def test_the_storybook_redirect_must_work_without_the_cache_buster(self):
        def unavailable(handler, path):
            if handler.path == "/storybook":
                handler.send_error(503)
                return True
        with self.serving(unavailable), self.assertRaisesRegex(RuntimeError, "^/storybook must redirect"):
            self.smoke()

    def test_linked_assets_keep_their_own_query(self):
        page = self.site / "index.html"
        page.write_bytes(page.read_bytes().replace(b"new-abc123.js", b"new-abc123.js?v=1"))
        requested = set()
        with self.serving(lambda handler, path: requested.add(handler.path)):
            self.smoke()
        self.assertIn("/assets/new-abc123.js?v=1", requested)

    def test_mismatches_are_retried_for_a_bounded_time(self):
        def stale(times):
            seen = []
            def answer(handler, path):
                if path == "/index.html" and len(seen) < times:
                    seen.append(path)
                    handler.send_error(503)
                    return True
            return answer
        with patch.object(smoke, "RETRY_DELAY", 0.05):
            with self.serving(stale(2)):
                self.smoke(patience=10)
            with self.serving(stale(10 ** 6)), self.assertRaisesRegex(RuntimeError, r"/index.html(\?sha=a+)? returned HTTP 503"):
                self.smoke(patience=0.3)
        with self.serving(stale(1)), self.assertRaises(RuntimeError):
            self.smoke()


class WaitForCiTests(unittest.TestCase):
    def run_(self, number, status="completed", conclusion="success", **fields):
        return {"id": number * 10, "run_number": number, "run_attempt": 1, "event": "push", "status": status,
                "conclusion": conclusion, "head_repository": {"full_name": "r"}, "html_url": "url", **fields}

    def wait(self, *answers):
        """Each answer is one poll; the last one repeats."""
        self.polls = 0
        def fetch(repository, sha):
            answer = answers[min(self.polls, len(answers) - 1)]
            self.polls += 1
            if isinstance(answer, Exception):
                raise answer
            return answer
        return waiter.wait("r", SHA, fetch, lambda seconds: None)

    def test_newest_run_decides(self):
        old = self.run_(1)
        self.assertEqual(self.wait([old, self.run_(2)]), (20, 1))
        for conclusion in ("failure", "cancelled", "timed_out"):
            with self.subTest(conclusion=conclusion), self.assertRaisesRegex(RuntimeError, "CI run 20, attempt 1, ended as " + conclusion):
                self.wait([old, self.run_(2, conclusion=conclusion)])
        running = self.run_(2, status="in_progress", conclusion=None)
        self.assertEqual(self.wait([old, running], [old, running], [old, self.run_(2)]), (20, 1))
        self.assertEqual(self.polls, 3)

    def test_latest_attempt_decides(self):
        retried = self.run_(1, status="in_progress", conclusion=None, run_attempt=2)
        with self.assertRaisesRegex(RuntimeError, "attempt 2, ended as failure"):
            self.wait([retried], [self.run_(1, conclusion="failure", run_attempt=2)])

    def test_selection_is_confirmed_once(self):
        def confirm(*runs, selected=(10, 1)):
            waiter.confirm("r", SHA, selected, lambda repository, sha: list(runs))
        confirm(self.run_(1))
        confirm(self.run_(1, run_attempt=2), selected=(10, 2))
        running = {"status": "in_progress", "conclusion": None}
        for runs, message in (
                ([self.run_(1), self.run_(2)], "newest is now run 20, attempt 1"),
                ([self.run_(1), self.run_(2, conclusion="failure")], "newest is now run 20, attempt 1"),
                ([self.run_(1), self.run_(2, **running)], "newest is now run 20, attempt 1"),
                ([self.run_(1, run_attempt=2, conclusion="failure")], "newest is now run 10, attempt 2"),
                ([self.run_(1, **running)], "running again"),
                ([self.run_(1, conclusion="failure")], "ended as failure"),
                ([], "newest is now missing")):
            with self.subTest(message=message), self.assertRaisesRegex(RuntimeError, message):
                confirm(*runs)
        def failing(repository, sha):
            raise subprocess.CalledProcessError(1, "gh", stderr="HTTP 502")
        with self.assertRaisesRegex(RuntimeError, "Could not confirm the CI run: HTTP 502"):
            waiter.confirm("r", SHA, (10, 1), failing)

    def test_unrelated_runs_are_ignored(self):
        self.assertEqual(self.wait([self.run_(1), self.run_(2, event="pull_request", conclusion="failure"),
                                    self.run_(3, head_repository={"full_name": "fork"}), self.run_(4, head_repository=None)]), (10, 1))

    def test_absent_runs_and_api_errors_are_bounded(self):
        with self.assertRaisesRegex(RuntimeError, "No CI run found for a+ after 20 checks"):
            self.wait([])
        self.assertEqual(self.polls, waiter.ABSENT_LIMIT)
        failure = subprocess.CalledProcessError(1, "gh", stderr="HTTP 502\n")
        for error in (failure, ValueError("not JSON")):
            with self.subTest(error=error), self.assertRaisesRegex(RuntimeError, "failed 10 times in a row: (HTTP 502|not JSON)$"):
                self.wait(error)
            self.assertEqual(self.polls, waiter.ERROR_LIMIT)
        self.assertEqual(self.wait(*[failure] * 9, [], *[failure] * 9, [self.run_(1)]), (10, 1))


if __name__ == "__main__":
    unittest.main()
