import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import BottomNav from "@/components/BottomNav";
import Index from "./pages/Index";
import KiraLuas from "./pages/KiraLuas";
import KiraHasil from "./pages/KiraHasil";
import KiraKos from "./pages/KiraKos";
import KiraZakat from "./pages/KiraZakat";
import AIAdvisor from "./pages/AIAdvisor";
import ScanTanaman from "./pages/ScanTanaman";
import Profil from "./pages/Profil";
import Analitik from "./pages/Analitik";
import KitaranTanaman from "./pages/KitaranTanaman";
import ServisSawah from "./pages/ServisSawah";
import DaftarAgent from "./pages/DaftarAgent";
import DashboardAgent from "./pages/DashboardAgent";
import TempahanSaya from "./pages/TempahanSaya";
import Affiliate from "./pages/Affiliate";
import AdminDashboard from "./pages/AdminDashboard";
import HargaPasaran from "./pages/HargaPasaran";
import WalletPage from "./pages/WalletPage";
import VendorAgreement from "./pages/VendorAgreement";
import KampungLogistik from "./pages/KampungLogistik";
import HarvestTracker from "./pages/HarvestTracker";
import Auth from "./pages/Auth";
import RadarWabak from "./pages/RadarWabak";
import Traceability from "./pages/Traceability";
import Logbook from "./pages/Logbook";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const AuthRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <>
      <Routes>
        <Route path="/auth" element={<AuthRoute><Auth /></AuthRoute>} />
        <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
        <Route path="/tanah" element={<ProtectedRoute><KiraLuas /></ProtectedRoute>} />
        <Route path="/kira-hasil" element={<ProtectedRoute><KiraHasil /></ProtectedRoute>} />
        <Route path="/kira-kos" element={<ProtectedRoute><KiraKos /></ProtectedRoute>} />
        <Route path="/kira-zakat" element={<ProtectedRoute><KiraZakat /></ProtectedRoute>} />
        <Route path="/ai-advisor" element={<ProtectedRoute><AIAdvisor /></ProtectedRoute>} />
        <Route path="/scan" element={<ProtectedRoute><ScanTanaman /></ProtectedRoute>} />
        <Route path="/profil" element={<ProtectedRoute><Profil /></ProtectedRoute>} />
        <Route path="/analitik" element={<ProtectedRoute><Analitik /></ProtectedRoute>} />
        <Route path="/kitaran" element={<ProtectedRoute><KitaranTanaman /></ProtectedRoute>} />
        <Route path="/servis" element={<ProtectedRoute><ServisSawah /></ProtectedRoute>} />
        <Route path="/daftar-agent" element={<ProtectedRoute><DaftarAgent /></ProtectedRoute>} />
        <Route path="/dashboard-agent" element={<ProtectedRoute><DashboardAgent /></ProtectedRoute>} />
        <Route path="/tempahan" element={<ProtectedRoute><TempahanSaya /></ProtectedRoute>} />
        <Route path="/affiliate" element={<ProtectedRoute><Affiliate /></ProtectedRoute>} />
        <Route path="/harga" element={<ProtectedRoute><HargaPasaran /></ProtectedRoute>} />
        <Route path="/wallet" element={<ProtectedRoute><WalletPage /></ProtectedRoute>} />
        <Route path="/vendor-agreement" element={<ProtectedRoute><VendorAgreement /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        <Route path="/logistik" element={<ProtectedRoute><KampungLogistik /></ProtectedRoute>} />
        <Route path="/harvest" element={<ProtectedRoute><HarvestTracker /></ProtectedRoute>} />
        <Route path="/radar" element={<ProtectedRoute><RadarWabak /></ProtectedRoute>} />
        <Route path="/traceability" element={<ProtectedRoute><Traceability /></ProtectedRoute>} />
        <Route path="/logbook" element={<ProtectedRoute><Logbook /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {user && <BottomNav />}
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SubscriptionProvider>
            <AppRoutes />
          </SubscriptionProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
