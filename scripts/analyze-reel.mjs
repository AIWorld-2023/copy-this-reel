// node scripts/analyze-reel.mjs reels/<id>
// Writes analysis.json, contact sheets and a first draft of the plan.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fail, probe, run, sheet } from "./lib.mjs";

const folder = process.argv[2];
const video = folder && ["reel.mp4", "reel.mov", "reel.webm"].map((n) => path.join(folder, n)).find(existsSync);
if (!video) fail("Usage: node scripts/analyze-reel.mjs reels/<id>");

const info = probe(video);
const fps = 30;
const W = 72;
const H = 128;
const raw = run(["-i", video, "-vf", `fps=${fps},scale=${W}:${H}`, "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]).stdout;
const size = W * H * 3;
const frames = Array.from({ length: Math.floor(raw.length / size) }, (_, i) => raw.subarray(i * size, (i + 1) * size));
if (!frames.length) fail("Could not read any frames.");

const difference = (a, b) => {
  let sum = 0;
  for (let i = 0; i < size; i++) sum += Math.abs(a[i] - b[i]);
  return sum / size;
};
const luma = (f) => {
  let sum = 0;
  for (let i = 0; i < size; i += 3) sum += 0.299 * f[i] + 0.587 * f[i + 1] + 0.114 * f[i + 2];
  return sum / (W * H);
};
const colourfulness = (f) => {
  let sum = 0;
  for (let i = 0; i < size; i += 3) sum += Math.max(f[i], f[i + 1], f[i + 2]) - Math.min(f[i], f[i + 1], f[i + 2]);
  return sum / (W * H);
};
const median = (values) => (values.length ? [...values].sort((a, b) => a - b)[values.length >> 1] : 0);

// A hard cut is a jump that is far bigger than the movement around it.
const diffs = frames.map((f, i) => (i ? difference(frames[i - 1], f) : 0));
const cuts = [0];
for (let i = 1; i < frames.length; i++) {
  const near = [...diffs.slice(Math.max(1, i - 5), i), ...diffs.slice(i + 1, i + 6)];
  if (diffs[i] > 14 && diffs[i] > 2.5 * median(near) && i - cuts.at(-1) >= 3) cuts.push(i);
}

// Black bars at top and bottom mean the picture does not fill the screen.
const barRows = (f) => {
  const dark = (y) => {
    let max = 0;
    for (let x = 0; x < W * 3; x++) max = Math.max(max, f[y * W * 3 + x]);
    return max < 24;
  };
  let top = 0;
  let bottom = 0;
  while (top < H / 2 && dark(top)) top++;
  while (bottom < H / 2 && dark(H - 1 - bottom)) bottom++;
  return Math.min(top, bottom);
};

// Compares a zoomed or shifted first frame with the last one to name the movement.
const motionOf = (a, b) => {
  const error = (scale, dx, dy) => {
    let sum = 0;
    let n = 0;
    for (let y = 20; y < H - 20; y += 3) {
      for (let x = 12; x < W - 12; x += 3) {
        const sx = Math.round((x - W / 2 - dx) / scale + W / 2);
        const sy = Math.round((y - H / 2 - dy) / scale + H / 2);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        for (let c = 0; c < 3; c++) sum += Math.abs(a[(sy * W + sx) * 3 + c] - b[(y * W + x) * 3 + c]);
        n += 3;
      }
    }
    return sum / n;
  };
  const still = error(1, 0, 0);
  let best = { error: still, scale: 1, dx: 0, dy: 0 };
  for (const scale of [0.92, 0.95, 0.97, 1, 1.03, 1.05, 1.08]) {
    for (let dx = -4; dx <= 4; dx += 2) {
      for (let dy = -4; dy <= 4; dy += 2) {
        const e = error(scale, dx, dy);
        if (e < best.error) best = { error: e, scale, dx, dy };
      }
    }
  }
  if (best.error > still * 0.85) return "none";
  if (best.scale > 1) return "zoom-in";
  if (best.scale < 1) return "zoom-out";
  if (Math.abs(best.dx) >= Math.abs(best.dy)) return best.dx < 0 ? "pan-left" : "pan-right";
  return best.dy < 0 ? "pan-up" : "pan-down";
};

const round = (n) => Math.round(n * 1000) / 1000;
const segments = cuts.map((start, i) => {
  const end = cuts[i + 1] ?? frames.length;
  const middle = frames[Math.floor((start + end - 1) / 2)];
  const inside = diffs.slice(start + 1, end);
  return {
    number: i + 1,
    start: round(start / fps),
    seconds: round((end - start) / fps),
    bw: colourfulness(middle) < 6,
    bars: barRows(middle) > 8,
    flash: frames.slice(start, Math.min(end, start + 4)).some((f) => luma(f) > 215),
    motion: end - start >= 5 ? motionOf(frames[start + 1], frames[end - 1]) : "none",
    // Sustained change with no hard cut is usually a dissolve or a moving shot: look at it.
    busy: inside.length > 6 && median(inside) > 6,
  };
});

// Tempo of the soundtrack, and how many cuts land on its beat.
let beat = null;
if (info.audio) {
  const rate = 22050;
  const hop = 512;
  const pcm = run(["-i", video, "-vn", "-ac", "1", "-ar", String(rate), "-f", "s16le", "-"]).stdout;
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1);
  const energy = [];
  for (let at = 0; at + hop <= samples.length; at += hop) {
    let sum = 0;
    for (let i = at; i < at + hop; i++) sum += samples[i] * samples[i];
    energy.push(Math.log(1 + sum / hop));
  }
  const onset = energy.map((e, i) => (i ? Math.max(0, e - energy[i - 1]) : 0));
  const perSecond = rate / hop;
  let best = { score: 0, bpm: 0 };
  for (let bpm = 75; bpm <= 165; bpm += 0.5) {
    const lag = (60 / bpm) * perSecond;
    let score = 0;
    for (let i = Math.ceil(lag); i < onset.length; i++) {
      const j = i - lag;
      const low = Math.floor(j);
      score += onset[i] * (onset[low] + (onset[low + 1] - onset[low]) * (j - low));
    }
    if (score > best.score) best = { score, bpm };
  }
  if (best.bpm) beat = { bpm: best.bpm, secondsPerBeat: round(60 / best.bpm) };
}

const sheets = [];
for (let at = 0; at < segments.length; at += 20) {
  const name = `shots_${sheets.length + 1}.jpg`;
  const items = segments.slice(at, at + 20).map((s) => [video, s.start + s.seconds / 2]);
  sheet(items, path.join(folder, name));
  sheets.push({ file: name, shots: `${at + 1} to ${at + items.length}`, order: "left to right, top to bottom, 5 per row" });
}
const openingSeconds = Math.min(3, info.seconds);
const opening = Array.from({ length: Math.max(1, Math.floor(openingSeconds * 5)) }, (_, i) => [video, i / 5]);
sheet(opening, path.join(folder, "opening.jpg"));

const source = existsSync(path.join(folder, "source.txt")) ? readFileSync(path.join(folder, "source.txt"), "utf8").split("\n")[0] : "local file";
const analysis = { source, ...info, shots: segments.length, beat, sheets, openingSheet: "opening.jpg, one picture every 0.2 s", segments };
writeFileSync(path.join(folder, "analysis.json"), JSON.stringify(analysis, null, 2));

const draft = {
  width: 1080,
  height: 1920,
  fps: 30,
  music: { file: "bgm/soft-piano.mp3", volume: 0.6, fadeOutSeconds: 1 },
  shutter: 0.8,
  segments: segments.map((s) => ({
    photo: `PHOTO_${s.number}.jpg`,
    seconds: s.seconds,
    layout: s.bars ? "bands" : "full",
    ...(s.motion !== "none" ? { motion: s.motion } : {}),
    ...(s.flash ? { transition: "flash" } : {}),
    ...(s.bw ? { bw: true } : {}),
  })),
  texts: [],
};
writeFileSync(path.join(folder, "draft.json"), JSON.stringify(draft, null, 2));

console.log(`${info.width}x${info.height}, ${info.seconds} s, ${segments.length} shots, ${beat ? `${beat.bpm} BPM` : "no beat found"}`);
console.log(`Look at ${folder}/opening.jpg and ${sheets.map((s) => s.file).join(", ")}, then start from draft.json.`);
