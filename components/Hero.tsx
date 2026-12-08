"use client";
import { useEffect, useRef, useState } from "react";
import { useMagnetic } from "@/hooks/useMagnetic";
import { useLanguage } from "@/contexts/LanguageContext";

/* ══════════════════════════════════════════════
   SPLIT-FLAP display (aeroport doskasi uslubi)
══════════════════════════════════════════════ */
const CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./";

function SplitFlapChar({ target, delay = 0 }: { target: string; delay?: number }) {
  const [displayed, setDisplayed] = useState(" ");
  const rafRef  = useRef<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const timerRef = useRef<any>(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      const t = target.toUpperCase();
      const idx = CHARS.indexOf(t) === -1 ? 0 : CHARS.indexOf(t);
      let cur = 0;
      const speed = 38;

      const tick = () => {
        setDisplayed(CHARS[cur % CHARS.length]);
        if (CHARS[cur % CHARS.length] === CHARS[idx]) return;
        cur++;
        timerRef.current = setTimeout(tick, speed);
      };
      tick();
    }, delay);
    return () => {
      clearTimeout(timerRef.current);
      cancelAnimationFrame(rafRef.current!);
    };
  }, [target, delay]);

  return (
    <span style={{
      display: "inline-block",
      position: "relative",
      overflow: "hidden",
      lineHeight: 1,
    }}>
      {/* Flip card styling */}
      <span style={{
        display: "inline-block",
        minWidth: displayed === " " ? ".35em" : undefined,
        fontVariantNumeric: "tabular-nums",
      }}>
        {displayed === " " ? "\u00A0" : displayed}
      </span>
    </span>
  );
}

function SplitFlapWord({ word, baseDelay = 0, gradient = false }: {
  word: string; baseDelay?: number; gradient?: boolean;
}) {
  return (
    <span style={{
      display: "inline-flex",
      background: gradient
        ? "linear-gradient(135deg,#a78bfa 0%,#60a5fa 40%,#34d399 70%,#a78bfa 100%)"
        : "none",
      backgroundSize: gradient ? "300% 300%" : undefined,
      WebkitBackgroundClip: gradient ? "text" : undefined,
      WebkitTextFillColor: gradient ? "transparent" : undefined,
      backgroundClip: gradient ? "text" : undefined,
      animationName: gradient ? "gradMove" : undefined,
      animationDuration: gradient ? "6s" : undefined,
      animationTimingFunction: "ease",
      animationIterationCount: "infinite",
    }}>
      {word.split("").map((char, i) => (
        <SplitFlapChar key={i} target={char} delay={baseDelay + i * 55} />
      ))}
    </span>
  );
}

/* ══════════════════════════════════════════════
   NAME CHOREOGRAPHY LOOP
   SHAROPOV: chapdan kiradi → ongga chiqadi
   SANJAR:   pastdan kiradi → pastga chiqadi
   Synchronized loop, cheksiz
══════════════════════════════════════════════ */
type Phase = "enter" | "hold" | "exit" | "hidden";

