import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import removeConsole from "vite-plugin-remove-console";
import path from "path";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === "production" ? [removeConsole()] : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    host: "::",
    port: 8080,
  },
  build: {
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,    // elimina todos los console.log, warn, error, etc.
        drop_debugger: true,
      },
    },
  },
}));
