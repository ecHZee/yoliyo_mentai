import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { OrderDetailModal } from "@/components/modals/OrderDetailModal";
import { MarkShippedModal } from "@/components/modals/MarkShippedModal";
import {
  useOrders,
  useUpdateOrderStatus,
  getStatusConfig,
  OrderStatus,
} from "@/hooks/useOrders";
import type { OrderWithDetails } from "@/types/database";
import { format } from "date-fns";
import { logAudit } from "@/lib/auditLogger";

/* ===============================
   FILTER TYPES
================================= */
type OrderStatusFilter =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "READY"
  | "COMPLETED"
  | "CANCELLED"
  | "all";

const statusFilters: { key: OrderStatusFilter; label: string }[] = [
  { key: "all", label: "All Orders" },
  { key: "PENDING", label: "Pending" },
  { key: "PAID", label: "Paid" },
  { key: "PROCESSING", label: "Processing" },
  { key: "SHIPPED", label: "In Delivery" },
  { key: "READY", label: "Ready to Pickup" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

/* ===============================
   MODAL COMPAT TYPES
================================= */
export interface OrderItem {
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export interface Order {
  id: string;
  customer: string;
  phone: string;
  total: string;
  status:
    | "unpaid"
    | "paid"
    | "processing"
    | "transit"
    | "ready"
    | "completed"
    | "cancelled";
  deliveryType: "delivery" | "pickup";
  deliveryTime?: string;
  pickupTime?: string;
  address?: string;
  receipt?: string | null;
  courier?: string | null;
  items: OrderItem[];
}

/* ===============================
   TRANSFORMER (🔥 FIX TOTAL)
================================= */
function transformOrderForModal(order: OrderWithDetails): Order {
  const statusMap: Record<string, Order["status"]> = {
    PENDING: "unpaid",
    PAID: "paid",
    PROCESSING: "processing",
    SHIPPED: "transit",
    READY: "ready",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
  };

  const isPickup =
    order.delivery_method?.toLowerCase() === "pickup";

  return {
    id: `ORD-${order.id}`,
    customer: order.user?.full_name || "Unknown",
    phone: order.user?.phone_number || "",
    total: `Rp ${Number(order.total_amount).toLocaleString("id-ID")}`,
    status: statusMap[order.order_status ?? "PENDING"],
    deliveryType: isPickup ? "pickup" : "delivery",

    // 🔥 WAKTU DIPISAH JELAS
    pickupTime:
      isPickup && order.pickup_time
        ? format(
            new Date(order.pickup_time),
            "dd MMM yyyy HH:mm"
          )
        : undefined,

    deliveryTime:
      !isPickup
        ? format(
            new Date(order.created_at),
            "dd MMM yyyy HH:mm"
          )
        : undefined,

    address: order.user?.address || undefined,
    receipt: order.receipt ?? null,
    courier: order.courier ?? null,

    items: order.order_items.map((item) => ({
      name: item.product?.name || "Unknown Product",
      qty: item.quantity,
      price: Number(item.price_per_item),
      subtotal: item.quantity * Number(item.price_per_item),
    })),
  };
}

/* ===============================
   MAIN PAGE
================================= */
export default function Orders() {
  const [activeStatus, setActiveStatus] =
    useState<OrderStatusFilter>("all");

  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [shipModalOpen, setShipModalOpen] = useState(false);
  const [shipOrderId, setShipOrderId] =
    useState<number | null>(null);

  const { mutate: updateStatus, isPending } =
    useUpdateOrderStatus();
  const { data: orders, isLoading, error } =
    useOrders();

  const filteredOrders =
    activeStatus === "all"
      ? orders || []
      : (orders || []).filter(
          (o) =>
            o.order_status?.toUpperCase() === activeStatus
        );

  /* ===============================
     AUDIT
  ================================= */
  const auditStatusChange = async (
    orderId: number,
    from: string,
    to: string
  ) => {
    await logAudit({
      module: "ORDERS",
      action: "ORDER_STATUS_UPDATE",
      target: `ORDER:${orderId}`,
      metadata: { from, to },
    });
  };

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">
          Orders Management
        </h1>
        <p className="text-destructive">
          Error loading orders: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Orders Management
        </h1>
        <p className="text-muted-foreground">
          Real-time order tracking and management
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter by Status</CardTitle>

          <div className="flex flex-wrap gap-2 pt-4">
            {statusFilters.map((filter) => (
              <Button
                key={filter.key}
                variant={activeStatus === filter.key ? "default" : "outline"}
                onClick={() => setActiveStatus(filter.key)}
                className={cn(
                  "rounded-full",
                  activeStatus === filter.key &&
                    "bg-primary hover:bg-primary-hover"
                )}
              >
                {filter.label}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-3 text-left text-sm font-semibold">Order</th>
                    <th className="pb-3 text-left text-sm font-semibold">Customer</th>
                    <th className="pb-3 text-left text-sm font-semibold">Items</th>
                    <th className="pb-3 text-left text-sm font-semibold">Method</th>
                    <th className="pb-3 text-left text-sm font-semibold">Total</th>
                    <th className="pb-3 text-left text-sm font-semibold">Created</th>
                    <th className="pb-3 text-left text-sm font-semibold">Status</th>
                    <th className="pb-3 text-left text-sm font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => {
                    const statusInfo = getStatusConfig(
                      order.order_status as OrderStatus
                    );

                    const isPickup =
                      order.delivery_method?.toLowerCase() === "pickup";
                    const isDelivery = !isPickup;

                    return (
                      <tr key={order.id} className="border-b border-border">
                        <td className="py-4 font-medium">
                          ORD-{order.id}
                        </td>

                        <td className="py-4">
                          {order.user?.full_name || "Unknown"}
                        </td>

                        <td className="py-4 text-sm text-muted-foreground">
                          {order.order_items.map((i, idx) => (
                            <div key={idx}>
                              {i.product?.name} x{i.quantity}
                            </div>
                          ))}
                        </td>

                        <td className="py-4">
                          <Badge variant="outline">
                            {isPickup ? "Pickup" : "Delivery"}
                          </Badge>
                        </td>

                        <td className="py-4 font-semibold text-primary">
                          Rp{" "}
                          {Number(order.total_amount).toLocaleString("id-ID")}
                        </td>

                        <td className="py-4 text-muted-foreground">
                          {format(
                            new Date(order.created_at),
                            "dd MMM yyyy HH:mm"
                          )}
                        </td>

                        <td className="py-4">
                          <Badge
                            variant="outline"
                            className={statusInfo.className}
                          >
                            {statusInfo.label}
                          </Badge>
                        </td>

                        <td className="py-4 space-x-2">
                          {/* VIEW */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedOrder(
                                transformOrderForModal(order)
                              );
                              setIsDetailOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>

                          {/* PAID → PROCESSING */}
                          {order.order_status === "PAID" && (
                            <Button
                              size="sm"
                              disabled={isPending}
                              onClick={async () => {
                                updateStatus({
                                  orderId: order.id,
                                  status: "PROCESSING",
                                });
                                await auditStatusChange(
                                  order.id,
                                  "PAID",
                                  "PROCESSING"
                                );
                              }}
                            >
                              Mark Processing
                            </Button>
                          )}

                          {/* PROCESSING → SHIPPED */}
                          {order.order_status === "PROCESSING" &&
                            isDelivery && (
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={() => {
                                  setShipOrderId(order.id);
                                  setShipModalOpen(true);
                                }}
                              >
                                Mark Shipped
                              </Button>
                            )}

                          {/* PROCESSING → READY */}
                          {order.order_status === "PROCESSING" &&
                            isPickup && (
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={async () => {
                                  updateStatus({
                                    orderId: order.id,
                                    status: "READY",
                                  });
                                  await auditStatusChange(
                                    order.id,
                                    "PROCESSING",
                                    "READY"
                                  );
                                }}
                              >
                                Mark Ready
                              </Button>
                            )}

                          {/* READY → COMPLETED */}
                          {order.order_status === "READY" &&
                            isPickup && (
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={async () => {
                                  updateStatus({
                                    orderId: order.id,
                                    status: "COMPLETED",
                                  });
                                  await auditStatusChange(
                                    order.id,
                                    "READY",
                                    "COMPLETED"
                                  );
                                }}
                              >
                                Mark Completed
                              </Button>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>


      <OrderDetailModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        order={selectedOrder}
      />

      <MarkShippedModal
        open={shipModalOpen}
        onOpenChange={setShipModalOpen}
        orderId={shipOrderId}
      />
    </div>
  );
}
