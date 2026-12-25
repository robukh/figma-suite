import type { APIRoute } from "astro";
import { roundPages } from "../lib/evals";

export const GET: APIRoute = ({ site }) => {
  const paths = ["/", "/evals/", ...roundPages.map((r) => `/evals/${r.id}/`), "/changelog/"];
  const urls = paths.map((p) => `<url><loc>${new URL(p, site)}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml" } });
};
