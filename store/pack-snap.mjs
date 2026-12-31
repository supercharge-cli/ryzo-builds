import { spawn } from "node:child_process";
import {
  accessSync,
  chmodSync,
  constants,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const script = import.meta.filename;
const desktop = path.resolve(process.env.RYZO_DESKTOP_DIR || process.cwd());

function run(command, args, env, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, cwd, stdio: "inherit" });
    const forward = (signal) => child.kill(signal);
    process.on("SIGINT", forward);
    process.on("SIGTERM", forward);
    const cleanup = () => {
      process.off("SIGINT", forward);
      process.off("SIGTERM", forward);
    };
    child.on("error", (error) => {
      cleanup();
      reject(error);
    });
    child.on("close", (code) => {
      cleanup();
      resolve(code ?? 1);
    });
  });
}

if (process.argv[2] === "--forward") {
  // electron-builder does not write these top-level snapcraft fields itself.
  const sourceRequire = createRequire(
    path.join(process.argv[4], "package.json"),
  );
  const { parse, stringify } = await import(
    pathToFileURL(sourceRequire.resolve("yaml")).href
  );
  const dir = process.argv[3];
  const remaining = (process.env.PATH ?? "")
    .split(path.delimiter)
    .filter((entry) => entry && path.resolve(entry) !== dir);
  const real = remaining
    .map((entry) => path.join(entry, "snapcraft"))
    .find((entry) => {
      try {
        accessSync(entry, constants.X_OK);
        return true;
      } catch {
        return false;
      }
    });
  if (!real) throw new Error("snapcraft is not installed.");
  const file = path.join(process.cwd(), "snap", "snapcraft.yaml");
  if (existsSync(file)) {
    const snap = parse(readFileSync(file, "utf8"));
    const pkg = JSON.parse(
      readFileSync(path.join(process.argv[4], "package.json"), "utf8"),
    );
    Object.assign(snap, {
      license: pkg.license,
      website: pkg.homepage,
      contact: pkg.author.email,
    });
    writeFileSync(file, stringify(snap, { lineWidth: 0 }));
  }
  process.exitCode = await run(
    real,
    process.argv.slice(5),
    { ...process.env, PATH: remaining.join(path.delimiter) },
    process.cwd(),
  );
} else {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ryzo-snapcraft-"));
  try {
    const wrapper = path.join(dir, "snapcraft");
    const quote = (value) => `'${value.replaceAll("'", "'\\''")}'`;
    writeFileSync(
      wrapper,
      [
        "#!/bin/sh",
        "exec " +
          quote(process.execPath) +
          " " +
          quote(script) +
          " --forward " +
          quote(dir) +
          " " +
          quote(desktop) +
          ' "@@@"',
        "",
      ]
        .join("\n")
        .replace("@@@", "$@"),
    );
    chmodSync(wrapper, 0o755);
    const require = createRequire(path.join(desktop, "package.json"));
    const builderDir = path.dirname(
      require.resolve("electron-builder/package.json"),
    );
    const builder = JSON.parse(
      readFileSync(path.join(builderDir, "package.json"), "utf8"),
    );
    const bin =
      typeof builder.bin === "string"
        ? builder.bin
        : builder.bin["electron-builder"];
    process.exitCode = await run(
      process.execPath,
      [
        path.join(builderDir, bin),
        "--linux",
        "snap",
        "--x64",
        "--publish",
        "never",
        "--config",
        path.join(import.meta.dirname, "snap-builder.cjs"),
      ],
      { ...process.env, PATH: dir + path.delimiter + (process.env.PATH ?? "") },
      desktop,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
