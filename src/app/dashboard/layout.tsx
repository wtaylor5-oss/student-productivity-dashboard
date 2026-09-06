import { Sidebar } from "@/components/layout/Sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f9fafb" }}>
      <Sidebar />
      <main id="app-scroll-container" style={{ flex: 1, height: "100vh", overflowY: "auto", scrollBehavior: "smooth" }}>
        {children}
      </main>
    </div>
  );
}