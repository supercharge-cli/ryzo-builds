#!/usr/bin/env bash
set -euo pipefail
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
if ! "$@" >"$log" 2>&1; then
  # Report only fixed categories. Build output can contain private paths and URLs.
  if grep -Eqi 'no space left on device|ENOSPC' "$log"; then
    echo "::error::Private build failed: disk space exhausted."
  elif grep -Eqi 'out of memory|heap out of memory|SIGKILL|killed process|signal SIGKILL' "$log"; then
    echo "::error::Private build failed: memory exhausted."
  elif grep -Eqi 'SDK location not found|failed to find.*SDK|Android SDK.*not found' "$log"; then
    echo "::error::Private build failed: Android SDK unavailable."
  elif grep -Eqi 'could not resolve|unable to resolve|ENOTFOUND|ECONNRESET|ETIMEDOUT|HTTP.*(403|404|429|5[0-9][0-9])|certificate' "$log"; then
    echo "::error::Private build failed: dependency download or network error."
  elif grep -Eqi 'ENOENT|no such file or directory|cannot find module|file not found' "$log"; then
    echo "::error::Private build failed: required file or module missing."
  elif grep -Eqi 'not supported|unsupported|unknown target' "$log"; then
    echo "::error::Private build failed: unsupported build target."
  else
    echo "::error::Private build step failed. Reproduce in the source repository for detailed logs."
  fi
  exit 1
fi