function NameChoreography() {
  const [phase, setPhase] = useState<Phase>("hidden");

  useEffect(() => {
    let t1: ReturnType<typeof setTimeout>;
    let t2: ReturnType<typeof setTimeout>;
    let t3: ReturnType<typeof setTimeout>;
    let t4: ReturnType<typeof setTimeout>;

    const cycle = () => {
      setPhase("enter");
      t1 = setTimeout(() => setPhase("hold"),   680);
      t2 = setTimeout(() => setPhase("exit"),  2600);
      t3 = setTimeout(() => setPhase("hidden"), 3300);
      t4 = setTimeout(() => cycle(),            3700);
    };

    const init = setTimeout(() => cycle(), 350);

    return () => {
      clearTimeout(init);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  const ease = "cubic-bezier(.16,1,.3,1)";
  const dur  = ".68s";
  const fs   = "clamp(2.25rem, 7.2vw, 5.5rem)";

  const sharopovStyle: React.CSSProperties = {
    fontSize: fs, fontWeight: 900,
    letterSpacing: "-.04em", lineHeight: 1.05,
    color: "#f0f0fa", display: "block",
    willChange: "transform, opacity",
    transition: `transform ${dur} ${ease}, opacity .35s ease`,
    transform:
      phase === "enter" || phase === "hold" ? "translateX(0)"
      : phase === "exit"                    ? "translateX(110%)"
      : "translateX(-110%)",
    opacity: phase === "enter" || phase === "hold" ? 1 : 0,
  };

  const sanjarStyle: React.CSSProperties = {
    fontSize: fs, fontWeight: 900,
    letterSpacing: "-.04em", lineHeight: 1.05,
    display: "block",
    willChange: "transform, opacity",
    transition: `transform ${dur} ${ease}, opacity .35s ease`,
    transitionDelay: phase === "enter" ? ".1s" : "0s",
    transform:
      phase === "enter" || phase === "hold" ? "translateY(0)"
      : "translateY(110%)",
    opacity: phase === "enter" || phase === "hold" ? 1 : 0,
    background: "linear-gradient(135deg,#a78bfa 0%,#60a5fa 40%,#34d399 70%,#a78bfa 100%)",
    backgroundSize: "300% 300%",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
    animationName: "gradMove",
    animationDuration: "5s",
    animationTimingFunction: "ease",
    animationIterationCount: "infinite",
  };

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ overflow: "hidden", lineHeight: 1.05 }}>
        <div style={sharopovStyle}>SHAROPOV</div>
      </div>
      <div style={{ overflow: "hidden", lineHeight: 1.05 }}>
        <div style={sanjarStyle}>SANJAR</div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   ROLE — split-flap whole sentence flip
══════════════════════════════════════════════ */

function RoleSplitFlap() {
  const { t } = useLanguage();
  const [idx, setIdx] = useState(0);
  const [key, setKey] = useState(0);

  const ROLES = [
    t("hero.role1"),
    t("hero.role2"),
    t("hero.role3"),
    t("hero.role4"),
    t("hero.role5"),
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setIdx(i => (i + 1) % ROLES.length);
      setKey(k => k + 1);
    }, 3500);
    return () => clearInterval(timer);
  }, [ROLES.length]);

  const role = ROLES[idx];

  return (
    <div style={{
      display: "inline-flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 0,
      fontSize: "clamp(1.05rem, 2.6vw, 1.65rem)",
      fontWeight: 700,
      fontFamily: "'JetBrains Mono', monospace",
      letterSpacing: ".03em",
      minHeight: 52,
      maxWidth: "100%",
      overflow: "hidden",
    }}>
      {role.split("").map((char, i) => (
        <SplitFlapChar key={`${key}-${i}`} target={char} delay={i * 45} />
      ))}
      <span style={{
        display: "inline-block", width: 2, height: "0.85em",
        background: "#8b5cf6", marginLeft: 5,
        borderRadius: 2, animationName: "blink",
        animationDuration: "1.1s", animationTimingFunction: "step-end",
        animationIterationCount: "infinite",
      }} />
    </div>
  );
}

