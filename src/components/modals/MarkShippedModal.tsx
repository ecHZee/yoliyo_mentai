import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { logAudit } from "@/lib/auditLogger";

/* ===============================
   CONSTANTS
================================= */
const COURIERS = [
  { label: "GoSend", value: "GOSEND" },
  { label: "Grab", value: "GRAB" },
  { label: "Lalamove", value: "LALAMOVE" },
  { label: "Lainnya", value: "OTHER" },
];

interface MarkShippedModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: number | null;
}

export function MarkShippedModal({
  open,
  onOpenChange,
  orderId,
}: MarkShippedModalProps) {
  const [courier, setCourier] = useState("");
  const [customCourier, setCustomCourier] = useState("");
  const [receipt, setReceipt] = useState("");
  const [loading, setLoading] = useState(false);

  const queryClient = useQueryClient();

  /* ===============================
     RESET STATE
  ================================= */
  useEffect(() => {
    if (open) {
      setCourier("");
      setCustomCourier("");
      setReceipt("");
    }
  }, [open]);

  /* ===============================
     HANDLER
  ================================= */
  const handleSubmit = async () => {
    if (!courier) {
      toast({
        title: "Kurir belum dipilih",
        description: "Silakan pilih kurir terlebih dahulu",
        variant: "destructive",
      });
      return;
    }

    if (!receipt.trim()) {
      toast({
        title: "Resi wajib diisi",
        description: "Masukkan nomor resi / link tracking",
        variant: "destructive",
      });
      return;
    }

    if (courier === "OTHER" && !customCourier.trim()) {
      toast({
        title: "Nama kurir belum diisi",
        description: "Isi nama kurir untuk opsi Lainnya",
        variant: "destructive",
      });
      return;
    }

    if (!orderId) return;

    const finalCourier =
      courier === "OTHER" ? customCourier.trim() : courier;

    setLoading(true);

    const { error } = await supabase
      .from("orders")
      .update({
        order_status: "SHIPPED",
        courier: finalCourier,
        receipt: receipt.trim(),
      })
      .eq("id", orderId);

    setLoading(false);

    if (error) {
      toast({
        title: "Gagal update order",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    // 🔥 AUDIT LOG
    await logAudit({
      actor: "admin", // nanti bisa diganti user.email / user.id
      actorRole: "ADMIN",
      module: "ORDERS",
      action: "ORDER_MARK_SHIPPED",
      target: `ORDER:${orderId}`,
      metadata: {
        from: "PROCESSING",
        to: "SHIPPED",
        courier: finalCourier,
        receipt: receipt.trim(),
      },
    });

    queryClient.invalidateQueries({ queryKey: ["orders"] });

    toast({
      title: "Order dikirim 🚚",
      description: "Status berubah ke In Delivery & resi tersimpan",
    });

    onOpenChange(false);
  };

  /* ===============================
     RENDER
  ================================= */
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            Mark as Shipped
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* COURIER */}
          <div className="space-y-2">
            <Label>Kurir</Label>
            <Select value={courier} onValueChange={setCourier}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih kurir" />
              </SelectTrigger>
              <SelectContent>
                {COURIERS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* CUSTOM COURIER */}
          {courier === "OTHER" && (
            <div className="space-y-2">
              <Label>Nama Kurir</Label>
              <Input
                placeholder="Contoh: JNE, J&T, SiCepat"
                value={customCourier}
                onChange={(e) => setCustomCourier(e.target.value)}
              />
            </div>
          )}

          {/* RECEIPT */}
          <div className="space-y-2">
            <Label>Nomor Resi / Tracking Link</Label>
            <Input
              placeholder="Contoh: 12345678 / https://tracking..."
              value={receipt}
              onChange={(e) => setReceipt(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Resi akan disimpan bersama kurir
            </p>
          </div>
        </div>

        <DialogFooter className="pt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm & Ship
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
