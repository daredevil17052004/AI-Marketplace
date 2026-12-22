import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Novyra — Autonomous AI Agents Platform",
  description: "Automate your workflows with specialized AI agents. Instant execution, pay-per-run credits, and seamless orchestration.",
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
      className="h-full antialiased"
      data-backend-url={runtimeConfig.backendUrl}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@1,6..72,400;1,6..72,600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#FFFDF9] text-[#201515] font-sans selection:bg-[#FF4F00]/20 selection:text-[#FF4F00]">
        <Providers runtimeConfig={runtimeConfig}>
          <Navbar />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
