import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";

export function StockAlerts() {
  const { data: products, isLoading } = useProducts();

  if (isLoading || !products) return null;

  const alerts = products.filter(
    (p) => p.stock_quantity === 0 || p.stock_quantity < 10
  );

  if (alerts.length === 0) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Stock Alerts</CardTitle>
        <Link
          to="/products"
          className="text-sm font-medium text-primary hover:underline"
        >
          View All
        </Link>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {alerts.map((item) => {
            const isOut = item.stock_quantity === 0;

            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center gap-3">
                  {isOut ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-warning" />
                  )}
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.stock_quantity} units remaining
                    </p>
                  </div>
                </div>

                <Badge
                  variant={isOut ? "destructive" : "outline"}
                  className={
                    !isOut ? "border-warning bg-warning/10 text-warning" : ""
                  }
                >
                  {isOut ? "Out of Stock" : "Low Stock"}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
