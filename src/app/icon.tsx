import { ImageResponse } from "next/og";
import { getBrandLogoDataUri } from "@/server/brand-logo";

export const size = {
  width: 64,
  height: 64,
};
export const contentType = "image/png";

export default async function Icon() {
  const logoSrc = await getBrandLogoDataUri();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#FBF8F1",
        borderRadius: 14,
        overflow: "hidden",
      }}
    >
      <img
        src={logoSrc}
        alt=""
        width={64}
        height={64}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </div>,
    {
      ...size,
    },
  );
}
