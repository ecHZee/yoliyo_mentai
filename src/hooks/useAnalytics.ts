import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  format,
  subDays,
  subMonths,
  eachMonthOfInterval,
  parseISO,
} from "date-fns";
import type { Order } from "@/types/database";

/* ===============================
   TYPES
================================= */
interface RevenueDataPoint {
  month: string;
  revenue: number;
  profit: number;
}

interface ProfitDataPoint {
  month: string;
  profit: number;
}

interface OrderStatusData {
  name: string;
  value: number;
  color: string;
}

interface ProductSalesData {
  name: string;
  sales: number;
  image_url?: string | null;
}

interface AnalyticsData {
  revenueData: RevenueDataPoint[];
  profitData: ProfitDataPoint[];
  orderStatusData: OrderStatusData[];
  productSalesData: ProductSalesData[];
  totalRevenue: number;
  totalOrders: number;
  totalProfit: number;
}

/* ===============================
   HOOK
================================= */
export function useAnalytics(timeRange: string) {
  return useQuery({
    queryKey: ["analytics", timeRange],
    queryFn: async (): Promise<AnalyticsData> => {
      const now = new Date();
      let startDate: Date;

      switch (timeRange) {
        case "30days":
          startDate = subDays(now, 30);
          break;
        case "3months":
          startDate = subMonths(now, 3);
          break;
        case "6months":
          startDate = subMonths(now, 6);
          break;
        case "1year":
          startDate = subMonths(now, 12);
          break;
        default:
          startDate = subMonths(now, 6);
      }

      /* ===============================
         ORDERS
      ================================= */
      const { data: ordersRaw, error: ordersError } = await supabase
        .from("orders")
        .select("id, total_amount, order_status, created_at")
        .gte("created_at", startDate.toISOString());

      if (ordersError) throw ordersError;

      const orders = ordersRaw as Pick<
        Order,
        "id" | "total_amount" | "order_status" | "created_at"
      >[];

      /* ===============================
         ORDER ITEMS + PRODUCT (🔥 image_url)
      ================================= */
      const { data: itemsRaw, error: itemsError } = await supabase
        .from("order_items")
        .select(`
          quantity,
          price_per_item,
          order:orders (
            created_at
          ),
          product:products (
            name,
            cost_price,
            image_url
          )
        `);

      if (itemsError) throw itemsError;

      const orderItems = itemsRaw as {
        quantity: number;
        price_per_item: number;
        order: { created_at: string } | null;
        product: {
          name: string;
          cost_price: number | null;
          image_url: string | null;
        } | null;
      }[];

      /* ===============================
         REVENUE & PROFIT PER MONTH
      ================================= */
      const months = eachMonthOfInterval({ start: startDate, end: now });

      const revenueByMonth: Record<string, number> = {};
      const profitByMonth: Record<string, number> = {};

      months.forEach((m) => {
        const key = format(m, "MMM");
        revenueByMonth[key] = 0;
        profitByMonth[key] = 0;
      });

      orders.forEach((order) => {
        const monthKey = format(parseISO(order.created_at), "MMM");
        if (revenueByMonth[monthKey] !== undefined) {
          revenueByMonth[monthKey] += Number(order.total_amount) || 0;
        }
      });

      let totalProfit = 0;

      orderItems.forEach((item) => {
        if (!item.product || !item.order) return;

        const revenue = item.price_per_item * item.quantity;
        const cost =
          (item.product.cost_price ?? 0) * item.quantity;
        const profit = revenue - cost;

        totalProfit += profit;

        const monthKey = format(
          parseISO(item.order.created_at),
          "MMM"
        );

        if (profitByMonth[monthKey] !== undefined) {
          profitByMonth[monthKey] += profit;
        }
      });

      const revenueData: RevenueDataPoint[] = Object.keys(
        revenueByMonth
      ).map((month) => ({
        month,
        revenue: revenueByMonth[month],
        profit: profitByMonth[month],
      }));

      const profitData: ProfitDataPoint[] = Object.keys(
        profitByMonth
      ).map((month) => ({
        month,
        profit: profitByMonth[month],
      }));

      /* ===============================
         ORDER STATUS BREAKDOWN
      ================================= */
      const statusCounts: Record<string, number> = {
        PENDING: 0,
        PAID: 0,
        PROCESSING: 0,
        SHIPPED: 0,
        COMPLETED: 0,
        CANCELLED: 0,
      };

      orders.forEach((order) => {
        const status =
          order.order_status?.toUpperCase() ?? "PENDING";
        if (statusCounts[status] !== undefined) {
          statusCounts[status]++;
        }
      });

      const orderStatusData: OrderStatusData[] = [
        { name: "Pending", value: statusCounts.PENDING, color: "hsl(var(--warning))" },
        { name: "Paid", value: statusCounts.PAID, color: "hsl(var(--info))" },
        { name: "Processing", value: statusCounts.PROCESSING, color: "hsl(var(--primary))" },
        { name: "In Transit", value: statusCounts.SHIPPED, color: "hsl(var(--secondary))" },
        { name: "Completed", value: statusCounts.COMPLETED, color: "hsl(var(--success))" },
        { name: "Cancelled", value: statusCounts.CANCELLED, color: "hsl(var(--destructive))" },
      ];

      /* ===============================
         🔥 TOP PRODUCTS (WITH IMAGE)
      ================================= */
      const productMap = new Map<
        string,
        { sales: number; image_url: string | null }
      >();

      orderItems.forEach((item) => {
        if (!item.product) return;

        const name = item.product.name;
        const current = productMap.get(name);

        productMap.set(name, {
          sales: (current?.sales ?? 0) + item.quantity,
          image_url:
            current?.image_url ?? item.product.image_url,
        });
      });

      const productSalesData: ProductSalesData[] = Array.from(
        productMap.entries()
      )
        .map(([name, data]) => ({
          name,
          sales: data.sales,
          image_url: data.image_url,
        }))
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 10);

      /* ===============================
         TOTALS
      ================================= */
      const totalRevenue = orders.reduce(
        (sum, o) => sum + (Number(o.total_amount) || 0),
        0
      );

      return {
        revenueData,
        profitData,
        orderStatusData,
        productSalesData,
        totalRevenue,
        totalOrders: orders.length,
        totalProfit,
      };
    },
  });
}
