// The picture shown when a link to the site is shared (SEO-2).
import { ImageResponse } from "next/og";
import { copy } from "@/lib/copy";

export const alt = copy.home.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 90,
          background: "#FBC00E",
          color: "#17194A",
        }}
      >
        <div style={{ fontSize: 64, fontWeight: 700 }}>{copy.siteName}</div>
        <div style={{ fontSize: 56, marginTop: 30, maxWidth: 940 }}>{copy.home.title}</div>
      </div>
    ),
    size,
  );
}
