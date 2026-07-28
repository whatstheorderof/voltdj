import type { Metadata } from "next";
import { headers } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);
  const socialImage = new URL("/og.png", base).toString();

  return {
    metadataBase: base,
    title: "VOLT DJ — Mix YouTube. Move the room.",
    description: "A responsive dual-deck YouTube DJ console with live mixing controls, FX, sampler pads, waveforms and three performance themes.",
    openGraph: {
      title: "VOLT DJ",
      description: "Mix YouTube. Move the room.",
      type: "website",
      images: [{ url: socialImage, width: 1659, height: 948, alt: "VOLT DJ dual-deck console" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "VOLT DJ",
      description: "Mix YouTube. Move the room.",
      images: [socialImage],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="acid">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
