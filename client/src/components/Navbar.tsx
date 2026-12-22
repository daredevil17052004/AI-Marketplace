"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X, Search, ChevronDown, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import CreditChip from "@/components/CreditChip";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");

  const navLinks = [
    { label: "Explore", href: "/agents" },
    { label: "Dashboard", href: "/dashboard" },
    { label: "Jobs", href: "/jobs" },
    { label: "Credits", href: "/credits" },
  ];

  if (user?.role === "admin") {
    navLinks.push({ label: "Admin", href: "/admin" });
  }

  const showHeaderSearch = pathname !== "/";

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/agents?q=${encodeURIComponent(q)}` : "/agents");
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#fffefb] border-b border-[#c5c0b1]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 h-[84px] flex items-center justify-between gap-4">
        {/* Left: Wordmark + Header Search (on subpages) + Menu Links */}
        <div className="flex items-center gap-6 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-[#201515] hover:bg-[#f8f4f0] rounded-[12px] cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link
            href="/"
            className="font-display text-[24px] font-medium tracking-[-0.02em] text-[#201515] shrink-0 select-none"
          >
            Novyra<span className="text-[#ff4f00]">.</span>
          </Link>

          {showHeaderSearch && (
            <form
              onSubmit={handleHeaderSearch}
              className="hidden xl:flex items-center w-full max-w-[440px] h-[48px] bg-[#f8f4f0] border border-[#c5c0b1] focus-within:border-[#201515] rounded-[6px] pl-4 pr-1.5 gap-2"
            >
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="What agent are you looking for?"
                className="flex-1 bg-transparent text-[15px] text-[#201515] placeholder-[#939084] outline-none min-w-0"
              />
              <button
                type="submit"
                className="btn-search w-[36px] h-[36px] rounded-[6px] shrink-0"
                aria-label="Search agents"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          )}

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "inline-flex items-center gap-1 px-4 h-[38px] text-[15px] font-semibold rounded-[6px] transition-colors whitespace-nowrap",
                    isActive
                      ? "bg-[#f8f4f0] text-[#201515] border-b-2 border-[#ff4f00]"
                      : "text-[#201515] hover:bg-[#f8f4f0]"
                  )}
                >
                  <span>{link.label}</span>
                  {link.label === "Explore" && (
                    <ChevronDown className="w-3.5 h-3.5 text-[#605d52]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Auth / Credits */}
        <div className="flex items-center gap-4 shrink-0">
          {user && <CreditChip className="hidden sm:inline-flex" />}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className={cn(
                  "h-[42px] inline-flex items-center gap-2 px-3.5 rounded-[12px] text-[14px] font-semibold border transition-colors",
                  pathname === "/profile"
                    ? "bg-[#f8f4f0] border-[#201515] text-[#201515]"
                    : "bg-[#fffefb] border-[#c5c0b1] text-[#201515] hover:border-[#201515]"
                )}
                title="View Profile & Settings"
              >
                <span className="w-6 h-6 rounded-full bg-[#201515] text-[#fffefb] flex items-center justify-center text-[11px] font-bold">
                  {user.email ? user.email[0].toUpperCase() : "U"}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.email.split("@")[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="w-[42px] h-[42px] rounded-[12px] border border-[#c5c0b1] bg-[#fffefb] hover:bg-[#f8f4f0] hover:border-[#201515] flex items-center justify-center text-[#605d52] hover:text-[#201515] transition-colors cursor-pointer"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                href="/register"
                className="hidden sm:inline-block text-[15px] font-semibold text-[#201515] hover:text-[#ff4f00] transition-colors"
              >
                Sign up
              </Link>
              <Link href="/login" className="btn-nav-login">
                Log in
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden px-5 py-4 space-y-3 bg-[#fffefb] border-b border-[#c5c0b1]">
          <form
            onSubmit={(e) => {
              handleHeaderSearch(e);
              setMobileMenuOpen(false);
            }}
            className="flex items-center h-[48px] bg-[#f8f4f0] border border-[#c5c0b1] rounded-[6px] pl-4 pr-1.5 gap-2"
          >
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder="What agent are you looking for?"
              className="flex-1 bg-transparent text-[15px] text-[#201515] placeholder-[#939084] outline-none"
            />
            <button
              type="submit"
              className="btn-search w-[36px] h-[36px] rounded-[6px]"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "px-4 py-2.5 rounded-[6px] text-[15px] font-semibold",
                    isActive
                      ? "bg-[#f8f4f0] text-[#201515] border-l-2 border-[#ff4f00]"
                      : "text-[#201515] hover:bg-[#f8f4f0]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#c5c0b1] flex flex-wrap items-center gap-3">
            {user ? (
              <>
                <CreditChip />
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-outline-sm"
                >
                  <User className="w-3.5 h-3.5" />
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="btn-outline-sm text-[#ff4f00] border-[#ff4f00]"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary"
                >
                  Sign up
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-nav-login"
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
