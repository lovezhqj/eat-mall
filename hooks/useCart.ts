import { useState, useEffect, useCallback } from 'react';
import { CartItem, Product } from '../types';
import {
    getCartItems,
    updateCartItemDelta,
    clearCart as clearCartService
} from '../services/cart';

export function useCart(userId: string | undefined) {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // 加载购物车
    const loadCart = useCallback(async () => {
        if (!userId) {
            setCart([]);
            return;
        }

        setLoading(true);
        setError(null);

        const result = await getCartItems(userId);

        if (result.error) {
            setError(result.error);
        } else {
            setCart(result.items);
        }

        setLoading(false);
    }, [userId]);

    // 更新购物车（增减商品）
    const updateCart = useCallback(async (product: Product, delta: number) => {
        if (!userId) return;

        // 乐观更新
        setCart(prev => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                const newQty = existing.quantity + delta;
                if (newQty <= 0) {
                    return prev.filter(i => i.id !== product.id);
                }
                return prev.map(i =>
                    i.id === product.id ? { ...i, quantity: newQty } : i
                );
            }
            if (delta > 0) {
                return [...prev, { ...product, quantity: 1 }];
            }
            return prev;
        });

        // 同步到服务器
        const result = await updateCartItemDelta(userId, product.id, delta);

        if (result.error) {
            // 如果同步失败，重新加载购物车
            await loadCart();
        }
    }, [userId, loadCart]);

    // 清空购物车
    const clearCart = useCallback(async () => {
        if (!userId) return;

        setCart([]);

        const result = await clearCartService(userId);

        if (result.error) {
            await loadCart();
        }
    }, [userId, loadCart]);

    // 计算总价
    const cartTotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

    // 计算总数量
    const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

    // 初始化加载
    useEffect(() => {
        loadCart();
    }, [loadCart]);

    return {
        cart,
        loading,
        error,
        cartTotal,
        cartCount,
        updateCart,
        clearCart,
        refresh: loadCart,
    };
}
