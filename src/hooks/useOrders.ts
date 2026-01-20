import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type {
  OrderWithDetails,
  Database,
} from "@/types/database";

/* ===============================
   TYPES
================================= */

/**
 * ✅ ORDER STATUS (Source of Truth: Supabase Enum)
 * READY sudah ada di DB, jadi TIDAK perlu union manual
 */
export type OrderStatus =
  Database["public"]["Enums"]["order_status"];

/* ===============================
   FETCH ORDERS + DETAILS
================================= */
export function useOrders() {
  return useQuery({
    queryKey: ["orders"],
    queryFn: async (): Promise<OrderWithDetails[]> => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          user:users(*),
          order_items:order_items(
            *,
            product:products(*)
          )
        `
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as OrderWithDetails[];
    },
  });
}

/* ===============================
   UPDATE ORDER STATUS
================================= */
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      status,
    }: {
      orderId: number;
      status: OrderStatus;
    }) => {
      const { error } = await supabase
        .from("orders")
        .update({
          order_status: status,
        } as never) // ✅ aman utk enum Supabase
        .eq("id", orderId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/* ===============================
   UI HELPERS
================================= */
export function getStatusConfig(status: OrderStatus) {
  const map: Record<
    OrderStatus,
    { label: string; className: string }
  > = {
    PENDING: {
      label: "Pending",
      className: "border-warning bg-warning/10 text-warning",
    },
    PAID: {
      label: "Paid",
      className: "border-success bg-success/10 text-success",
    },
    PROCESSING: {
      label: "Processing",
      className: "border-blue-500 bg-blue-50 text-blue-700",
    },
    SHIPPED: {
      label: "In Delivery",
      className: "border-primary bg-primary/10 text-primary",
    },
    READY: {
      label: "Ready to Pickup",
      className: "border-indigo-500 bg-indigo-50 text-indigo-700",
    },
    COMPLETED: {
      label: "Completed",
      className: "border-success bg-success/10 text-success",
    },
    CANCELLED: {
      label: "Cancelled",
      className: "border-destructive bg-destructive/10 text-destructive",
    },
  };

  return (
    map[status] ?? {
      label: status,
      className: "border-muted bg-muted/10 text-muted-foreground",
    }
  );
}

/* ===============================
   UTILS
================================= */
export function formatItemsSummary(
  items: OrderWithDetails["order_items"]
) {
  return items
    .map((item) => `${item.product?.name} x${item.quantity}`)
    .join(", ");
}
