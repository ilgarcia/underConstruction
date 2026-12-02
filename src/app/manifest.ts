import type { MetadataRoute } from "next";

/** Served by Next.js at /manifest.webmanifest, with its <link> added to every page automatically. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Peach Organizer",
    short_name: "Peach",
    description:
      "Organize sua vida com simplicidade: controle financeiro, investimentos e agenda em um só lugar.",
    start_url: "/",
    display: "standalone",
    background_color: "#121416",
    theme_color: "#ff9f6b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
