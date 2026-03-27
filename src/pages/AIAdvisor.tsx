import PageHeader from "@/components/PageHeader";
import { Bot, Send, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

const AIAdvisor = () => {
  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="AI Advisor" subtitle="Tanya pakar pertanian AI" />

      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-20 h-20 rounded-3xl gradient-hero flex items-center justify-center mb-5">
          <Bot className="w-10 h-10 text-primary-foreground" />
        </div>
        <h2 className="text-lg font-extrabold text-foreground mb-2">Pakar AI Pertanian</h2>
        <p className="text-sm text-muted-foreground mb-1 max-w-xs">
          Tanya apa sahaja tentang pertanian padi — baja, jadual tanam, masalah tanaman dan banyak lagi.
        </p>
        <p className="text-xs text-muted-foreground mb-6 max-w-xs">
          Contoh: "Tanah saya 2 relong, musim panas, baja apa sesuai?"
        </p>

        <div className="bg-muted rounded-2xl p-5 flex items-center gap-3 w-full max-w-xs">
          <Lock className="w-5 h-5 text-muted-foreground shrink-0" />
          <div className="text-left">
            <p className="text-sm font-bold text-foreground">Ciri Premium</p>
            <p className="text-xs text-muted-foreground">
              Aktifkan backend untuk guna AI Advisor
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAdvisor;
