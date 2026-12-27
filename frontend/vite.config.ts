import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { kitManualChunks } from "@eifi1/ui-kit/vite";
import path from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { EXHIBITS, EXHIBITS_PATH } from "./src/features/experiments/exhibits";
import { exhibitPages, notFoundPage, shellPages, sitePages } from "./link-pages";
import { SITE_ROUTES } from "./site-routes";
import { catalogue } from "./whole-catalogue";

/** The dev server's port and the API's: off the sibling apps' (Keksdose's
 *  5174/8000, Kurvenschmiede's 5175/8001), so all of them can run at once. */
const DEV_SERVER_PORT = 5176;
const API_TARGET = "http://localhost:8002";

/** The version the footer shows, from the one file the release bumps first. */
const APP_VERSION = (JSON.parse(readFileSync(path.resolve(__dirname, "package.json"), "utf8")) as { version: string })
  .version;

/** One page per address (`link-pages.ts`), written beside the built
 *  index.html once the bundle is on disk: the page each one copies must name
 *  the bundle's hashed files. The overview's is index.html itself, rewritten
 *  last, and 404.html is the shell as built. */
function linkPagesPlugin(): Plugin {
  let outDir = "";
  return {
    name: "staunlabor:link-pages",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = readFileSync(path.join(outDir, "index.html"), "utf8");
      const de = catalogue("de-CH");
      const pages = [...exhibitPages(EXHIBITS, de, EXHIBITS_PATH), ...sitePages(EXHIBITS, de, SITE_ROUTES)];
      for (const page of [notFoundPage(index), ...shellPages(index, pages)]) {
        const file = path.join(outDir, page.file);
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, page.html);
      }
    },
  };
}

/** The part of the tests this run is, where CI's machines share them (`--shard=2/8`).
 *  A part holds no floor: they are the whole suite's, held where the parts are put
 *  together. And only the first counts the files no test loads: each part has most of
 *  the source unloaded, 90 s and 100 MB of zeros apiece. */
const SHARD = process.argv.find((argument) => argument.startsWith("--shard="))?.slice("--shard=".length);

const vendorChunk = kitManualChunks();

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
    // One copy of each, however a dependency pins them: a second React is an
    // "invalid hook call" with nothing naming the cause.
    dedupe: ["react", "react-dom", "zustand", "recharts", "sonner", "react-router"],
  },
  plugins: [react(), tailwindcss(), linkPagesPlugin()],
  build: {
    rolldownOptions: {
      output: {
        // Every module runs in the order its imports say, whichever chunk it stands in:
        // with the groups below and without this, the charts' chunk called a helper before
        // it was there, and the 145 pages with a chart broke in the built site alone.
        strictExecutionOrder: true,
        codeSplitting: {
          // A group takes what it names and nothing with it: its dependencies along, the
          // charts' chunk held helpers the shell needs too, and every page loaded recharts.
          includeDependenciesRecursively: false,
          groups: [
            // Vendor chunks by where a module lives, so a deploy that changes the
            // site's own code does not make every reader download React again;
            // recharts and KaTeX only with the pages that draw them. The kit's
            // table (0.67), which took this one's.
            { name: (id) => vendorChunk(id) ?? null, priority: 1 },
            // What every page starts with, in one file and not in a hundred: some page
            // shares each part of it, and the bundler gave each part a chunk of its own.
            { name: "site", tags: ["$initial"] },
          ],
        },
      },
    },
  },
  server: {
    port: DEV_SERVER_PORT,
    proxy: { "/api": { target: API_TARGET, changeOrigin: true } },
  },
  preview: {
    port: 4176,
    proxy: { "/api": { target: API_TARGET, changeOrigin: true } },
  },
  test: {
    globals: true,
    clearMocks: true,
    restoreMocks: true,
    // A whole exhibit page under v8 coverage on a two-core runner: generous,
    // because what a timeout is for is a test that never finishes.
    testTimeout: 30_000,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    sequence: { hooks: "list" },
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "html"],
      include: SHARD && !SHARD.startsWith("1/") ? undefined : ["src/**"],
      // preview-card.tsx is, like main.tsx, an entry that only mounts: the
      // dev-only page scripts/write-previews.mjs photographs.
      exclude: ["src/test/**", "src/**/*.test.*", "src/main.tsx", "src/preview-card.tsx", "src/vite-env.d.ts"],
      // A point under what the suite measured on 2026-11-13 (86.0 / 76.9 /
      // 78.2 / 87.3): the animations' branches are covered a tenth or two
      // differently from run to run, and a floor at the measure failed CI's
      // first run on that. Raised in the commit that earns it, never lowered
      // to pass.
      thresholds: SHARD ? undefined : { statements: 85, branches: 75.9, functions: 77, lines: 86.3 },
    },
  },
});
