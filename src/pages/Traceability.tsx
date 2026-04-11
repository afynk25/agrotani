import PageHeader from "@/components/PageHeader";
import { Crown } from "lucide-react";

const Traceability = () => (
  <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
    <PageHeader title="Sijil Traceability" subtitle="QR Code untuk hasil jualan" />
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-20 h-20 rounded-3xl bg-farm-yellow-light flex items-center justify-center mb-5">
        <Crown className="w-10 h-10 text-farm-yellow" />
      </div>
      <h1 className="text-2xl font-extrabold text-foreground mb-3">Generate QR Sijil Traceability</h1>
      <p className="text-sm text-muted-foreground">(Feature Coming Soon)</p>
    </div>
  </div>
);

export default Traceability;
