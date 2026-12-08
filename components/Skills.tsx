"use client";
import { useRef } from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useLanguage } from "@/contexts/LanguageContext";

const TECH = [
  "HTML","CSS","JavaScript","TypeScript","React","Next.js",
  "Node.js","Express","REST API","MySQL","MongoDB","PostgreSQL",
  "Git","GitHub","Docker","Vercel","Figma","Postman",
];

function GlowCard({ children, delay, className = "" }: {
  children: React.ReactNode; delay?: number; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onMouseMove={onMove}
      className={`card ${className}`}
      style={{ padding: "24px 24px 28px", transitionDelay: delay ? `${delay}ms` : undefined }}>
      {children}
    </div>
  );
}

export default function Skills() {
  const ref = useScrollAnimation();
  const { t } = useLanguage();

  const CATS = [
    { title: t("skills.frontend"), icon: <FrontIcon />, color: "#8b5cf6",
      items: [{ n:"HTML / CSS",pct:90 },{ n:"JavaScript",pct:78 },{ n:"React",pct:72 }] },
    { title: t("skills.backend"), icon: <BackIcon />,  color: "#3b82f6",
      items: [{ n:"Node.js",pct:68 },{ n:"Express.js",pct:65 }] },
    { title: t("skills.database"), icon: <DBIcon />,    color: "#06b6d4",
      items: [{ n:"MySQL",pct:70 },{ n:"MongoDB",pct:65 },{ n:"PostgreSQL",pct:58 }] },
    { title: t("skills.tools"), icon: <ToolIcon />,  color: "#10b981",
      items: [{ n:"Git / GitHub",pct:80 },{ n:"Docker",pct:50 },{ n:"Vercel",pct:85 },{ n:"Postman",pct:72 },{ n:"Figma",pct:62 }] },
  ];

  return (
    <section id="skills" className="section-border" style={{ padding: "108px 0", background: "var(--bg-1)" }}>
      <div ref={ref} className="wrap reveal">
        <div className="reveal" style={{ marginBottom: 60 }}>
          <span className="section-tag">02 — Stack</span>
          <h2 className="heading-lg">
            {t("skills.title").slice(0, -3)}<span style={{
              background: "linear-gradient(135deg,#a78bfa,#60a5fa)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}>{t("skills.title").slice(-3)}</span>
          </h2>
        </div>

        <div className="skills-grid" style={{ display: "grid", gap: 16, marginBottom: 52 }}>
          {CATS.map((cat, ci) => (
            <GlowCard key={cat.title} delay={ci * 70} className="reveal">
              <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 22 }}>
                <span style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: `${cat.color}18`,
                  border: `1px solid ${cat.color}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: cat.color,
                }}>
                  {cat.icon}
                </span>
                <p className="mono" style={{ fontSize: 11.5, letterSpacing: ".1em", textTransform: "uppercase", color: cat.color }}>
                  {cat.title}
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {cat.items.map(item => (
                  <div key={item.n}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <span style={{ fontSize: 15, color: "#f0f0fa", fontWeight: 500 }}>{item.n}</span>
                      <span className="mono" style={{ fontSize: 12.5, color: "var(--muted)" }}>{item.pct}%</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </GlowCard>
          ))}
        </div>

        {/* Tech chips */}
        <div className="reveal">
          <p className="mono" style={{ fontSize: 11.5, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 16 }}>
            Ishlatilgan texnologiyalar
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 9 }}>
            {TECH.map(t => <span key={t} className="chip">{t}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}

function FrontIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 9-3 3 3 3"/><path d="m15 9 3 3-3 3"/></svg>; }
function BackIcon()  { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>; }
function DBIcon()    { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>; }
function ToolIcon()  { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>; }
