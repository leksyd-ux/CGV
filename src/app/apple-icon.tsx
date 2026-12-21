import { ImageResponse } from "next/og";
import { getBrandLogoDataUri } from "@/server/brand-logo";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default async function AppleIcon() {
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
        padding: 12,
      }}
    >
      <img
        src={logoSrc}
        alt=""
        width={156}
        height={156}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </div>,
    {
      ...size,
    },
  );
}
