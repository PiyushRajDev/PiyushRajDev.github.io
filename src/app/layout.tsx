import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";
import { schemeScript } from "@/data/scheme";
import { site } from "@/data/site";
import "./globals.css";

const anek = Anek_Latin({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-anek",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Piyush Raj",
    title: site.title,
    description: site.description,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "I kill voice calls to see if they survive. A voice waveform with a gap in it.",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1e7d6" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1713" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={anek.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: schemeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
