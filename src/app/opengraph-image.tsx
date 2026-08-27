import { ImageResponse } from "next/og";

export const alt = "Mae Boonsong — Bangkok dog-food atelier";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#FAFAF7",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 88px",
          color: "#1A1A1A",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg
            width="44"
            height="44"
            viewBox="0 0 32 32"
            fill="#C76B3F"
            stroke="#C76B3F"
            strokeWidth="1.4"
            strokeLinejoin="round"
          >
            <path d="M5 15 L 7 11 L 11 12 L 13 8 L 16 11 L 19 9 L 22 12 L 25 11 L 27 14 L 27 21 L 22 23 L 19 21 L 16 23 L 13 21 L 8 22 L 5 19 Z" />
          </svg>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              letterSpacing: 6,
              color: "#1A1A1A",
              textTransform: "uppercase",
              fontWeight: 700,
            }}
          >
            Mae Boonsong
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: 18,
              letterSpacing: 8,
              color: "#C76B3F",
              textTransform: "uppercase",
            }}
          >
            Bangkok atelier · 08 of 08
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 110,
              lineHeight: 0.95,
              color: "#1A1A1A",
              fontWeight: 700,
              letterSpacing: "-0.04em",
            }}
          >
            Mae Boonsong
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              color: "rgba(26, 26, 26, 0.65)",
              marginTop: 4,
            }}
          >
            Premium dog food, delivered weekly. Subscribe and save 12%.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 16,
            letterSpacing: 4,
            color: "rgba(26, 26, 26, 0.45)",
            textTransform: "uppercase",
          }}
        >
          <span>petto.uplifttech.dev</span>
          <span>Bangkok 10110</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
