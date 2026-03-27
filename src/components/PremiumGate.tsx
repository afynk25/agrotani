import { Lock, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/contexts/SubscriptionContext";

interface PremiumGateProps {
  children: React.ReactNode;
  feature: string;
}

const PremiumGate = ({ children, feature }: PremiumGateProps) => {
  const { isPremium, startCheckout } = useSubscription();

  if (isPremium) return <>{children}</>;

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center px-5">
      <div className="w-16 h-16 rounded-2xl bg-farm-yellow-light flex items-center justify-center mb-4">
        <Lock className="w-8 h-8 text-farm-yellow" />
      </div>
      <h2 className="text-lg font-extrabold text-foreground mb-2">Ciri Premium</h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        {feature} hanya untuk pengguna Premium. Naik taraf sekarang dengan hanya RM29/bulan.
      </p>
      <Button onClick={startCheckout} className="h-14 rounded-2xl px-8 gap-2 font-bold gradient-gold text-foreground border-0">
        <Crown className="w-5 h-5" /> Naik Taraf Premium
      </Button>
    </div>
  );
};

export default PremiumGate;
