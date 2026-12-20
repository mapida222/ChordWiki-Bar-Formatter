import { defineConfig } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chordTubeLocalApi } from "./scripts/chordtube-backend.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  // 保存データはoriginごとに分かれるため、ローカルは 127.0.0.1:5173 に固定する（使用中なら停止）。
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  plugins: [chordTubeLocalApi()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        old: resolve(__dirname, "old.html"),
        preview: resolve(__dirname, "chordwiki-preview.html"),
        committedPreview: resolve(__dirname, "committed-preview.html"),
        privacy: resolve(__dirname, "privacy.html"),
        musicxmlConverter: resolve(__dirname, "musicxml-converter.html")
      }
    }
  }
});
