// node scripts/check.mjs   Finds mistakes in reel.json before any video is made.
import { existsSync, readFileSync } from "node:fs";
import { fail, inRoot } from "./lib.mjs";

if (!existsSync(inRoot("reel.json"))) fail("There is no reel.json yet.");
const plan = JSON.parse(readFileSync(inRoot("reel.json"), "utf8"));
const problems = [];
const allowed = {
  layout: ["full", "fit", "framed", "polaroid", "bands", "split", "camera"],
  motion: ["none", "zoom-in", "zoom-out", "pan-left", "pan-right", "pan-up", "pan-down", "bounce", "shake"],
  transition: ["cut", "dissolve", "flash", "slide-left", "slide-up", "zoom"],
};
if (!plan.segments?.length) problems.push("segments is empty");
let total = 0;
(plan.segments ?? []).forEach((segment, i) => {
  const where = `shot ${i + 1}`;
  const photos = segment.photos ?? (segment.photo ? [segment.photo] : []);
  if (!photos.length) problems.push(`${where}: no photo`);
  for (const photo of photos) {
    if (!/\.(jpe?g|png|webp)$/i.test(photo)) problems.push(`${where}: ${photo} is not a JPG, PNG or WebP picture (run node scripts/photos.mjs for iPhone photos)`);
    else if (!existsSync(inRoot("media", "photos", photo))) problems.push(`${where}: media/photos/${photo} does not exist`);
  }
  if (!(segment.seconds > 0)) problems.push(`${where}: seconds must be more than 0`);
  for (const [key, values] of Object.entries(allowed)) {
    if (segment[key] !== undefined && !values.includes(segment[key])) problems.push(`${where}: unknown ${key} "${segment[key]}"`);
  }
  total += segment.seconds || 0;
});
(plan.texts ?? []).forEach((t, i) => {
  if (!t.text || !(t.end > t.start)) problems.push(`text ${i + 1}: needs text, start and a later end`);
});
const musicPath = plan.music && (plan.music.file.startsWith("bgm/") ? plan.music.file : `music/${plan.music.file}`);
if (musicPath && !existsSync(inRoot("media", musicPath))) problems.push(`media/${musicPath} does not exist`);
if (problems.length) fail(problems.join("\n"));
console.log(`reel.json is fine: ${plan.segments.length} shots, ${total.toFixed(1)} s`);
