// Migrated from Lovable Cloud to Vercel (2026-11-29).
// Standard TanStack Start 1.x setup. The Lovable wrapper
// (@lovable.dev/vite-tanstack-config) bundled these same pieces with a
// Cloudflare Nitro target; here the target is Vercel via nitro({ preset: 'vercel' }).
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    tailwindcss(),
    tsConfigPaths(),
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
    }),
    // Must sit between tanstackStart() and viteReact().
    // preset 'vercel' makes `vite build` emit .vercel/output (functions + static assets)
    // exactly as Vercel expects; on Vercel the build runs the same way.
    nitro({ preset: "vercel" }),
    viteReact(),
  ],
});
