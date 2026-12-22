import type { ReactNode } from "react";
import { AbsoluteFill, Audio, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { plan, Segment, timeline } from "./plan";
import { Shot } from "./Shot";
import { Words } from "./Words";

const overlapFrames = (segment: Segment | undefined, fps: number) => {
  const kind = segment?.transition ?? "cut";
  if (kind === "cut" || kind === "flash") return 0;
  return Math.max(1, Math.round((segment?.transitionSeconds ?? 0.25) * fps));
};

/** Black-and-white shots stay neutral: the warm tint is only for colour shots. */
const grade = (segment: Segment) => {
  const look = plan.look ?? {};
  return `brightness(${look.brightness ?? 1}) contrast(${look.contrast ?? 1}) saturate(${look.saturation ?? 1}) sepia(${segment.bw ? 0 : (look.warmth ?? 0)})`;
};

const Enter = ({ segment, children }: { segment: Segment; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frames = overlapFrames(segment, fps);
  const t = frames ? interpolate(frame, [0, frames], [0, 1], { extrapolateRight: "clamp" }) : 1;
  const kind = segment.transition ?? "cut";
  const style =
    kind === "dissolve" ? { opacity: t }
    : kind === "slide-left" ? { transform: `translateX(${(1 - t) * 100}%)` }
    : kind === "slide-up" ? { transform: `translateY(${(1 - t) * 100}%)` }
    : kind === "zoom" ? { opacity: t, transform: `scale(${1.25 - 0.25 * t})` }
    : {};
  return (
    <AbsoluteFill style={{ background: plan.background ?? "#000", filter: grade(segment), ...style }}>
      {children}
      {kind === "flash" && <AbsoluteFill style={{ background: "#fff", opacity: interpolate(frame, [0, 5], [0.9, 0], { extrapolateRight: "clamp" }) }} />}
    </AbsoluteFill>
  );
};

const noise = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2'/><feColorMatrix type='saturate' values='0'/></filter><rect width='256' height='256' filter='url(#n)'/></svg>",
)}")`;

export const Reel = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const shots = timeline();
  const look = plan.look ?? {};
  const music = plan.music;
  const fade = Math.round((music?.fadeOutSeconds ?? 0.6) * fps);

  return (
    <AbsoluteFill style={{ background: plan.background ?? "#000" }}>
      {shots.map(({ segment, from, duration }, i) => (
        <Sequence key={i} from={from} durationInFrames={duration + overlapFrames(shots[i + 1]?.segment, fps)}>
          <Enter segment={segment}>
            <Shot segment={segment} index={i} duration={duration} />
          </Enter>
        </Sequence>
      ))}
      {look.vignette ? (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${look.vignette}) 100%)` }} />
      ) : null}
      {look.grain ? (
        <AbsoluteFill
          style={{
            backgroundImage: noise,
            backgroundPosition: `${Math.floor(random(`gx${frame}`) * 256)}px ${Math.floor(random(`gy${frame}`) * 256)}px`,
            opacity: look.grain,
            mixBlendMode: "overlay",
          }}
        />
      ) : null}
      {(plan.texts ?? []).map((text, i) => {
        const from = Math.round(text.start * fps);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, Math.round(text.end * fps) - from)}>
            <Words text={text} />
          </Sequence>
        );
      })}
      {plan.shutter
        ? shots.map(({ segment, from }, i) =>
            segment.shutter === false ? null : (
              <Sequence key={`click${i}`} from={from}>
                <Audio src={staticFile("sfx/shutter.wav")} volume={plan.shutter || 0} />
              </Sequence>
            ),
          )
        : null}
      {music ? (
        <Audio
          src={staticFile(music.file.startsWith("bgm/") ? music.file : `music/${music.file}`)}
          trimBefore={Math.round((music.startSeconds ?? 0) * fps)}
          volume={(f) =>
            (music.volume ?? 1) *
            interpolate(f, [durationInFrames - fade, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
          }
        />
      ) : null}
    </AbsoluteFill>
  );
};
