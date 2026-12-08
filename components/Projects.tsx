"use client";
import { useRef, useState } from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useLanguage } from "@/contexts/LanguageContext";

const PROJECTS = [
  {
    num: "01",
    title: "Shop.uz",
    featured: true,
    desc: "Uzum Market uslubidagi to'liq funksional marketplace. Mahsulot katalogi, autentifikatsiya, savat va buyurtma tizimi.",
    tags: ["Next.js", "Node.js", "MongoDB", "Express", "JWT"],
    github: "https://github.com/shakhropov06-lang",
    accentColor: "#8b5cf6",
    // Gradient placeholder image colors
    gradient: "linear-gradient(135deg, #1a0533 0%, #2d1066 40%, #1e0d4e 70%, #0d0520 100%)",
    icon: "🛒",
  },
  {
    num: "02",
    title: "IT Korxona Tizimi",
    featured: true,
    desc: "IT kompaniya uchun to'liq boshqaruv paneli. Xodimlar, loyihalar, vazifalar va real-time bildirishnoma.",
    tags: ["Next.js", "Express", "PostgreSQL", "Docker", "Socket.io"],
    github: "https://github.com/shakhropov06-lang",
    accentColor: "#3b82f6",
    gradient: "linear-gradient(135deg, #031033 0%, #0a2866 40%, #061d4e 70%, #020a20 100%)",
    icon: "🏢",
  },
  {
    num: "03",
    title: "Mehmonxona Tizimi",
    featured: false,
    desc: "Xona band qilish, to'lov va mijozlar tarixini boshqaruvchi hotel management platforma.",
    tags: ["Next.js", "Node.js", "MySQL", "Vercel"],
    github: "https://github.com/shakhropov06-lang",
    accentColor: "#06b6d4",
    gradient: "linear-gradient(135deg, #031a1f 0%, #084d5e 40%, #052e3a 70%, #010d10 100%)",
    icon: "🏨",
  },
  {
    num: "04",
    title: "Task Manager",
    featured: false,
    desc: "Jamoa uchun vazifalarni boshqarish tizimi. Drag & drop, prioritet va deadline boshqaruvi.",
    tags: ["Next.js", "TypeScript", "Node.js", "MongoDB"],
    github: "https://github.com/shakhropov06-lang",
    accentColor: "#10b981",
    gradient: "linear-gradient(135deg, #011a0f 0%, #034d2a 40%, #022e1a 70%, #000d07 100%)",
    icon: "✅",
  },
];

/* Project image placeholder with animated UI mockup */
function ProjectMockup({ p }: { p: typeof PROJECTS[0] }) {
  return (
    <div style={{
      width: "100%",
      aspectRatio: "16/9",
      background: p.gradient,
      borderRadius: 12,
      overflow: "hidden",
      position: "relative",
      border: `1px solid ${p.accentColor}20`,
    }}>
      {/* Fake browser bar */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        height: 28,
        background: "rgba(0,0,0,.5)",
        borderBottom: `1px solid ${p.accentColor}20`,
        display: "flex", alignItems: "center", gap: 6, padding: "0 10px",
      }}>
        {["#ff5f57", "#febc2e", "#28c840"].map(c => (
          <span key={c} style={{ width: 8, height: 8, borderRadius: "50%", background: c, opacity: .7 }} />
        ))}
        <div style={{
          flex: 1, height: 14, marginLeft: 8,
          background: "rgba(255,255,255,.06)",
          borderRadius: 4,
        }} />
      </div>

      {/* Fake sidebar */}
      <div style={{
        position: "absolute", top: 28, left: 0, bottom: 0,
        width: 48,
        background: "rgba(0,0,0,.3)",
        borderRight: `1px solid ${p.accentColor}15`,
        display: "flex", flexDirection: "column", alignItems: "center",
        gap: 12, padding: "14px 0",
      }}>
        {[0,1,2,3,4].map(i => (
          <div key={i} style={{
            width: 24, height: 24, borderRadius: 6,
            background: i === 0 ? `${p.accentColor}30` : "rgba(255,255,255,.06)",
            border: i === 0 ? `1px solid ${p.accentColor}40` : "none",
          }} />
        ))}
      </div>

      {/* Main content area */}
      <div style={{
        position: "absolute", top: 28, left: 48, right: 0, bottom: 0,
        padding: "14px 16px",
        display: "flex", flexDirection: "column", gap: 10,
      }}>
        {/* Header row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ width: "35%", height: 12, background: `${p.accentColor}40`, borderRadius: 4 }} />
          <div style={{
            padding: "3px 10px", borderRadius: 5,
            background: `${p.accentColor}25`,
            border: `1px solid ${p.accentColor}40`,
            fontSize: 9, color: p.accentColor,
          }}>
            + Yangi
          </div>
        </div>

        {/* Cards grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[
            { v: "124", l: "Jami" },
            { v: "38", l: "Faol" },
            { v: "86", l: "Tayyor" },
          ].map(s => (
            <div key={s.l} style={{
              padding: "8px 10px",
              background: "rgba(255,255,255,.04)",
              border: `1px solid ${p.accentColor}15`,
              borderRadius: 8,
            }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: p.accentColor, fontFamily: "monospace" }}>{s.v}</div>
              <div style={{ fontSize: 9, color: "rgba(255,255,255,.3)", marginTop: 2 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* List rows */}
        {[1, .7, .5, .4].map((op, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "6px 8px",
            background: "rgba(255,255,255,.03)",
            borderRadius: 6, opacity: op,
          }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: p.accentColor, flexShrink: 0 }} />
            <div style={{ flex: 1, height: 7, background: "rgba(255,255,255,.1)", borderRadius: 3 }} />
            <div style={{ width: "20%", height: 7, background: `${p.accentColor}30`, borderRadius: 3 }} />
          </div>
        ))}
      </div>

      {/* Center icon overlay */}
      <div style={{
        position: "absolute", bottom: 12, right: 16,
        fontSize: 28, opacity: .15,
        userSelect: "none",
      }}>
        {p.icon}
      </div>

      {/* Glow dot */}
      <div style={{
        position: "absolute", top: "30%", right: "15%",
        width: 80, height: 80,
        background: `radial-gradient(circle, ${p.accentColor}25, transparent 70%)`,
        borderRadius: "50%",
        filter: "blur(12px)",
      }} />
    </div>
  );
}

