import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#F5C518",
        color: "#1F1A12",
        borderRadius: 18,
        fontSize: 28,
        fontWeight: 700,
        fontFamily: "Georgia, serif",
        letterSpacing: "-0.04em",
      }}
    >
      K&amp;P
    </div>,
    {
      ...size,
    },
  );
}
