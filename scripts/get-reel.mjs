// node scripts/get-reel.mjs <reel link or video file>
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fail, ffmpeg, inRoot } from "./lib.mjs";

const input = process.argv[2];
if (!input) fail("Usage: node scripts/get-reel.mjs <reel link or video file>");

if (!/^https?:\/\//i.test(input)) {
  if (!existsSync(input)) fail(`No such file: ${input}`);
  const id = path.parse(input).name.replace(/[^\w-]+/g, "-").slice(0, 40) || "my-reel";
  const folder = inRoot("reels", id);
  mkdirSync(folder, { recursive: true });
  copyFileSync(input, path.join(folder, "reel.mp4"));
  console.log(`Ready: reels/${id}`);
  process.exit(0);
}

const url = new URL(input);
if (!/(^|\.)(instagram\.com|tiktok\.com|youtube\.com|youtu\.be|facebook\.com)$/i.test(url.hostname)) {
  fail("Only Instagram, TikTok, YouTube and Facebook links are accepted.");
}
const id = (url.searchParams.get("v") ?? url.pathname.split("/").filter(Boolean).pop() ?? "reel").replace(/[^\w-]+/g, "").slice(0, 40);
const folder = inRoot("reels", id);
mkdirSync(folder, { recursive: true });

const ytdlp = inRoot("tools", process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
if (!existsSync(ytdlp)) fail("yt-dlp is missing. Run: node setup.mjs");

// Public videos only: no cookies, no login, no config files from elsewhere.
const result = spawnSync(
  ytdlp,
  [
    "--ignore-config", "--no-playlist", "--no-simulate",
    "--ffmpeg-location", ffmpeg,
    "-S", "vcodec:h264,res:1080",
    "--merge-output-format", "mp4",
    "--print", "%(uploader|unknown)s\n%(channel|)s\n%(description|)s",
    "-o", path.join(folder, "reel.%(ext)s"),
    "--", url.href,
  ],
  { encoding: "utf8" },
);
if (result.status !== 0) {
  console.error(result.stderr.trim());
  fail("\nThe site blocked the download. Screen record the reel, then run this again with the recording's file path.");
}
writeFileSync(path.join(folder, "source.txt"), `${url.href}\n${result.stdout}`);
console.log(`Ready: reels/${id}`);
