import { Config } from "@remotion/cli/config";

// Only the media folder (your photos and music) is visible to the video.
Config.setPublicDir("media");
Config.setOverwriteOutput(true);
