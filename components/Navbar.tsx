"use client";
import { useEffect, useState, useRef } from "react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";

/* ── Mini Saturn Canvas ── */
function MiniSaturn() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef    = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext("2d")!;
    const S = 30;
    canvas.width  = S;
    canvas.height = S;
    const cx = S / 2, cy = S / 2;
    let angle = 0;

    const draw = () => {
      ctx.clearRect(0, 0, S, S);

      // — Back half of ring (behind sphere) —
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.38);
      ctx.scale(1, 0.36);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI); // back half
      ctx.strokeStyle = "rgba(180,140,60,0.45)";
      ctx.lineWidth   = 2;
      ctx.stroke();
      ctx.restore();

      // — Saturn sphere — real Saturn colors: tan/gold/brown bands —
      const sphere = ctx.createRadialGradient(cx - 2.5, cy - 2.5, 0.5, cx, cy, 8.5);
      sphere.addColorStop(0,   "#f5e6b0"); // bright highlight
      sphere.addColorStop(0.2, "#e8c87a"); // golden tan
      sphere.addColorStop(0.5, "#c9a24a"); // warm gold
      sphere.addColorStop(0.75,"#a07830"); // brown band
      sphere.addColorStop(1,   "#5c3d10"); // dark edge
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = sphere;
      ctx.fill();

      // — Subtle band lines on sphere —
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.clip();
      // light band
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, 8.5, 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(245,230,160,0.18)";
      ctx.fill();
      // dark band
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2.5, 8.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(80,40,10,0.22)";
      ctx.fill();
      ctx.restore();

      // — Front half of ring (over sphere) —
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.38);
      ctx.scale(1, 0.36);
      ctx.beginPath();
      ctx.arc(0, 0, 12, Math.PI, Math.PI * 2); // front half
      // Ring gradient: golden/tan color
      const rg = ctx.createLinearGradient(-12, 0, 12, 0);
      rg.addColorStop(0,   "rgba(200,160,60,0.9)");
      rg.addColorStop(0.5, "rgba(240,200,100,1)");
      rg.addColorStop(1,   "rgba(180,130,50,0.8)");
      ctx.strokeStyle = rg;
      ctx.lineWidth   = 2.2;
      ctx.stroke();
      ctx.restore();

      // — Orbiting dot —
      const dx  = Math.cos(angle) * 12;
      const dy  = Math.sin(angle) * 12 * 0.36;
      const rdx = dx * Math.cos(-0.38) - dy * Math.sin(-0.38);
      const rdy = dx * Math.sin(-0.38) + dy * Math.cos(-0.38);
      const inFront = Math.cos(angle) > 0;
      ctx.beginPath();
      ctx.arc(cx + rdx, cy + rdy, inFront ? 2 : 1.4, 0, Math.PI * 2);
      ctx.fillStyle = inFront
        ? "rgba(255,230,120,0.95)"
        : "rgba(140,100,30,0.5)";
      ctx.fill();

      angle += 0.022;
      rafRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 30, height: 30, display: "block" }}
    />
  );
}

const LINKS = [
  { id: "home",      key: "nav.home" },
  { id: "about",     key: "nav.about" },
  { id: "skills",    key: "nav.skills" },
  { id: "projects",  key: "nav.projects" },
  { id: "education", key: "nav.education" },
  { id: "contact",   key: "nav.contact" },
];

