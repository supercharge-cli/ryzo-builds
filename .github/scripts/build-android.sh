#!/usr/bin/env bash
set -euo pipefail
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
for attempt in 1 2 3; do
  if bash ./gradlew assembleRelease --no-daemon >"$log" 2>&1; then
    exit 0
  fi
  if grep -Eqi 'HTTP.*(429|5[0-9][0-9])|status code[: ]+(429|5[0-9][0-9])|ECONNRESET|ETIMEDOUT|connection reset|read timed out|connection timed out|temporary failure in name resolution' "$log" && [[ "$attempt" -lt 3 ]]; then
    echo "Temporary dependency download failure; retrying ($attempt/3)."
    sleep "$((attempt * 15))"
    continue
  fi
  # Emit only known public dependency names, Gradle task names, and fixed error categories.
  python3 - "$log" <<'PY'
import re, sys
from pathlib import Path
text = Path(sys.argv[1]).read_text(errors="replace")
patterns = {
    "HTTP 429": r"(?:HTTP[^\n]{0,40}|status code[: ]+)429",
    "HTTP 403": r"(?:HTTP[^\n]{0,40}|status code[: ]+)403",
    "HTTP 404": r"(?:HTTP[^\n]{0,40}|status code[: ]+)404",
    "HTTP 5xx": r"(?:HTTP[^\n]{0,40}|status code[: ]+)5\d\d",
    "TLS validation": r"PKIX|SSLHandshakeException|unable to find valid certification path",
    "network timeout": r"timed out|ETIMEDOUT|connection reset",
    "SDK missing": r"SDK location not found|failed to find.*SDK",
    "signing configuration": r"validateSigningRelease|Keystore was tampered|failed to read key",
    "dependency resolution": r"Could not resolve|Could not GET|Could not download",
    "compilation": r"Compilation error|compileRelease|CMake Error",
    "out of memory": r"OutOfMemoryError|Java heap space|Metaspace|SIGKILL|Killed|exited with value 137",
    "disk space": r"No space left on device|ENOSPC",
    "JS / Metro bundling": r"createBundleReleaseJsAndAssets|Unable to resolve module|TransformError|SyntaxError|Metro has encountered an error",
    "Hermes bytecode": r"hermesc|emitHermes",
    "Gradle daemon/process crash": r"Gradle build daemon disappeared|Process .* finished with non-zero exit value",
}
for label, pattern in patterns.items():
    if re.search(pattern, text, re.I):
        print("Android diagnostic:", label)
for task in sorted(set(re.findall(r"(?:> Task |Execution failed for task ')(:[a-zA-Z0-9_.:-]+)(?:'| FAILED)", text))):
    print("Failed Gradle task:", task)
for dep in sorted(set(re.findall(r"\b(?:com\.android\.tools\.build|com\.google\.[a-z0-9.]+|org\.jetbrains\.kotlin|org\.gradle):[a-zA-Z0-9_.-]+:[a-zA-Z0-9_.-]+", text))):
    print("Public dependency:", dep)
PY
  echo "::error::Android build failed. See the diagnostic categories above."
  exit 1
done
