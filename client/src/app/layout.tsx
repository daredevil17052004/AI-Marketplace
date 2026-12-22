import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Novyra — AI Agent Marketplace & Workflow Automation",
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
      className={`h-full antialiased ${inter.variable} ${jetbrainsMono.variable}`}
      data-backend-url={runtimeConfig.backendUrl}
    >
      <body className="min-h-full flex flex-col bg-[#fffefb] text-[#201515] font-sans selection:bg-[#ff4f00]/15 selection:text-[#201515]">
        <Providers runtimeConfig={runtimeConfig}>
          <Navbar />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
