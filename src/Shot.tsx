import type { CSSProperties } from "react";
import {
  AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import type { Segment } from "./plan";

const src = (name: string) => staticFile(`photos/${name}`);

const useMotion = (segment: Segment, duration: number): CSSProperties => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = segment.strength ?? 1;
  const t = interpolate(frame, [0, duration], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  const at = (scale: number, x = 0, y = 0) => ({ transform: `translate(${x}%, ${y}%) scale(${scale})` });
  switch (segment.motion ?? "none") {
    case "zoom-in": return at(1 + 0.1 * k * t);
    case "zoom-out": return at(1 + 0.1 * k * (1 - t));
    case "pan-left": return at(1 + 0.12 * k, (3 - 6 * t) * k);
    case "pan-right": return at(1 + 0.12 * k, (6 * t - 3) * k);
    case "pan-up": return at(1 + 0.12 * k, 0, (3 - 6 * t) * k);
    case "pan-down": return at(1 + 0.12 * k, 0, (6 * t - 3) * k);
    case "bounce": {
      const s = spring({ frame, fps, config: { damping: 7, stiffness: 160, mass: 0.6 } });
      return { transform: `translateY(${(1 - s) * 7 * k}%) scale(${0.86 + 0.14 * s})` };
    }
    case "shake": {
      const fade = Math.max(0, 1 - frame / 10);
      return at(1.06, (random(`x${frame}`) - 0.5) * 3 * fade * k, (random(`y${frame}`) - 0.5) * 3 * fade * k);
    }
    default: return at(1);
  }
};

const cover = (focus: Segment["focus"]): CSSProperties => ({
  width: "100%",
  height: "100%",
  objectFit: "cover",
  objectPosition: `${(focus?.[0] ?? 0.5) * 100}% ${(focus?.[1] ?? 0.4) * 100}%`,
});

const Backdrop = ({ name, dim = 0.45 }: { name: string; dim?: number }) => (
  <AbsoluteFill>
    <Img src={src(name)} style={{ ...cover(undefined), filter: `blur(40px) brightness(${dim})`, transform: "scale(1.2)" }} />
  </AbsoluteFill>
);

const centered: CSSProperties = { justifyContent: "center", alignItems: "center" };

const Print = ({ name, polaroid, tilt, style }: { name: string; polaroid: boolean; tilt: number; style: CSSProperties }) => {
  const { width, height } = useVideoConfig();
  const edge = width * (polaroid ? 0.03 : 0.018);
  return (
    <AbsoluteFill style={centered}>
      <div style={style}>
        <div
          style={{
            background: "#fff",
            padding: edge,
            paddingBottom: polaroid ? edge * 4 : edge,
            boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
            transform: `rotate(${tilt}deg)`,
          }}
        >
          <Img src={src(name)} style={{ display: "block", maxWidth: width * 0.8, maxHeight: height * 0.6 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A drawn camera back, held upright, with the photo on its screen. */
const Camera = ({ name, focus }: { name: string; focus: Segment["focus"] }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const u = (width * 0.86) / 100;
  const sway = `translate(${Math.sin(frame / 7) * 6}px, ${Math.cos(frame / 9) * 8}px) rotate(${-1.5 + Math.sin(frame / 13)}deg)`;
  const metal = "linear-gradient(150deg,#5b5c63 0%,#34353a 30%,#1c1c1f 75%,#2b2c30 100%)";
  const box = (style: CSSProperties) => <div style={{ position: "absolute", ...style }} />;
  const button = (x: number, y: number, d: number, label?: string) => (
    <div style={{ position: "absolute", left: x * u, top: y * u, textAlign: "center" }}>
      <div style={{ width: d * u, height: d * u, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%,#4a4b52,#0e0e10 70%)", border: `${0.35 * u}px solid #77787f` }} />
      {label ? <div style={{ fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 2.2 * u, color: "#c9cad1", marginTop: 0.8 * u }}>{label}</div> : null}
    </div>
  );
  const reading = { fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 2.8 * u, color: "#fff", textShadow: "0 1px 3px #000" } as const;
  return (
    <AbsoluteFill style={centered}>
      <div style={{ position: "relative", width: 100 * u, height: 138 * u, transform: sway }}>
        {box({ left: 5 * u, top: -6 * u, width: 38 * u, height: 10 * u, borderRadius: `${3 * u}px ${3 * u}px 0 0`, background: metal })}
        {box({ inset: 0, borderRadius: 8 * u, background: metal, border: `${0.6 * u}px solid #6d6e76`, boxShadow: "0 40px 90px rgba(0,0,0,0.65)" })}
        {box({ right: -3 * u, top: 22 * u, width: 8 * u, height: 96 * u, borderRadius: 4 * u, background: "repeating-linear-gradient(0deg,#141416 0 6px,#232326 6px 12px)" })}
        <div style={{ position: "absolute", left: 18 * u, top: 20 * u, width: 72 * u, height: 108 * u, borderRadius: 2 * u, background: "#050506", padding: 1.6 * u, boxShadow: "0 0 0 2px #85868e" }}>
          <div style={{ position: "relative", width: "100%", height: "100%" }}>
            <Img src={src(name)} style={cover(focus)} />
            <div style={{ position: "absolute", left: 2 * u, right: 2 * u, top: 1.5 * u, display: "flex", justifyContent: "space-between", ...reading }}>
              <span>M</span><span>[ 248 ]</span><span>RAW</span>
            </div>
            <div style={{ position: "absolute", left: 2 * u, right: 2 * u, bottom: 1.5 * u, display: "flex", justifyContent: "space-between", ...reading }}>
              <span>1/320</span><span>F2.8</span><span>ISO 125</span>
            </div>
          </div>
        </div>
        {box({ left: -10 * u, top: 50 * u, width: 26 * u, height: 34 * u, borderRadius: 7 * u, background: metal, border: `${0.6 * u}px solid #65666e`, boxShadow: "8px 10px 24px rgba(0,0,0,0.55)" })}
        {box({ left: -5 * u, top: 57 * u, width: 15 * u, height: 20 * u, borderRadius: 4 * u, background: "radial-gradient(ellipse at 35% 30%,#8a5a9c,#2a1830 45%,#08060a 75%)", border: `${1.2 * u}px solid #0c0c0e` })}
        {button(12, 6, 9, "MENU")}
        {button(27, 6, 9, "INFO")}
        {button(68, 4, 14)}
        {button(4, 26, 9, "AF-ON")}
        {button(4, 100, 8, "PLAY")}
        {button(4, 116, 8, "DEL")}
      </div>
    </AbsoluteFill>
  );
};

export const Shot = ({ segment, index, duration }: { segment: Segment; index: number; duration: number }) => {
  const motion = useMotion(segment, duration);
  const { height } = useVideoConfig();
  const layout = segment.layout ?? "full";
  const names = segment.photos ?? (segment.photo ? [segment.photo] : []);
  const name = names[0];
  if (!name) return null;
  const bw: CSSProperties = segment.bw ? { filter: "grayscale(1) contrast(1.05)" } : {};

  if (layout === "split") {
    return (
      <AbsoluteFill style={{ gap: 8, ...bw }}>
        {names.map((n, i) => (
          <div key={i} style={{ flex: 1, overflow: "hidden" }}>
            <div style={{ width: "100%", height: "100%", ...motion }}>
              <Img src={src(n)} style={cover(segment.focus)} />
            </div>
          </div>
        ))}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={bw}>
      {layout === "full" && (
        <AbsoluteFill style={motion}>
          <Img src={src(name)} style={cover(segment.focus)} />
        </AbsoluteFill>
      )}
      {layout === "fit" && (
        <>
          <Backdrop name={name} />
          <AbsoluteFill style={motion}>
            <Img src={src(name)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </AbsoluteFill>
        </>
      )}
      {(layout === "framed" || layout === "polaroid") && (
        <>
          <Backdrop name={name} />
          <Print name={name} polaroid={layout === "polaroid"} tilt={(random(`tilt${index}`) - 0.5) * 7} style={motion} />
        </>
      )}
      {layout === "bands" && (
        <AbsoluteFill style={{ justifyContent: "center" }}>
          <div style={{ height: height * 0.62, overflow: "hidden" }}>
            <div style={{ width: "100%", height: "100%", ...motion }}>
              <Img src={src(name)} style={cover(segment.focus)} />
            </div>
          </div>
        </AbsoluteFill>
      )}
      {layout === "camera" && (
        <>
          <Backdrop name={name} dim={0.6} />
          <AbsoluteFill style={motion}>
            <Camera name={name} focus={segment.focus} />
          </AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
};
