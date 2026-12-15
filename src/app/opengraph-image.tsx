import { ImageResponse } from "next/og";

export const alt = "K&P - Homemade meals and pantry goods for Lagos households";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#FBF8F1",
        color: "#1F1A12",
        padding: "56px 64px",
        fontFamily: "Georgia, serif",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: -80,
          top: -80,
          width: 360,
          height: 360,
          borderRadius: 999,
          background: "#F5C518",
          opacity: 0.35,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 120,
          bottom: -120,
          width: 320,
          height: 320,
          borderRadius: 999,
          border: "2px solid #E0D1B3",
          display: "flex",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "#F5C518",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 700,
              color: "#1F1A12",
            }}
          >
            K&amp;P
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              K&amp;P
            </div>
            <div
              style={{
                fontSize: 14,
                fontFamily: "Arial, sans-serif",
                letterSpacing: "0.16em",
                color: "#5A4F41",
                marginTop: 6,
                textTransform: "uppercase",
              }}
            >
              Kitchen &amp; Pantry
            </div>
          </div>
        </div>

        <div
          style={{ display: "flex", flexDirection: "column", maxWidth: 860 }}
        >
          <div
            style={{
              fontSize: 24,
              fontFamily: "Arial, sans-serif",
              color: "#735D40",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 20,
            }}
          >
            Lagos · Kitchen &amp; Pantry
          </div>
          <div
            style={{
              fontSize: 78,
              lineHeight: 0.95,
              letterSpacing: "-0.04em",
              fontWeight: 700,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Cooked bowls.</span>
            <span style={{ color: "#735D40" }}>Curated pantry.</span>
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 28,
              lineHeight: 1.4,
              fontFamily: "Arial, sans-serif",
              color: "#5A4F41",
              maxWidth: 760,
            }}
          >
            Homemade cooked meals alongside curated pantry goods, delivered on
            scheduled delivery days.
          </div>
        </div>

        <div
          style={{ display: "flex", gap: 16, fontFamily: "Arial, sans-serif" }}
        >
          <div
            style={{
              padding: "14px 22px",
              borderRadius: 999,
              background: "#1F1A12",
              color: "#F5EFE3",
              fontSize: 18,
              display: "flex",
            }}
          >
            The Kitchen
          </div>
          <div
            style={{
              padding: "14px 22px",
              borderRadius: 999,
              background: "#F5EFE3",
              color: "#1F1A12",
              border: "1px solid #E0D1B3",
              fontSize: 18,
              display: "flex",
            }}
          >
            The Pantry
          </div>
        </div>
      </div>
    </div>,
    { ...size },
  );
}
