// node scripts/preview.mjs [reels/<id>]   One picture per shot. With a reel folder, shows original above yours.
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { inRoot, sheet } from "./lib.mjs";

const reel = process.argv[2];
const video = reel && ["reel.mp4", "reel.mov", "reel.webm"].map((n) => path.resolve(reel, n)).find(existsSync);
const plan = JSON.parse(readFileSync(inRoot("reel.json"), "utf8"));
const folder = inRoot("out", "preview");
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

const serveUrl = await bundle({ entryPoint: inRoot("src", "index.ts"), publicDir: inRoot("media") });
const composition = await selectComposition({ serveUrl, id: "Reel" });
let seconds = 0;
const shots = [];
for (const [i, segment] of plan.segments.entries()) {
  const middle = seconds + segment.seconds / 2;
  seconds += segment.seconds;
  const output = path.join(folder, `${String(i + 1).padStart(3, "0")}.jpg`);
  const frame = Math.min(composition.durationInFrames - 1, Math.round(middle * composition.fps));
  await renderStill({ composition, serveUrl, frame, output, imageFormat: "jpeg", scale: 0.25 });
  shots.push({ output, middle });
}
for (let at = 0; at < shots.length; at += 10) {
  const part = shots.slice(at, at + 10);
  const items = part.map((s) => s.output);
  const top = video ? part.map((s) => [video, s.middle]) : [];
  while (video && part.length < 10 && items.length < 10) {
    items.push(items.at(-1));
    top.push(top.at(-1));
  }
  const output = inRoot("out", `preview_${at / 10 + 1}.jpg`);
  sheet([...top, ...items], output, { columns: video ? 10 : 5 });
  console.log(`${path.relative(inRoot(), output)}: shots ${at + 1} to ${at + part.length}${video ? " (top row original, bottom row yours)" : ""}`);
}
