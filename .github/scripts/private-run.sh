#!/usr/bin/env bash
set -euo pipefail
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
if ! "$@" >"$log" 2>&1; then
  echo "::error::Private build step failed. Reproduce the command in the source repository for detailed logs."
  exit 1
fi
