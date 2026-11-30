import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#192c40",
          borderRadius: 38,
          padding: 10,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            border: "3px solid rgba(168, 135, 88, 0.85)",
            borderRadius: 28,
            fontFamily: "sans-serif",
          }}
        >
          <span
            style={{
              color: "#f5f3ed",
              fontSize: 58,
              fontWeight: 700,
              letterSpacing: "0.04em",
              lineHeight: 1,
            }}
          >
            GMP
          </span>
          <div
            style={{
              width: 78,
              height: 6,
              borderRadius: 3,
              backgroundColor: "#a88758",
              marginTop: 12,
            }}
          />
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
