import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";

export const metadata: Metadata = {
  title: "Sharopov Sanjar — Full-Stack Developer",
  description:
    "Buxorodan bo'lgan yosh full-stack dasturchi. Frontend'dan backend'gacha to'liq loyihalarni mustaqil amalga oshiraman.",
  keywords: [
    "Full-Stack Developer",
    "React",
    "Next.js",
    "Node.js",
    "Sharopov Sanjar",
    "Buxoro",
  ],
  authors: [{ name: "Sharopov Sanjar" }],
  openGraph: {
    title: "Sharopov Sanjar — Full-Stack Developer",
    description:
      "Buxorodan bo'lgan yosh full-stack dasturchi. Frontend'dan backend'gacha to'liq loyihalarni mustaqil amalga oshiraman.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className="scroll-smooth">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </head>
      <body className="antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
