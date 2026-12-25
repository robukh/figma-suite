// Writes each eval screen in the sizes the pages use. "full" keeps the original pixels.
import { readFile } from "node:fs/promises";
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { imageScreens, WIDTHS, type Screen } from "../../../lib/evals";

export const getStaticPaths: GetStaticPaths = () =>
  imageScreens.flatMap((screen) =>
    [...WIDTHS.filter((w) => w < screen.width), "full" as const].map((size) => ({
      params: { round: screen.round, file: `${screen.id}-${size}` },
      props: { screen, size },
    })),
  );

export const GET: APIRoute = async ({ props }) => {
  const { screen, size } = props as { screen: Screen; size: number | "full" };
  const image =
    size !== "full"
      ? await sharp(screen.file).resize({ width: size }).webp({ quality: 84 }).toBuffer()
      : screen.file.endsWith(".webp")
        ? await readFile(screen.file)
        : await sharp(screen.file).webp({ lossless: true }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
