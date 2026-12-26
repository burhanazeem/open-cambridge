import { createStata } from "./campus/stata.mjs";
import { packStata } from "./campus/stata-transfer.mjs";

const { data, transfer } = packStata(createStata());
self.postMessage(data, transfer);
