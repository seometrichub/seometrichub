"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { label: "SEO Tools", href: "/#tools" },
  { label: "Services", href: "/#services" },
  { label: "Pricing", href: "/#pricing" },
  { label: "About", href: "/#about" },
];

export default function Navbar() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const supabase = createClient();

    await supabase.auth.signOut();

    setUser(null);
    setMenuOpen(false);

    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-6 px-5 sm:px-6 lg:px-8">
        {/* LOGO */}
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="group flex shrink-0 items-center gap-3"
          aria-label="SEOMETRICHUB Home"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A] shadow-sm transition-all duration-200 group-hover:bg-[#F97316] group-hover:shadow-lg group-hover:shadow-orange-200">
            <span className="text-xl font-black text-white">S</span>
          </div>

          <div className="whitespace-nowrap text-lg font-black tracking-tight text-[#0F172A] sm:text-xl">
            SEOMETRIC
            <span className="text-[#F97316]">HUB</span>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden flex-1 items-center justify-center gap-6 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="relative py-2 text-sm font-semibold text-slate-600 transition-colors hover:text-[#F97316] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-[#F97316] after:transition-all hover:after:w-full"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* DESKTOP ACTIONS */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:text-[#F97316]"
              >
                Dashboard
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:text-[#F97316]"
              >
                Log Out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:text-[#F97316]"
            >
              Log In
            </Link>
          )}

          <Link
            href="/audit"
            className="inline-flex items-center justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-lg hover:shadow-orange-200"
          >
            Start Free Audit
          </Link>
        </div>

        {/* MOBILE / TABLET MENU BUTTON */}
        <button
          type="button"
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((current) => !current)}
          className="flex h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-[#0F172A] transition-all hover:border-[#F97316] hover:text-[#F97316] lg:hidden"
        >
          {menuOpen ? (
            <span className="text-xl font-bold leading-none">×</span>
          ) : (
            <span className="text-sm font-bold leading-none">Menu</span>
          )}
        </button>
      </div>

      {/* MOBILE / TABLET NAVIGATION */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <nav className="mx-auto max-w-7xl px-5 py-5 sm:px-6">
            <div className="flex flex-col">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="border-b border-slate-100 py-4 text-sm font-semibold text-slate-700 transition-colors hover:text-[#F97316]"
                >
                  {item.label}
                </Link>
              ))}

              {user ? (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p
                    className="truncate text-center text-sm font-semibold text-slate-600"
                    title={user.email ?? "Signed in"}
                  >
                    {user.email ?? "Signed in"}
                  </p>

                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="mt-4 block rounded-lg bg-[#0F172A] px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-[#1E293B]"
                  >
                    Dashboard
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] transition hover:border-[#F97316] hover:text-[#F97316]"
                  >
                    Log Out
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="mt-5 rounded-lg border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-[#0F172A] transition hover:border-[#F97316] hover:text-[#F97316]"
                >
                  Log In
                </Link>
              )}

              <Link
                href="/audit"
                onClick={() => setMenuOpen(false)}
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all hover:bg-[#EA580C]"
              >
                Start Free Audit
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
