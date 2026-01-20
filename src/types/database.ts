export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: number;
          telegram_chat_id: number;
          full_name: string;
          phone_number: string;
          address: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          telegram_chat_id: number;
          full_name: string;
          phone_number: string;
          address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          telegram_chat_id?: number;
          full_name?: string;
          phone_number?: string;
          address?: string | null;
          created_at?: string;
        };
      };
      products: {
        Row: {
          id: number;
          name: string;
          description: string | null;
          price: number;
          cost_price: number | null; // ⬅️ TAMBAH
          stock_quantity: number;
          image_url: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          description?: string | null;
          price: number;
          cost_price?: number | null; // ⬅️ TAMBAH
          stock_quantity: number;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: number;
          name?: string;
          description?: string | null;
          price?: number;
          cost_price?: number | null; // ⬅️ TAMBAH
          stock_quantity?: number;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      orders: {
        Row: {
          id: number;
          user_id: number;
          total_amount: number;
          order_status: Database["public"]["Enums"]["order_status"];
          payment_url: string | null;
          delivery_method: string;
          pickup_time: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: number;
          total_amount: number;
          order_status?: Database["public"]["Enums"]["order_status"];
          payment_url?: string | null;
          delivery_method: string;
          pickup_time?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: number;
          total_amount?: number;
          order_status?: Database["public"]["Enums"]["order_status"];
          payment_url?: string | null;
          delivery_method?: string;
          pickup_time?: string | null;
          created_at?: string;
        };
      };
      order_items: {
        Row: {
          id: number;
          order_id: number;
          product_id: number;
          quantity: number;
          price_per_item: number;
        };
        Insert: {
          id?: number;
          order_id: number;
          product_id: number;
          quantity: number;
          price_per_item: number;
        };
        Update: {
          id?: number;
          order_id?: number;
          product_id?: number;
          quantity?: number;
          price_per_item?: number;
        };
      };
    };
    Views: {};
    Functions: {};
    Enums: {
      order_status:
        | "PENDING"
        | "PAID"
        | "PROCESSING"
        | "SHIPPED"
        | "COMPLETED"
        | "CANCELLED";
  };

  };
}

// Helper types for query results
export type User = Database['public']['Tables']['users']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type Order = Database['public']['Tables']['orders']['Row'];
export type OrderItem = Database['public']['Tables']['order_items']['Row'];

// Extended types for joined queries
export interface OrderWithDetails extends Order {
  user: User;
  order_items: (OrderItem & {
    product: Product;
  })[];
}

export interface CustomerWithStats extends User {
  total_orders: number;
  total_spending: number;
}

export type ProductInsert =
  Database["public"]["Tables"]["products"]["Insert"];

export type ProductUpdate =
  Database["public"]["Tables"]["products"]["Update"];

export type Enums = {
  order_status: "PENDING" | "PROCESSING" | "SHIPPED" | "COMPLETED" | "CANCELLED";
};

