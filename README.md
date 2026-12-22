# Ryzo Bot builds

Run **Build Ryzo Bot** from the Actions tab on the main branch. The workflow builds
Android, iOS, macOS, Windows, and Linux packages from the configured source.

Desktop outputs include macOS DMG/ZIP, Windows NSIS, and Linux AppImage, DEB,
RPM, Pacman, tar.gz, tar.xz, and Snap. Linux builds cover x64 and ARM64
except Snap, which is x64. Android produces an APK signed with the configured release key. iOS
produces a simulator ZIP and an unsigned device IPA in separate parallel jobs. Production distribution
requires platform signing and notarization credentials. Keep a secure offline backup of the Android keystore and password. Updates must
use the same signing key.

Artifacts are retained for 14 days. A successful all-platform build automatically
publishes a GitHub release. Targeted builds keep their artifacts without
publishing. The macOS server bundle is downloaded from the release when needed.

## Configuration

Set repository variable `SOURCE_REPOSITORY` to the private source repository
in owner/name form and `APP_API_URL` to the HTTPS API endpoint. Add a
repository Actions secret named `SOURCE_READ_TOKEN` with read-only Contents
access to that source repository. Limit the token to that repository.
Organization approval may be required.

Android signing uses the `ANDROID_KEYSTORE_BASE64` repository variable and
the `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEYSTORE_WRAP_KEY` repository secrets. The key alias is `ryzo`.
The variable contains the encrypted keystore and is visible in workflow logs. Keep the
keystore password secret and maintain a secure offline backup.

Only manual runs on main are supported. The source checkout does not persist
credentials. Private build output is kept out of public logs, and source maps
are excluded from desktop packages. Binaries themselves are public when
published. Reproduce failed private build commands in the source repository
to inspect detailed logs.
