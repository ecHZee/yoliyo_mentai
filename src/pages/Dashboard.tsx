import { DollarSign, ShoppingBag, Clock } from "lucide-react";
import { KPICard } from "@/components/dashboard/KPICard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { TopProducts } from "@/components/dashboard/TopProducts";
import { StockAlerts } from "@/components/dashboard/StockAlerts";
import { Card, CardContent } from "@/components/ui/card";
import { useAnalytics } from "@/hooks/useAnalytics";
import { formatPrice } from "@/lib/utils";

export default function Dashboard() {
  const { data: analytics, isLoading } = useAnalytics("30days");

  if (isLoading || !analytics) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard Overview</h1>
        <p className="text-muted-foreground">
          Welcome back! Here's what's happening today.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Revenue"
          value={formatPrice(analytics.totalRevenue)}
          icon={DollarSign}
        />

        <KPICard
          title="Total Orders"
          value={analytics.totalOrders.toString()}
          icon={ShoppingBag}
        />

        <KPICard
          title="Pending Orders"
          value={
            analytics.orderStatusData.find(s => s.name === "Pending")?.value.toString() ?? "0"
          }
          icon={Clock}
          iconColor="text-warning"
        />

        {/* PROFIT */}
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">
              Total Profit
            </p>
            <p className="text-2xl font-bold text-success">
              {formatPrice(analytics.totalProfit)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <RevenueChart data={analytics.revenueData} />
        <TopProducts products={analytics.productSalesData} />
      </div>

      <StockAlerts />
    </div>
  );
}
