"use client";

import { useLanguage } from "@/contexts/LanguageContext";
import { useState } from "react";

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const languages = [
    { code: "uz" as const, label: "O'zbekcha", flag: "🇺🇿" },
    { code: "ru" as const, label: "Русский", flag: "🇷🇺" },
    { code: "en" as const, label: "English", flag: "🇬🇧" },
  ];

  const currentLang = languages.find((l) => l.code === language) || languages[0];

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 16px",
          background: "linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(59, 130, 246, 0.08))",
          border: "1px solid rgba(139, 92, 246, 0.3)",
          borderRadius: "12px",
          color: "#f0f0fa",
          fontSize: "14px",
          fontWeight: 600,
          cursor: "pointer",
          transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          boxShadow: "0 4px 12px rgba(139, 92, 246, 0.15)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(59, 130, 246, 0.15))";
          e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.5)";
          e.currentTarget.style.transform = "translateY(-2px)";
          e.currentTarget.style.boxShadow = "0 8px 20px rgba(139, 92, 246, 0.3)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(59, 130, 246, 0.08))";
          e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.3)";
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "0 4px 12px rgba(139, 92, 246, 0.15)";
        }}
      >
        <span style={{ fontSize: "20px", lineHeight: 1 }}>{currentLang.flag}</span>
        <span style={{ letterSpacing: "0.02em" }}>{currentLang.code.toUpperCase()}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            marginLeft: "-2px",
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setIsOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 998,
            }}
          />

          {/* Dropdown */}
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 10px)",
              right: 0,
              background: "linear-gradient(135deg, rgba(16, 16, 32, 0.98), rgba(10, 10, 20, 0.95))",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(139, 92, 246, 0.3)",
              borderRadius: "16px",
              padding: "10px",
              minWidth: "180px",
              zIndex: 999,
              boxShadow: "0 12px 48px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(139, 92, 246, 0.1) inset",
              animation: "fadeInDown 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  setLanguage(lang.code);
                  setIsOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  background:
                    language === lang.code
                      ? "linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(59, 130, 246, 0.15))"
                      : "transparent",
                  border: language === lang.code ? "1px solid rgba(139, 92, 246, 0.3)" : "1px solid transparent",
                  borderRadius: "10px",
                  cursor: "pointer",
                  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  textAlign: "left",
                  padding: "12px 14px",
                  color: "#f0f0fa",
                  fontSize: "14px",
                  fontWeight: language === lang.code ? 600 : 500,
                }}
                onMouseEnter={(e) => {
                  if (language !== lang.code) {
                    e.currentTarget.style.background = "rgba(139, 92, 246, 0.1)";
                    e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.2)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (language !== lang.code) {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.borderColor = "transparent";
                  }
                }}
              >
                <span style={{ fontSize: "22px", lineHeight: 1 }}>{lang.flag}</span>
                <span style={{ flex: 1 }}>{lang.label}</span>
                {language === lang.code && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ color: "#8b5cf6" }}
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      <style>{`
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-10px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
