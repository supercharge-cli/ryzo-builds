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

  // The Microsoft Store signs and updates this package.
  delete config.win.azureSignOptions;
  delete config.win.signtoolOptions;
  for (const key of Object.keys(process.env)) {
    if (/^(WIN_)?CSC_(LINK|KEY_PASSWORD|NAME)$/i.test(key))
      delete process.env[key];
  }
  delete config.cscLink;
  delete config.cscKeyPassword;
  // Do not set CSC_IDENTITY_AUTO_DISCOVERY=false here: the desktop beforePack hook
  // treats that as a test build and turns the Node inspect fuse back on, which
  // verify-fuses.cjs then rejects on Windows. Signing stays off because the
  // certificate env vars and cscLink are cleared above.
  delete process.env.CSC_IDENTITY_AUTO_DISCOVERY;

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
