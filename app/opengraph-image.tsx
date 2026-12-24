import { ImageResponse } from "next/og";

export const alt = "Fresh Name: is that name really free?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", background: "#08090b", color: "#f4f5f7", padding: 88 }}>
      <div style={{ fontSize: 34, color: "#9ba2ae" }}>Fresh Name</div>
      <div style={{ fontSize: 96, letterSpacing: -5, marginTop: 20 }}>Is that name really free?</div>
      <div style={{ fontSize: 38, marginTop: 32, color: "#4cc38a" }}>Domains, app stores and handles in one check</div>
    </div>, size);
}
