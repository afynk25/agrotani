import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminCommandCenter } from "@/components/admin/AdminCommandCenter";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminLandAnalytics } from "@/components/admin/AdminLandAnalytics";
import { AdminDiseaseAlerts } from "@/components/admin/AdminDiseaseAlerts";
import { AdminSubsidy } from "@/components/admin/AdminSubsidy";
import { AdminBroadcast } from "@/components/admin/AdminBroadcast";
import { AdminExport } from "@/components/admin/AdminExport";
import { AdminUserManagement } from "@/components/admin/AdminUserManagement";
import { AdminHeatmap } from "@/components/admin/AdminHeatmap";
import { AdminAffiliateOverview } from "@/components/admin/AdminAffiliateOverview";
import { AdminGovPortal } from "@/components/admin/AdminGovPortal";
import { Shield } from "lucide-react";

const AdminDashboard = () => {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState("command");

  useEffect(() => {
    if (!user) return;
    const checkAdmin = async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      setIsAdmin(!!data);
    };
    checkAdmin();
  }, [user]);

  if (isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center gap-4">
        <Shield className="w-16 h-16 text-destructive" />
        <h1 className="text-2xl font-bold text-foreground">Akses Ditolak</h1>
        <p className="text-muted-foreground">Anda tiada kebenaran untuk mengakses Dashboard Admin.</p>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case "command": return <AdminCommandCenter />;
      case "gov": return <AdminGovPortal />;
      case "overview": return <AdminOverview />;
      case "land": return <AdminLandAnalytics />;
      case "heatmap": return <AdminHeatmap />;
      case "disease": return <AdminDiseaseAlerts />;
      case "subsidy": return <AdminSubsidy />;
      case "users": return <AdminUserManagement />;
      case "affiliate": return <AdminAffiliateOverview />;
      case "broadcast": return <AdminBroadcast />;
      case "export": return <AdminExport />;
      default: return <AdminCommandCenter />;
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border px-4 gap-3 bg-card">
            <SidebarTrigger />
            <h1 className="text-lg font-bold text-foreground truncate">🏛️ Pusat Kawalan Nasional AgroSpace</h1>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-20">
            {renderContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminDashboard;
