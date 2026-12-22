import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const inRoot = (...parts) => path.join(root, ...parts);
export { ffmpeg };

export const fail = (message) => {
  console.error(message);
  process.exit(1);
};

/** Runs FFmpeg and returns stdout as a Buffer. */
export const run = (args, { allowError = false } = {}) => {
  const result = spawnSync(ffmpeg, ["-hide_banner", ...args], { maxBuffer: 1024 * 1024 * 1024 });
  if (result.status !== 0 && !allowError) fail(`FFmpeg failed:\n${result.stderr}`);
  return { stdout: result.stdout, stderr: String(result.stderr) };
};

export const probe = (file) => {
  const { stderr } = run(["-i", file], { allowError: true });
  const video = stderr.match(/Stream #.*Video:.*?, (\d{2,5})x(\d{2,5})/);
  if (!video) fail(`No picture found in ${file}`);
  const duration = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const fps = stderr.match(/([\d.]+) fps/);
  return {
    width: Number(video[1]),
    height: Number(video[2]),
    seconds: duration ? Number(duration[1]) * 3600 + Number(duration[2]) * 60 + Number(duration[3]) : 0,
    fps: fps ? Number(fps[1]) : 30,
    audio: /Stream #.*Audio:/.test(stderr),
  };
};

/** Tiles pictures (files or [file, seconds] pairs) into one contact sheet. */
export const sheet = (items, output, { columns = 5, width = 270, height = 480 } = {}) => {
  const inputs = [];
  const filters = [];
  items.forEach((item, i) => {
    const [file, seconds] = Array.isArray(item) ? item : [item, null];
    if (seconds !== null) inputs.push("-ss", seconds.toFixed(3));
    inputs.push("-i", file);
    filters.push(`[${i}:v]trim=end_frame=1,scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=0x808080,pad=${width + 8}:${height + 8}:4:4:color=white,setsar=1[t${i}]`);
  });
  const rows = Math.ceil(items.length / columns);
  const chain = items.map((_, i) => `[t${i}]`).join("");
  filters.push(`${chain}concat=n=${items.length}:v=1:a=0,tile=${columns}x${rows}:color=white[out]`);
  run([...inputs, "-filter_complex", filters.join(";"), "-map", "[out]", "-frames:v", "1", "-q:v", "3", "-y", output]);
};