export default function Navbar() {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [active,   setActive]   = useState("home");
  const [mOpen,    setMOpen]    = useState(false);
  const [entered,  setEntered]  = useState(false);
  const pillRef    = useRef<HTMLSpanElement>(null);
  const navRef     = useRef<HTMLDivElement>(null);

  /* entrance + scroll */
  useEffect(() => {
    setTimeout(() => setEntered(true), 200);
    const fn = () => {
      setScrolled(window.scrollY > 60);
      for (const l of [...LINKS].reverse()) {
        const el = document.getElementById(l.id);
        if (el && window.scrollY >= el.offsetTop - 160) { setActive(l.id); break; }
      }
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  /* sliding active pill */
  useEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    const btn = nav.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!btn) return;
    const nr = nav.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    pill.style.width     = `${br.width}px`;
    pill.style.transform = `translateX(${br.left - nr.left}px)`;
  }, [active, entered]);

  const go = (id: string) => {
    setMOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <style>{`
        /* ── Floating pill navbar ── */
        .fnav-wrap {
          position: fixed;
          top: 20px;
          left: 50%;
          transform: translateX(-50%) translateY(-120px);
          z-index: 200;
          transition: transform .65s cubic-bezier(.16,1,.3,1);
          width: max-content;
          max-width: calc(100vw - 32px);
        }
        .fnav-wrap.in {
          transform: translateX(-50%) translateY(0);
        }

        /* pill container */
        .fnav {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 6px 8px;
          border-radius: 99px;
          background: rgba(7, 7, 18, 0.55);
          border: 1px solid rgba(255,255,255,0.09);
          backdrop-filter: blur(20px) saturate(180%);
          -webkit-backdrop-filter: blur(20px) saturate(180%);
          box-shadow:
            0 4px 24px rgba(0,0,0,0.4),
            0 0 0 0 rgba(139,92,246,0);
          transition: box-shadow .4s, border-color .4s, background .4s;
          position: relative;
        }
        .fnav.glow {
          border-color: rgba(139,92,246,0.22);
          box-shadow:
            0 8px 40px rgba(0,0,0,0.5),
            0 0 60px rgba(139,92,246,0.12),
            inset 0 1px 0 rgba(255,255,255,0.06);
        }

        /* logo inside pill */
        .fnav-logo {
          display: flex; align-items: center; gap: 8px;
          padding: 4px 14px 4px 6px;
          margin-right: 4px;
          border-right: 1px solid rgba(255,255,255,0.08);
          background: none; border-top: none; border-bottom: none;
          border-left: none;
          cursor: inherit; font-family: inherit;
        }
        .fnav-logo-sq {
          width: 30px; height: 30px; border-radius: 8px;
          background: rgba(30,20,5,0.85);
          border: 1px solid rgba(200,160,60,0.4);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 0 14px rgba(200,160,60,0.25);
          transition: transform .3s cubic-bezier(.16,1,.3,1), box-shadow .3s;
          flex-shrink: 0; overflow: hidden;
        }
        .fnav-logo:hover .fnav-logo-sq {
          transform: rotate(-10deg) scale(1.12);
          box-shadow: 0 0 28px rgba(139,92,246,0.8);
        }
        .fnav-logo-name {
          font-size: 14.5px; font-weight: 800;
          color: #f0f0fa; letter-spacing: -.02em;
        }
        .fnav-dot { color: #8b5cf6; }

        /* sliding pill bg */
        .fnav-pill-bg {
          position: absolute;
          left: 0; top: 50%; translate: 0 -50%;
          height: 32px; border-radius: 99px;
          background: rgba(139,92,246,0.14);
          border: 1px solid rgba(139,92,246,0.24);
          pointer-events: none;
          transition: transform .35s cubic-bezier(.16,1,.3,1),
                      width .35s cubic-bezier(.16,1,.3,1),
                      opacity .2s;
          opacity: 0;
        }
        .fnav-pill-bg.visible { opacity: 1; }

        /* links */
        .fnav-link {
          position: relative; z-index: 1;
          font-size: 13.5px; font-weight: 400;
          color: rgba(107,107,154,0.9);
          padding: 6px 14px; border-radius: 99px;
          background: none; border: none;
          cursor: inherit; font-family: inherit;
          transition: color .2s; white-space: nowrap;
        }
        .fnav-link:hover { color: #f0f0fa; font-weight: 500; }
        .fnav-link.active { color: #f0f0fa; font-weight: 600; }

        /* CTA */
        .fnav-cta {
          display: flex; align-items: center; gap: 7px;
          font-size: 13px; font-weight: 600;
          padding: 8px 18px; border-radius: 99px;
          background: linear-gradient(135deg, #8b5cf6, #3b82f6);
          color: #fff; border: none; text-decoration: none;
          cursor: inherit; font-family: inherit; white-space: nowrap;
          margin-left: 4px;
          box-shadow: 0 4px 16px rgba(139,92,246,0.4);
          transition: box-shadow .25s, transform .25s;
          position: relative; overflow: hidden;
        }
        .fnav-cta::before {
          content: ''; position: absolute; inset: 0;
          background: rgba(255,255,255,0); transition: background .25s;
        }
        .fnav-cta:hover { transform: scale(1.04); box-shadow: 0 4px 28px rgba(139,92,246,0.65); }
        .fnav-cta:hover::before { background: rgba(255,255,255,0.08); }

        /* mobile name badge */
        .fnav-mobile-badge {
          display: none;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 99px;
          background: rgba(139,92,246,0.1);
          border: 1px solid rgba(139,92,246,0.22);
          flex: 1;
          min-width: 0;
        }
        .fnav-mobile-badge-name {
          font-size: 13px; font-weight: 700;
          color: #f0f0fa; letter-spacing: -.01em;
          white-space: nowrap;
        }
        .fnav-mobile-badge-role {
          font-size: 11px; font-weight: 500;
          color: rgba(139,92,246,0.9);
          font-family: 'JetBrains Mono', monospace;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* mobile hamburger */
        .fnav-burger {
          display: none; flex-direction: column; gap: 5px;
          padding: 6px 10px; background: none; border: none; cursor: inherit;
        }
        .fnav-bar {
          display: block; width: 18px; height: 1.5px;
          background: #f0f0fa; border-radius: 2px; transition: all .25s;
        }

        @media(max-width:860px) {
          .fnav-links-group { display: none !important; }
          .fnav > .fnav-cta { display: none !important; }
          .fnav-burger { display: flex !important; }
          .fnav-logo-name { display: none; }
          .fnav-logo { border-right: none !important; padding-right: 6px !important; }
          .fnav-mobile-badge { display: flex !important; }
        }

        /* mobile drawer */
        .fnav-drawer {
          position: fixed;
          top: 74px; left: 50%; translate: -50% 0;
          width: max-content; min-width: 200px;
          max-width: calc(100vw - 32px);
          background: rgba(7,7,18,0.95);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 20px;
          backdrop-filter: blur(24px);
          overflow: hidden;
          max-height: 0;
          opacity: 0;
          z-index: 199;
          transition: max-height .35s ease, opacity .3s;
        }
        .fnav-drawer.open { max-height: 500px; opacity: 1; }
        .fnav-drawer-inner { padding: 10px 12px 14px; }
        .fnav-mobile-btn {
          display: flex; align-items: center; gap: 12px; width: 100%;
          background: none; border: none; cursor: inherit; font-family: inherit;
          padding: 11px 14px; border-radius: 12px; font-size: 15px;
          transition: all .2s; text-align: left;
        }
        .fnav-mobile-btn:hover, .fnav-mobile-btn.active { background: rgba(139,92,246,0.12); color: #f0f0fa; }
      `}</style>

      {/* ── Floating pill ── */}
      <div className={`fnav-wrap ${entered ? "in" : ""}`}>
        <nav className={`fnav ${scrolled ? "glow" : ""}`}>
          {/* Logo */}
          <button onClick={() => go("home")} className="fnav-logo">
            <span className="fnav-logo-sq">
              <MiniSaturn />
            </span>
            <span className="fnav-logo-name">Sanjar<span className="fnav-dot">.</span></span>
          </button>

          {/* Desktop links */}
          <div
            ref={navRef}
            className="fnav-links-group"
            style={{ display: "flex", alignItems: "center", gap: 2, position: "relative" }}
          >
            {/* sliding bg pill */}
            <span
              ref={pillRef}
              className={`fnav-pill-bg ${entered ? "visible" : ""}`}
            />
            {LINKS.map(l => (
              <button
                key={l.id}
                data-id={l.id}
                onClick={() => go(l.id)}
                className={`fnav-link ${active === l.id ? "active" : ""}`}
              >
                {t(l.key)}
              </button>
            ))}
          </div>

          {/* Mobile: name badge */}
          <div className="fnav-mobile-badge">
            <div>
              <div className="fnav-mobile-badge-name">Sh. Sanjar</div>
            </div>
          </div>

          {/* Language Switcher */}
          <div style={{ marginLeft: "8px" }}>
            <LanguageSwitcher />
          </div>

          {/* CTA — desktop only */}
          <a
            href="https://github.com/shakhropov06-lang"
            target="_blank" rel="noopener noreferrer"
            className="fnav-cta"
          >
            <GhIcon /> GitHub
          </a>

          {/* Burger */}
          <button
            className="fnav-burger"
            onClick={() => setMOpen(!mOpen)}
            aria-label="menu"
          >
            {[0,1,2].map(i => (
              <span key={i} className="fnav-bar" style={{
                transform: mOpen
                  ? i===0 ? "rotate(45deg) translate(3.5px,3.5px)"
                  : i===1 ? "scaleX(0)"
                  : "rotate(-45deg) translate(3.5px,-3.5px)"
                  : "none",
                opacity: mOpen && i===1 ? 0 : 1,
              }} />
            ))}
          </button>
        </nav>
      </div>

      {/* Mobile drawer */}
      <div className={`fnav-drawer ${mOpen ? "open" : ""}`}>
        <div className="fnav-drawer-inner">
          {LINKS.map(l => (
            <button
              key={l.id}
              onClick={() => go(l.id)}
              className={`fnav-mobile-btn ${active === l.id ? "active" : ""}`}
              style={{ color: active===l.id ? "#f0f0fa" : "rgba(107,107,154,.9)", fontWeight: active===l.id ? 600 : 400 }}
            >
              <span style={{
                width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                background: active===l.id ? "#8b5cf6" : "rgba(107,107,154,.4)",
                boxShadow: active===l.id ? "0 0 8px #8b5cf6" : "none",
              }} />
              {t(l.key)}
            </button>
          ))}
          <div style={{ marginTop: 8, padding: "0 2px" }}>
            <a href="https://github.com/shakhropov06-lang" target="_blank" rel="noopener noreferrer"
              className="fnav-cta" style={{ width: "100%", justifyContent: "center" }}>
              <GhIcon /> GitHub
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

function GhIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.44 9.8 8.2 11.38.6.1.83-.26.83-.57v-2.24c-3.01.56-3.8-.73-4.04-1.41-.13-.34-.72-1.41-1.23-1.7-.42-.22-1.02-.78-.01-.79.94-.01 1.62.87 1.84 1.23 1.08 1.82 2.81 1.3 3.5.99.1-.78.42-1.3.76-1.6-2.67-.3-5.46-1.34-5.46-5.92 0-1.31.47-2.39 1.23-3.23-.12-.3-.54-1.53.12-3.18 0 0 1-.31 3.3 1.23a11.5 11.5 0 0 1 6 0C17 3.38 18 3.69 18 3.69c.66 1.65.24 2.88.12 3.18.76.84 1.23 1.9 1.23 3.23 0 4.61-2.81 5.62-5.48 5.92.44.38.81 1.1.81 2.22v3.3c0 .31.22.68.83.57A12.02 12.02 0 0 0 24 12C24 5.37 18.63 0 12 0z"/>
    </svg>
  );
}