/* ══════════════════════════════════════════════
   PARTICLES
══════════════════════════════════════════════ */
function Particles() {
  const ref = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -999, y: -999 });

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;
    const resize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", e => { mouse.current = { x: e.clientX, y: e.clientY }; });
    window.addEventListener("touchmove", (e: TouchEvent) => {
      if (e.touches[0]) mouse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    window.addEventListener("mouseleave", () => { mouse.current = { x: -999, y: -999 }; });

    const pts = Array.from({ length: 45 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4,
      r: Math.random() * 1.8 + .5, o: Math.random() * .55 + .15,
    }));

    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const { x: mx, y: my } = mouse.current;
      for (const p of pts) {
        const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
        if (d < 130) { const a = Math.atan2(dy, dx), push = (130 - d) / 130; p.vx += Math.cos(a) * push * .055; p.vy += Math.sin(a) * push * .055; }
        p.vx *= .975; p.vy *= .975; p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < 120) { ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.strokeStyle = `rgba(139,92,246,${.16 * (1 - d / 120)})`; ctx.lineWidth = .7; ctx.stroke(); }
      }
      for (const p of pts) {
        const d = Math.hypot(p.x - mx, p.y - my); const near = d < 150;
        if (near) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.5, 0, Math.PI * 2); ctx.fillStyle = `rgba(139,92,246,${.13 * (1 - d / 150)})`; ctx.fill(); }
        ctx.beginPath(); ctx.arc(p.x, p.y, near ? p.r * 1.8 : p.r, 0, Math.PI * 2);
        ctx.fillStyle = near ? `rgba(196,181,253,${p.o + .3})` : `rgba(100,40,200,${p.o})`; ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={ref} style={{ position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:0 }} />;
}

