const fs = require("node:fs");
const path = require("node:path");

module.exports = (request) => {
  const desktop = request?.projectDir || process.cwd();
  const pkg = JSON.parse(
    fs.readFileSync(path.join(desktop, "package.json"), "utf8"),
  );
  const config = pkg.build;
  const snapcraft = config.snapcraft || { base: "core24" };
  const core24 = snapcraft.core24 || {};
  const plugs = [
    "desktop",
    "desktop-legacy",
    "wayland",
    "x11",
    "home",
    "network",
    "opengl",
    "audio-playback",
    "browser-support",
    "unity7",
    "network-bind",
    "audio-record",
    "password-manager-service",
  ];

  config.snapcraft = {
    ...snapcraft,
    base: "core24",
    core24: {
      ...core24,
      title: "Ryzo Bot",
      confinement: "strict",
      grade: "stable",
      plugs: [...new Set([...plugs, ...(core24.plugs || [])])],
      environment: {
        ...core24.environment,
        RAKAZO_DISABLE_AUTO_UPDATE: "1",
      },
    },
  };
  return config;
};
