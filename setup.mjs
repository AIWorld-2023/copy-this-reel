// One-time setup. Safe to run again. Downloads only from the official sources below.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const windows = process.platform === "win32";
const update = process.argv.includes("--update");

// Right after Node.js is installed, this window may not know where it is yet.
const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
process.env[pathKey] = `${path.dirname(process.execPath)}${path.delimiter}${process.env[pathKey] ?? ""}`;

const step = (label) => console.log(`\n== ${label}`);
// Windows needs a shell to start npm and npx. Every argument here is a fixed word, never user input.
const run = (command, args) => {
  const result = windows
    ? spawnSync([command, ...args].join(" "), { stdio: "inherit", shell: true })
    : spawnSync(command, args, { stdio: "inherit" });
  return result.status === 0;
};
const need = (ok, message) => {
  if (ok) return;
  console.error(`\nSetup stopped: ${message}\nSee HELP.md.`);
  process.exit(1);
};

step("Checking Node.js");
need(Number(process.versions.node.split(".")[0]) >= 20, `Node.js 20 or newer is needed, this is ${process.version}.`);
console.log(process.version);

step("Installing the video tools (this can take a few minutes)");
need(run("npm", ["install", "--no-audit", "--no-fund"]), "npm install failed.");

step("Checking FFmpeg");
const { default: ffmpeg } = await import("ffmpeg-static");
if (!existsSync(ffmpeg)) execFileSync(process.execPath, ["node_modules/ffmpeg-static/install.js"], { stdio: "inherit" });
need(spawnSync(ffmpeg, ["-version"]).status === 0, "FFmpeg did not start.");
console.log("FFmpeg ready");

step("Getting yt-dlp (downloads reels)");
const asset = windows ? "yt-dlp.exe" : process.platform === "darwin" ? "yt-dlp_macos" : "yt-dlp_linux";
const target = path.join("tools", windows ? "yt-dlp.exe" : "yt-dlp");
if (update || !existsSync(target)) {
  const base = "https://github.com/yt-dlp/yt-dlp/releases/latest/download";
  const get = async (name) => {
    const response = await fetch(`${base}/${name}`);
    need(response.ok, `could not download ${name} (${response.status}).`);
    return Buffer.from(await response.arrayBuffer());
  };
  const sums = (await get("SHA2-256SUMS")).toString();
  const expected = sums.split("\n").map((line) => line.trim().split(/\s+/)).find((parts) => parts[1] === asset)?.[0];
  const file = await get(asset);
  need(expected && createHash("sha256").update(file).digest("hex") === expected, "the yt-dlp download failed its safety check.");
  mkdirSync("tools", { recursive: true });
  writeFileSync(`${target}.part`, file);
  renameSync(`${target}.part`, target);
  if (!windows) chmodSync(target, 0o755);
}
console.log("yt-dlp ready");

step("Getting the browser Remotion renders with");
need(run("npx", ["remotion", "browser", "ensure"]), "the render browser could not be downloaded.");

step("Adding Remotion's official skills for Claude");
if (!run("npx", ["-y", "skills", "add", "remotion-dev/skills", "--skill", "remotion-best-practices", "--agent", "claude-code", "--yes"])) {
  console.log("Could not add them. The kit still works without them.");
}

console.log("\nSetup finished. Send Claude a reel link.");
