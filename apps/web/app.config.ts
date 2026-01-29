import { defineConfig } from "@tanstack/start/config";
import viteTsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  vite: {
    plugins: [viteTsConfigPaths()],
    ssr: {
      noExternal: ["@convex-dev/better-auth"],
    },
  },
  server: {
    preset: "node-server",
  },
});
