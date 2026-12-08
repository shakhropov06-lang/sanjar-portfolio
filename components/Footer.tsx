"use client";
import { useLanguage } from "@/contexts/LanguageContext";

const SOCIALS = [
  {
    href: "https://github.com/shakhropov06-lang",
    label: "GitHub",
    C: GhIcon,
    color: "#f0f0fa",
    glow: "rgba(240,240,250,.2)",
  },
  {
    href: "https://t.me/shakhropov",
    label: "Telegram",
    C: TgIcon,
    color: "#06b6d4",
    glow: "rgba(6,182,212,.3)",
  },
  {
    href: "https://instagram.com/shakhropov.213",
    label: "Instagram",
    C: IgIcon,
    color: "#e1306c",
    glow: "rgba(225,48,108,.3)",
  },
];

export default function Footer() {
  const { t } = useLanguage();
  
  return (
    <footer style={{ background: "var(--bg-1)", position: "relative", overflow: "hidden" }}>
      <style>{`
        @media(max-width:480px){
          .footer-inner > div { flex-direction: column !important; align-items: flex-start !important; }
        }
      `}</style>
      {/* Gradient top line */}
      <div style={{
        height: 1,
        background: "linear-gradient(90deg, transparent, rgba(139,92,246,.6), rgba(6,182,212,.4), rgba(225,48,108,.4), transparent)",
      }} />

      {/* Background glow */}
      <div style={{
        position: "absolute", bottom: 0, left: "50%",
        transform: "translateX(-50%)",
        width: 600, height: 120,
        background: "radial-gradient(ellipse, rgba(139,92,246,.07) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      <div className="wrap footer-inner" style={{ padding: "28px 20px", position: "relative", zIndex: 1 }}>
        <div style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between", flexWrap: "wrap", gap: 16,
        }}>
          {/* Logo */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            style={{ display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", cursor: "inherit" }}
          >
            <span style={{
              width: 34, height: 34, borderRadius: 9,
              background: "linear-gradient(135deg, var(--purple), var(--blue))",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 15, fontWeight: 900, color: "#fff",
              boxShadow: "0 0 20px rgba(139,92,246,.4)",
            }}>S</span>
            <span style={{ fontSize: 15.5, fontWeight: 700, color: "#f0f0fa", letterSpacing: "-.02em" }}>
              Sharopov Sanjar
            </span>
          </button>

          {/* Social icons — colored hover */}
          <div style={{ display: "flex", gap: 10 }}>
            {SOCIALS.map(({ href, label, C, color, glow }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={label}
                style={{
                  width: 40, height: 40, borderRadius: 10,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "var(--muted)", border: "1px solid var(--border)",
                  textDecoration: "none",
                  transition: "all .25s cubic-bezier(.16,1,.3,1)",
                  position: "relative",
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLAnchorElement;
                  el.style.color = color;
                  el.style.borderColor = color + "55";
                  el.style.background = color + "12";
                  el.style.transform = "translateY(-3px) scale(1.08)";
                  el.style.boxShadow = `0 8px 24px ${glow}`;
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLAnchorElement;
                  el.style.color = "var(--muted)";
                  el.style.borderColor = "var(--border)";
                  el.style.background = "transparent";
                  el.style.transform = "translateY(0) scale(1)";
                  el.style.boxShadow = "none";
                }}
              >
                <C />
              </a>
            ))}
          </div>

          <p className="mono" style={{ fontSize: 12, color: "var(--muted-2)" }}>
            © {new Date().getFullYear()} · Next.js + Vercel
          </p>
        </div>
      </div>
    </footer>
  );
}

function GhIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.44 9.8 8.2 11.38.6.1.83-.26.83-.57v-2.24c-3.01.56-3.8-.73-4.04-1.41-.13-.34-.72-1.41-1.23-1.7-.42-.22-1.02-.78-.01-.79.94-.01 1.62.87 1.84 1.23 1.08 1.82 2.81 1.3 3.5.99.1-.78.42-1.3.76-1.6-2.67-.3-5.46-1.34-5.46-5.92 0-1.31.47-2.39 1.23-3.23-.12-.3-.54-1.53.12-3.18 0 0 1-.31 3.3 1.23a11.5 11.5 0 0 1 6 0C17 3.38 18 3.69 18 3.69c.66 1.65.24 2.88.12 3.18.76.84 1.23 1.9 1.23 3.23 0 4.61-2.81 5.62-5.48 5.92.44.38.81 1.1.81 2.22v3.3c0 .31.22.68.83.57A12.02 12.02 0 0 0 24 12C24 5.37 18.63 0 12 0z"/></svg>; }
function TgIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.25-1.97 9.29c-.14.66-.54.82-1.08.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12L7.17 13.96l-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.64 1.62z"/></svg>; }
function IgIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>; }
