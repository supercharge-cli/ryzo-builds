const fs = require("node:fs");
const version = process.env.BUILD_VERSION;
const build = Number(process.env.GITHUB_RUN_NUMBER);
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version || "")) {
  throw new Error("Version must be a number such as 1.2.3.");
}
if (!Number.isSafeInteger(build) || build < 1 || build > 2100000000) {
  throw new Error("Invalid build number.");
}
function update(path, change) {
  const data = JSON.parse(fs.readFileSync(path, "utf8"));
  change(data);
  fs.writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
}
update("source/apps/desktop/package.json", (data) => { data.version = version; });
update("source/apps/mobile/app.json", (data) => {
  data.expo.version = version;
  data.expo.android.versionCode = build;
  data.expo.ios.buildNumber = String(build);
});
