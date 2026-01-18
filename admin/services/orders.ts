import { supabase, DbOrder, DbOrderItem } from '../lib/supabase';

export type OrderStatus = '待接单' | '配送中' | '已完成' | '已取消';

export interface OrderItem {
    name: string;
    price: number;
    image: string;
    unit: string;
    quantity: number;
}

export interface Order {
    id: string;
    userId: string;
    items: OrderItem[];
    totalAmount: number;
    address: {
        name: string;
        phone: string;
        detail: string;
    };
    status: OrderStatus;
    remark: string;
    createdAt: string;
}

function toOrder(db: DbOrder, items: DbOrderItem[]): Order {
    return {
        id: db.id,
        userId: db.user_id,
        items: items.map(item => ({
            name: item.product_snapshot.name,
            price: Number(item.price),
            image: item.product_snapshot.image,
            unit: item.product_snapshot.unit,
            quantity: item.quantity,
        })),
        totalAmount: Number(db.total_amount),
        address: {
            name: db.address_snapshot.name,
            phone: db.address_snapshot.phone,
            detail: db.address_snapshot.detail,
        },
        status: db.status,
        remark: db.remark || '',
        createdAt: new Date(db.created_at).toLocaleString('zh-CN'),
    };
}

// Get all orders with optional filters
export async function getOrders(filters?: {
    status?: OrderStatus;
    startDate?: string;
    endDate?: string;
}): Promise<{ orders: Order[]; error: string | null }> {
    let query = supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

    if (filters?.status) {
        query = query.eq('status', filters.status);
    }
    if (filters?.startDate) {
        query = query.gte('created_at', filters.startDate);
    }
    if (filters?.endDate) {
        query = query.lte('created_at', filters.endDate);
    }

    const { data: orders, error } = await query;

    if (error) {
        return { orders: [], error: error.message };
    }

    // Fetch order items for each order
    const ordersWithItems: Order[] = [];
    for (const order of orders || []) {
        const { data: items } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', order.id);

        ordersWithItems.push(toOrder(order, items || []));
    }

    return { orders: ordersWithItems, error: null };
}

// Accept order (待接单 → 配送中)
export async function acceptOrder(orderId: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('orders')
        .update({
            status: '配送中',
            updated_at: new Date().toISOString(),
        })
        .eq('id', orderId)
        .eq('status', '待接单');

    return { error: error?.message || null };
}

// Complete order (配送中 → 已完成)
export async function completeOrder(orderId: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('orders')
        .update({
            status: '已完成',
            updated_at: new Date().toISOString(),
        })
        .eq('id', orderId)
        .eq('status', '配送中');

    return { error: error?.message || null };
}

// Cancel order (any status → 已取消)
export async function cancelOrder(orderId: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('orders')
        .update({
            status: '已取消',
            updated_at: new Date().toISOString(),
        })
        .eq('id', orderId)
        .neq('status', '已取消');

    return { error: error?.message || null };
}
