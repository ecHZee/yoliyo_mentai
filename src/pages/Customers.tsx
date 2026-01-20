import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Eye, Loader2 } from "lucide-react";
import { CustomerDetailModal } from "@/components/modals/CustomerDetailModal";
import { useCustomers, getLoyaltyStatus, formatCurrency } from "@/hooks/useCustomers";
import type { CustomerWithStats } from "@/types/database";

// For modal compatibility
interface CustomerForModal {
  id: number;
  name: string;
  contact: string;
  orders: number;
  totalSpent: string;
  status: string;
}

function transformCustomerForModal(customer: CustomerWithStats): CustomerForModal {
  const loyaltyInfo = getLoyaltyStatus(customer.total_orders);
  return {
    id: customer.id,
    name: customer.full_name,
    contact: customer.phone_number,
    orders: customer.total_orders,
    totalSpent: formatCurrency(customer.total_spending),
    status: loyaltyInfo.status,
  };
}

export default function Customers() {
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerForModal | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: customers, isLoading, error } = useCustomers();

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Customers & Contacts</h1>
          <p className="mt-1 text-destructive">Error loading customers: {error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Customers & Contacts</h1>
        <p className="mt-1 text-muted-foreground">
          Manage your customer relationships and communication
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer List</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-3 text-left text-sm font-semibold text-foreground">Customer Name</th>
                    <th className="pb-3 text-left text-sm font-semibold text-foreground">Contact</th>
                    <th className="pb-3 text-left text-sm font-semibold text-foreground">Total Orders</th>
                    <th className="pb-3 text-left text-sm font-semibold text-foreground">Total Spending</th>
                    <th className="pb-3 text-left text-sm font-semibold text-foreground">Status</th>
                    <th className="pb-3 text-left text-sm font-semibold text-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {!customers || customers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No customers found
                      </td>
                    </tr>
                  ) : (
                    customers.map((customer) => {
                      const loyaltyInfo = getLoyaltyStatus(customer.total_orders);
                      return (
                        <tr key={customer.id} className="border-b border-border last:border-0">
                          <td className="py-4 text-sm font-medium text-foreground">{customer.full_name}</td>
                          <td className="py-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <MessageCircle className="h-4 w-4 text-success" />
                              {customer.phone_number}
                            </div>
                          </td>
                          <td className="py-4 text-sm text-foreground">{customer.total_orders}</td>
                          <td className="py-4 text-sm font-semibold text-primary">
                            {formatCurrency(customer.total_spending)}
                          </td>
                          <td className="py-4">
                            <Badge variant="outline" className={loyaltyInfo.className}>
                              {loyaltyInfo.label}
                            </Badge>
                          </td>
                          <td className="py-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedCustomer(transformCustomerForModal(customer));
                                setIsModalOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <CustomerDetailModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        customer={selectedCustomer}
      />
    </div>
  );
}
