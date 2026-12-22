import type { Metadata } from "next";
import { Mona_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

const monaSans = Mona_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  axes: ["wdth"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Novyra — AI Agent Marketplace & Workflow Gallery",
  description:
    "Discover and run specialized autonomous AI agents. Built for builders, teams, and automated pipelines.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const runtimeConfig = {
    googleClientId: (
      process.env.GOOGLE_CLIENT_ID ||
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      ""
    ).trim(),
    wsUrl: (
      process.env.WS_URL ||
      process.env.NEXT_PUBLIC_WS_URL ||
      ""
    ).trim(),
    backendUrl: (
      process.env.BACKEND_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      ""
    ).trim(),
  };

  return (
    <html
      lang="en"
      className={`h-full antialiased ${monaSans.variable} ${jetbrainsMono.variable}`}
      data-backend-url={runtimeConfig.backendUrl}
    >
      <body className="min-h-full flex flex-col bg-[#ffffff] text-[#0d0c22] font-sans selection:bg-[#fdedf3] selection:text-[#0d0c22]">
        <Providers runtimeConfig={runtimeConfig}>
          <Navbar />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
