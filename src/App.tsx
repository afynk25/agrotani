import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import BottomNav from "@/components/BottomNav";
import Index from "./pages/Index";
import KiraLuas from "./pages/KiraLuas";
import KiraHasil from "./pages/KiraHasil";
import KiraKos from "./pages/KiraKos";
import KiraZakat from "./pages/KiraZakat";
import AIAdvisor from "./pages/AIAdvisor";
import ScanTanaman from "./pages/ScanTanaman";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/kira-luas" element={<KiraLuas />} />
          <Route path="/kira-hasil" element={<KiraHasil />} />
          <Route path="/kira-kos" element={<KiraKos />} />
          <Route path="/kira-zakat" element={<KiraZakat />} />
          <Route path="/ai-advisor" element={<AIAdvisor />} />
          <Route path="/scan" element={<ScanTanaman />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <BottomNav />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
