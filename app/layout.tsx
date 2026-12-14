import type { Metadata } from "next";
import { Big_Shoulders, Familjen_Grotesk, IBM_Plex_Mono } from "next/font/google";
import { portfolioData } from "@/src/data/portfolioData";
import { CustomCursor } from "./components/CustomCursor";
import { SmoothScroll } from "./components/SmoothScroll";
import "./globals.css";

const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const familjenGrotesk = Familjen_Grotesk({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-body",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: portfolioData.siteMeta.pageTitle,
  description: portfolioData.siteMeta.pageDescription,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bigShoulders.variable} ${familjenGrotesk.variable} ${ibmPlexMono.variable}`}
    >
      <body className="bg-[#09090A] text-[#ECEAE4] font-sans antialiased">
        <SmoothScroll>
          <CustomCursor />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
