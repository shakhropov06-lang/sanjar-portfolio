"use client";

import { useState, useCallback, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Navbar      from "@/components/Navbar";
import Hero        from "@/components/Hero";
import About       from "@/components/About";
import Skills      from "@/components/Skills";
import Projects    from "@/components/Projects";
import Education   from "@/components/Education";
import Contact     from "@/components/Contact";
import Footer      from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import CustomCursor from "@/components/CustomCursor";
import ScrollLine  from "@/components/ScrollLine";

const StunningIntro = dynamic(() => import("@/components/StunningIntro"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #16213e 100%)",
      }}
    />
  ),
});

const emptySubscribe = () => () => {};

export default function Home() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const skipIntro = useSyncExternalStore(
    emptySubscribe,
    () => sessionStorage.getItem("stunning_intro_v1") === "1",
    () => false
  );

  const [entered, setEntered] = useState(false);
  const [introUnmounted, setIntroUnmounted] = useState(false);

  const handleEnter = useCallback(() => {
    sessionStorage.setItem("stunning_intro_v1", "1");
    setEntered(true);
    setTimeout(() => setIntroUnmounted(true), 800);
  }, []);

  const showIntro =
    (isClient && !skipIntro && !introUnmounted) || (entered && !introUnmounted);
  const portfolioVisible = (isClient && skipIntro) || entered;

  return (
    <>
      <CustomCursor />
      <ScrollLine />

      {showIntro && <StunningIntro onEnter={handleEnter} />}

      <div
        style={{
          opacity: portfolioVisible ? 1 : 0,
          transition: "opacity 0.8s ease",
          pointerEvents: portfolioVisible ? "auto" : "none",
        }}
      >
        <Navbar />
        <main>
          <Hero triggerReveal={portfolioVisible} />
          <About />
          <Skills />
          <Projects />
          <Education />
          <Contact />
          <Footer />
        </main>
        <ScrollToTop />
      </div>
    </>
  );
}
