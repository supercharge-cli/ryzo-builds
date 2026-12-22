# Ryzo Bot builds

Run **Build Ryzo Bot** from the Actions tab on the main branch. The workflow builds
Android, iOS, macOS, Windows, and Linux packages from the configured source.

Desktop outputs include macOS DMG/ZIP, Windows NSIS, and Linux AppImage, DEB,
RPM, Pacman, tar.gz, tar.xz, and Snap. Linux builds cover x64 and ARM64
except Snap, which is x64. Android produces a debug-key-signed test APK. iOS
produces a simulator ZIP and an unsigned device IPA. Production distribution
requires platform signing and notarization credentials. Test APKs generated
on different runners do not share a signing key.

Artifacts are retained for 14 days. Select **publish** to create a public
prerelease with the artifacts. The macOS server bundle is downloaded from
that prerelease when the app needs it.

## Configuration

Set repository variable `SOURCE_REPOSITORY` to the private source repository
in owner/name form and `APP_API_URL` to the HTTPS API endpoint. Add a
repository Actions secret named `SOURCE_READ_TOKEN` with read-only Contents
access to that source repository. Limit the token to that repository and use
an expiration date. Organization approval may be required.

Only manual runs on main are supported. The source checkout does not persist
credentials. Private build output is kept out of public logs, and source maps
are excluded from desktop packages. Binaries themselves are public when
published. Reproduce failed private build commands in the source repository
to inspect detailed logs.
