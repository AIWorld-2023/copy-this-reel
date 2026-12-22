// node scripts/listen.mjs reels/<id>   Writes down what is said in the reel (runs on this computer).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { downloadWhisperModel, installWhisperCpp, transcribe } from "@remotion/install-whisper-cpp";
import { fail, inRoot, run } from "./lib.mjs";

const folder = process.argv[2];
const video = folder && ["reel.mp4", "reel.mov", "reel.webm"].map((n) => path.join(folder, n)).find(existsSync);
if (!video) fail("Usage: node scripts/listen.mjs reels/<id>");

const to = inRoot("tools", "whisper.cpp");
const model = "base";
const version = "1.5.5";
mkdirSync(inRoot("tools"), { recursive: true });
await installWhisperCpp({ to, version });
await downloadWhisperModel({ model, folder: to });
const wav = path.resolve(folder, "audio.wav");
run(["-i", video, "-vn", "-ac", "1", "-ar", "16000", "-y", wav]);
const result = await transcribe({ inputPath: wav, whisperPath: to, whisperCppVersion: version, model, modelFolder: to, tokenLevelTimestamps: false, language: "auto", printOutput: false });
const lines = result.transcription.map((t) => `${(t.offsets.from / 1000).toFixed(2)}  ${t.text.trim()}`);
// Sound descriptions such as [Music] are not speech.
const speech = result.transcription.map((t) => t.text).join("").replace(/\[[^\]]*\]|\([^)]*\)|♪/g, "").trim();
writeFileSync(path.join(folder, "words.txt"), speech ? lines.join("\n") : "");
console.log(speech ? lines.join("\n") : "No speech found (music or silence only).");
