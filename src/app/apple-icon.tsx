import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#FAFAF7",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="120"
          height="120"
          viewBox="0 0 32 32"
          fill="#C76B3F"
          stroke="#C76B3F"
          strokeWidth="1.4"
          strokeLinejoin="round"
        >
          <path d="M5 15 L 7 11 L 11 12 L 13 8 L 16 11 L 19 9 L 22 12 L 25 11 L 27 14 L 27 21 L 22 23 L 19 21 L 16 23 L 13 21 L 8 22 L 5 19 Z" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
