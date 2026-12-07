import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/settings";

export const alt = "Premium mobile numbers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OgImage() {
  const s = await getSettings();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "radial-gradient(circle at 15% 10%, #0b6b4d 0%, #04261b 35%, #030605 70%)",
          color: "#efeee8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, letterSpacing: 8, color: "#dcc48b" }}>{s.brandName.toUpperCase()}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 96, fontWeight: 300, letterSpacing: -2, display: "flex" }}>
            +998 95 924&nbsp;<span style={{ color: "#ecdcb0" }}>77 77</span>
          </div>
          <div style={{ fontSize: 40, marginTop: 24, color: "#a3ada8", display: "flex" }}>{s.taglineRu}</div>
        </div>
        <div style={{ height: 2, width: "100%", background: "linear-gradient(90deg, transparent, #c8a967, transparent)", display: "flex" }} />
      </div>
    ),
    size,
  );
}