/* ══════════════════════════════════════════════
   SATURN
══════════════════════════════════════════════ */
function Saturn() {
  return (
    <div className="saturn-wrap">
      <div className="orbit-ring orbit-1">
        <div className="orbit-dot" style={{ position:"absolute",top:"50%",left:"50%" }} />
      </div>
      <div className="orbit-ring orbit-2">
        <div className="orbit-dot orbit-dot-2" style={{ position:"absolute",top:"50%",left:"50%" }} />
      </div>
      <div className="orbit-ring orbit-3" />
      <div className="saturn-sphere" style={{ position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)" }}>
        <div style={{ position:"absolute",top:"15%",left:"18%",width:"32%",height:"20%",background:"radial-gradient(circle,rgba(255,255,255,.35),transparent)",borderRadius:"50%",filter:"blur(4px)" }} />
      </div>
      {/* Fixed positions — no Math.random(), no float precision issues */}
      {[
        { text:"React",   x:150,   y:0,    dur:"3.5s", delay:"0s"   },
        { text:"Node.js", x:46,    y:-54,  dur:"4.2s", delay:"0.4s" },
        { text:"MongoDB", x:-121,  y:-34,  dur:"3.8s", delay:"0.8s" },
        { text:"Docker",  x:-121,  y:34,   dur:"4.6s", delay:"0.2s" },
        { text:"Vercel",  x:46,    y:54,   dur:"3.2s", delay:"1.2s" },
      ].map(({ text, x, y, dur, delay }) => (
        <div key={text} style={{
          position:"absolute",top:"50%",left:"50%",
          transform:`translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
          fontFamily:"'JetBrains Mono',monospace",fontSize:10,fontWeight:600,
          color:"rgba(196,181,253,.85)",padding:"3px 9px",borderRadius:99,
          background:"rgba(139,92,246,.12)",border:"1px solid rgba(139,92,246,.22)",
          whiteSpace:"nowrap",zIndex:3,pointerEvents:"none",
          animationName:"floatA",animationDuration:dur,
          animationTimingFunction:"ease-in-out",animationIterationCount:"infinite",
          animationDelay:delay,
        }}>{text}</div>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════
   HERO
══════════════════════════════════════════════ */

function CountUp({ target, suffix, symbol, trigger }: { target: number; suffix: string; symbol?: string; trigger: boolean }) {
  const [val, setVal] = useState(0);
  const rafRef  = useRef<number>(0);
  const started = useRef(false);

  useEffect(() => {
    if (!trigger || started.current) return;
    started.current = true;

    // Kichik delay — DOM ready bo'lishi uchun
    const delay = setTimeout(() => {
      const duration = 1600;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed  = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased    = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        setVal(Math.round(eased * target));
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setVal(target);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    }, 400);

    return () => {
      clearTimeout(delay);
      cancelAnimationFrame(rafRef.current);
    };
  }, [trigger, target]);

  if (symbol) return <>{symbol}</>;
  return <>{val}{suffix}</>;
}

export default function Hero({ triggerReveal = false }: { triggerReveal?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  const STATS = [
    { n: 10, suffix: "+", key: "hero.stat1" },
    { n: 11, suffix: "", key: "hero.stat2" },
    { n: 3, suffix: "+", key: "hero.stat3" },
    { n: 99, suffix: "+", key: "hero.stat4", symbol: "∞" },
  ];

  useEffect(() => {
    if (!triggerReveal) return;
    const el = ref.current; if (!el) return;
    el.querySelectorAll<HTMLElement>(".reveal").forEach((c, i) => {
      setTimeout(() => c.classList.add("on"), 200 + i * 110);
    });
  }, [triggerReveal]);

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section id="home" style={{ position:"relative",minHeight:"100vh",display:"flex",flexDirection:"column",justifyContent:"center",overflow:"hidden" }}>
      <Particles />

      {/* Aurora blobs */}
      <div style={{ position:"absolute",inset:0,overflow:"hidden",pointerEvents:"none",zIndex:0 }}>
        {[
          { w:700,h:700,top:"-10%",left:"20%",c:"rgba(139,92,246,.1)",a:"auroraA",d:"14s" },
          { w:600,h:600,bottom:"-15%",right:"5%",c:"rgba(59,130,246,.08)",a:"auroraB",d:"18s" },
          { w:400,h:400,top:"40%",left:"-5%",c:"rgba(6,182,212,.06)",a:"auroraC",d:"12s" },
        ].map((b, i) => (
          <div key={i} style={{
            position:"absolute", width:b.w, height:b.h,
            top:b.top, left:b.left, bottom:b.bottom, right:b.right,
            background:`radial-gradient(circle,${b.c} 0%,transparent 70%)`,
            borderRadius:"50%", filter:"blur(50px)",
            animationName:b.a, animationDuration:b.d,
            animationTimingFunction:"ease-in-out", animationIterationCount:"infinite",
          }} />
        ))}
      </div>

      {/* Floating code badges */}
      <div className="badge badge-a" style={{ top:"18%",right:"6%",zIndex:2 }}>
        <CodeIcon /> const dev = &quot;Sanjar&quot;
      </div>
      <div className="badge badge-b" style={{ top:"52%",right:"3%",zIndex:2 }}>
        <GitIcon /> git push origin main
      </div>
      <div className="badge badge-c" style={{ top:"76%",right:"10%",zIndex:2 }}>
        <RocketIcon /> npm run deploy ✓
      </div>

      {/* Main grid */}
      <div ref={ref} className="wrap hero-grid" style={{
        position:"relative", zIndex:1,
        paddingTop:"clamp(96px, 12vw, 150px)", paddingBottom:"clamp(20px, 4vw, 40px)",
        display:"grid",
        alignItems:"center",
      }}>
        {/* ── Left ── */}
        <div className="hero-text-col" style={{ minWidth: 0, maxWidth: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          {/* Status */}
          <div className="reveal" style={{ marginBottom:36, position:"relative", zIndex:5 }}>
            <span style={{
              display:"inline-flex",alignItems:"center",gap:9,
              background:"rgba(139,92,246,.07)",
              border:"1px solid rgba(139,92,246,.18)",
              borderRadius:99,padding:"7px 18px",
              fontSize:13,color:"rgba(196,181,253,.88)",
              fontFamily:"'JetBrains Mono',monospace",letterSpacing:".02em",
            }}>
              <span className="status-dot" />
              {t("hero.location")}
            </span>
          </div>

          {/* Mono prefix */}
          <div className="reveal" style={{ marginBottom:10, width:"100%" }}>
            <span style={{
              fontFamily:"'JetBrains Mono',monospace",
              fontSize:14,color:"rgba(107,107,154,.8)",letterSpacing:".05em",
            }}>
              <span style={{ color:"#8b5cf6" }}>~/</span> {t("hero.greeting")}
            </span>
          </div>

          {/* ✦ NAME — choreography loop */}
          <NameChoreography />

          {/* ✦ Split-flap ROLE — gap */}
          <div className="reveal" style={{ marginBottom:32, marginTop:18 }}>
            <RoleSplitFlap />
          </div>

          {/* Description */}
          <p className="reveal hero-desc" style={{
            fontSize:16.5, color:"rgba(107,107,154,.9)",
            lineHeight:2, maxWidth:480, marginBottom:48,
            width:"100%",
          }}>
            {t("hero.description")}
          </p>

          {/* CTAs */}
          <div className="reveal" style={{ display:"flex",flexWrap:"wrap",gap:14,marginBottom:40, width:"100%" }}>
            <button 
              className="btn btn-primary magnetic-btn" 
              onClick={() => go("projects")}
              onMouseMove={(e) => {
                if (window.innerWidth < 900) return;
                const btn = e.currentTarget;
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translate(0, 0)';
              }}
              style={{ 
                fontSize:15.5,
                padding:"13px 28px",
                transition: "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s"
              }}>
              {t("hero.cta")} <ArrowRight />
            </button>
          </div>

          {/* Social links */}
          <div className="reveal hero-socials" style={{ display:"flex",alignItems:"center",gap:12,marginBottom:24,flexWrap:"wrap", justifyContent:"flex-start" }}>
            <span style={{ fontSize:12.5,color:"rgba(107,107,154,.6)",fontFamily:"'JetBrains Mono',monospace",letterSpacing:".05em" }}>
              {"// bog'lanish"}
            </span>
            <div style={{ flex:1,height:1,background:"linear-gradient(90deg,rgba(139,92,246,.3),transparent)" }} />
            {[
              { href:"https://t.me/shakhropov",             Icon:TgIcon,  color:"#06b6d4", glow:"rgba(6,182,212,.35)",   label:"Telegram"  },
              { href:"https://instagram.com/shakhropov.213", Icon:IgIcon,  color:"#e1306c", glow:"rgba(225,48,108,.35)",  label:"Instagram" },
              { href:"https://github.com/shakhropov06-lang", Icon:GhIcon2, color:"#f0f0fa", glow:"rgba(240,240,250,.2)",  label:"GitHub"    },
            ].map(({ href, Icon, color, glow, label }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" title={label}
                style={{
                  width:44,height:44,borderRadius:12,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  color,background:`${color}12`,
                  border:`1px solid ${color}30`,
                  textDecoration:"none",
                  transition:"all .25s cubic-bezier(.16,1,.3,1)",
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLAnchorElement;
                  el.style.transform="translateY(-3px) scale(1.1)";
                  el.style.boxShadow=`0 8px 24px ${glow}`;
                  el.style.borderColor=`${color}60`;
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLAnchorElement;
                  el.style.transform="translateY(0) scale(1)";
                  el.style.boxShadow="none";
                  el.style.borderColor=`${color}30`;
                }}
              >
                <Icon />
              </a>
            ))}
          </div>

        </div>

        {/* ── Right — Saturn ── */}
        <div className="reveal saturn-col" style={{ display:"flex", justifyContent:"center", alignItems:"center", minWidth: 0 }}>
          <Saturn />
        </div>
      </div>

      {/* Stats — outside hero-grid, full width, centered */}
      <div className="wrap" style={{ position:"relative", zIndex:1, paddingBottom:"clamp(48px,7vw,80px)" }}>
        <div className="hero-stats" style={{ display:"grid", gap:16 }}>
          {STATS.map((s, i) => (
            <div key={i} className="hero-stat-item" style={{
              padding:"36px 0",
              display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center",
              gap:8,
            }}>
              <div style={{
                fontSize:"clamp(2.4rem,4vw,3.4rem)", fontWeight:900, letterSpacing:"-.04em",
                background:"linear-gradient(90deg,#8b5cf6,#3b82f6)",
                WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text",
                lineHeight:1,
              }}>
                <CountUp target={s.n} suffix={s.suffix} symbol={s.symbol} trigger={triggerReveal} />
              </div>
              <div style={{ fontSize:13.5, color:"rgba(107,107,154,.8)", fontWeight:500, letterSpacing:".02em" }}>{t(s.key)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll */}
      <div className="hero-scroll-hint" style={{ position:"absolute",bottom:32,left:"50%",transform:"translateX(-50%)",display:"flex",flexDirection:"column",alignItems:"center",gap:8,zIndex:1 }}>
        <span style={{ fontSize:10,letterSpacing:".16em",textTransform:"uppercase",color:"rgba(107,107,154,.4)" }}>scroll</span>
        <div style={{ width:1,height:44,background:"linear-gradient(to bottom,#8b5cf6,transparent)" }} />
      </div>

      <style>{`
        @keyframes gradMove  { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        @keyframes blink     { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes floatA    { 0%,100%{transform:translateY(0) rotate(-1.5deg)} 50%{transform:translateY(-14px) rotate(1.5deg)} }
        @keyframes floatB    { 0%,100%{transform:translateY(0) rotate(1deg)} 50%{transform:translateY(-10px) rotate(-1deg)} }
        @keyframes floatC    { 0%,100%{transform:translateY(0) rotate(-.5deg)} 50%{transform:translateY(-18px) rotate(.5deg)} }
        @keyframes auroraA   { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(4%,3%) scale(1.06)} 66%{transform:translate(-3%,4%) scale(.96)} }
        @keyframes auroraB   { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(-5%,-3%) scale(1.1)} 66%{transform:translate(3%,-4%) scale(.94)} }
        @keyframes auroraC   { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(3%,-5%) scale(1.07)} }
      `}</style>
    </section>
  );
}

function ArrowRight(){return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>;}
function GhIcon(){return <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.44 9.8 8.2 11.38.6.1.83-.26.83-.57v-2.24c-3.01.56-3.8-.73-4.04-1.41-.13-.34-.72-1.41-1.23-1.7-.42-.22-1.02-.78-.01-.79.94-.01 1.62.87 1.84 1.23 1.08 1.82 2.81 1.3 3.5.99.1-.78.42-1.3.76-1.6-2.67-.3-5.46-1.34-5.46-5.92 0-1.31.47-2.39 1.23-3.23-.12-.3-.54-1.53.12-3.18 0 0 1-.31 3.3 1.23a11.5 11.5 0 0 1 6 0C17 3.38 18 3.69 18 3.69c.66 1.65.24 2.88.12 3.18.76.84 1.23 1.9 1.23 3.23 0 4.61-2.81 5.62-5.48 5.92.44.38.81 1.1.81 2.22v3.3c0 .31.22.68.83.57A12.02 12.02 0 0 0 24 12C24 5.37 18.63 0 12 0z"/></svg>;}
function GhIcon2(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.44 9.8 8.2 11.38.6.1.83-.26.83-.57v-2.24c-3.01.56-3.8-.73-4.04-1.41-.13-.34-.72-1.41-1.23-1.7-.42-.22-1.02-.78-.01-.79.94-.01 1.62.87 1.84 1.23 1.08 1.82 2.81 1.3 3.5.99.1-.78.42-1.3.76-1.6-2.67-.3-5.46-1.34-5.46-5.92 0-1.31.47-2.39 1.23-3.23-.12-.3-.54-1.53.12-3.18 0 0 1-.31 3.3 1.23a11.5 11.5 0 0 1 6 0C17 3.38 18 3.69 18 3.69c.66 1.65.24 2.88.12 3.18.76.84 1.23 1.9 1.23 3.23 0 4.61-2.81 5.62-5.48 5.92.44.38.81 1.1.81 2.22v3.3c0 .31.22.68.83.57A12.02 12.02 0 0 0 24 12C24 5.37 18.63 0 12 0z"/></svg>;}
function TgIcon(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.25-1.97 9.29c-.14.66-.54.82-1.08.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12L7.17 13.96l-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.64 1.62z"/></svg>;}
function IgIcon(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>;}
function CodeIcon(){return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;}
function GitIcon(){return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/></svg>;}
function RocketIcon(){return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>;}
