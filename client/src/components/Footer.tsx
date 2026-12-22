"use client";

import React from "react";
import Link from "next/link";
import CollageArt from "@/components/CollageArt";

const MARQUEE_CATEGORIES = [
  { label: "Developer Tools", seed: "cat-dev" },
  { label: "Copywriting", seed: "cat-seo" },
  { label: "Summarization", seed: "cat-summary" },
  { label: "Schema & Regex", seed: "cat-schema" },
  { label: "Data Pipelines", seed: "cat-data" },
  { label: "Automation", seed: "cat-auto" },
];

function GithubIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

function XIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="bg-[#ffffff] text-[#0d0c22] mt-auto border-t border-[#e7e7e9]">
      {/* Category Marquee Strip */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 pt-14 pb-8 overflow-x-auto">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 min-w-[640px] lg:min-w-0">
          {MARQUEE_CATEGORIES.map((cat) => (
            <Link
              key={cat.label}
              href={`/agents?q=${encodeURIComponent(cat.label.split(" ")[0])}`}
              className="group space-y-2.5"
            >
              <div className="p-0.5 rounded-[10px] bg-[#ffffff] border-2 border-[#ffffff] ring-1 ring-[#e7e7e9] group-hover:ring-[#ea4c89]/40 transition-all">
                <CollageArt seed={cat.seed} variant="marquee" />
              </div>
              <p className="text-[14px] font-medium leading-[17px] text-[#0d0c22] group-hover:text-[#ea4c89] transition-colors">
                {cat.label}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Main Link Row */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <Link
          href="/"
          className="text-[22px] font-extrabold tracking-[-0.03em] text-[#0d0c22]"
        >
          Novyra<span className="text-[#ea4c89]">.</span>
        </Link>

        <nav className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[14px] font-semibold leading-[20px] text-[#0d0c22]">
          <Link href="/agents" className="hover:text-[#ea4c89] transition-colors">
            For builders
          </Link>
          <Link href="/dashboard" className="hover:text-[#ea4c89] transition-colors">
            Workspace
          </Link>
          <Link href="/jobs" className="hover:text-[#ea4c89] transition-colors">
            Run feed
          </Link>
          <Link href="/credits" className="hover:text-[#ea4c89] transition-colors">
            Credits
          </Link>
          <Link href="/admin" className="hover:text-[#ea4c89] transition-colors">
            Admin
          </Link>
          <a
            href="/api/health"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#ea4c89] transition-colors"
          >
            API status
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#0d0c22] hover:text-[#ea4c89] transition-colors"
            aria-label="GitHub"
          >
            <GithubIcon className="w-4 h-4" />
          </a>
          <a
            href="https://twitter.com"
            target="_blank"
            rel="noreferrer"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#0d0c22] hover:text-[#ea4c89] transition-colors"
            aria-label="X"
          >
            <XIcon className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Legal Bottom Row */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 pb-10 pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 text-[14px] leading-[20px] text-[#6e6d7a]">
        <div className="flex flex-wrap items-center gap-5">
          <span>© {new Date().getFullYear()} Novyra</span>
          <Link href="/agents" className="hover:text-[#0d0c22]">
            Terms
          </Link>
          <Link href="/profile" className="hover:text-[#0d0c22]">
            Privacy
          </Link>
          <Link href="/credits" className="hover:text-[#0d0c22]">
            Billing
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/agents" className="hover:text-[#0d0c22]">
            Agents
          </Link>
          <Link href="/jobs" className="hover:text-[#0d0c22]">
            Runs
          </Link>
          <Link href="/credits" className="hover:text-[#0d0c22]">
            Packages
          </Link>
        </div>
      </div>
    </footer>
  );
}