function ProjectCard({ p, i }: { p: typeof PROJECTS[0]; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - .5) * 6;
    const y = ((e.clientY - r.top) / r.height - .5) * 4;
    el.style.transform = `perspective(1200px) rotateY(${x}deg) rotateX(${-y}deg) translateZ(4px)`;
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const onLeave = () => {
    const el = ref.current; if (!el) return;
    el.style.transform = "";
    setHovered(false);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={onLeave}
      className="card reveal"
      style={{
        padding: "24px",
        borderRadius: 16,
        transition: "transform .2s ease, border-color .25s, box-shadow .25s",
        transitionDelay: `${i * 60}ms`,
        borderColor: hovered ? `${p.accentColor}35` : undefined,
        boxShadow: hovered ? `0 20px 60px rgba(0,0,0,.4), 0 0 0 1px ${p.accentColor}20` : undefined,
      }}
    >
      {/* Image mockup */}
      <div style={{ marginBottom: 18 }}>
        <ProjectMockup p={p} />
      </div>

      {/* Title row */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
        <span className="mono" style={{ fontSize: 12, color: "var(--muted-2)" }}>{p.num}</span>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: "#f0f0fa", letterSpacing: "-.02em" }}>
          {p.title}
        </h3>
        {p.featured && (
          <span className="mono" style={{
            fontSize: 10, fontWeight: 600, letterSpacing: ".08em",
            textTransform: "uppercase",
            color: p.accentColor,
            background: `${p.accentColor}18`,
            border: `1px solid ${p.accentColor}35`,
            borderRadius: 5, padding: "2px 8px",
          }}>
            Featured
          </span>
        )}
      </div>

      {/* Description */}
      <p style={{ fontSize: 14.5, color: "rgba(107,107,154,.88)", lineHeight: 1.75, marginBottom: 14 }}>
        {p.desc}
      </p>

      {/* Tags */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 18 }}>
        {p.tags.map(t => (
          <span key={t} className="chip" style={{ fontSize: 12 }}>{t}</span>
        ))}
      </div>

      {/* Footer — no links */}
      <div style={{ borderTop: `1px solid var(--border)`, paddingTop: 14, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{
          fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
          color: p.accentColor, background: `${p.accentColor}12`,
          border: `1px solid ${p.accentColor}25`, borderRadius: 6, padding: "5px 12px",
        }}>
          {p.tags[0]}
        </span>
        <span style={{ fontSize: 12.5, color: "var(--muted)" }}>loyiha</span>
      </div>
    </div>
  );
}

export default function Projects() {
  const ref = useScrollAnimation();
  const { t } = useLanguage();
  
  return (
    <section id="projects" className="section-border" style={{ padding: "108px 0" }}>
      <div ref={ref} className="wrap reveal">
        <div className="reveal" style={{
          display: "flex", justifyContent: "space-between",
          alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 60,
        }}>
          <div>
            <span className="section-tag">03 — Portfolio</span>
            <h2 className="heading-lg">
              {t("projects.subtitle").split(" ")[0]} <span style={{
                background: "linear-gradient(135deg,#a78bfa,#60a5fa)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              }}>{t("projects.title").toLowerCase()}</span>
            </h2>
          </div>
        </div>

        {/* 2-column grid */}
        <div className="projects-grid" style={{
          display: "grid",
          gap: 20,
        }}>
          {PROJECTS.map((p, i) => <ProjectCard key={p.title} p={p} i={i} />)}
        </div>

      </div>

      {/* style — handled by globals.css */}
    </section>
  );
}


