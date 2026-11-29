import { createFileRoute } from "@tanstack/react-router";
import { blockVisitor, visitorId } from "@/lib/vault.server";

// Honeypot: hidden link only scrapers follow. Visiting it blocks that visitor's downloads.
export const Route = createFileRoute("/api/trap")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        await blockVisitor(await visitorId(request.headers), "honeypot");
        return new Response("Forbidden", { status: 403, headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } });
      },
    },
  },
});
