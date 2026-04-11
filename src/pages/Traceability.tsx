import PageHeader from "@/components/PageHeader";
import { Crown, CheckCircle, MapPin, Wheat, Calendar, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isAdminDemo } from "@/lib/demo-data";

const Traceability = () => {
  const { user } = useAuth();
  const showDemo = isAdminDemo(user?.email);

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Sijil Traceability" subtitle="QR Code untuk hasil jualan" />

      {showDemo ? (
        <div className="space-y-5">
          {/* Certificate Card */}
          <div className="bg-card rounded-2xl border-2 border-primary/30 p-6 text-center">
            {/* Verified badge */}
            <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold mb-4">
              <CheckCircle className="w-3.5 h-3.5" />
              Sijil MyGAP Verified
            </div>

            {/* QR Code placeholder */}
            <div className="mx-auto w-48 h-48 bg-foreground rounded-xl p-3 mb-4">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* QR code pattern simulation */}
                <rect fill="white" width="100" height="100" rx="4" />
                {/* Corner markers */}
                <rect x="5" y="5" width="20" height="20" fill="black" rx="2" />
                <rect x="8" y="8" width="14" height="14" fill="white" rx="1" />
                <rect x="10" y="10" width="10" height="10" fill="black" rx="1" />
                <rect x="75" y="5" width="20" height="20" fill="black" rx="2" />
                <rect x="78" y="8" width="14" height="14" fill="white" rx="1" />
                <rect x="80" y="10" width="10" height="10" fill="black" rx="1" />
                <rect x="5" y="75" width="20" height="20" fill="black" rx="2" />
                <rect x="8" y="78" width="14" height="14" fill="white" rx="1" />
                <rect x="10" y="80" width="10" height="10" fill="black" rx="1" />
                {/* Data pattern */}
                {[30,35,40,45,50,55,60,65,70].map(x =>
                  [30,35,40,45,50,55,60,65,70].map(y => (
                    <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" fill={Math.random() > 0.4 ? "black" : "white"} />
                  ))
                )}
                {[5,10,15,20,25,30,35,40,45,50,55,60,65,70].map(x =>
                  [30,35,40,45,50,55,60,65].map(y => {
                    if (x < 28 && y > 70) return null;
                    if (x < 28 && y < 28) return null;
                    if (x > 72 && y < 28) return null;
                    return <rect key={`b${x}-${y}`} x={x} y={y} width="3" height="3" fill={Math.random() > 0.5 ? "black" : "white"} />;
                  })
                )}
              </svg>
            </div>

            <p className="text-[10px] text-muted-foreground mb-4 font-mono">AGS-BG-S2-45B-2026-04</p>

            {/* Details */}
            <div className="text-left space-y-3 bg-accent rounded-xl p-4">
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Lot No</p>
                  <p className="text-sm font-bold text-foreground">BG-S2-Lot 45B</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Wheat className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Tanaman</p>
                  <p className="text-sm font-bold text-foreground">Padi MR269 (Grade A)</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Lokasi</p>
                  <p className="text-sm font-bold text-foreground">Bagan Serai, Perak</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Tarikh Tuai</p>
                  <p className="text-sm font-bold text-foreground">12 April 2026</p>
                </div>
              </div>
            </div>
          </div>

          {/* Verified stamp */}
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-primary shrink-0" />
            <div>
              <p className="text-xs font-bold text-foreground">AI Verified & MyGAP Compliant</p>
              <p className="text-[10px] text-muted-foreground">Sijil ini boleh diimbas oleh pembeli untuk pengesahan keaslian hasil.</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-farm-yellow-light flex items-center justify-center mb-5">
            <Crown className="w-10 h-10 text-farm-yellow" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground mb-3">Generate QR Sijil Traceability</h1>
          <p className="text-sm text-muted-foreground">Tiada sijil untuk dipaparkan. Rekod hasil anda terlebih dahulu.</p>
        </div>
      )}
    </div>
  );
};

export default Traceability;
