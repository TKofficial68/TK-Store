import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TK Store",
    short_name: "TK Store",
    description: "Free apps, games and digital downloads from TK Store.",
    start_url: "/",
    display: "standalone",
    background_color: "#080D13",
    theme_color: "#080D13",
    lang: "en",
    icons: [
      { src: "/tk-logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/tk-logo.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
