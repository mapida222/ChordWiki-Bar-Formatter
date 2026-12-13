import { defineConfig } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chordTubeLocalApi } from "./scripts/chordtube-backend.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  plugins: [chordTubeLocalApi()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        preview: resolve(__dirname, "chordwiki-preview.html"),
        committedPreview: resolve(__dirname, "committed-preview.html"),
        privacy: resolve(__dirname, "privacy.html"),
        musicxmlConverter: resolve(__dirname, "musicxml-converter.html")
      }
    }
  }
});
