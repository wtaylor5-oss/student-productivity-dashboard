"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";

const navLinks = [
  { id: "dashboard", path: "/dashboard", label: "Dashboard", icon: "🏠" },
  { id: "tasks",      path: "/tasks",     label: "Tasks",     icon: "✅" },
  { id: "analytics",  path: "/analytics", label: "Analytics", icon: "📊" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [activeId, setActiveId] = useState("dashboard");
  const hasScrolledOnLoad = useRef(false);

  // On first load, jump straight to whichever section matches the URL
  // (so a direct link like /analytics still lands you in the right spot).
  useEffect(() => {
    if (hasScrolledOnLoad.current) return;
    const container = document.getElementById("app-scroll-container");
    const match = navLinks.find((l) => l.path === pathname);
    if (!container || !match) return;

    const el = document.getElementById(match.id);
    if (!el) return;

    const offset = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
    container.scrollTo({ top: offset, behavior: "auto" });
    setActiveId(match.id);
    hasScrolledOnLoad.current = true;
  }, [pathname]);

  // Highlight whichever section is currently in view as the user scrolls
  useEffect(() => {
    const container = document.getElementById("app-scroll-container");
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      {
        root: container,
        // Treat the section crossing a band near the top of the viewport
        // as "active", so only one section is highlighted at a time.
        rootMargin: "-10% 0px -70% 0px",
        threshold: 0,
      }
    );

    navLinks.forEach((link) => {
      const el = document.getElementById(link.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  function scrollToSection(id: string) {
    const container = document.getElementById("app-scroll-container");
    const el = document.getElementById(id);
    if (!container || !el) return;

    const offset = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
    container.scrollTo({ top: offset, behavior: "smooth" });
    setActiveId(id);
  }

  return (
    <aside style={{ width: 220, minWidth: 220, background: "white", borderRight: "1px solid #f3f4f6", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "20px 16px", borderBottom: "1px solid #f3f4f6" }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ color: "white", fontSize: 14, fontWeight: "bold" }}>S</span>
        </div>
        <span style={{ fontWeight: 600, color: "#111827" }}>StudyDash</span>
      </div>

      {/* Nav links */}
      <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 }}>
        {navLinks.map((link) => {
          const isActive = activeId === link.id;
          return (
            <button
              key={link.id}
              onClick={() => scrollToSection(link.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 12px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontSize: 14,
                fontWeight: isActive ? 500 : 400,
                background: isActive ? "#eef2ff" : "transparent",
                color: isActive ? "#4338ca" : "#6b7280",
              }}
            >
              <span>{link.icon}</span>
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* User button */}
      <div style={{ padding: "16px", borderTop: "1px solid #f3f4f6", display: "flex", alignItems: "center", gap: 10 }}>
        <UserButton />
        <span style={{ fontSize: 14, color: "#6b7280" }}>Account</span>
      </div>
    </aside>
  );
}