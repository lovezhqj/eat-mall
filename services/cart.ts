import { supabase, DbCartItem } from '../lib/supabase';
import { CartItem } from '../types';

// 转换数据库格式到前端格式
function toCartItem(dbItem: DbCartItem): CartItem | null {
    if (!dbItem.products) return null;

    return {
        id: dbItem.products.id,
        name: dbItem.products.name,
        price: Number(dbItem.products.price),
        image: dbItem.products.image || 'https://picsum.photos/400/300',
        category: dbItem.products.category,
        description: dbItem.products.description || '',
        isSoldOut: dbItem.products.is_sold_out,
        unit: dbItem.products.unit,
        salesCount: dbItem.products.sales_count || 0,
        quantity: dbItem.quantity,
    };
}

// 获取购物车
export async function getCartItems(userId: string): Promise<{
    items: CartItem[];
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('cart_items')
        .select('*, products(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

    if (error) {
        return { items: [], error: error.message };
    }

    const items = (data || [])
        .map(toCartItem)
        .filter((item): item is CartItem => item !== null);

    return { items, error: null };
}

// 添加到购物车
export async function addToCart(
    userId: string,
    productId: string,
    quantity: number = 1
): Promise<{ error: string | null }> {
    // 先检查是否已存在
    const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', userId)
        .eq('product_id', productId)
        .single();

    if (existing) {
        // 更新数量
        const { error } = await supabase
            .from('cart_items')
            .update({
                quantity: existing.quantity + quantity,
                updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);

        return { error: error?.message || null };
    }

    // 新增
    const { error } = await supabase.from('cart_items').insert({
        user_id: userId,
        product_id: productId,
        quantity,
    });

    return { error: error?.message || null };
}

// 更新购物车商品数量
export async function updateCartItem(
    userId: string,
    productId: string,
    quantity: number
): Promise<{ error: string | null }> {
    if (quantity <= 0) {
        return removeFromCart(userId, productId);
    }

    const { error } = await supabase
        .from('cart_items')
        .update({
            quantity,
            updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('product_id', productId);

    return { error: error?.message || null };
}

// 从购物车移除
export async function removeFromCart(
    userId: string,
    productId: string
): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);

    return { error: error?.message || null };
}

// 清空购物车
export async function clearCart(userId: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId);

    return { error: error?.message || null };
}

// 购物车商品数量增减
export async function updateCartItemDelta(
    userId: string,
    productId: string,
    delta: number
): Promise<{ error: string | null }> {
    const { data: existing } = await supabase
        .from('cart_items')
        .select('quantity')
        .eq('user_id', userId)
        .eq('product_id', productId)
        .single();

    if (existing) {
        const newQuantity = existing.quantity + delta;
        if (newQuantity <= 0) {
            return removeFromCart(userId, productId);
        }
        return updateCartItem(userId, productId, newQuantity);
    } else if (delta > 0) {
        return addToCart(userId, productId, delta);
    }

    return { error: null };
}
