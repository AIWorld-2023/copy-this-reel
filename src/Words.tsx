import { loadFont as bebas } from "@remotion/google-fonts/BebasNeue";
import { loadFont as dancing } from "@remotion/google-fonts/DancingScript";
import { loadFont as montserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as playfair } from "@remotion/google-fonts/PlayfairDisplay";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Text } from "./plan";

const subsets = ["latin" as const, "latin-ext" as const];
const fonts = {
  clean: montserrat("normal", { weights: ["500", "800"], subsets }).fontFamily,
  elegant: playfair("normal", { weights: ["500", "800"], subsets }).fontFamily,
  script: dancing("normal", { weights: ["500", "700"], subsets }).fontFamily,
  tall: bebas("normal", { weights: ["400"], subsets }).fontFamily,
};

export const Words = ({ text }: { text: Text }) => {
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const animation = text.animation ?? "fade";
  const enter = animation === "none" ? 1 : interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const pop = animation === "pop" ? 0.7 + 0.3 * spring({ frame, fps, config: { damping: 9 } }) : 1;
  const rise = animation === "rise" ? (1 - enter) * 60 : 0;
  const position = text.position ?? "center";
  // Named positions stay clear of the buttons Instagram draws over a reel.
  const y = typeof position === "number" ? position : { top: 0.18, center: 0.5, bottom: 0.72 }[position];
  return (
    <div
      style={{
        position: "absolute",
        left: width * 0.08,
        width: width * 0.84,
        top: height * y,
        transform: `translateY(calc(-50% + ${rise}px)) scale(${pop})`,
        textAlign: "center",
        whiteSpace: "pre-line",
        lineHeight: 1.15,
        opacity: enter,
        fontFamily: fonts[text.font ?? "clean"],
        fontSize: text.size ?? 72,
        fontWeight: text.weight ?? (text.font === "tall" ? 400 : 800),
        color: text.color ?? "#fff",
        textTransform: text.uppercase ? "uppercase" : "none",
        textShadow: "0 4px 24px rgba(0,0,0,0.75)",
      }}
    >
      {text.text}
    </div>
  );
};
