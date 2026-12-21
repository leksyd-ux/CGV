import { readFile } from "node:fs/promises";
import path from "node:path";

let cachedLogoDataUri: string | null = null;

/** Load public/logo.png as a data URI for next/og ImageResponse rendering. */
export async function getBrandLogoDataUri(): Promise<string> {
  if (cachedLogoDataUri) {
    return cachedLogoDataUri;
  }

  const logoPath = path.join(process.cwd(), "public", "logo.png");
  const buffer = await readFile(logoPath);
  cachedLogoDataUri = `data:image/png;base64,${buffer.toString("base64")}`;
  return cachedLogoDataUri;
}
