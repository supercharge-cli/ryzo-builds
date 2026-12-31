const fs = require("node:fs");
const path = require("node:path");

module.exports = (request) => {
  const desktop = request?.projectDir || process.cwd();
  const pkg = JSON.parse(
    fs.readFileSync(path.join(desktop, "package.json"), "utf8"),
  );
  const config = pkg.build;
  const required = (name) => {
    const value = (process.env[name] || "").trim();
    if (!value)
      throw new Error(
        `Set ${name} from Partner Center before building the Microsoft Store package.`,
      );
    return value;
  };
  const identityName = required("MS_STORE_IDENTITY_NAME");
  const publisher = required("MS_STORE_PUBLISHER");
  const publisherDisplayName = required("MS_STORE_PUBLISHER_DISPLAY_NAME");
  if (!/^[A-Za-z0-9.-]{3,50}$/.test(identityName)) {
    throw new Error(
      "MS_STORE_IDENTITY_NAME must be the Package/Identity/Name from Partner Center.",
    );
  }
  if (!/^CN=.+/.test(publisher)) {
    throw new Error(
      "MS_STORE_PUBLISHER must be the Package/Identity/Publisher from Partner Center (CN=...).",
    );
  }

  // The Store rejects packages below 1.0.0, so 0.x.y ships as 1.x.y there.
  // MS_STORE_VERSION overrides this when set.
  const [major, minor, patch] = String(pkg.version).split("-")[0].split(".");
  const storeVersion =
    (process.env.MS_STORE_VERSION || "").trim() ||
    (major === "0" ? `1.${minor}.${patch}` : `${major}.${minor}.${patch}`);
  if (!/^[1-9]\d*\.\d+\.\d+$/.test(storeVersion)) {
    throw new Error(`Microsoft Store version must be 1.0.0 or higher, got ${storeVersion}.`);
  }
  config.extraMetadata = { ...config.extraMetadata, version: storeVersion };

  // The Microsoft Store signs and updates this package.
  delete config.win.azureSignOptions;
  delete config.win.signtoolOptions;
  for (const key of Object.keys(process.env)) {
    if (/^(WIN_)?CSC_(LINK|KEY_PASSWORD|NAME)$/i.test(key))
      delete process.env[key];
  }
  delete config.cscLink;
  delete config.cscKeyPassword;
  process.env.CSC_IDENTITY_AUTO_DISCOVERY = "false";

  config.directories = { ...config.directories, output: "out/appx" };
  config.forceCodeSigning = false;
  config.publish = [];
  config.win = {
    ...config.win,
    target: [{ target: "appx", arch: ["x64"] }],
    cscLink: "",
    cscKeyPassword: "",
    signExecutable: false,
    forceCodeSigning: false,
    publish: [],
  };
  config.appx = {
    ...config.appx,
    applicationId: "RyzoBot",
    displayName: "Ryzo Bot",
    backgroundColor: "#141418",
    artifactName: "Ryzo-Bot-${version}-${arch}.${ext}",
    capabilities: [
      "runFullTrust",
      "internetClient",
      "internetClientServer",
      "privateNetworkClientServer",
      "microphone",
    ],
    identityName,
    publisher,
    publisherDisplayName,
    electronUpdaterAware: false,
  };
  config.afterPack = async (context) => {
    fs.writeFileSync(
      path.join(
        context.packager.getResourcesDir(context.appOutDir),
        "store-distribution",
      ),
      "microsoft-store\n",
    );
    fs.rmSync(
      path.join(
        context.packager.getResourcesDir(context.appOutDir),
        "app-update.yml",
      ),
      {
        force: true,
      },
    );
  };
  return config;
};
