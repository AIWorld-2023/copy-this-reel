import json from "../reel.json";

export type Layout = "full" | "fit" | "framed" | "polaroid" | "bands" | "split" | "camera";
export type Motion =
  | "none" | "zoom-in" | "zoom-out" | "pan-left" | "pan-right"
  | "pan-up" | "pan-down" | "bounce" | "shake";
export type Transition = "cut" | "dissolve" | "flash" | "slide-left" | "slide-up" | "zoom";

export type Segment = {
  photo?: string;
  photos?: string[];
  seconds: number;
  layout?: Layout;
  motion?: Motion;
  strength?: number;
  transition?: Transition;
  transitionSeconds?: number;
  bw?: boolean;
  /** false: no shutter click on this shot */
  shutter?: boolean;
  focus?: [number, number];
};

export type Text = {
  text: string;
  start: number;
  end: number;
  position?: "top" | "center" | "bottom" | number;
  size?: number;
  font?: "clean" | "elegant" | "script" | "tall";
  color?: string;
  weight?: number;
  uppercase?: boolean;
  animation?: "none" | "fade" | "pop" | "rise";
};

export type Plan = {
  width?: number;
  height?: number;
  fps?: number;
  background?: string;
  look?: {
    brightness?: number;
    contrast?: number;
    saturation?: number;
    warmth?: number;
    grain?: number;
    vignette?: number;
  };
  music?: { file: string; startSeconds?: number; volume?: number; fadeOutSeconds?: number } | null;
  /** Camera shutter click on every photo change: a volume from 0 to 1, or false. */
  shutter?: number | false;
  segments: Segment[];
  texts?: Text[];
};

export const plan = json as unknown as Plan;
export const fps = plan.fps ?? 30;

/** Cut points are rounded from the running total, so rounding never adds up. */
export const timeline = () => {
  let seconds = 0;
  return plan.segments.map((segment) => {
    const from = Math.round(seconds * fps);
    seconds += segment.seconds;
    return { segment, from, duration: Math.max(1, Math.round(seconds * fps) - from) };
  });
};

export const totalFrames = () => {
  const last = timeline().at(-1);
  return last ? last.from + last.duration : 1;
};
