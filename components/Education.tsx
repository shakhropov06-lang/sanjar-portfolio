"use client";
import { useRef } from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useLanguage } from "@/contexts/LanguageContext";

function GlowCard({ children, style, delay, className = "" }: {
  children: React.ReactNode; style?: React.CSSProperties; delay?: number; className?: string;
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
      style={{ ...style, transitionDelay: delay ? `${delay}ms` : undefined }}>
      {children}
    </div>
  );
}

export default function Education() {
  const ref = useScrollAnimation();
  const { t } = useLanguage();

  return (
    <section id="education" className="section-border" style={{ padding: "108px 0", background: "var(--bg-1)" }}>
      <div ref={ref} className="wrap reveal">
        <div className="reveal" style={{ marginBottom: 60 }}>
          <span className="section-tag">04 — {t("education.subtitle")}</span>
          <h2 className="heading-lg">
            {t("education.title").substring(0, 2)}&apos;<span style={{
              background: "linear-gradient(135deg,#a78bfa,#60a5fa)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}>{t("education.title").substring(2)}</span>
          </h2>
        </div>

        <div className="education-grid" style={{ display: "grid", gridTemplateColumns: "1.25fr .75fr", gap: 20, alignItems: "start" }}>
          {/* Main card */}
          <GlowCard className="reveal" style={{ overflow: "hidden" }}>
            {/* Terminal header */}
            <div style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "13px 20px", background: "var(--bg-3)",
              borderBottom: "1px solid var(--border)",
            }}>
              {["#ff5f57","#febc2e","#28c840"].map(c => (
                <span key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c }} />
              ))}
              <span className="mono" style={{ fontSize: 12.5, color: "var(--muted)", marginLeft: 8 }}>
                ~/education.log
              </span>
              <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
                <span className="status-dot" style={{ width: 7, height: 7 }} />
                <span className="mono" style={{ fontSize: 11, color: "var(--green)" }}>active</span>
              </span>
            </div>

            <div style={{ padding: "26px 28px 30px" }}>
              <div style={{ display: "flex", gap: 16, alignItems: "flex-start", marginBottom: 22 }}>
                <div style={{
                  width: 50, height: 50, flexShrink: 0, borderRadius: 13,
                  background: "rgba(139,92,246,.12)", border: "1px solid rgba(139,92,246,.22)",
                  display: "flex", alignItems: "center", justifyContent: "center", color: "var(--purple)",
                }}>
                  <GradCapIcon />
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
                    <h3 style={{ fontSize: 21, fontWeight: 800, color: "#f0f0fa", letterSpacing: "-.025em" }}>IT Academy</h3>
                    <span className="chip">2025 — hozir</span>
                  </div>
                  <p style={{ fontSize: 14, color: "var(--purple)", fontWeight: 600 }}>Full-Stack Development</p>
                </div>
              </div>

              <p style={{ fontSize: 16, color: "rgba(107,107,154,.9)", lineHeight: 1.88, marginBottom: 22 }}>
                11 oy davomida frontend va backend ni birga o&apos;rgandim. Real loyihalar orqali amaliy tajriba ortirdim va{" "}
                <strong style={{ color: "#f0f0fa", fontWeight: 600 }}>10+ loyiha</strong> qurdim.
              </p>

              <div style={{ marginBottom: 22 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 9 }}>
                  <span className="mono" style={{ fontSize: 12.5, color: "var(--muted)" }}>Kurs jarayoni</span>
                  <span className="mono" style={{ fontSize: 12.5, color: "var(--purple)" }}>~75%</span>
                </div>
                <div className="bar-track" style={{ height: 6 }}>
                  <div className="bar-fill" style={{ width: "75%", height: "100%" }} />
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["HTML/CSS","JavaScript","React","Node.js","Express","MySQL","MongoDB","Git","Docker"].map(s => (
                  <span key={s} className="chip">{s}</span>
                ))}
              </div>
            </div>
          </GlowCard>

          {/* Right column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <GlowCard delay={80} className="reveal d2" style={{ padding: "22px 24px" }}>
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                <span style={{
                  width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                  background: "rgba(59,130,246,.1)", border: "1px solid rgba(59,130,246,.2)",
                  display: "flex", alignItems: "center", justifyContent: "center", color: "var(--blue)",
                }}>
                  <MonitorIcon />
                </span>
                <div>
                  <h4 style={{ fontSize: 15.5, fontWeight: 700, color: "#f0f0fa", marginBottom: 8 }}>
                    Mustaqil o&apos;rganish
                  </h4>
                  <p style={{ fontSize: 14, color: "rgba(107,107,154,.9)", lineHeight: 1.75 }}>
                    Rasmiy hujjatlar, YouTube va Stack Overflow orqali doimiy yangi texnologiyalar o&apos;rganaman.
                  </p>
                </div>
              </div>
            </GlowCard>

            <GlowCard delay={160} className="reveal d3" style={{ padding: "22px 24px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                <span style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: "rgba(6,182,212,.1)", border: "1px solid rgba(6,182,212,.2)",
                  display: "flex", alignItems: "center", justifyContent: "center", color: "var(--cyan)",
                }}>
                  <GlobeIcon />
                </span>
                <p className="mono" style={{ fontSize: 11.5, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--muted)" }}>
                  Tillar
                </p>
              </div>
              {[
                { lang: "O'zbek", level: "Ona tili",   pct: 100 },
                { lang: "Tojik",  level: "Ravon",       pct: 85 },
                { lang: "Ingliz", level: "O'rta (B1)",  pct: 55 },
              ].map(l => (
                <div key={l.lang} style={{ marginBottom: 15 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
                    <span style={{ fontSize: 15, fontWeight: 500, color: "#f0f0fa" }}>{l.lang}</span>
                    <span className="mono" style={{ fontSize: 12.5, color: "var(--muted)" }}>{l.level}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${l.pct}%` }} />
                  </div>
                </div>
              ))}
            </GlowCard>
          </div>
        </div>
      </div>

      {/* style — handled by globals.css */}
    </section>
  );
}

function GradCapIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m22 10-10-8L2 10l10 8 10-8z"/><path d="M6 12v6c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2v-6"/><path d="M22 10v6"/></svg>; }
function MonitorIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>; }
function GlobeIcon()   { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>; }
