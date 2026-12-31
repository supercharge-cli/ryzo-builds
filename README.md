# Ryzo Bot builds
[![Build Ryzo Bot](https://github.com/supercharge-cli/ryzo-builds/actions/workflows/build.yml/badge.svg)](https://github.com/supercharge-cli/ryzo-builds/actions/workflows/build.yml)

Run **Build Ryzo Bot** from the Actions tab on the main branch. The Run workflow
form lets you choose the app version (for example `1.0.33`), source branch,
whether to include iOS, whether to publish a release, and the build target.
By default, all platforms except iOS are built and a release is published.
Turn publishing off to keep artifacts only. The source branch refers to the private
source repository, while the workflow itself must run on main.

Desktop outputs include macOS DMG/ZIP, Windows NSIS, and Linux AppImage, DEB,
RPM, Pacman, tar.gz, tar.xz, and Snap. Linux builds cover x64 and ARM64
except Snap, which is x64. Android produces an APK signed with the configured release key. iOS
produces a simulator ZIP and an unsigned device IPA in separate parallel jobs. Production distribution
requires platform signing and notarization credentials. Keep a secure offline backup of the Android keystore and password. Updates must
use the same signing key.

Artifacts are retained for 14 days. When publishing is enabled, a successful
build creates a release tagged `v<version>`. Choose a new version
for each release. The workflow sets the desktop and mobile app versions and
uses the workflow run number for mobile build numbers. The macOS server bundle
is downloaded from the release when needed.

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

## Store builds

Store builds are optional and off by default.

- **Microsoft Store:** add `MS_STORE_IDENTITY_NAME`, `MS_STORE_PUBLISHER`, and
  `MS_STORE_PUBLISHER_DISPLAY_NAME` from Partner Center as repository secrets or
  variables. Enable `build_msstore` with the `all` or `desktop` target. The
  unsigned x64 package is uploaded as the separate `windows-appx` workflow
  artifact and is not attached to the GitHub release. Microsoft Store signs it.
  The Store needs version 1.0.0 or higher, so a 0.x.y build is packaged as
  1.x.y. Set the `MS_STORE_VERSION` env var to override it.
- **Snap Store:** add the contents of a file created by `snapcraft export-login`
  as the `SNAPCRAFT_STORE_CREDENTIALS` repository secret. Enable `publish_snap`
  and choose `snap_channel` (`candidate` by default, or `stable`, `beta`, or
  `edge`). Without either the input or the secret, nothing is uploaded.

To build store packages without publishing a GitHub release, turn off `publish`.
Enter the actual app version in every run. Both store builds disable the app's
built-in updater because the stores handle updates.

The store packaging files are in this repository under store/. The optional
Microsoft Store build copies the AppX logos into the temporary source checkout
and builds with store/msstore-builder.cjs. When publish_snap is enabled,
store/pack-snap.mjs builds the Snap with store/snap-builder.cjs and adds the
store listing metadata. Default builds do not apply these overrides.
