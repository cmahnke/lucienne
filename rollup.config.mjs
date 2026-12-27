import typescript from "@rollup/plugin-typescript";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import alias from "@rollup/plugin-alias";
import json from "@rollup/plugin-json";
import postcss from "postcss";
import url from "postcss-url";
import path from "path";
import fs from "fs";
import copy from "rollup-plugin-copy";
import { NodePackageImporter, compileString } from "sass";
import replace from "@rollup/plugin-replace";

// External configs
import typescriptOptions from "./tsconfig.json" with { type: "json" };
import packageJson from "./package.json" with { type: "json" };

const artifactName = packageJson.name.split("/").pop();
const artifactversion = packageJson.version;

const fontPath = "src/assets/fonts";
const fontURLPath = "/fonts/";
if (!fs.existsSync(fontPath)) {
  fs.mkdirSync(fontPath);
}

const aliasConfig = {
  entries: [
    {
      find: "@",
      replacement: path.resolve("src/assets")
    }
  ]
};

// Compiles .scss with the modern Sass API (rollup-plugin-postcss relies on the
// legacy API removed in Dart Sass 2), then runs PostCSS, and emits the CSS as an
// extracted asset (+ sourcemap). Pure .scss entries become the CSS asset directly;
// .scss imported from JS becomes cssFileName next to the JS bundle.
function scssPostcss({ cssFileName, loadPaths = [], postcssPlugins = [] }) {
  const extracted = new Map();
  return {
    name: "scss-postcss",
    async transform(code, id) {
      if (!id.endsWith(".scss")) {
        return null;
      }
      const compiled = compileString(code, {
        url: new URL(`file://${id}`),
        importers: [new NodePackageImporter()],
        loadPaths,
        sourceMap: true
      });
      const result = await postcss(postcssPlugins).process(compiled.css, {
        from: id,
        to: cssFileName,
        map: { prev: compiled.sourceMap, annotation: true }
      });
      extracted.set(id, { css: result.css, map: result.map?.toString() });
      return { code: "", map: { mappings: "" } };
    },
    generateBundle(_options, bundle) {
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (asset.type === "chunk" && asset.facadeModuleId && extracted.has(asset.facadeModuleId)) {
          const { css, map } = extracted.get(asset.facadeModuleId);
          delete bundle[fileName];
          this.emitFile({ type: "asset", fileName, source: css });
          if (map) {
            this.emitFile({ type: "asset", fileName: `${fileName}.map`, source: map });
          }
          extracted.delete(asset.facadeModuleId);
        }
      }
      for (const { css, map } of extracted.values()) {
        this.emitFile({ type: "asset", fileName: cssFileName, source: css });
        if (map) {
          this.emitFile({ type: "asset", fileName: `${cssFileName}.map`, source: map });
        }
      }
    }
  };
}

const config = [
  {
    input: "src/assets/scss/base.scss",
    output: [
      {
        file: `dist/${artifactName}-vorsatzpapier.css`,
        format: "es"
      }
    ],
    plugins: [
      replace({
        preventAssignment: true,
        values: {
          defaults: "vorsatzpapier"
        }
      }),
      scssPostcss({
        cssFileName: `${artifactName}-vorsatzpapier.css`,
        loadPaths: [path.resolve("node_modules")],
        postcssPlugins: [
          url([
            {
              url: "inline",
              maxSize: 100,
              fallback: "copy",
              basePath: path.resolve("src/assets/scss"),
              assetsPath: path.resolve("src/assets/images")
            }
          ]),
          url([
            {
              url: (asset) => {
                if (asset.pathname === null || (asset.url !== undefined && asset.url.startsWith("data:"))) {
                  return;
                }
                if (asset.pathname !== null && asset.pathname.startsWith("@fontsource")) {
                  const src = path.resolve(path.join("node_modules", asset.pathname));
                  const fontFile = path.basename(asset.pathname);
                  const dest = path.join(fontPath, fontFile);
                  if (!fs.existsSync(dest)) {
                    fs.cpSync(src, dest);
                  }
                  const urlPath = path.join(fontURLPath, fontFile);
                  return urlPath;
                }
              },
              multi: true
            }
          ])
        ]
      }),
      nodeResolve({
        extensions: [".css"]
      })
    ]
  },
  {
    input: "src/assets/scss/base.scss",
    output: [
      {
        file: `dist/${artifactName}-christianmahnke.css`,
        format: "es"
      }
    ],
    plugins: [
      replace({
        preventAssignment: true,
        values: {
          defaults: "christianmahnke"
        }
      }),
      alias(aliasConfig),
      scssPostcss({
        cssFileName: `${artifactName}-christianmahnke.css`,
        postcssPlugins: [
          url([
            {
              url: "inline",
              maxSize: 100,
              fallback: "copy",
              basePath: path.resolve("src/assets/scss"),
              assetsPath: path.resolve("src/assets/images")
            }
          ]),
          url([
            {
              url: (asset) => {
                if (asset.pathname === null || (asset.url !== undefined && asset.url.startsWith("data:"))) {
                  return;
                }
                if (asset.pathname !== null && asset.pathname.startsWith("@fontsource")) {
                  const src = path.resolve(path.join("node_modules", asset.pathname));
                  const fontFile = path.basename(asset.pathname);
                  const dest = path.join(fontPath, fontFile);
                  if (!fs.existsSync(dest)) {
                    fs.cpSync(src, dest);
                  }
                  const urlPath = path.join(fontURLPath, fontFile);
                  return urlPath;
                }
              },
              multi: true
            }
          ])
        ]
      })
    ]
  },
  {
    input: "src/CuttingTable.ts",
    output: [
      {
        file: `dist/${artifactName}.js`,
        format: "es",
        sourcemap: true,
        assetFileNames: "[name][extname]"
      }
    ],
    external: [
      "openseadragon",
      "openseadragon-fabric-overlay",
      "fabric",
      "@allmaps/iiif-parser",
      "i18next",
      "i18next-browser-languagedetector"
    ],
    plugins: [
      alias(aliasConfig),
      json({ preferConst: true }),
      scssPostcss({
        cssFileName: `${artifactName}.css`,
        postcssPlugins: [
          url([
            {
              url: "inline",
              maxSize: 100,
              fallback: "copy",
              basePath: path.resolve("src/assets/scss"),
              assetsPath: path.resolve("src/assets/images")
            }
          ]),
          url([
            {
              url: (asset) => {
                if (asset.pathname === null || (asset.url !== undefined && asset.url.startsWith("data:"))) {
                  return;
                }
                if (asset.pathname !== null && asset.pathname.startsWith("@fontsource")) {
                  const src = path.resolve(path.join("node_modules", asset.pathname));
                  const fontFile = path.basename(asset.pathname);
                  const dest = path.join(fontPath, fontFile);
                  if (!fs.existsSync(dest)) {
                    fs.cpSync(src, dest);
                  }
                  const urlPath = path.join(fontURLPath, fontFile);
                  return urlPath;
                }
              },
              multi: true
            }
          ])
        ]
      }),
      typescript(typescriptOptions),
      commonjs(),
      copy({
        targets: [
          {
            src: `${fontPath}/*`,
            dest: path.join("build", fontURLPath)
          }
        ]
      }),

      nodeResolve()
    ]
  }
];

export default config;
