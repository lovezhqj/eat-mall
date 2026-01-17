import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
        '⚠️ Supabase credentials not found. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.'
    );
}

export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-key'
);

// Database types
export interface DbProduct {
    id: string;
    name: string;
    price: number;
    image: string | null;
    category: string;
    description: string | null;
    is_sold_out: boolean;
    unit: string;
    sales_count: number;  // 真实销量
    created_at: string;
    updated_at: string;
}

export interface DbProfile {
    id: string;
    phone: string;  // required, unique
    password: string;  // encrypted password
    nickname: string;
    avatar_url: string | null;
    created_at: string;
    updated_at: string;
}

export interface DbAddress {
    id: string;
    user_id: string;
    name: string;
    phone: string;
    detail: string;
    is_default: boolean;
    created_at: string;
    updated_at: string;
}

export interface DbOrder {
    id: string;
    user_id: string;
    address_snapshot: {
        name: string;
        phone: string;
        detail: string;
    };
    total_amount: number;
    status: '待接单' | '配送中' | '已完成' | '已取消';
    remark: string | null;
    created_at: string;
    updated_at: string;
}

export interface DbOrderItem {
    id: string;
    order_id: string;
    product_id: string | null;
    product_snapshot: {
        name: string;
        price: number;
        image: string;
        unit: string;
    };
    quantity: number;
    price: number;
    created_at: string;
}

export interface DbCartItem {
    id: string;
    user_id: string;
    product_id: string;
    quantity: number;
    created_at: string;
    updated_at: string;
    products?: DbProduct;
}
