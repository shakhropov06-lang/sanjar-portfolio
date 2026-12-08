"use client";
import { useEffect, useRef, useState } from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useLanguage } from "@/contexts/LanguageContext";

const SOCIALS = [
  {
    Icon: TgIcon,
    label: "Telegram",
    val: "@shakhropov",
    href: "https://t.me/shakhropov",
    color: "#06b6d4",
    bg: "rgba(6,182,212,.08)",
    border: "rgba(6,182,212,.2)",
    glow: "rgba(6,182,212,.25)",
    desc: "Tezkor muloqot uchun",
  },
  {
    Icon: IgIcon,
    label: "Instagram",
    val: "@shakhropov.213",
    href: "https://instagram.com/shakhropov.213",
    color: "#e1306c",
    bg: "rgba(225,48,108,.08)",
    border: "rgba(225,48,108,.2)",
    glow: "rgba(225,48,108,.25)",
    desc: "Kundalik hayot va loyihalar",
  },
  {
    Icon: GhIcon,
    label: "GitHub",
    val: "shakhropov06-lang",
    href: "https://github.com/shakhropov06-lang",
    color: "#f0f0fa",
    bg: "rgba(240,240,250,.06)",
    border: "rgba(240,240,250,.15)",
    glow: "rgba(240,240,250,.15)",
    desc: "Ochiq kodlarim va loyihalarim",
  },
];

/* Floating animated orbs */
function Orbs() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
      {[
        { w: 400, h: 400, top: "10%", left: "55%", c: "rgba(139,92,246,.06)", dur: "14s" },
        { w: 300, h: 300, top: "50%", left: "70%", c: "rgba(6,182,212,.05)", dur: "18s" },
        { w: 250, h: 250, top: "70%", left: "40%", c: "rgba(225,48,108,.04)", dur: "12s" },
      ].map((o, i) => (
        <div key={i} style={{
          position: "absolute", width: o.w, height: o.h,
          top: o.top, left: o.left,
          background: `radial-gradient(circle, ${o.c} 0%, transparent 70%)`,
          borderRadius: "50%", filter: "blur(40px)",
          animationName: i % 2 === 0 ? "auroraA" : "auroraB",
          animationDuration: o.dur,
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
        }} />
      ))}
    </div>
  );
}

