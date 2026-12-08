"use client";
import { useEffect, useRef } from "react";

export function useMagnetic(strength: number = 0.3) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const deltaX = e.clientX - centerX;
      const deltaY = e.clientY - centerY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      
      // Only attract within 150px radius
      if (distance < 150) {
        const pullX = deltaX * strength;
        const pullY = deltaY * strength;
        el.style.transform = `translate(${pullX}px, ${pullY}px)`;
      } else {
        el.style.transform = "translate(0, 0)";
      }
    };

    const onMouseLeave = () => {
      el.style.transform = "translate(0, 0)";
    };

    window.addEventListener("mousemove", onMouseMove);
    el.addEventListener("mouseleave", onMouseLeave);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [strength]);

  return ref;
}
