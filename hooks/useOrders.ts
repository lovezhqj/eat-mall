import { useState, useEffect, useCallback } from 'react';
import { Order, CartItem, Address } from '../types';
import {
    getOrders,
    getOrderById,
    createOrder as createOrderService,
    cancelOrder as cancelOrderService
} from '../services/orders';

export function useOrders(userId: string | undefined) {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // 加载订单列表
    const loadOrders = useCallback(async () => {
        if (!userId) {
            setOrders([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        const result = await getOrders(userId);

        if (result.error) {
            setError(result.error);
        } else {
            setOrders(result.orders);
        }

        setLoading(false);
    }, [userId]);

    // 创建订单
    const createOrder = useCallback(async (
        items: CartItem[],
        address: Address,
        remark?: string
    ): Promise<string | null> => {
        if (!userId) return null;

        setError(null);

        const result = await createOrderService(userId, items, address, remark);

        if (result.error) {
            setError(result.error);
            return null;
        }

        // 刷新订单列表
        await loadOrders();

        return result.orderId;
    }, [userId, loadOrders]);

    // 取消订单
    const cancelOrder = useCallback(async (orderId: string) => {
        const result = await cancelOrderService(orderId);

        if (result.error) {
            setError(result.error);
            return false;
        }

        // 乐观更新
        setOrders(prev =>
            prev.map(o =>
                o.id === orderId ? { ...o, status: '已取消' as const } : o
            )
        );

        return true;
    }, []);

    // 初始化加载
    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    return {
        orders,
        loading,
        error,
        createOrder,
        cancelOrder,
        refresh: loadOrders,
    };
}

export function useOrder(orderId: string | undefined) {
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!orderId) {
            setOrder(null);
            setLoading(false);
            return;
        }

        const loadOrder = async () => {
            setLoading(true);
            setError(null);

            const result = await getOrderById(orderId);

            if (result.error) {
                setError(result.error);
            } else {
                setOrder(result.order);
            }

            setLoading(false);
        };

        loadOrder();
    }, [orderId]);

    return { order, loading, error };
}
