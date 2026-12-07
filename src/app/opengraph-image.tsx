import { ImageResponse } from "next/og";

export const alt = "MyRepublic Indonesia — Internet Fiber Ultra Cepat & Unlimited";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0a1b1e 0%, #4d153a 100%)",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 28,
            fontWeight: 700,
            color: "#adf6ff",
            letterSpacing: "0.04em",
          }}
        >
          MYREPUBLIC INDONESIA
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          <div
            style={{
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.15,
              color: "#ffffff",
            }}
          >
            MyRepublic Indonesia — Internet Fiber Ultra Cepat & Unlimited
          </div>
          <div
            style={{
              fontSize: 24,
              color: "#adf6ff",
            }}
          >
            100% Fiber Optic · 1:1 Simetris · 100% Unlimited
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
