// Read the illustrated wall colors and window masks away from Walk's frame loop.
import { paintAtlas } from "./memorial-buildings-finish.mjs";

const pixels = paintAtlas(size => new OffscreenCanvas(size, size));
self.postMessage(pixels, [pixels.buffer]);
