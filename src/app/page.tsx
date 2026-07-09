export default function LandingPage() {
  return (
    <main style={{ fontFamily: "sans-serif", maxWidth: 800, margin: "0 auto", padding: "40px 20px" }}>
      <nav style={{ display: "flex", justifyContent: "space-between", marginBottom: 60 }}>
        <strong>StudyDash</strong>
        <div style={{ display: "flex", gap: 16 }}>
          <a href="/auth/sign-in">Sign in</a>
          <a href="/auth/sign-up">Get started</a>
        </div>
      </nav>
      <h1 style={{ fontSize: 48, fontWeight: "bold", marginBottom: 16 }}>
        Stop juggling tabs.
      </h1>
      <p style={{ fontSize: 20, color: "#6b7280", marginBottom: 32 }}>
        Manage tasks, study sessions, goals, and analytics in one place.
      </p>
      <a href="/auth/sign-up" style={{ background: "#4f46e5", color: "white", padding: "12px 24px", borderRadius: 12, textDecoration: "none" }}>
        Start for free
      </a>
    </main>
  );
}