import { lazy, Suspense } from "react";
import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index";
const NotFound = lazy(() => import("./pages/NotFound"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const PaskolaAutomobiliui = lazy(() => import("./pages/PaskolaAutomobiliui"));
const PaskoluRefinansavimas = lazy(() => import("./pages/PaskoluRefinansavimas"));
const VartojimoPaskola = lazy(() => import("./pages/VartojimoPaskola"));
const KiekGaliuPasiskolinti = lazy(() => import("./pages/KiekGaliuPasiskolinti"));
const Naujienos = lazy(() => import("./pages/Naujienos"));
const Naujiena = lazy(() => import("./pages/Naujiena"));

const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const Admin = lazy(() => import("./pages/Admin"));
const MetaReview = lazy(() => import("./pages/MetaReview"));
import { CookieConsent } from "./components/CookieConsent";
import { WhatsAppButton } from "./components/WhatsAppButton";

const App = () => {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/paskola-automobiliui" element={<PaskolaAutomobiliui />} />
            <Route path="/paskolu-refinansavimas" element={<PaskoluRefinansavimas />} />
            <Route path="/vartojimo-paskola" element={<VartojimoPaskola />} />
            <Route path="/kiek-galiu-pasiskolinti" element={<KiekGaliuPasiskolinti />} />
            <Route path="/naujienos" element={<Naujienos />} />
            <Route path="/naujienos/:slug" element={<Naujiena />} />
            <Route path="/privatumo-politika" element={<PrivacyPolicy />} />

            <Route path="/salygos" element={<Terms />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/meta-review" element={<MetaReview />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          <WhatsAppButton />
          <CookieConsent />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
    </HelmetProvider>
  );
};

export default App;
