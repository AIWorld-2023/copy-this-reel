// node scripts/photos.mjs   Turns iPhone HEIC photos into JPG and makes a numbered overview.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import convert from "heic-convert";
import { fail, inRoot, probe, sheet } from "./lib.mjs";

const folder = inRoot("media", "photos");
for (const name of readdirSync(folder).filter((n) => /\.hei[cf]$/i.test(n))) {
  const out = path.join(folder, name.replace(/\.hei[cf]$/i, ".jpg"));
  if (existsSync(out)) continue;
  writeFileSync(out, Buffer.from(await convert({ buffer: readFileSync(path.join(folder, name)), format: "JPEG", quality: 0.92 })));
  console.log(`Converted ${name}`);
}

const photos = readdirSync(folder).filter((n) => /\.(jpe?g|png|webp)$/i.test(n)).sort();
if (!photos.length) fail("No photos yet. Put them in media/photos.");
mkdirSync(inRoot("out"), { recursive: true });
for (let at = 0; at < photos.length; at += 20) {
  const output = inRoot("out", `photos_${at / 20 + 1}.jpg`);
  sheet(photos.slice(at, at + 20).map((n) => path.join(folder, n)), output, { width: 300, height: 300 });
  console.log(`Overview: ${path.relative(inRoot(), output)} (5 per row)`);
}
photos.forEach((n, i) => {
  const { width, height } = probe(path.join(folder, n));
  console.log(`${i + 1}. ${n}  ${width}x${height}`);
});
