import fs from "node:fs";
import { defineConfig, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

function productionCspFromVercel(): string | undefined {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, "vercel.json"), "utf8"));
    return (
      config.headers
        ?.find((block: { source?: string }) => block.source === "/(.*)")
        ?.headers?.find((h: { key?: string }) => h.key === "Content-Security-Policy")?.value ?? undefined
    );
  } catch {
    return undefined;
  }
}
import { landMetadataDevPlugin } from "./plugins/land-metadata-dev";

/** Figma MCP html-to-design capture — dev only (blocked by production CSP in vercel.json). */
const figmaCaptureDevOnly = () => ({
  name: "figma-capture-dev-only",
  transformIndexHtml(html: string) {
    const tag =
      '<script src="https://mcp.figma.com/mcp/html-to-design/capture.js" async></script>';
    return html.replace("</body>", `    ${tag}\n  </body>`);
  },
});

// Plugin to bypass host checking in development
const bypassHostCheck = () => ({
  name: "bypass-host-check",
  configureServer(server: ViteDevServer) {
    // Insert middleware before host check to always allow requests
    server.middlewares.stack.unshift({
      route: "",
      handle: (req: any, _res: any, next: any) => {
        const path = (req.url as string | undefined)?.split("?")[0] ?? "";
        // NFT metadata/image must keep the real Host so MetaMask gets reachable URLs
        const preserveHost =
          path.startsWith("/metadata/") || path.startsWith("/plot-preview");
        if (req.headers.host && !preserveHost) {
          req.headers.host = "localhost:8080";
        }
        next();
      },
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0", // Expose on local network
    port: 8080,
    strictPort: false,
    // Browser CSP blocks cross-origin LAN RPC; proxy through Vite in dev.
    proxy: {
      "/avax-rpc": {
        target: "https://api.avax-test.network",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/avax-rpc/, "/ext/bc/C/rpc"),
      },
      "/chaosstar-rpc": {
        target: "http://127.0.0.1:24362",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/chaosstar-rpc/, "/ext/bc/ChaosStar/rpc"),
      },
    },
    hmr: {
      protocol: "ws",
      host: "localhost",
      port: 8080,
      clientPort: 8080,
    },
    // Don't set allowedHosts in development - plugin will handle it
    headers: {
      // Allow all sources in development mode for tunneling services and browser extensions
      // Includes Supabase WebSocket connections
      "Content-Security-Policy": mode === "development"
        ? "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; img-src * data: blob:; connect-src * blob: ws: wss: https://*.supabase.co wss://*.supabase.co; script-src * 'unsafe-inline' 'unsafe-eval' blob:; style-src * 'unsafe-inline' https://fonts.googleapis.com; font-src * data: https://fonts.gstatic.com https://fonts.reown.com; frame-src *;"
        : undefined,
    },
  },
  plugins: [
    react(),
    landMetadataDevPlugin(),
    mode === "development" && figmaCaptureDevOnly(),
    mode === "development" && bypassHostCheck(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  define: {
    // Minimal process shims for browser deps — never inline Node/Vercel build env into the client bundle.
    "process.env.NODE_ENV": JSON.stringify(mode === "production" ? "production" : "development"),
    global: "globalThis",
    "process.platform": JSON.stringify("browser"),
    "process.browser": JSON.stringify(true),
  },
  build: {
    // No public source maps in production (SEC-01 — .js.map must not ship to dist/assets)
    sourcemap: mode === "production" ? false : true,
    minify: mode === "production" ? "esbuild" : false,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter(
          (dep) =>
            !/\/three-[^/]+\.js($|\?)/.test(dep) &&
            !/\/World-[^/]+\.js($|\?)/.test(dep),
        ),
    },
    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // UI libraries
          'ui-vendor': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-select',
            '@radix-ui/react-tabs',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-accordion',
            '@radix-ui/react-popover',
            '@radix-ui/react-tooltip',
          ],
          // Supabase
          'supabase': ['@supabase/supabase-js'],
          // Blockchain
          'ethers': ['ethers'],
          // 3D graphics
          'three': ['three'],
          // Charts
          'charts': ['chart.js', 'react-chartjs-2', 'recharts'],
          // Forms
          'forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
          // Utils
          'utils': ['date-fns', 'clsx', 'tailwind-merge', 'lucide-react'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  preview: {
    headers: productionCspFromVercel()
      ? { "Content-Security-Policy": productionCspFromVercel()! }
      : {},
  },
}));
