import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { logAudit } from "@/lib/auditLogger"; // ⬅️ GLOBAL AUDIT LOGGER

interface ProductFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: {
    id: number;
    name: string;
    price: number;
    cost_price?: number | null;
    stock_quantity: number;
    description?: string | null;
    image_url?: string | null;
  } | null;
  onSubmit: (values: {
    name: string;
    price: number;
    cost_price?: number | null;
    stock_quantity: number;
    description?: string | null;
    image_url?: string | null;
  }) => Promise<void>;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ProductFormModal({
  open,
  onOpenChange,
  product,
  onSubmit,
}: ProductFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    price: "",
    cost_price: "",
    initialStock: "",
    description: "",
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  /* ===== ADD STOCK POPUP ===== */
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [addStockValue, setAddStockValue] = useState("");

  /* ===== CURRENT ADMIN (FROM SESSION) ===== */
  const adminSession = JSON.parse(
    localStorage.getItem("admin_session") || "{}"
  );
  const actor = adminSession.username || "unknown";
  const actorRole = adminSession.role || "unknown";

  /* ================= SYNC FORM ================= */
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        price: String(product.price),
        cost_price: product.cost_price?.toString() || "",
        initialStock: "",
        description: product.description || "",
      });
      setPreviewUrl(product.image_url || null);
    } else {
      setFormData({
        name: "",
        price: "",
        cost_price: "",
        initialStock: "",
        description: "",
      });
      setPreviewUrl(null);
    }

    setImageFile(null);
    setAddStockValue("");
    setIsAddStockOpen(false);
  }, [product, open]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  /* ================= IMAGE ================= */
  const handleFileSelect = (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast({
        title: "Invalid File",
        description: "Only JPG, PNG, or WEBP images are allowed.",
        variant: "destructive",
      });
      return;
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const uploadImage = async (file: File) => {
    const ext = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const filePath = `products/${fileName}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, { upsert: true });

    if (error) throw error;

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  /* ================= VALIDATION ================= */
  const validateForm = () => {
    const price = Number(formData.price);
    const cost = Number(formData.cost_price || 0);
    const initialStock = Number(formData.initialStock || 0);

    if (!formData.name.trim()) {
      toast({
        title: "Invalid Name",
        description: "Product name cannot be empty.",
        variant: "destructive",
      });
      return false;
    }

    if (price <= 0) {
      toast({
        title: "Invalid Price",
        description: "Price must be greater than 0.",
        variant: "destructive",
      });
      return false;
    }

    if (cost < 0) {
      toast({
        title: "Invalid Cost Price",
        description: "Cost price cannot be negative.",
        variant: "destructive",
      });
      return false;
    }

    if (!product && initialStock < 0) {
      toast({
        title: "Invalid Stock",
        description: "Initial stock cannot be negative.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  /* ================= SUBMIT (CREATE / UPDATE PRODUCT) ================= */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setUploading(true);

    try {
      let imageUrl = product?.image_url ?? null;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      await onSubmit({
        name: formData.name.trim(),
        price: Number(formData.price),
        cost_price: Number(formData.cost_price || 0),
        stock_quantity: product ? 0 : Number(formData.initialStock || 0),
        description: formData.description || undefined,
        image_url: imageUrl,
      });

      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to save product",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  /* ================= RENDER ================= */
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {product ? "Edit Product" : "Add New Product"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Product Name</Label>
              <Input
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Price (Rp)</Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.price}
                  onChange={(e) => handleChange("price", e.target.value)}
                  required
                />
              </div>

              <div>
                <Label>Cost Price (Modal)</Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.cost_price}
                  onChange={(e) =>
                    handleChange("cost_price", e.target.value)
                  }
                  required
                />
              </div>
            </div>

            {/* STOCK SECTION */}
            {product ? (
              <div>
                <Label>Current Stock</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={product.stock_quantity}
                    disabled
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddStockOpen(true)}
                  >
                    Add Stock
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <Label>Initial Stock</Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.initialStock}
                  onChange={(e) =>
                    handleChange("initialStock", e.target.value)
                  }
                  required
                />
              </div>
            )}

            <div>
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) =>
                  handleChange("description", e.target.value)
                }
              />
            </div>

            {/* IMAGE */}
            <div>
              <Label>Image</Label>

              {previewUrl && (
                <div className="mb-2 aspect-square rounded-lg overflow-hidden border">
                  <img
                    src={previewUrl}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  e.target.files &&
                  handleFileSelect(e.target.files[0])
                }
              />

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
              </Button>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={uploading}>
                {uploading
                  ? "Uploading..."
                  : product
                  ? "Update Product"
                  : "Add Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ADD STOCK POPUP */}
      <Dialog open={isAddStockOpen} onOpenChange={setIsAddStockOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Stock</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>Amount to Add</Label>
              <Input
                type="number"
                min={1}
                value={addStockValue}
                onChange={(e) => setAddStockValue(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Current stock: {product?.stock_quantity}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAddStockValue("");
                setIsAddStockOpen(false);
              }}
            >
              Cancel
            </Button>

            <Button
              onClick={async () => {
                const qty = Number(addStockValue);
                if (qty <= 0) {
                  toast({
                    title: "Invalid Stock",
                    description: "Stock must be greater than 0",
                    variant: "destructive",
                  });
                  return;
                }

                const beforeStock = product!.stock_quantity;
                const afterStock = beforeStock + qty;

                await onSubmit({
                  name: product!.name,
                  price: product!.price,
                  cost_price: product!.cost_price ?? null,
                  stock_quantity: qty, // PURE ADD
                  description: product!.description ?? null,
                  image_url: product!.image_url ?? null,
                });

                // 🔥 AUDIT LOG — ADD STOCK
                await logAudit({
                  actor,
                  actorRole,
                  module: "STOCK",
                  action: "ADD_STOCK",
                  target: `product:${product!.id}`,
                  metadata: {
                    product_name: product!.name,
                    before: beforeStock,
                    added: qty,
                    after: afterStock,
                  },
                });

                setAddStockValue("");
                setIsAddStockOpen(false);
                onOpenChange(false);
              }}
            >
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
