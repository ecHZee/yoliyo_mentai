import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import fallbackImage from "@/assets/product-dimsum-mentai.jpg";

interface TopProductsProps {
  products: {
    name: string;
    sales: number;
    image_url?: string | null;
  }[];
}

export function TopProducts({ products }: TopProductsProps) {
  return (
    <Card className="flex flex-col h-[450px]">
      {/* HEADER */}
      <CardHeader className="pb-3">
        <CardTitle>Top Products</CardTitle>
      </CardHeader>

      {/* SCROLLABLE CONTENT */}
      <CardContent className="flex-1 overflow-y-auto pr-2">
        <div className="space-y-3">
          {products.map((product, index) => (
            <div
              key={product.name}
              className="flex items-center gap-4 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
            >
              {/* RANK */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold text-primary">
                #{index + 1}
              </div>

              {/* IMAGE */}
              <img
                src={product.image_url || fallbackImage}
                alt={product.name}
                className="h-10 w-10 rounded-lg object-cover"
              />

              {/* INFO */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">
                  {product.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {product.sales} sold
                </p>
              </div>

              {/* RANK RIGHT */}
              <div className="text-sm font-semibold text-primary">
                #{index + 1}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
