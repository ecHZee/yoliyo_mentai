import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Phone,
  MapPin,
  Package,
  CreditCard,
  Truck,
  Clock,
  Store,
  Link as LinkIcon,
  XCircle,
} from "lucide-react";
import type { Order } from "@/pages/Orders";

interface OrderDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
}

/* ===============================
   STATUS CONFIG (🔥 FIXED)
================================= */
const statusConfig: Record<
  Order["status"],
  { label: string; className: string }
> = {
  unpaid: {
    label: "Unpaid",
    className: "border-warning bg-warning/10 text-warning",
  },
  paid: {
    label: "Paid",
    className: "border-blue-500 bg-blue-50 text-blue-700",
  },
  processing: {
    label: "Processing",
    className: "border-purple-500 bg-purple-50 text-purple-700",
  },
  transit: {
    label: "In Delivery",
    className: "border-primary bg-primary/10 text-primary",
  },
  ready: {
    label: "Ready to Pickup",
    className: "border-indigo-500 bg-indigo-50 text-indigo-700",
  },
  completed: {
    label: "Completed",
    className: "border-success bg-success/10 text-success",
  },
  cancelled: {
    label: "Cancelled",
    className:
      "border-destructive bg-destructive/10 text-destructive",
  },
};

export function OrderDetailModal({
  open,
  onOpenChange,
  order,
}: OrderDetailModalProps) {
  if (!order) return null;

  const subtotal = order.items.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  const deliveryFee =
    order.deliveryType === "delivery" ? 10000 : 0;

  const isDelivery = order.deliveryType === "delivery";
  const isPickup = order.deliveryType === "pickup";

  const showReceipt =
    isDelivery &&
    (order.status === "transit" ||
      order.status === "completed") &&
    order.receipt;

  const isReceiptLink =
    typeof order.receipt === "string" &&
    order.receipt.startsWith("http");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            Order Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* HEADER */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Order ID
              </p>
              <p className="text-lg font-bold">
                {order.id}
              </p>
            </div>

            <Badge
              variant="outline"
              className={
                statusConfig[order.status].className
              }
            >
              {statusConfig[order.status].label}
            </Badge>
          </div>

          <Separator />

          {/* CUSTOMER INFO */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <Phone className="h-5 w-5 text-primary" />
              Customer Information
            </h3>
            <div className="pl-7 space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">
                  Name
                </p>
                <p className="font-medium">
                  {order.customer}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Phone
                </p>
                <p className="font-medium">
                  {order.phone}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* DELIVERY / PICKUP */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              {isDelivery ? (
                <>
                  <Truck className="h-5 w-5 text-primary" />
                  Delivery Details
                </>
              ) : (
                <>
                  <Store className="h-5 w-5 text-primary" />
                  Pickup Details
                </>
              )}
            </h3>

            <div className="pl-7 space-y-2">
              {isDelivery && (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Delivery Address
                    </p>
                    <p className="font-medium">
                      {order.address}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground">
                      Scheduled Delivery Time
                    </p>
                    <p className="font-medium">
                      {order.deliveryTime} WIB
                    </p>
                  </div>
                </>
              )}

              {isPickup && (
                <div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Pickup Time
                  </p>
                  <p className="font-medium">
                    {order.pickupTime
                      ? `${order.pickupTime} WIB`
                      : "Belum ditentukan"}
                  </p>
                </div>
              )}

              {showReceipt && (
                <div className="pt-2 space-y-1">
                  {order.courier && (
                    <p className="font-medium">
                      [{order.courier}]{" "}
                      {order.receipt}
                    </p>
                  )}

                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Package className="h-3 w-3" />
                    Resi Pengiriman
                  </p>

                  {isReceiptLink ? (
                    <a
                      href={order.receipt}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary underline"
                    >
                      <LinkIcon className="h-4 w-4" />
                      Lihat Tracking
                    </a>
                  ) : (
                    <p className="font-medium">
                      {order.receipt}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* ITEMS */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <Package className="h-5 w-5 text-primary" />
              Order Items
            </h3>

            <div className="pl-7 space-y-3">
              {order.items.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium">
                      {item.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Qty: {item.qty} × Rp{" "}
                      {item.price.toLocaleString(
                        "id-ID"
                      )}
                    </p>
                  </div>
                  <p className="font-semibold">
                    Rp{" "}
                    {item.subtotal.toLocaleString(
                      "id-ID"
                    )}
                  </p>
                </div>
              ))}

              <Separator />

              <div className="flex justify-between">
                <p className="font-semibold">
                  Subtotal
                </p>
                <p className="font-semibold">
                  Rp{" "}
                  {subtotal.toLocaleString("id-ID")}
                </p>
              </div>

              {isDelivery && (
                <div className="flex justify-between text-sm">
                  <p className="text-muted-foreground">
                    Delivery Fee
                  </p>
                  <p>
                    Rp{" "}
                    {deliveryFee.toLocaleString(
                      "id-ID"
                    )}
                  </p>
                </div>
              )}

              <div className="flex justify-between border-t pt-2">
                <p className="text-lg font-bold">
                  Total
                </p>
                <p className="text-lg font-bold text-primary">
                  {order.total}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* PAYMENT */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <CreditCard className="h-5 w-5 text-primary" />
              Payment Status
            </h3>

            <div className="pl-7">
              <div className="flex items-center justify-between rounded-lg border bg-muted/30 p-3">
                <div>
                  <p className="font-medium">
                    Automated Payment (Midtrans)
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Transaction ID: TRX-
                    {order.id.split("-")[1]}
                  </p>
                </div>

                <Badge
                  className={
                    order.status === "unpaid"
                      ? "border-warning bg-warning/10 text-warning"
                      : order.status === "cancelled"
                      ? "border-destructive bg-destructive/10 text-destructive"
                      : "border-success bg-success/10 text-success"
                  }
                >
                  {order.status === "unpaid"
                    ? "Pending"
                    : order.status === "cancelled"
                    ? "Cancelled"
                    : "Verified"}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
