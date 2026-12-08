"use client";
import { useEffect, useRef } from "react";

export function useScrollAnimation() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Root element
          el.classList.add("on");

          // All reveal children — staggered
          const children = el.querySelectorAll<HTMLElement>(
            ".reveal, .reveal-l, .reveal-r, .reveal-scale"
          );
          children.forEach((child, i) => {
            setTimeout(() => child.classList.add("on"), i * 90);
          });

          observer.unobserve(el);
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}
