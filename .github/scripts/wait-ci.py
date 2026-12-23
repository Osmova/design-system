#!/usr/bin/env python3
"""Select the newest CI run of one develop commit once its latest attempt has succeeded, or confirm that selection."""
import argparse
import json
import subprocess
import sys
import time

INTERVAL = 30
ABSENT_LIMIT = 20
ERROR_LIMIT = 10


def list_runs(repository, sha):
    path = "repos/%s/actions/workflows/ci.yml/runs?branch=develop&head_sha=%s&per_page=50" % (repository, sha)
    result = subprocess.run(["gh", "api", path], capture_output=True, text=True, timeout=60, check=True)
    return json.loads(result.stdout)["workflow_runs"]


def newest(runs, repository):
    return max((run for run in runs if run["event"] in ("push", "workflow_dispatch")
                and (run["head_repository"] or {}).get("full_name") == repository),
               key=lambda run: run["run_number"], default=None)


def require_success(run):
    if run["conclusion"] != "success":
        raise RuntimeError("CI run %s, attempt %s, ended as %s: %s" % (
            run["id"], run["run_attempt"], run["conclusion"], run["html_url"]))


def confirm(repository, sha, selected, fetch=list_runs):
    try:
        run = newest(fetch(repository, sha), repository)
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as error:
        raise RuntimeError("Could not confirm the CI run: %s" % (getattr(error, "stderr", None) or error))
    current = run and (run["id"], run["run_attempt"])
    if current != selected:
        raise RuntimeError("CI run %s, attempt %s, was selected but the newest is now %s; re-run all jobs of this workflow"
                           % (*selected, "run %s, attempt %s" % current if current else "missing"))
    if run["status"] != "completed":
        raise RuntimeError("CI run %s, attempt %s, is running again" % current)
    require_success(run)


def wait(repository, sha, fetch=list_runs, sleep=time.sleep):
    absent = errors = 0
    while True:
        try:
            run = newest(fetch(repository, sha), repository)
        except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as error:
            errors += 1
            detail = (getattr(error, "stderr", None) or str(error)).strip()
            if errors >= ERROR_LIMIT:
                raise RuntimeError("GitHub API failed %d times in a row: %s" % (errors, detail))
        else:
            errors = 0
            if run is None:
                absent += 1
                if absent >= ABSENT_LIMIT:
                    raise RuntimeError("No CI run found for %s after %d checks, %d s apart" % (sha, absent, INTERVAL))
            else:
                absent = 0
                # A run object always describes its latest attempt.
                if run["status"] == "completed":
                    require_success(run)
                    return run["id"], run["run_attempt"]
        sleep(INTERVAL)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repository", required=True)
    parser.add_argument("--sha", required=True)
    parser.add_argument("--selected", nargs=2, type=int, metavar=("RUN_ID", "ATTEMPT"), help="check once, without waiting")
    args = parser.parse_args()
    try:
        if args.selected:
            confirm(args.repository, args.sha, tuple(args.selected))
        else:
            print("run-id=%s\nrun-attempt=%s" % wait(args.repository, args.sha))
    except RuntimeError as error:
        sys.exit("::error::%s" % error)
