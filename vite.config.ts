import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

function vendorChunk(id: string): string | undefined {
  if (!id.includes("node_modules")) return undefined;
  if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return "react-vendor";
  if (id.includes("@supabase") || id.includes("@tanstack/react-query")) return "data-vendor";
  if (id.includes("recharts") || id.includes("d3-") || id.includes("victory-vendor")) return "charts-vendor";
  if (id.includes("framer-motion")) return "motion-vendor";
  if (id.includes("react-markdown") || id.includes("remark-") || id.includes("mdast-") || id.includes("micromark") || id.includes("unified")) return "markdown-vendor";
  if (id.includes("pdf-lib")) return "pdf-vendor";
  if (id.includes("react-hook-form") || id.includes("@hookform") || id.includes("zod")) return "forms-vendor";
  if (id.includes("date-fns")) return "date-vendor";
  if (id.includes("@radix-ui") || id.includes("lucide-react") || id.includes("cmdk") || id.includes("vaul") || id.includes("sonner") || id.includes("embla-carousel")) return "ui-vendor";
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: vendorChunk,
      },
    },
  },
});
