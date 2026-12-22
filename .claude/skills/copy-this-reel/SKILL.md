---
name: copy-this-reel
description: Use when the person sends a reel or short video link (or a video file) and wants the same editing style with their own photos, or wants to change a reel already made with this kit.
---

# Copy this reel

## 1. Get it
`node scripts/get-reel.mjs "<link or file path>"`
If the site blocks it, ask them to screen record the reel on their phone, send the file to
this computer, and give you its location.

## 2. Study it
`node scripts/analyze-reel.mjs reels/<id>`
Then open and really look at `reels/<id>/opening.jpg` and every `shots_*.jpg`, and read
`analysis.json`. The numbers are a first guess; the pictures are the truth. Check:
- **Opening**: is there a special first shot (a camera screen, a phone, a title card, a split)?
- **Layout** of each shot: full screen, whole photo with blurred sides, a white frame,
  black bands, two or three stacked photos.
- **Movement**: still, slow zoom, pan, bounce, shake.
- **Changes**: hard cut, fade, flash, slide.
- **Colour**: black and white or colour, warm or cool, grain, dark corners.
- **Words on screen**: what, when, where, what kind of lettering.
- **Rhythm**: shot lengths, and whether they follow the beat.
If someone speaks in it, run `node scripts/listen.mjs reels/<id>`.

Tell them the style in 5 short lines and how many photos it needs.

## 3. Ask them for their photos (always, before building anything)
Never fill the reel yourself. No stock, downloaded or AI-made pictures, unless they say
clearly that they only want a test run.

Ask in these words, changing the number:

> Now I need your own photos.
> 1. Drag about NUMBER of your best photos into the folder I just showed you.
> 2. Take one more with your phone: **your hand holding your camera**, with one of your
>    photos showing on the camera's screen. Hold the phone upright. The reel starts with it.
> 3. Use only photos you are allowed to post.

If the reel opens on something else real (a phone screen, an album, a print in a hand), ask
for that shot instead, described the same way. Wait for their photos. If they cannot take
the opening shot, use `layout: camera` and say it will look less real.

Then run `node scripts/photos.mjs` and look at the `out/photos_*.jpg` overview.
- Ask which one is the opening shot if you cannot tell.
- Match each shot to a photo that plays the same role (close-up, wide, detail, couple).
- Use the strongest photo first and another strong one last.
- If there are fewer photos than shots, say so and offer: add more, repeat a few, or
  make each shot longer.

## 4. Build
Copy `reels/<id>/draft.json` to `reel.json` in the kit folder and fill it in.

```json
{
  "width": 1080, "height": 1920, "fps": 30, "background": "#000",
  "look": { "contrast": 1.05, "saturation": 1, "warmth": 0.1, "grain": 0.1, "vignette": 0.3 },
  "music": { "file": "bgm/soft-piano.mp3", "volume": 0.6, "fadeOutSeconds": 1 },
  "shutter": 0.8,
  "segments": [
    { "photo": "a.jpg", "seconds": 1.0, "layout": "full", "motion": "zoom-in" },
    { "photo": "b.jpg", "seconds": 0.5, "layout": "full", "focus": [0.5, 0.3], "bw": true },
    { "photos": ["c.jpg", "d.jpg"], "seconds": 0.8, "layout": "split", "transition": "dissolve" }
  ],
  "texts": [{ "text": "Sam + Riley", "start": 0, "end": 1, "position": "bottom", "font": "script", "size": 96, "animation": "fade" }]
}
```

- `layout`: full, fit, framed, polaroid, bands, split, camera (a drawn stand-in, only when
  they have no real opening shot)
- `motion`: none, zoom-in, zoom-out, pan-left, pan-right, pan-up, pan-down, bounce, shake
- `strength`: how strong the movement is (1 is normal)
- `transition` (how the shot arrives): cut, dissolve, flash, slide-left, slide-up, zoom
- `focus`: the point to keep when cropping, from 0 to 1 across and down. Set it whenever a
  face would be cut off.
- `font`: clean, elegant, script, tall

If the reel does something this list cannot, write it in `src/` yourself. Do not settle
for a weaker version without telling them.

## 5. Check, preview, show
`node scripts/check.mjs`
`node scripts/preview.mjs reels/<id>`
Look at every `out/preview_*.jpg`: original on top, yours below. Fix cut-off faces, wrong
layouts and words that cover faces, then preview again. Show them the preview and ask what
to change. `npm run studio` opens a player if they want to watch it move first.

## 6. Make the video
`npm run render` writes `out/my-reel.mp4`. Tell them where it is.

## Camera clicks
`"shutter": 0.8` plays a shutter click on every photo change, which suits photo reels. Set
`false` if the reel has none or they do not want it, or `"shutter": false` on single shots.
The click lives in `media/sfx` and is free to use.

## Music
The reel's song belongs to someone else, so never copy it. The kit has two tracks that are
free for any use, including business, with no credit needed (CC0):

- `bgm/soft-piano.mp3`: gentle and even. The default.
- `bgm/love-song.mp3`: fuller. Set `"startSeconds": 28` to skip its quiet opening.

Tell them which one you used and that they can swap it. If they would rather use the sound
from Instagram or TikTok, set `"music": null` and tell them to add it in the app: the cuts
were timed to the original. If they have their own music they are allowed to use, they put
it in `media/music` and you set `"music": { "file": "song.mp3" }`.

## Say honestly
It is a close copy of the style, not a pixel copy. Name anything you could not match.
