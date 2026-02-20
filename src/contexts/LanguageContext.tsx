import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Language = "en" | "hi" | "ta" | "te" | "kn" | "mr" | "bn" | "pa";

interface LanguageInfo {
  code: Language;
  name: string;
  nativeName: string;
  icon: string;
}

export const LANGUAGES: LanguageInfo[] = [
  { code: "en", name: "English", nativeName: "English", icon: "🇬🇧" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", icon: "🇮🇳" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", icon: "🇮🇳" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", icon: "🇮🇳" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", icon: "🇮🇳" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", icon: "🇮🇳" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", icon: "🇮🇳" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", icon: "🇮🇳" },
];

import { translations } from "@/data/translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Extend Window interface to include googleTranslateElementInit
declare global {
  interface Window {
    googleTranslateElementInit: () => void;
    google: any; // Google Translate object
  }
}

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("kisanmitra-lang");
    return (saved as Language) || "en";
  });

  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    // 1. Ensure the target div exists
    let targetDiv = document.getElementById('google_translate_element');
    if (!targetDiv) {
      targetDiv = document.createElement('div');
      targetDiv.id = 'google_translate_element';
      // Let CSS handle hiding (refer to index.css)
      document.body.appendChild(targetDiv);
    }

    // 2. Add Initialization Function to Window
    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,hi,ta,te,kn,mr,bn,pa',
          layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
          autoDisplay: false,
        },
        'google_translate_element'
      );
      setScriptLoaded(true);
      console.log("Google Translate Script Initialized");
    };

    // 3. Add Google Translate Script Dynamically
    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else {
      setScriptLoaded(true);
    }
  }, []);

  // Watch for language changes and apply them via DOM
  useEffect(() => {
    if (!scriptLoaded) return;

    const intervalId = setInterval(() => {
      const googleSelect = document.querySelector(".goog-te-combo") as HTMLSelectElement;

      // Aggressively hide the top banner frame if it appears
      const bannerFrame = document.querySelector(".goog-te-banner-frame");
      if (bannerFrame) {
        (bannerFrame as HTMLElement).style.display = "none";
      }
      document.body.style.top = "0px"; // Force body top 0

      if (googleSelect) {
        if (googleSelect.value !== language) {
          googleSelect.value = language;
          googleSelect.dispatchEvent(new Event("change"));
        }
        clearInterval(intervalId);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [language, scriptLoaded]);

  const setLanguage = async (lang: Language) => {
    // Unlock voice service on any language switch (user interaction)
    const { voiceService } = await import("@/services/voice.service");
    await voiceService.unlock();

    setLanguageState(lang);
    localStorage.setItem("kisanmitra-lang", lang);

    // Set Cookie (Crucial for persistence and auto-translation)
    // We set it for both root path and current path to cover all bases
    const cookieValue = `/en/${lang}`;
    document.cookie = `googtrans=${cookieValue}; path=/; domain=${window.location.hostname}`;
    document.cookie = `googtrans=${cookieValue}; path=/`;

    // Try to change immediately via DOM
    const googleSelect = document.querySelector(".goog-te-combo") as HTMLSelectElement;
    if (googleSelect) {
      googleSelect.value = lang;
      googleSelect.dispatchEvent(new Event("change"));
    }

    // Reload to ensure the cookie is picked up by Google Translate script
    // This is often necessary for the first switch or if the DOM method fails
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  const t = (key: string): string => {
    return translations[key]?.[language] || translations[key]?.en || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
};
