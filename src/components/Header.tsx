"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Globe,
  Menu,
  Moon,
  Search,
  Sun,
  X,
  TrendingUp,
  Clock,
  Flag,
  Home,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/national", label: "National", icon: Flag },
  { href: "/international", label: "International", icon: Globe },
  { href: "/latest", label: "Latest News", icon: Clock },
  { href: "/trending", label: "Trending", icon: TrendingUp },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateTimeText, setDateTimeText] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setDateTimeText(
        now.toLocaleString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-primary) 92%, transparent)",
        borderColor: "var(--border-color)",
      }}
    >
      {/* Top utility bar */}
      <div
        className="border-b text-xs"
        style={{
          borderColor: "var(--border-color)",
          backgroundColor: "var(--bg-surface)",
          color: "var(--text-secondary)",
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 truncate">
            <span className="font-medium" suppressHydrationWarning>
              {dateTimeText || "Live Edition"}
            </span>
            <span className="hidden sm:inline opacity-40">|</span>
            <span className="hidden sm:inline truncate">
              Your World. Your News. Your Knowledge.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/national"
              className="hover:underline font-medium"
              style={{ color: "var(--accent-primary)" }}
            >
              India Edition
            </Link>
            <span className="opacity-40">•</span>
            <Link
              href="/international"
              className="hover:underline font-medium"
              style={{ color: "var(--accent-primary)" }}
            >
              Global Edition
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center rounded-lg p-2 lg:hidden hover:opacity-80 focus:outline-none focus:ring-2"
            style={{ color: "var(--text-primary)" }}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <Link
            href="/"
            className="flex items-center gap-2.5 focus:outline-none"
            aria-label="GuruNEWS Home"
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="36" height="36" rx="8" fill="#0f3d75" />
              <path
                d="M10 18C10 13.5817 13.5817 10 18 10C20.5 10 22.7 11.1 24.2 12.9L21.5 15.2C20.6 14.1 19.4 13.5 18 13.5C15.5 13.5 13.5 15.5 13.5 18C13.5 20.5 15.5 22.5 18 22.5C20.1 22.5 21.8 21.2 22.3 19.4H18V16.4H26V18C26 22.4183 22.4183 26 18 26C13.5817 26 10 22.4183 10 18Z"
                fill="#ffffff"
              />
              <circle cx="27" cy="9" r="3" fill="#38bdf8" />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="font-editorial text-xl font-bold tracking-tight sm:text-2xl">
                Guru<span style={{ color: "var(--accent-primary)" }}>NEWS</span>
              </span>
              <span
                className="hidden text-[10px] font-medium uppercase tracking-widest sm:block"
                style={{ color: "var(--text-muted)" }}
              >
                by HarshGuruJi
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: active ? "var(--bg-surface)" : "transparent",
                  color: active ? "var(--accent-primary)" : "var(--text-primary)",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((s) => !s)}
            aria-label="Toggle search"
            className="inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors hover:opacity-85"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors hover:opacity-85"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div
          className="border-t px-4 py-3 sm:px-6 lg:px-8"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto flex max-w-3xl items-center gap-2"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search National, International, topics, publishers..."
              aria-label="Search news articles"
              autoFocus
              className="w-full rounded-lg border px-4 py-2 text-sm focus:outline-none focus:ring-2"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-contrast)",
              }}
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t px-4 py-4 lg:hidden"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-primary)",
          }}
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium"
                  style={{
                    backgroundColor: active ? "var(--bg-surface)" : "transparent",
                    color: active ? "var(--accent-primary)" : "var(--text-primary)",
                  }}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/search"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              <Search className="h-4 w-4" />
              Search News
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
