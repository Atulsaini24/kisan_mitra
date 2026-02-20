import { useNavigate } from "react-router-dom";
import { Mic, Camera, MessageSquare, CloudSun, BookOpen, Sprout, User, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useLanguage, LANGUAGES } from "@/contexts/LanguageContext";
import BottomNav from "@/components/BottomNav";
import { authClient } from "@/lib/auth-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { MarketTicker } from "@/components/MarketTicker";

const Index = () => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background pb-20">
      {/* Live Market Ticker */}
      <MarketTicker />

      {/* Hero Section */}
      <header className="relative flex flex-col items-center px-6 pt-10 pb-6 text-center">
        {/* Profile Menu */}
        <div className="absolute top-4 right-4">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled className="font-medium">
                  {user.email}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  {t('logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full gap-2 border-primary/20 hover:bg-primary/5 text-xs font-semibold"
              onClick={() => navigate('/auth')}
            >
              <User className="h-4 w-4" />
              {t('login')}
            </Button>
          )}
        </div>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary shadow-lg"
        >
          <Sprout className="h-10 w-10 text-primary-foreground" />
        </motion.div>
        <motion.h1
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-3xl font-extrabold text-foreground notranslate"
        >
          {t("appName")}
        </motion.h1>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-1 text-lg text-muted-foreground notranslate"
        >
          {t("tagline")}
        </motion.p>
      </header>

      {/* Language Selector */}
      <section className="px-6 pb-6">
        <p className="mb-3 text-sm font-medium text-muted-foreground text-center">
          {t("selectLanguage")}
        </p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-xs font-medium transition-all ${language === lang.code
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-foreground hover:border-primary/40"
                }`}
            >
              <span className="text-lg">{lang.icon}</span>
              <span className="truncate">{lang.nativeName}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Primary Actions */}
      <section className="px-6 pb-4">
        <div className="grid grid-cols-2 gap-3">
          <motion.div whileTap={{ scale: 0.97 }}>
            <Button
              size="lg"
              className="h-24 w-full flex-col gap-2 rounded-2xl text-base shadow-md"
              onClick={() => navigate("/voice")}
            >
              <Mic className="h-8 w-8" />
              {t("startAdvisory")}
            </Button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.97 }}>
            <Button
              size="lg"
              variant="secondary"
              className="h-24 w-full flex-col gap-2 rounded-2xl text-base shadow-md"
              onClick={() => navigate("/scan")}
            >
              <Camera className="h-8 w-8" />
              {t("scanCrop")}
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Featured: Disease Map */}
      <section className="px-6 pb-4">
        <motion.div whileTap={{ scale: 0.98 }}>
          <button
            onClick={() => navigate("/disease-map")}
            className="w-full flex items-center gap-4 rounded-2xl border-2 border-red-200 bg-gradient-to-r from-red-50 to-orange-50 p-4 shadow-md transition-all hover:border-red-300 hover:shadow-lg"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500 text-white shadow">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h3 className="font-bold text-gray-900">{t('diseaseOutbreakMap')}</h3>
              <p className="text-xs text-gray-600">{t('trackDiseaseSpread')}</p>
            </div>
            <div className="rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
              {t('new')}
            </div>
          </button>
        </motion.div>
      </section>

      {/* Secondary Actions */}
      <section className="px-6 pb-6">
        <div className="grid grid-cols-3 gap-3">
          <motion.div whileTap={{ scale: 0.97 }}>
            <button
              onClick={() => navigate("/chat")}
              className="flex w-full flex-col items-center gap-2 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
            >
              <MessageSquare className="h-6 w-6 text-primary" />
              <span className="text-xs font-medium text-foreground">{t("textChat")}</span>
            </button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.97 }}>
            <button
              onClick={() => navigate("/weather")}
              className="flex w-full flex-col items-center gap-2 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
            >
              <CloudSun className="h-6 w-6 text-sky" />
              <span className="text-xs font-medium text-foreground">{t("weather")}</span>
            </button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.97 }}>
            <button
              onClick={() => navigate("/knowledge")}
              className="flex w-full flex-col items-center gap-2 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
            >
              <BookOpen className="h-6 w-6 text-earth" />
              <span className="text-xs font-medium text-foreground">{t("knowledgeBase")}</span>
            </button>
          </motion.div>
        </div>
      </section>

      <BottomNav />
    </div>
  );
};

export default Index;
