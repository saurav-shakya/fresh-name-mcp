import { ImageResponse } from "next/og";

export const alt = "Fresh Name: is that name really free?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#e9f1ee", padding: 56 }}>
      <div style={{ flex: 1, display: "flex", background: "#1440a8", borderRadius: 32, padding: 22 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: "7px solid #fff", borderRadius: 16, color: "#fff" }}>
          <div style={{ fontSize: 92, letterSpacing: -2 }}>Is that name really free?</div>
          <div style={{ fontSize: 38, marginTop: 24, color: "#ffc637" }}>Domains, app stores and handles in one check</div>
        </div>
      </div>
    </div>, size);
}
