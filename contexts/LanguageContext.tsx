"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Language = "uz" | "ru" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Translations
const translations: Record<Language, Record<string, string>> = {
  uz: {
    // Navbar
    "nav.home": "Bosh sahifa",
    "nav.about": "Men haqimda",
    "nav.skills": "Ko'nikmalar",
    "nav.projects": "Loyihalar",
    "nav.education": "Ta'lim",
    "nav.contact": "Aloqa",
    
    // Hero
    "hero.greeting": "salom, men",
    "hero.role1": "Full-Stack Dasturchi",
    "hero.role2": "React Dasturchi",
    "hero.role3": "Node.js Dasturchi",
    "hero.role4": "UI/UX Dizayner",
    "hero.role5": "Muammolarni Yechuvchi",
    "hero.location": "Buxoro, O'zbekiston · Ishga tayyor",
    "hero.description": "Frontend'dan backend'gacha to'liq loyihalarni mustaqil yarataman. IT Academy'da 11 oy davomida 10+ real loyiha qurdim va Vercel'da deploy qildim.",
    "hero.cta": "Loyihalarni ko'rish",
    "hero.contact": "Bog'lanish",
    "hero.stat1": "Loyiha",
    "hero.stat2": "Oy",
    "hero.stat3": "DB",
    "hero.stat4": "Qiziqish",
    
    // About
    "about.title": "Men Haqimda",
    "about.subtitle": "Tanishish",
    "about.p1.bold": "Sharopov Sanjar",
    "about.p1.text": " — Buxorodan bo'lgan yosh full-stack dasturchiman. Dasturlashni kasbim deb bilib, IT Academy'da jiddiy o'qimoqdaman.",
    "about.p2.bold": "11 oy",
    "about.p2.text": " davomida 10 dan ortiq real loyihani yakka o'zim qurdim — frontend dan backend gacha. React, Node.js, va turli ma'lumotlar bazalari bilan ishlash tajribam bor.",
    "about.p3.bold": "Vercel",
    "about.p3.text": "'ga deploy qilib, real foydalanuvchilarga yetkazaman. Menga faqat kod yozish emas — ishlaydigan mahsulot yaratish muhim.",
    "about.info.location": "Joylashuv",
    "about.info.location.value": "Buxoro, O'zbekiston",
    "about.info.study": "O'quv joyi",
    "about.info.study.value": "IT Academy",
    "about.info.experience": "Tajriba",
    "about.info.experience.value": "11 oy · Junior",
    "about.info.languages": "Tillar",
    "about.info.languages.value": "O'zbek · Tojik · Ingliz",
    "about.info.github": "GitHub",
    "about.info.github.value": "shakhropov06-lang",
    "about.info.status": "Status",
    "about.info.status.value": "Open to work",
    
    // Skills
    "skills.title": "Ko'nikmalar",
    "skills.subtitle": "Texnik bilimlar",
    "skills.frontend": "Frontend",
    "skills.backend": "Backend",
    "skills.database": "Ma'lumotlar bazalari",
    "skills.tools": "Vositalar",
    
    // Projects
    "projects.title": "Loyihalar",
    "projects.subtitle": "Mening ishlagan loyihalarim",
    "projects.demo": "Demo",
    "projects.code": "Kod",
    "projects.view": "Ko'rish",
    
    // Education
    "education.title": "Ta'lim",
    "education.subtitle": "O'quv yo'lim",
    
    // Contact
    "contact.title": "Aloqa",
    "contact.subtitle": "Menga xabar yuboring",
    "contact.name": "Ismingiz",
    "contact.email": "Email",
    "contact.message": "Xabar",
    "contact.send": "Yuborish",
    "contact.sending": "Yuborilmoqda...",
    "contact.success": "Xabar yuborildi!",
    "contact.error": "Xatolik yuz berdi",
    
    // Footer
    "footer.rights": "Barcha huquqlar himoyalangan",
    "footer.made": "Ishlab chiqildi",
    "footer.with": "bilan",
  },
  
  ru: {
    // Navbar
    "nav.home": "Главная",
    "nav.about": "Обо мне",
    "nav.skills": "Навыки",
    "nav.projects": "Проекты",
    "nav.education": "Образование",
    "nav.contact": "Контакты",
    
    // Hero
    "hero.greeting": "привет, я",
    "hero.role1": "Full-Stack Разработчик",
    "hero.role2": "React Разработчик",
    "hero.role3": "Node.js Разработчик",
    "hero.role4": "UI/UX Дизайнер",
    "hero.role5": "Решатель Проблем",
    "hero.location": "Бухара, Узбекистан · Открыт к работе",
    "hero.description": "Создаю полноценные проекты от frontend до backend самостоятельно. В IT Academy за 11 месяцев построил 10+ реальных проектов и развернул их на Vercel.",
    "hero.cta": "Смотреть проекты",
    "hero.contact": "Связаться",
    "hero.stat1": "Проекты",
    "hero.stat2": "Месяцы",
    "hero.stat3": "БД",
    "hero.stat4": "Интерес",
    
    // About
    "about.title": "Обо мне",
    "about.subtitle": "Знакомство",
    "about.p1.bold": "Шаропов Санжар",
    "about.p1.text": " — молодой full-stack разработчик из Бухары. Программирование — моя профессия, и я серьёзно учусь в IT Academy.",
    "about.p2.bold": "За 11 месяцев",
    "about.p2.text": " я самостоятельно создал более 10 реальных проектов — от frontend до backend. У меня есть опыт работы с React, Node.js и различными базами данных.",
    "about.p3.bold": "Vercel",
    "about.p3.text": " — развёртываю проекты и доставляю их реальным пользователям. Для меня важно не просто писать код, а создавать работающий продукт.",
    "about.info.location": "Местоположение",
    "about.info.location.value": "Бухара, Узбекистан",
    "about.info.study": "Место учёбы",
    "about.info.study.value": "IT Academy",
    "about.info.experience": "Опыт",
    "about.info.experience.value": "11 месяцев · Junior",
    "about.info.languages": "Языки",
    "about.info.languages.value": "Узбекский · Таджикский · Английский",
    "about.info.github": "GitHub",
    "about.info.github.value": "shakhropov06-lang",
    "about.info.status": "Статус",
    "about.info.status.value": "Открыт к работе",
    
    // Skills
    "skills.title": "Навыки",
    "skills.subtitle": "Технические знания",
    "skills.frontend": "Frontend",
    "skills.backend": "Backend",
    "skills.database": "Базы данных",
    "skills.tools": "Инструменты",
    
    // Projects
    "projects.title": "Проекты",
    "projects.subtitle": "Мои выполненные проекты",
    "projects.demo": "Демо",
    "projects.code": "Код",
    "projects.view": "Смотреть",
    
    // Education
    "education.title": "Образование",
    "education.subtitle": "Мой учебный путь",
    
    // Contact
    "contact.title": "Контакты",
    "contact.subtitle": "Отправьте мне сообщение",
    "contact.name": "Ваше имя",
    "contact.email": "Email",
    "contact.message": "Сообщение",
    "contact.send": "Отправить",
    "contact.sending": "Отправка...",
    "contact.success": "Сообщение отправлено!",
    "contact.error": "Произошла ошибка",
    
    // Footer
    "footer.rights": "Все права защищены",
    "footer.made": "Разработано",
    "footer.with": "с",
  },
  
  en: {
    // Navbar
    "nav.home": "Home",
    "nav.about": "About",
    "nav.skills": "Skills",
    "nav.projects": "Projects",
    "nav.education": "Education",
    "nav.contact": "Contact",
    
    // Hero
    "hero.greeting": "hello, I'm",
    "hero.role1": "Full-Stack Developer",
    "hero.role2": "React Developer",
    "hero.role3": "Node.js Developer",
    "hero.role4": "UI/UX Designer",
    "hero.role5": "Problem Solver",
    "hero.location": "Bukhara, Uzbekistan · Open to work",
    "hero.description": "I build complete projects from frontend to backend independently. At IT Academy, I created 10+ real projects over 11 months and deployed them on Vercel.",
    "hero.cta": "View Projects",
    "hero.contact": "Get in Touch",
    "hero.stat1": "Projects",
    "hero.stat2": "Months",
    "hero.stat3": "DBs",
    "hero.stat4": "Interest",
    
    // About
    "about.title": "About Me",
    "about.subtitle": "Introduction",
    "about.p1.bold": "Sharopov Sanjar",
    "about.p1.text": " — a young full-stack developer from Bukhara. Programming is my profession, and I'm seriously studying at IT Academy.",
    "about.p2.bold": "In 11 months",
    "about.p2.text": ", I independently built over 10 real projects — from frontend to backend. I have experience working with React, Node.js, and various databases.",
    "about.p3.bold": "Vercel",
    "about.p3.text": " — I deploy projects and deliver them to real users. For me, it's not just about writing code, but creating a working product.",
    "about.info.location": "Location",
    "about.info.location.value": "Bukhara, Uzbekistan",
    "about.info.study": "Study Place",
    "about.info.study.value": "IT Academy",
    "about.info.experience": "Experience",
    "about.info.experience.value": "11 months · Junior",
    "about.info.languages": "Languages",
    "about.info.languages.value": "Uzbek · Tajik · English",
    "about.info.github": "GitHub",
    "about.info.github.value": "shakhropov06-lang",
    "about.info.status": "Status",
    "about.info.status.value": "Open to work",
    
    // Skills
    "skills.title": "Skills",
    "skills.subtitle": "Technical Knowledge",
    "skills.frontend": "Frontend",
    "skills.backend": "Backend",
    "skills.database": "Databases",
    "skills.tools": "Tools",
    
    // Projects
    "projects.title": "Projects",
    "projects.subtitle": "My Work",
    "projects.demo": "Demo",
    "projects.code": "Code",
    "projects.view": "View",
    
    // Education
    "education.title": "Education",
    "education.subtitle": "My Learning Journey",
    
    // Contact
    "contact.title": "Contact",
    "contact.subtitle": "Send me a message",
    "contact.name": "Your Name",
    "contact.email": "Email",
    "contact.message": "Message",
    "contact.send": "Send",
    "contact.sending": "Sending...",
    "contact.success": "Message sent!",
    "contact.error": "An error occurred",
    
    // Footer
    "footer.rights": "All rights reserved",
    "footer.made": "Made with",
    "footer.with": "",
  },
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("uz");

  useEffect(() => {
    const saved = localStorage.getItem("portfolio-language") as Language;
    if (saved && ["uz", "ru", "en"].includes(saved)) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("portfolio-language", lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
