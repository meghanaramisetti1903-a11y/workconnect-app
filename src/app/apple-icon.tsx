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
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0e342d 0%, #176c52 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: "-0.04em" }}>
          WC
        </div>
        <div style={{ fontSize: 18, fontWeight: 600, color: "#bce2d4", marginTop: 6 }}>
          WORKCONNECT
        </div>
      </div>
    ),
    { ...size }
  );
}
