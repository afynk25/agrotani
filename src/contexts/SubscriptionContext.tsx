import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";

interface SubscriptionContextType {
  isPremium: boolean;
  loading: boolean;
  subscriptionEnd: string | null;
  daysLeft: number | null;
  checkSubscription: () => Promise<void>;
  startCheckout: () => Promise<void>;
  openPortal: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType>({
  isPremium: false,
  loading: true,
  subscriptionEnd: null,
  daysLeft: null,
  checkSubscription: async () => {},
  startCheckout: async () => {},
  openPortal: async () => {},
});

export const useSubscription = () => useContext(SubscriptionContext);

export const SubscriptionProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);
  const [subscriptionEnd, setSubscriptionEnd] = useState<string | null>(null);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [hasShownReminder, setHasShownReminder] = useState(false);

  const checkSubscription = useCallback(async () => {
    if (!user) {
      setIsPremium(false);
      setLoading(false);
      setDaysLeft(null);
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) throw error;
      setIsPremium(data?.subscribed || false);
      setSubscriptionEnd(data?.subscription_end || null);
      setDaysLeft(data?.days_left ?? null);

      // Show renewal reminder when 7 days or less remaining
      if (data?.subscribed && data?.days_left !== null && data.days_left <= 7 && !hasShownReminder) {
        setHasShownReminder(true);
        toast.warning(
          `⚠️ Akaun Pro anda tinggal ${data.days_left} hari lagi. Sila renew untuk terus menikmati semua ciri premium!`,
          {
            duration: 10000,
            action: {
              label: "Renew Sekarang",
              onClick: () => startCheckoutDirect(),
            },
          }
        );
      }
    } catch {
      setIsPremium(false);
    } finally {
      setLoading(false);
    }
  }, [user, hasShownReminder]);

  const startCheckoutDirect = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout");
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
    } catch (e: any) {
      console.error("Checkout error:", e);
    }
  };

  useEffect(() => {
    checkSubscription();
    const interval = setInterval(checkSubscription, 60000);
    return () => clearInterval(interval);
  }, [checkSubscription]);

  useEffect(() => {
    setHasShownReminder(false);
  }, [user]);

  const startCheckout = startCheckoutDirect;

  const openPortal = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
    } catch (e: any) {
      console.error("Portal error:", e);
    }
  };

  return (
    <SubscriptionContext.Provider value={{ isPremium, loading, subscriptionEnd, daysLeft, checkSubscription, startCheckout, openPortal }}>
      {children}
    </SubscriptionContext.Provider>
  );
};
