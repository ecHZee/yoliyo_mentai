import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Phone, ShoppingBag, TrendingUp } from "lucide-react";
import { OrderDetailModal } from "@/components/modals/OrderDetailModal";
import { format } from "date-fns";

/* ===============================
   TYPES
================================= */
interface CustomerDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: {
    id: number;
    name: string;
    contact: string;
    orders: number;
    totalSpent: string;
    status: "new" | "regular" | "loyal";
  } | null;
}

interface OrderHistory {
  id: number;
  total_amount: number;
  order_status: string;
  created_at: string;
  item_count: number;
}

/* ===============================
   COMPONENT
================================= */
export function CustomerDetailModal({
  open,
  onOpenChange,
  customer,
}: CustomerDetailModalProps) {
  const [orders, setOrders] = useState<OrderHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  /* ===============================
     FETCH ORDER HISTORY
  ================================= */
  useEffect(() => {
    if (!open || !customer) return;

    const fetchOrders = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          id,
          total_amount,
          order_status,
          created_at,
          order_items(count)
        `
        )
        .eq("user_id", customer.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        const mapped: OrderHistory[] = data.map((o: any) => ({
          id: o.id,
          total_amount: o.total_amount,
          order_status: o.order_status,
          created_at: o.created_at,
          item_count: o.order_items?.[0]?.count ?? 0,
        }));

        setOrders(mapped);
      }

      setLoading(false);
    };

    fetchOrders();
  }, [open, customer]);

  /* ===============================
     STATUS BADGE
  ================================= */
  const statusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "border-success text-success";
      case "SHIPPED":
        return "border-indigo-500 text-indigo-600";
      case "PROCESSING":
        return "border-primary text-primary";
      default:
        return "border-muted text-muted-foreground";
    }
  };

  if (!customer) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              Customer Profile
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* HEADER */}
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <h3 className="text-xl font-bold">{customer.name}</h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {customer.contact}
                </p>
              </div>
              <Badge variant="outline" className="capitalize">
                {customer.status}
              </Badge>
            </div>

            {/* STATS */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <ShoppingBag className="h-4 w-4" />
                  Total Orders
                </div>
                <p className="text-2xl font-bold">{customer.orders}</p>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <TrendingUp className="h-4 w-4" />
                  Lifetime Value
                </div>
                <p className="text-2xl font-bold text-primary">
                  {customer.totalSpent}
                </p>
              </div>
            </div>

            <Separator />

            {/* ORDER HISTORY */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Order History</h3>

              {loading ? (
                <p className="text-sm text-muted-foreground">
                  Loading orders...
                </p>
              ) : orders.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No orders found for this customer.
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.map((order, index) => (
                    <div
                      key={order.id}
                      className="relative cursor-pointer"
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      <div className="flex gap-3">
                        {/* TIMELINE DOT */}
                        <div className="flex flex-col items-center">
                          <div
                            className={`h-3 w-3 rounded-full ${
                              index === 0 ? "bg-primary" : "bg-success"
                            }`}
                          />
                          {index < orders.length - 1 && (
                            <div className="h-full w-px bg-border mt-1" />
                          )}
                        </div>

                        {/* CARD */}
                        <div className="flex-1 pb-4">
                          <div className="rounded-lg border bg-card p-4 hover:shadow-md transition">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <p className="font-semibold">
                                  ORD-{order.id}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {format(
                                    new Date(order.created_at),
                                    "dd MMM yyyy"
                                  )}
                                </p>
                              </div>
                              <Badge
                                variant="outline"
                                className={statusBadge(order.order_status)}
                              >
                                {order.order_status}
                              </Badge>
                            </div>

                            <div className="flex justify-between text-sm">
                              <p className="text-muted-foreground">
                                {order.item_count} items
                              </p>
                              <p className="font-semibold text-primary">
                                Rp{" "}
                                {Number(order.total_amount).toLocaleString(
                                  "id-ID"
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ORDER DETAIL */}
      <OrderDetailModal
        open={selectedOrderId !== null}
        onOpenChange={() => setSelectedOrderId(null)}
        orderId={selectedOrderId}
      />
    </>
  );
}
