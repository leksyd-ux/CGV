import { ImageResponse } from "next/og";
import { getBrandLogoDataUri } from "@/server/brand-logo";

export const alt = "K&P - Homemade meals and pantry goods for Lagos households";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logoSrc = await getBrandLogoDataUri();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#FBF8F1",
        color: "#1F1A12",
        padding: "56px 72px",
        fontFamily: "Georgia, serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: -90,
          top: -90,
          width: 380,
          height: 380,
          borderRadius: 999,
          background: "#F5C518",
          opacity: 0.22,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 110,
          bottom: -140,
          width: 340,
          height: 340,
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
          width: "66%",
          height: "100%",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img
            src={logoSrc}
            alt=""
            width={64}
            height={66}
            style={{ width: 64, height: 66, objectFit: "contain" }}
          />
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

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 22,
              fontFamily: "Arial, sans-serif",
              color: "#735D40",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 18,
            }}
          >
            Lagos · Kitchen &amp; Pantry
          </div>
          <div
            style={{
              fontSize: 74,
              lineHeight: 0.96,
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
              marginTop: 24,
              fontSize: 26,
              lineHeight: 1.4,
              fontFamily: "Arial, sans-serif",
              color: "#5A4F41",
              maxWidth: 680,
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

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 320,
          height: 320,
          borderRadius: 48,
          background: "#FBF8F1",
          border: "2px solid #E0D1B3",
          padding: 24,
          boxShadow: "0 18px 40px rgba(31, 26, 18, 0.08)",
        }}
      >
        <img
          src={logoSrc}
          alt=""
          width={264}
          height={273}
          style={{ width: 264, height: 273, objectFit: "contain" }}
        />
      </div>
    </div>,
    { ...size },
  );
}
