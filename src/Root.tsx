import { Composition } from "remotion";
import { Reel } from "./Reel";
import { fps, plan, totalFrames } from "./plan";

export const Root = () => (
  <Composition
    id="Reel"
    component={Reel}
    width={plan.width ?? 1080}
    height={plan.height ?? 1920}
    fps={fps}
    durationInFrames={totalFrames()}
  />
);
