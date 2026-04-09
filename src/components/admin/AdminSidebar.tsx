import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton,
} from "@/components/ui/sidebar";
import { BarChart3, Map, Bug, ShieldCheck, Megaphone, FileDown, Users, MapPin, Globe, Share2, Landmark } from "lucide-react";

const items = [
  { id: "command", title: "Pusat Kawalan", icon: Globe },
  { id: "gov", title: "Portal Kerajaan", icon: Landmark },
  { id: "overview", title: "Gambaran Keseluruhan", icon: BarChart3 },
  { id: "land", title: "Analitik Tanah", icon: Map },
  { id: "heatmap", title: "Peta Heatmap", icon: MapPin },
  { id: "disease", title: "Amaran Penyakit", icon: Bug },
  { id: "subsidy", title: "Pemantauan Subsidi", icon: ShieldCheck },
  { id: "users", title: "Pengurusan Pengguna", icon: Users },
  { id: "affiliate", title: "Rangkaian Affiliate", icon: Share2 },
  { id: "broadcast", title: "Siaran Amaran", icon: Megaphone },
  { id: "export", title: "Eksport Laporan", icon: FileDown },
];

interface Props {
  activeTab: string;
  setActiveTab: (t: string) => void;
}

export const AdminSidebar = ({ activeTab, setActiveTab }: Props) => (
  <Sidebar collapsible="icon">
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Admin Panel</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  onClick={() => setActiveTab(item.id)}
                  className={activeTab === item.id ? "bg-primary/10 text-primary font-medium" : ""}
                >
                  <item.icon className="mr-2 h-4 w-4" />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
);
