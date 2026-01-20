import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { User, Order, CustomerWithStats } from '@/types/database';

export function useCustomers() {
  return useQuery({
    queryKey: ['customers'],
    queryFn: async (): Promise<CustomerWithStats[]> => {
      // Fetch all users
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (usersError) throw usersError;
      if (!usersData) return [];

      const users = usersData as unknown as User[];

      // Compute total_orders and total_spending per user
      const customersWithStats = await Promise.all(
        users.map(async (user) => {
          // Get order count and sum
          const { data: ordersData, error: ordersError } = await supabase
            .from('orders')
            .select('total_amount')
            .eq('user_id', user.id);

          if (ordersError) throw ordersError;

          const orders = (ordersData || []) as unknown as Pick<Order, 'total_amount'>[];
          
          const total_orders = orders.length;
          const total_spending = orders.reduce(
            (sum, order) => sum + (Number(order.total_amount) || 0),
            0
          );

          return {
            ...user,
            total_orders,
            total_spending,
          } as CustomerWithStats;
        })
      );

      return customersWithStats;
    },
  });
}

// Helper function to determine customer loyalty status based on computed stats
export function getLoyaltyStatus(totalOrders: number): { status: string; label: string; className: string } {
  if (totalOrders >= 20) {
    return { status: 'loyal', label: 'Loyal Customer', className: 'border-primary bg-primary/10 text-primary' };
  } else if (totalOrders >= 5) {
    return { status: 'regular', label: 'Regular', className: 'border-chart-4 bg-blue-50 text-blue-700' };
  } else {
    return { status: 'new', label: 'New Customer', className: 'border-success bg-success/10 text-success' };
  }
}

// Format currency
export function formatCurrency(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}
