"use client";
import { useEffect, useRef } from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useLanguage } from "@/contexts/LanguageContext";

/* 3D tilt card */
function TiltCard({ children, style, className = "" }: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width  - .5) * 16;
    const y = ((e.clientY - r.top)  / r.height - .5) * 14;
    el.style.transform = `perspective(900px) rotateY(${x}deg) rotateX(${-y}deg) scale(1.02)`;
    el.style.boxShadow = `${-x * 1.5}px ${y * 1.5}px 40px rgba(139,92,246,.18)`;
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const onLeave = () => {
    const el = ref.current; if (!el) return;
    el.style.transform = "";
    el.style.boxShadow = "";
  };

  return (
    <div
      ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}
      className={`card ${className}`}
      style={{ transition: "transform .15s ease, box-shadow .15s ease", ...style }}
    >
      {children}
    </div>
  );
}

export default function About() {
  const ref = useScrollAnimation();
  const { t } = useLanguage();

  const INFO = [
    { k: t("about.info.location"), v: t("about.info.location.value"), Icon: PinIcon },
    { k: t("about.info.study"), v: t("about.info.study.value"), Icon: SchoolIcon },
    { k: t("about.info.experience"), v: t("about.info.experience.value"), Icon: ClockIcon },
    { k: t("about.info.languages"), v: t("about.info.languages.value"), Icon: GlobeIcon },
    { k: t("about.info.github"), v: t("about.info.github.value"), href: "https://github.com/shakhropov06-lang", Icon: GhIcon },
    { k: t("about.info.status"), v: t("about.info.status.value"), green: true, Icon: CheckIcon },
  ];

  const paragraphs = [
    { bold: t("about.p1.bold"), rest: t("about.p1.text") },
    { bold: t("about.p2.bold"), rest: t("about.p2.text") },
    { bold: t("about.p3.bold"), rest: t("about.p3.text") },
  ];

  return (
    <section id="about" className="section-border" style={{ padding: "108px 0" }}>
      <div ref={ref} className="wrap reveal">
        {/* Header */}
        <div className="reveal" style={{ marginBottom: 60 }}>
          <span className="section-tag">01 — {t("about.subtitle")}</span>
          <h2 className="heading-lg">
            {t("about.title").split(" ")[0]} <span style={{
              background: "linear-gradient(135deg,#a78bfa,#60a5fa)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}>{t("about.title").split(" ").slice(1).join(" ")}</span>
          </h2>
        </div>

        <div className="about-grid" style={{ display: "grid", gap: 48, alignItems: "start" }}>
          {/* Text */}
          <div>
            {paragraphs.map((t, i) => (
              <p key={i} className={`reveal d${i+1}`} style={{
                fontSize: 17, color: "rgba(107,107,154,.9)",
                lineHeight: 1.95, marginBottom: 22,
              }}>
                <strong style={{ color: "#f0f0fa", fontWeight: 600 }}>{t.bold}</strong>
                {t.rest}
              </p>
            ))}

            <div className="reveal d4" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 32 }}>
              {[
                { label: "GitHub",    href: "https://github.com/shakhropov06-lang",      I: GhIcon },
                { label: "Instagram", href: "https://instagram.com/shakhropov.213",      I: IgIcon },
                { label: "Telegram",  href: "https://t.me/shakhropov",                   I: TgIcon },
              ].map(s => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
                  className="btn btn-outline"
                  style={{
                    fontSize: 14, flex: "1 1 auto", minWidth: 0,
                    justifyContent: "center",
                    padding: "11px 12px",
                    gap: 7,
                  }}>
                  <s.I /> {s.label}
                </a>
              ))}
            </div>
          </div>

          {/* 3D tilt terminal card */}
          <TiltCard className="reveal d2">
            {/* macOS dots */}
            <div style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "13px 20px", borderBottom: "1px solid var(--border)",
              background: "var(--bg-3)",
            }}>
              {["#ff5f57","#febc2e","#28c840"].map(c => (
                <span key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c }} />
              ))}
              <span className="mono" style={{ fontSize: 12.5, color: "var(--muted)", marginLeft: 8 }}>
                ~/about.json
              </span>
            </div>

            {INFO.map((item, i) => (
              <div key={item.k} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "13px 20px", gap: 16,
                borderBottom: i < INFO.length - 1 ? "1px solid var(--border)" : "none",
                transition: "background .2s",
              }}
                onMouseEnter={e => (e.currentTarget.style.background = "rgba(139,92,246,.04)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <span style={{ color: "var(--muted-2)", display: "flex" }}><item.Icon /></span>
                  <span className="mono" style={{ fontSize: 13, color: "var(--muted-2)" }}>&quot;{item.k}&quot;</span>
                </div>
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: 14, fontWeight: 500, color: "var(--purple)", textDecoration: "none" }}>
                    {item.v}
                  </a>
                ) : (
                  <span style={{
                    fontSize: 14, fontWeight: 500, textAlign: "right",
                    color: item.green ? "var(--green)" : "#f0f0fa",
                    display: "flex", alignItems: "center", gap: 7,
                    wordBreak: "break-word", overflowWrap: "anywhere",
                  }}>
                    {item.green && <span className="status-dot" style={{ width: 7, height: 7 }} />}
                    {item.v}
                  </span>
                )}
              </div>
            ))}
          </TiltCard>
        </div>
      </div>

      <style>{`
        @media(max-width:480px){
          #about .card > div { padding: 10px 14px !important; }
        }
      `}</style>
    </section>
  );
}

function PinIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
function SchoolIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 10-10-8L2 10l10 8 10-8z"/><path d="M6 12v6c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2v-6"/></svg>; }
function ClockIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>; }
function GlobeIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>; }
function CheckIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>; }
function GhIcon()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.44 9.8 8.2 11.38.6.1.83-.26.83-.57v-2.24c-3.01.56-3.8-.73-4.04-1.41-.13-.34-.72-1.41-1.23-1.7-.42-.22-1.02-.78-.01-.79.94-.01 1.62.87 1.84 1.23 1.08 1.82 2.81 1.3 3.5.99.1-.78.42-1.3.76-1.6-2.67-.3-5.46-1.34-5.46-5.92 0-1.31.47-2.39 1.23-3.23-.12-.3-.54-1.53.12-3.18 0 0 1-.31 3.3 1.23a11.5 11.5 0 0 1 6 0C17 3.38 18 3.69 18 3.69c.66 1.65.24 2.88.12 3.18.76.84 1.23 1.9 1.23 3.23 0 4.61-2.81 5.62-5.48 5.92.44.38.81 1.1.81 2.22v3.3c0 .31.22.68.83.57A12.02 12.02 0 0 0 24 12C24 5.37 18.63 0 12 0z"/></svg>; }
function IgIcon()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>; }
function TgIcon()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.25-1.97 9.29c-.14.66-.54.82-1.08.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12L7.17 13.96l-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.64 1.62z"/></svg>; }
