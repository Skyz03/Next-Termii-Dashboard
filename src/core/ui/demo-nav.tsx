"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/core/lib/utils";

const VIEWS = [
  { href: "/before", label: "Before" },
  { href: "/after", label: "After" },
] as const;

/** Demo chrome on every page: the Before / After toggle plus the Simulate shortcut. */
export function DemoNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-[1000] border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="text-sm font-semibold tracking-tight">
          Termi <span className="font-normal text-muted-foreground">demo</span>
        </Link>

        <nav aria-label="Before or after" className="flex rounded-lg bg-muted p-0.5">
          {VIEWS.map((v) => {
            const active = pathname.startsWith(v.href);
            return (
              <Link
                key={v.href}
                href={v.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1 text-sm transition-colors",
                  active ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/simulate"
          className={cn(
            "text-sm text-muted-foreground hover:text-foreground",
            pathname.startsWith("/simulate") && "font-medium text-foreground",
          )}
        >
          Simulate SMS
        </Link>
      </div>
    </header>
  );
}
