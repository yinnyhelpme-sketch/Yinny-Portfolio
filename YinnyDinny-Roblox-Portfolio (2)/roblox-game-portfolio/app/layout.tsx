import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "YinnyDinny | Roblox & Discord Portfolio",
  description: "A Roblox game portfolio, Discord community experience showcase, and statistics dashboard.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://example.com"),
  openGraph: {
    title: "YinnyDinny | Roblox & Discord Portfolio",
    description: "Roblox games, Discord community leadership, and a public statistics dashboard.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
