import { ImageResponse } from "next/og";

export async function GET(
  _req: Request,
  context: { params: Promise<{ size: string }> }
) {
  const { size: rawSize } = await context.params;
  const size = rawSize === "512" ? 512 : 192;
  const fontSize = Math.round(size * 0.42);
  const subSize = Math.round(size * 0.11);
  const radius = Math.round(size * 0.22);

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
          borderRadius: radius,
          background: "linear-gradient(135deg, #0e342d 0%, #176c52 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize,
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 1,
          }}
        >
          WC
        </div>
        <div
          style={{
            fontSize: subSize,
            fontWeight: 600,
            color: "#bce2d4",
            marginTop: Math.round(size * 0.04),
            letterSpacing: "0.08em",
          }}
        >
          FAIR WORK
        </div>
      </div>
    ),
    { width: size, height: size }
  );
}
