import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export function useOrderNotifications() {
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;

    const channel = supabase
      .channel("orders-paid-notification")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          console.log("🔥 ORDER EVENT", payload);

          const oldStatus = payload.old?.order_status;
          const newStatus = payload.new?.order_status;

          // ✅ trigger ONLY ketika berubah ke PAID
          if (oldStatus === "PAID" || newStatus !== "PAID") return;

          toast({
            title: "New Order Paid 🎉",
            description: `ORD-${payload.new.id} • ${
              payload.new.delivery_method === "pickup"
                ? "Pickup"
                : "Delivery"
            } • Rp ${Number(payload.new.total_amount ?? 0).toLocaleString(
              "id-ID"
            )}`,
          });

          const audio = new Audio("/sounds/orderan_masuk.mp3");
          audio.volume = 0.8;
          audio.play().catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
}
