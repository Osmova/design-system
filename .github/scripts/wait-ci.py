#!/usr/bin/env python3
"""Print the id of the newest CI run of one develop commit once its latest attempt has succeeded."""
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
                    if run["conclusion"] != "success":
                        raise RuntimeError("CI run %s, attempt %s, ended as %s: %s" % (
                            run["id"], run["run_attempt"], run["conclusion"], run["html_url"]))
                    return run["id"]
        sleep(INTERVAL)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repository", required=True)
    parser.add_argument("--sha", required=True)
    args = parser.parse_args()
    try:
        print(wait(args.repository, args.sha))
    except RuntimeError as error:
        sys.exit("::error::%s" % error)
