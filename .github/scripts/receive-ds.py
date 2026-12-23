#!/usr/bin/env python3
"""Root-owned forced-command receiver for the v1 site; install it next to receive-site.py, which holds every check.

The site lives in public_html of the dedicated unprivileged user that deploys it; create public_html/releases first
and serve public_html/current. Keep both files and their parent directories outside that user's write access.
"""
import importlib.util
import os
from pathlib import Path
import pwd

spec = importlib.util.spec_from_file_location("receive_site", Path(__file__).resolve().with_name("receive-site.py"))
site = importlib.util.module_from_spec(spec)
spec.loader.exec_module(site)

VERB = "deploy-ds"
# From the account database, not $HOME, which the caller could set.
BASE = Path(pwd.getpwuid(os.getuid()).pw_dir) / "public_html"
REQUIRED = {"index.html", "storybook/index.html", "storybook/iframe.html", "conformance.html", "conformance-layered.html"}
# Static content only: the web server must never be handed something it could execute.
SUFFIXES = set(".html .css .js .mjs .map .json .webmanifest .txt .xml .svg .png .jpg .jpeg .gif .webp .avif .ico "
               ".woff .woff2 .ttf .otf .mp4 .webm .pdf .wasm".split())


def receive(command, stream, base=BASE):
    return site.receive(command, stream, base, VERB, REQUIRED, SUFFIXES)


if __name__ == "__main__":
    site.main(receive)
