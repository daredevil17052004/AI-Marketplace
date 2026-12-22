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
    <header className="sticky top-0 z-50 w-full bg-[#ffffff] border-b border-[#e7e7e9]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 h-[84px] flex items-center justify-between gap-4">
        {/* Left: Wordmark + Header Search (on subpages) + Menu Links */}
        <div className="flex items-center gap-6 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-[#0d0c22] hover:bg-[#f3f3f6] rounded-full cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link
            href="/"
            className="text-[22px] font-extrabold tracking-[-0.03em] text-[#0d0c22] shrink-0 select-none"
          >
            Novyra<span className="text-[#ea4c89]">.</span>
          </Link>

          {showHeaderSearch && (
            <form
              onSubmit={handleHeaderSearch}
              className="hidden xl:flex items-center w-full max-w-[440px] h-[52px] bg-[#f3f3f6] rounded-full pl-5 pr-1.5 gap-2"
            >
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="What agent are you looking for?"
                className="flex-1 bg-transparent text-[14px] text-[#060318] placeholder-[#6e6d7a] outline-none min-w-0"
              />
              <button
                type="submit"
                className="btn-search shrink-0"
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
                    "inline-flex items-center gap-1 px-4 h-[36px] text-[14px] font-semibold leading-[30px] rounded-full transition-colors whitespace-nowrap",
                    isActive
                      ? "bg-[#faf9fb] text-[#3a3546]"
                      : "text-[#060318] hover:text-[#6e6d7a]"
                  )}
                >
                  <span>{link.label}</span>
                  {link.label === "Explore" && (
                    <ChevronDown className="w-3.5 h-3.5 text-[#6e6d7a]" />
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
                  "h-[40px] inline-flex items-center gap-2 px-3.5 rounded-full text-[13px] font-semibold border transition-colors",
                  pathname === "/profile"
                    ? "bg-[#faf9fb] border-[#d8d6d5] text-[#3a3546]"
                    : "bg-[#ffffff] border-[#e7e7e9] text-[#0d0c22] hover:border-[#dbdade]"
                )}
                title="View Profile & Settings"
              >
                <span className="w-6 h-6 rounded-full bg-[#0d0c22] text-[#ffffff] flex items-center justify-center text-[11px] font-bold">
                  {user.email ? user.email[0].toUpperCase() : "U"}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.email.split("@")[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="w-[40px] h-[40px] rounded-full border border-[#e7e7e9] bg-[#ffffff] hover:bg-[#f3f3f6] flex items-center justify-center text-[#524b63] hover:text-[#0d0c22] transition-colors cursor-pointer"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-5">
              <Link
                href="/register"
                className="hidden sm:inline-block text-[14px] font-bold text-[#060318] hover:text-[#6e6d7a] transition-colors"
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
        <div className="lg:hidden px-5 py-4 space-y-3 bg-[#ffffff] border-b border-[#e7e7e9]">
          <form
            onSubmit={(e) => {
              handleHeaderSearch(e);
              setMobileMenuOpen(false);
            }}
            className="flex items-center h-[48px] bg-[#f3f3f6] rounded-full pl-4 pr-1.5 gap-2"
          >
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder="What agent are you looking for?"
              className="flex-1 bg-transparent text-[14px] text-[#060318] placeholder-[#6e6d7a] outline-none"
            />
            <button type="submit" className="btn-search w-[36px] h-[36px]" aria-label="Search">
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
                    "px-4 py-2.5 rounded-full text-[14px] font-semibold",
                    isActive
                      ? "bg-[#faf9fb] text-[#3a3546]"
                      : "text-[#060318] hover:bg-[#f3f3f6]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#e7e7e9] flex flex-wrap items-center gap-3">
            {user ? (
              <>
                <CreditChip />
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="chip-keyword"
                >
                  <User className="w-3.5 h-3.5 mr-1.5" />
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="chip-keyword text-[#ea4c89]"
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
                  className="btn-continue"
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
