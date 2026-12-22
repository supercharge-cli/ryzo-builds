import base64
import os
import re
from pathlib import Path

root = Path("source/apps/mobile/android/app")
key = base64.b64decode(os.environ["ANDROID_KEYSTORE_BASE64"], validate=True)
if not key or not os.environ.get("ANDROID_KEYSTORE_PASSWORD"):
    raise SystemExit("Android signing credentials are missing")
key_path = root / "ryzo-release.jks"
key_path.write_bytes(key)
key_path.chmod(0o600)
gradle = root / "build.gradle"
text = gradle.read_text()
marker = "    signingConfigs {"
release = r"(\n        release \{(?:(?!\n        \}).)*?)signingConfig\s+signingConfigs\.debug"
if text.count(marker) != 1:
    raise SystemExit("Android signing configuration has changed")
text, count = re.subn(release, r"\1signingConfig signingConfigs.release", text, flags=re.S)
if count != 1:
    raise SystemExit("Android release signing configuration has changed")
text = text.replace(marker, """    signingConfigs {
        release {
            storeFile file("ryzo-release.jks")
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias "ryzo"
            keyPassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
        }""")
gradle.write_text(text)
