"use client";
import { useEffect, useRef } from "react";

export default function ScrollLine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);
  const progRef   = useRef(0);   // smooth current value
  const targetRef = useRef(0);   // raw scroll target

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext("2d")!;

    const resize = () => {
      canvas.width  = 16;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const onScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      targetRef.current = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;

      // Smooth lerp toward target
      progRef.current += (targetRef.current - progRef.current) * 0.055;
      const p = progRef.current; // 0..1

      ctx.clearRect(0, 0, W, H);

      // 1. Background ghost line — always full height
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, H);
      ctx.strokeStyle = "rgba(139,92,246,0.08)";
      ctx.lineWidth   = 1;
      ctx.stroke();

      // 2. Active line — thin at top, thick at current scroll pos
      //    Drawn in segments so width can grow gradually
      const filledH = H * p;
      if (filledH > 2) {
        const SEG = 80;
        const sh  = filledH / SEG;

        for (let i = 0; i < SEG; i++) {
          const t  = i / SEG;          // 0 (top) → 1 (current pos)
          const y0 = t * filledH;
          const y1 = y0 + sh + 0.5;   // slight overlap → no gaps

          const w   = 1 + t * 2.5;                       // 1px → 3.5px
          const r   = Math.round(139 + (6   - 139) * t); // purple → cyan
          const g   = Math.round(92  + (182 - 92)  * t);
          const b   = Math.round(246 + (212 - 246) * t);
          const a   = 0.3 + t * 0.65;

          ctx.beginPath();
          ctx.moveTo(cx, y0);
          ctx.lineTo(cx, y1);
          ctx.strokeStyle = `rgba(${r},${g},${b},${a})`;
          ctx.lineWidth   = w;
          ctx.lineCap     = "round";
          ctx.stroke();
        }

        // 3. Glowing tip dot at current position
        const tipY = Math.min(Math.max(filledH, 6), H - 6);
        const tipR = 1.5 + p * 2.5;

        // outer glow
        const grd = ctx.createRadialGradient(cx, tipY, 0, cx, tipY, tipR * 3);
        grd.addColorStop(0, `rgba(139,92,246,${0.45 + p * 0.45})`);
        grd.addColorStop(1, "rgba(139,92,246,0)");
        ctx.beginPath();
        ctx.arc(cx, tipY, tipR * 3, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();

        // bright center dot
        ctx.beginPath();
        ctx.arc(cx, tipY, tipR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220,200,255,${0.75 + p * 0.25})`;
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        right: "clamp(2px, 0.8vw, 10px)",
        width: 16,
        height: "100vh",
        pointerEvents: "none",
        zIndex: 10,
        mixBlendMode: "screen",
      }}
    />
  );
}
