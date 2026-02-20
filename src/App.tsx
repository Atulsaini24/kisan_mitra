import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Index from "./pages/Index";
import VoiceChat from "./pages/VoiceChat";
import TextChat from "./pages/TextChat";
import CropScanner from "./pages/CropScanner";
import Weather from "./pages/Weather";
import DiagnosisHistory from "./pages/DiagnosisHistory";
import KnowledgeBase from "./pages/KnowledgeBase";
import NotFound from "./pages/NotFound";
import EnsembleDemo from "./pages/EnsembleDemo";
import { CommunityPage } from "./pages/Community";
import Auth from "./pages/Auth";
import DiseaseMap from "./pages/DiseaseMap";

const queryClient = new QueryClient();

console.log("App Module Loaded");

const App = () => {
  console.log("App Component Rendering");
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/voice" element={<VoiceChat />} />
              <Route path="/chat" element={<TextChat />} />
              <Route path="/scan" element={<CropScanner />} />
              <Route path="/weather" element={<Weather />} />
              <Route path="/history" element={<DiagnosisHistory />} />
              <Route path="/knowledge" element={<KnowledgeBase />} />
              <Route path="/ensemble-demo" element={<EnsembleDemo />} />
              <Route path="/social" element={<CommunityPage />} />
              <Route path="/disease-map" element={<DiseaseMap />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

export default App;
