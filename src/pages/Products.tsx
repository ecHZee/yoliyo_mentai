import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Edit, Loader2, Power } from "lucide-react";
import productImage from "@/assets/product-dimsum-mentai.jpg";
import { ProductFormModal } from "@/components/modals/ProductFormModal";
import {
  useProducts,
  useCreateProduct,
  useUpdateProduct,
  useToggleProductActive,
  getStockStatus,
  formatPrice,
} from "@/hooks/useProducts";
import { toast } from "@/hooks/use-toast";
import type { Product } from "@/types/database";
import { logAudit } from "@/lib/auditLogger"; // 🔥 AUDIT LOGGER

export default function Products() {
  const [selectedProductId, setSelectedProductId] =
    useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: products, isLoading, error, refetch } = useProducts();

  const selectedProduct = selectedProductId
    ? products?.find((p) => p.id === selectedProductId) ?? null
    : null;

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const toggleActive = useToggleProductActive();

  /* ===== CURRENT ADMIN (SESSION) ===== */
  const adminSession = JSON.parse(
    localStorage.getItem("admin_session") || "{}"
  );
  const actor = adminSession.username || "unknown";
  const actorRole = adminSession.role || "unknown";

  /* ================= TOGGLE ACTIVE ================= */
  const handleToggleActive = async (product: Product) => {
    try {
      const newStatus = !product.is_active;

      await toggleActive.mutateAsync({
        id: product.id,
        is_active: newStatus,
      });

      // 🔥 AUDIT LOG — TOGGLE PRODUCT
      await logAudit({
        actor,
        actorRole,
        module: "PRODUCTS",
        action: "TOGGLE_PRODUCT",
        target: `product:${product.id}`,
        metadata: {
          product_name: product.name,
          is_active: newStatus,
        },
      });

      toast({
        title: newStatus
          ? "Product Activated"
          : "Product Deactivated",
        description: `${product.name} has been ${
          newStatus ? "activated" : "deactivated"
        }.`,
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to update product status.",
        variant: "destructive",
      });
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Products & Inventory</h1>
        <p className="text-destructive">
          Error loading products: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products & Inventory</h1>
          <p className="text-muted-foreground">
            Manage your dimsum products and stock levels
          </p>
        </div>
        <Button
          onClick={() => {
            setSelectedProductId(null);
            setIsModalOpen(true);
          }}
        >
          Add New Product
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : !products || products.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No products found. Add your first product!
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => {
            const stockStatus = getStockStatus(product.stock_quantity);

            return (
              <Card
                key={product.id}
                className={`overflow-hidden ${
                  !product.is_active ? "opacity-60" : ""
                }`}
              >
                <div className="aspect-square bg-muted">
                  <img
                    src={product.image_url || productImage}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                <CardContent className="p-4">
                  <h3 className="font-semibold">{product.name}</h3>
                  <p className="font-bold text-primary">
                    {formatPrice(Number(product.price))}
                  </p>

                  <div className="mt-2 flex justify-between items-center">
                    <span>{product.stock_quantity} units</span>
                    <Badge className={stockStatus.className}>
                      {stockStatus.label}
                    </Badge>
                  </div>
                </CardContent>

                <CardFooter className="gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedProductId(product.id);
                      setIsModalOpen(true);
                    }}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    variant={product.is_active ? "outline" : "default"}
                    onClick={() => handleToggleActive(product)}
                  >
                    <Power className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* 🔥 MODAL */}
      <ProductFormModal
        open={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) refetch();
        }}
        product={selectedProduct}
        onSubmit={async (values) => {
          try {
            // 🛡️ numeric guard
            if (
              values.price < 0 ||
              (values.cost_price ?? 0) < 0 ||
              values.stock_quantity < 0
            ) {
              throw new Error("Numeric values cannot be negative");
            }

            if (selectedProduct) {
              const newStock =
                selectedProduct.stock_quantity + values.stock_quantity;

              await updateProduct.mutateAsync({
                id: selectedProduct.id,
                name: values.name,
                price: values.price,
                cost_price: values.cost_price ?? null,
                description: values.description ?? null,
                image_url: values.image_url ?? null,
                stock_quantity: newStock,
                is_active:
                  newStock > 0
                    ? true
                    : selectedProduct.is_active,
              });

              // 🔥 AUDIT LOG — UPDATE PRODUCT
              await logAudit({
                actor,
                actorRole,
                module: "PRODUCTS",
                action: "UPDATE_PRODUCT",
                target: `product:${selectedProduct.id}`,
                metadata: {
                  product_name: values.name,
                },
              });

              toast({
                title: "Product Updated",
                description: `${values.name} updated successfully.`,
              });
            } else {
              const created = await createProduct.mutateAsync({
                name: values.name,
                price: values.price,
                cost_price: values.cost_price ?? null,
                stock_quantity: values.stock_quantity,
                description: values.description ?? null,
                image_url: values.image_url ?? null,
                is_active: values.stock_quantity > 0,
              });

              // 🔥 AUDIT LOG — CREATE PRODUCT
              await logAudit({
                actor,
                actorRole,
                module: "PRODUCTS",
                action: "CREATE_PRODUCT",
                target: `product:${created.id}`,
                metadata: {
                  product_name: values.name,
                  initial_stock: values.stock_quantity,
                },
              });

              toast({
                title: "Product Added",
                description: `${values.name} added successfully.`,
              });
            }
          } catch (err: any) {
            toast({
              title: "Error",
              description: err.message || "Failed to save product",
              variant: "destructive",
            });
          }
        }}
      />
    </div>
  );
}
