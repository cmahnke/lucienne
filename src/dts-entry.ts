// Triple-slash references are intentional: dts-bundle-generator only follows
// imports from this entry, so the ambient declarations in @types must be
// referenced explicitly for the generated dist/index.d.ts.
/* eslint-disable @typescript-eslint/triple-slash-reference */
/// <reference path="./@types/openseadragon/index.d.ts" />
/// <reference path="./@types/assets.d.ts" />
/// <reference path="./@types/openseadragon-events.d.ts" />
/* eslint-enable @typescript-eslint/triple-slash-reference */
export * from "./CuttingTable";
