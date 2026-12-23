#!/usr/bin/env python3
"""Assemble only the two verified static builds; never rebuild here."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

HISTOIRE_REDIRECT = (
    '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">'
    '<meta http-equiv="refresh" content="0; url=../storybook/">'
    '<link rel="canonical" href="../storybook/"><title>Component catalog moved</title></head>'
    '<body><p>The component catalog moved to <a href="../storybook/">Storybook</a>.</p></body></html>\n'
)


def assemble(gallery, storybook, output, sha, run_id, repository, histoire=True):
    if not re.fullmatch(r"[0-9a-f]{40}", sha) or not re.fullmatch(r"[0-9]+", str(run_id)):
        raise ValueError("Invalid release identity")
    if output.exists():
        raise ValueError("Output must not already exist")
    for source in (gallery, storybook):
        if source.is_symlink() or not source.is_dir():
            raise ValueError("Missing build directory")
        for path in source.rglob("*"):
            if path.is_symlink() or not (path.is_file() or path.is_dir()):
                raise ValueError("Build contains non-regular entry")
            if any(part.startswith(".") for part in path.relative_to(source).parts):
                raise ValueError("Build contains hidden entry")
            if "\\" in str(path) or any(ord(c) < 32 or ord(c) == 127 for c in str(path)):
                raise ValueError("Unsafe build path")
    if any((gallery / name).exists() for name in ("histoire", "storybook", "release.json", "SHA256SUMS")):
        raise ValueError("Build collides with reserved site paths")
    shutil.copytree(gallery, output)
    shutil.copytree(storybook, output / "storybook")
    # The retired /histoire/ catalog URL forwards to Storybook.
    if histoire:
        (output / "histoire").mkdir()
        (output / "histoire" / "index.html").write_text(HISTOIRE_REDIRECT, encoding="utf-8")
    for name in ("index.html", "storybook/index.html",
                 "conformance.html", "conformance-layered.html"):
        if not (output / name).is_file():
            raise ValueError("Missing required page: " + name)
    (output / "release.json").write_text(json.dumps({
        "sha": sha, "run_id": str(run_id), "repository": repository,
    }, sort_keys=True) + "\n", encoding="utf-8")
    lines = []
    for path in sorted(output.rglob("*")):
        if path.is_file():
            lines.append(hashlib.sha256(path.read_bytes()).hexdigest() + "  " + path.relative_to(output).as_posix())
    (output / "SHA256SUMS").write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sha", required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--repository", required=True)
    parser.add_argument("--gallery", default="apps/gallery/dist")
    parser.add_argument("--storybook", default="apps/storybook/storybook-static")
    parser.add_argument("--output", default="site")
    parser.add_argument("--without-histoire", action="store_true", help="skip the 0.x /histoire/ redirect")
    args = parser.parse_args()
    assemble(Path(args.gallery), Path(args.storybook), Path(args.output),
             args.sha, args.run_id, args.repository, not args.without_histoire)
