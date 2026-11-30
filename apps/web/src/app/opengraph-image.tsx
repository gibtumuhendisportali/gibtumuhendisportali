import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getDictionary } from "@gibtu/shared";

export const runtime = "nodejs";
export const alt = "GİBTÜ Mühendislik Portalı";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function loadLogoDataUrl(): string | null {
  const candidates = [
    path.join(process.cwd(), "public", "brand", "gibtu-logo.png"),
    path.join(process.cwd(), "apps", "web", "public", "brand", "gibtu-logo.png"),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const buffer = fs.readFileSync(candidate);
        return `data:image/png;base64,${buffer.toString("base64")}`;
      }
    } catch {
      // Fallback gracefully if logo file cannot be read
    }
  }
  return null;
}

export default function OpenGraphImage() {
  const dict = getDictionary("tr");
  const logoSrc = loadLogoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f5f3ed",
          color: "#30343a",
          fontFamily: "sans-serif",
          border: "1px solid #dcd8ce",
        }}
      >
        {/* Top institutional strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#192c40",
            color: "#f5f3ed",
            padding: "18px 56px",
            fontSize: 18,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          <span>{dict.landing.eyebrow}</span>
          <span style={{ color: "#a88758", fontWeight: 700 }}>YAZEK • REP</span>
        </div>

        {/* Main editorial content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "40px 56px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginBottom: 28,
            }}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="GİBTÜ"
                width={150}
                height={72}
                style={{
                  objectFit: "contain",
                  marginRight: 24,
                }}
              />
            ) : null}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                borderLeft: logoSrc ? "2px solid #dcd8ce" : "none",
                paddingLeft: logoSrc ? 24 : 0,
              }}
            >
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: "#a88758",
                }}
              >
                {dict.common.phaseZeroBadge}
              </span>
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 600,
                  color: "#192c40",
                  marginTop: 4,
                }}
              >
                {dict.common.brandName}
              </span>
            </div>
          </div>

          <div
            style={{
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.15,
              color: "#192c40",
              letterSpacing: "-0.02em",
              maxWidth: 960,
            }}
          >
            {dict.landing.headline}
          </div>

          <div
            style={{
              fontSize: 24,
              lineHeight: 1.45,
              color: "#555b62",
              marginTop: 22,
              maxWidth: 920,
            }}
          >
            {dict.meta.siteDescription}
          </div>
        </div>

        {/* Footer bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #dcd8ce",
            backgroundColor: "#faf9f5",
            padding: "20px 56px",
            fontSize: 18,
            color: "#555b62",
          }}
        >
          <span>Doğrulanmış Öğrenci & Mezun Ağı • Etkinlikler • Dijital Bilet</span>
          <span
            style={{
              color: "#192c40",
              fontWeight: 600,
              borderBottom: "2px solid #a88758",
              paddingBottom: 2,
            }}
          >
            GİBTÜ Mühendislik
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
