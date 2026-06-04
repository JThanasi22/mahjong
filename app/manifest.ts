import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mahjong Shqiptar",
    short_name: "Mahjong",
    description: "Lojë mahjong solitaire me temë shqiptare",
    start_url: "/sq",
    display: "standalone",
    background_color: "#0d0d0f",
    theme_color: "#8b0000",
    orientation: "portrait",
    lang: "sq",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
