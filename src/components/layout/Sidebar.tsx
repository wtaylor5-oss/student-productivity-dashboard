"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";

const navLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/tasks",     label: "Tasks",     icon: "✅" },
  { href: "/analytics", label: "Analytics", icon: "📊" },
];

export function Sidebar() {
  const pathname = usePathname();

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
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 12px",
                borderRadius: 8,
                textDecoration: "none",
                fontSize: 14,
                fontWeight: isActive ? 500 : 400,
                background: isActive ? "#eef2ff" : "transparent",
                color: isActive ? "#4338ca" : "#6b7280",
              }}
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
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
