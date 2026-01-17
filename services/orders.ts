import { supabase, DbOrder, DbOrderItem } from '../lib/supabase';
import { Order, CartItem, Address, OrderStatus } from '../types';

// 转换数据库格式到前端格式
function toOrder(dbOrder: DbOrder, items: DbOrderItem[]): Order {
    return {
        id: dbOrder.id,
        items: items.map((item) => ({
            id: item.product_snapshot.name, // Use snapshot name as id for display
            name: item.product_snapshot.name,
            price: Number(item.price),
            image: item.product_snapshot.image,
            category: '',
            description: '',
            isSoldOut: false,
            unit: item.product_snapshot.unit,
            salesCount: 0,  // Order items don't track sales
            quantity: item.quantity,
        })),
        totalAmount: Number(dbOrder.total_amount),
        address: {
            id: '',
            name: dbOrder.address_snapshot.name,
            phone: dbOrder.address_snapshot.phone,
            detail: dbOrder.address_snapshot.detail,
            isDefault: false,
        },
        status: dbOrder.status as OrderStatus,
        createTime: new Date(dbOrder.created_at).toLocaleString('zh-CN'),
        remark: dbOrder.remark || undefined,
    };
}

// 创建订单
export async function createOrder(
    userId: string,
    items: CartItem[],
    address: Address,
    remark?: string
): Promise<{ orderId: string | null; error: string | null }> {
    // 计算总金额
    const totalAmount = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    // 创建订单
    const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
            user_id: userId,
            address_snapshot: {
                name: address.name,
                phone: address.phone,
                detail: address.detail,
            },
            total_amount: totalAmount,
            status: '待接单',
            remark: remark || null,
        })
        .select()
        .single();

    if (orderError || !order) {
        return { orderId: null, error: orderError?.message || '创建订单失败' };
    }

    // 创建订单商品
    const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.id,
        product_snapshot: {
            name: item.name,
            price: item.price,
            image: item.image,
            unit: item.unit,
        },
        quantity: item.quantity,
        price: item.price,
    }));

    const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

    if (itemsError) {
        // 回滚：删除已创建的订单
        await supabase.from('orders').delete().eq('id', order.id);
        return { orderId: null, error: itemsError.message };
    }

    // 更新商品销量
    for (const item of items) {
        await supabase.rpc('increment_sales_count', {
            product_id: item.id,
            quantity: item.quantity,
        });
    }

    return { orderId: order.id, error: null };
}

// 获取用户订单列表
export async function getOrders(userId: string): Promise<{
    orders: Order[];
    error: string | null;
}> {
    const { data: orders, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        return { orders: [], error: error.message };
    }

    // 获取每个订单的商品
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

// 获取单个订单详情
export async function getOrderById(orderId: string): Promise<{
    order: Order | null;
    error: string | null;
}> {
    const { data: order, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

    if (error) {
        return { order: null, error: error.message };
    }

    const { data: items } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId);

    return { order: toOrder(order, items || []), error: null };
}

// 取消订单
export async function cancelOrder(orderId: string): Promise<{
    error: string | null;
}> {
    const { error } = await supabase
        .from('orders')
        .update({
            status: '已取消',
            updated_at: new Date().toISOString(),
        })
        .eq('id', orderId)
        .eq('status', '待接单'); // 只有待接单的订单可以取消

    if (error) {
        return { error: error.message };
    }

    return { error: null };
}

// 更新订单状态（仅供管理端使用）
export async function updateOrderStatus(
    orderId: string,
    status: OrderStatus
): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('orders')
        .update({
            status,
            updated_at: new Date().toISOString(),
        })
        .eq('id', orderId);

    return { error: error?.message || null };
}
