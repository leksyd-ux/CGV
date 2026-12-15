import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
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
        borderRadius: 44,
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 72,
          fontWeight: 700,
          fontFamily: "Georgia, serif",
          letterSpacing: "-0.05em",
          marginTop: -4,
        }}
      >
        K&amp;P
      </div>
      <div
        style={{
          position: "absolute",
          right: 28,
          top: 28,
          width: 24,
          height: 24,
          borderRadius: 999,
          background: "#735D40",
          border: "5px solid #FBF8F1",
          display: "flex",
        }}
      />
    </div>,
    {
      ...size,
    },
  );
}