/* Single social card with mouse-follow glow */
function SocialCard({ item, index }: { item: typeof SOCIALS[0]; index: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [hovered, setHovered] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  const onMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <a
      ref={ref}
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={onMouseMove}
      className={`reveal d${index + 1}`}
      style={{
        display: "flex", alignItems: "center", gap: 18,
        padding: "20px 22px",
        background: hovered ? item.bg : "var(--bg-2)",
        border: `1px solid ${hovered ? item.border : "var(--border)"}`,
        borderRadius: 16, textDecoration: "none",
        transition: "all .3s cubic-bezier(.16,1,.3,1)",
        transform: hovered ? "translateX(10px) scale(1.01)" : "translateX(0) scale(1)",
        boxShadow: hovered ? `0 12px 40px ${item.glow}, 0 0 0 1px ${item.border}` : "none",
        position: "relative", overflow: "hidden",
      }}
    >
      {/* Mouse-follow radial glow */}
      <div style={{
        position: "absolute", inset: 0, borderRadius: 16,
        background: `radial-gradient(180px circle at ${pos.x}% ${pos.y}%, ${item.bg}, transparent 80%)`,
        opacity: hovered ? 1 : 0,
        transition: "opacity .3s",
        pointerEvents: "none",
      }} />

      {/* Icon */}
      <span style={{
        width: 50, height: 50, borderRadius: 13, flexShrink: 0,
        background: hovered ? `${item.color}18` : "var(--bg-3)",
        border: `1.5px solid ${hovered ? item.color + "40" : "var(--border)"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: hovered ? item.color : "var(--muted)",
        transition: "all .3s",
        position: "relative", zIndex: 1,
      }}>
        <item.Icon />
      </span>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0, position: "relative", zIndex: 1 }}>
        <div style={{
          fontSize: 11, fontFamily: "'JetBrains Mono', monospace",
          color: hovered ? item.color : "var(--muted-2)",
          marginBottom: 3, transition: "color .3s", letterSpacing: ".08em",
        }}>
          {item.label}
        </div>
        <div style={{
          fontSize: 16, fontWeight: 600,
          color: hovered ? "#f0f0fa" : "rgba(240,240,250,.8)",
          transition: "color .3s",
        }}>
          {item.val}
        </div>
        <div style={{
          fontSize: 12.5, color: "var(--muted)",
          marginTop: 3, opacity: hovered ? 1 : 0.6,
          transition: "opacity .3s",
        }}>
          {item.desc}
        </div>
      </div>

      {/* Arrow */}
      <svg style={{
        color: hovered ? item.color : "var(--muted-2)",
        transition: "all .3s",
        transform: hovered ? "translate(2px, -2px)" : "translate(0,0)",
        flexShrink: 0, position: "relative", zIndex: 1,
      }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
        <polyline points="15 3 21 3 21 9"/>
        <line x1="10" y1="14" x2="21" y2="3"/>
      </svg>
    </a>
  );
}

/* Animated typing text */
function TypingText() {
  const texts = [
    "Loyiha haqida gaplashamizmi?",
    "Hamkorlik qilaylikmi?",
    "Freelance buyurtma berasizmi?",
    "Savol bormi? Yozing!",
  ];
  const [idx, setIdx] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [typing, setTyping] = useState(true);

  useEffect(() => {
    const full = texts[idx];
    const i = displayed.length;

    if (typing) {
      if (i < full.length) {
        const t = setTimeout(() => setDisplayed(full.slice(0, i + 1)), 45);
        return () => clearTimeout(t);
      } else {
        const t = setTimeout(() => setTyping(false), 2000);
        return () => clearTimeout(t);
      }
    } else {
      if (i > 0) {
        const t = setTimeout(() => setDisplayed(full.slice(0, i - 1)), 25);
        return () => clearTimeout(t);
      } else {
        const t = setTimeout(() => {
          setIdx(n => (n + 1) % texts.length);
          setTyping(true);
        }, 120);
        return () => clearTimeout(t);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayed, typing, idx]);

  return (
    <div style={{
      fontSize: "clamp(1.1rem, 2.5vw, 1.5rem)",
      fontWeight: 700, color: "#f0f0fa",
      fontFamily: "'JetBrains Mono', monospace",
      marginBottom: 16, minHeight: "2em",
    }}>
      {displayed}
      <span style={{
        display: "inline-block", width: 2, height: "0.9em",
        background: "#8b5cf6", marginLeft: 4,
        borderRadius: 2, verticalAlign: "middle",
        animationName: "blink", animationDuration: "1s",
        animationTimingFunction: "step-end", animationIterationCount: "infinite",
      }} />
    </div>
  );
}

export default function Contact() {
  const ref = useScrollAnimation();
  const { t } = useLanguage();

  return (
    <section id="contact" className="section-border" style={{ padding: "108px 0", position: "relative", overflow: "hidden" }}>
      <Orbs />

      <div ref={ref} className="wrap" style={{ position: "relative", zIndex: 1 }}>
        <div className="reveal" style={{ marginBottom: 60 }}>
          <span className="section-tag">05 — {t("contact.subtitle")}</span>
          <h2 className="heading-lg">
            {t("contact.title").substring(0, 3)}&apos;<span style={{
              background: "linear-gradient(135deg,#a78bfa,#60a5fa)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}>{t("contact.title").substring(3)}</span>
          </h2>
        </div>

        <div className="contact-grid" style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 64,
          alignItems: "center",
        }}>
          {/* Left — social cards */}
          <div>
            <div className="reveal" style={{ marginBottom: 40 }}>
              <TypingText />
              <p style={{ fontSize: 16, color: "rgba(107,107,154,.85)", lineHeight: 1.9 }}>
                Istalgan platforma orqali murojaat qiling —{" "}
                <strong style={{ color: "#f0f0fa" }}>24 soat ichida</strong> javob beraman.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {SOCIALS.map((item, i) => (
                <SocialCard key={item.label} item={item} index={i} />
              ))}
            </div>

            <div className="reveal" style={{
              display: "flex", alignItems: "center", gap: 10,
              marginTop: 20, padding: "13px 18px",
              background: "rgba(16,185,129,.06)",
              border: "1px solid rgba(16,185,129,.18)",
              borderRadius: 13,
            }}>
              <span className="status-dot" />
              <span style={{ fontSize: 14, color: "var(--green)", fontWeight: 500 }}>
                Hozir bo&apos;sh — yangi loyihalar uchun ochiqman
              </span>
            </div>
          </div>

          {/* Right — skills & availability card */}
          <div className="reveal" style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Availability card */}
            <div style={{
              padding: "24px 28px",
              background: "rgba(16,185,129,.05)",
              border: "1px solid rgba(16,185,129,.18)",
              borderRadius: 16,
              display: "flex", alignItems: "center", gap: 16,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                background: "rgba(16,185,129,.12)",
                border: "1px solid rgba(16,185,129,.25)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#10b981",
              }}>
                <AvailIcon />
              </div>
              <div>
                <div style={{ fontSize: 13, color: "#10b981", fontFamily: "'JetBrains Mono',monospace", marginBottom: 4 }}>
                  Status
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#f0f0fa" }}>
                  Hozir bo&apos;sh — ishga tayyor
                </div>
                <div style={{ fontSize: 13, color: "rgba(107,107,154,.8)", marginTop: 2 }}>
                  Freelance · Part-time · Full-time
                </div>
              </div>
            </div>

            {/* Response time */}
            <div style={{
              padding: "24px 28px",
              background: "rgba(59,130,246,.05)",
              border: "1px solid rgba(59,130,246,.18)",
              borderRadius: 16,
              display: "flex", alignItems: "center", gap: 16,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                background: "rgba(59,130,246,.12)",
                border: "1px solid rgba(59,130,246,.25)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#3b82f6",
              }}>
                <ClockIcon />
              </div>
              <div>
                <div style={{ fontSize: 13, color: "#3b82f6", fontFamily: "'JetBrains Mono',monospace", marginBottom: 4 }}>
                  Javob vaqti
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#f0f0fa" }}>
                  24 soat ichida
                </div>
                <div style={{ fontSize: 13, color: "rgba(107,107,154,.8)", marginTop: 2 }}>
                  Telegram orqali tezroq
                </div>
              </div>
            </div>

            {/* Stack */}
            <div style={{
              padding: "24px 28px",
              background: "var(--bg-2)",
              border: "1px solid var(--border)",
              borderRadius: 16,
            }}>
              <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "'JetBrains Mono',monospace", marginBottom: 16 }}>
                {"// asosiy texnologiyalar"}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {[
                  { name: "React",      color: "#06b6d4" },
                  { name: "Next.js",    color: "#f0f0fa" },
                  { name: "Node.js",    color: "#10b981" },
                  { name: "TypeScript", color: "#3b82f6" },
                  { name: "MongoDB",    color: "#10b981" },
                  { name: "Tailwind",   color: "#06b6d4" },
                  { name: "Docker",     color: "#3b82f6" },
                  { name: "Git",        color: "#f97316" },
                ].map(t => (
                  <span key={t.name} style={{
                    fontSize: 12.5, fontWeight: 500,
                    color: t.color,
                    background: `${t.color}12`,
                    border: `1px solid ${t.color}28`,
                    borderRadius: 7, padding: "5px 12px",
                    fontFamily: "'JetBrains Mono',monospace",
                  }}>
                    {t.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Location */}
            <div style={{
              padding: "20px 28px",
              background: "rgba(139,92,246,.05)",
              border: "1px solid rgba(139,92,246,.15)",
              borderRadius: 16,
              display: "flex", alignItems: "center", gap: 16,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                background: "rgba(139,92,246,.12)",
                border: "1px solid rgba(139,92,246,.25)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#8b5cf6",
              }}>
                <LocationIcon />
              </div>
              <div>
                <div style={{ fontSize: 13, color: "#8b5cf6", fontFamily: "'JetBrains Mono',monospace", marginBottom: 4 }}>
                  Joylashuv
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#f0f0fa" }}>
                  Buxoro, O&apos;zbekiston
                </div>
                <div style={{ fontSize: 13, color: "rgba(107,107,154,.8)", marginTop: 2 }}>
                  Remote ishlashga tayyor
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* style — handled by globals.css */}
    </section>
  );
}

function TgIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.25-1.97 9.29c-.14.66-.54.82-1.08.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12L7.17 13.96l-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.64 1.62z"/></svg>; }
function IgIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>; }
function GhIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.44 9.8 8.2 11.38.6.1.83-.26.83-.57v-2.24c-3.01.56-3.8-.73-4.04-1.41-.13-.34-.72-1.41-1.23-1.7-.42-.22-1.02-.78-.01-.79.94-.01 1.62.87 1.84 1.23 1.08 1.82 2.81 1.3 3.5.99.1-.78.42-1.3.76-1.6-2.67-.3-5.46-1.34-5.46-5.92 0-1.31.47-2.39 1.23-3.23-.12-.3-.54-1.53.12-3.18 0 0 1-.31 3.3 1.23a11.5 11.5 0 0 1 6 0C17 3.38 18 3.69 18 3.69c.66 1.65.24 2.88.12 3.18.76.84 1.23 1.9 1.23 3.23 0 4.61-2.81 5.62-5.48 5.92.44.38.81 1.1.81 2.22v3.3c0 .31.22.68.83.57A12.02 12.02 0 0 0 24 12C24 5.37 18.63 0 12 0z"/></svg>; }
function AvailIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>; }
function ClockIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>; }
function LocationIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
