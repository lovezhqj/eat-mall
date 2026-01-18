import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { getOrders, OrderStatus } from '../services/orders';
import { getProducts } from '../services/products';
import { getUsers } from '../services/users';
import { Users, Package, ShoppingCart, TrendingUp, Clock, CheckCircle } from 'lucide-react';

export const HomePage: React.FC = () => {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalProducts: 0,
        totalOrders: 0,
        pendingOrders: 0,
        shippingOrders: 0,
        todayRevenue: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStats = async () => {
            setLoading(true);
            const [usersRes, productsRes, ordersRes] = await Promise.all([
                getUsers(),
                getProducts(),
                getOrders(),
            ]);

            const today = new Date().toLocaleDateString('zh-CN');
            const todayOrders = ordersRes.orders.filter(o =>
                o.createdAt.includes(today) && o.status !== '已取消'
            );

            setStats({
                totalUsers: usersRes.users.length,
                totalProducts: productsRes.products.length,
                totalOrders: ordersRes.orders.length,
                pendingOrders: ordersRes.orders.filter(o => o.status === '待接单').length,
                shippingOrders: ordersRes.orders.filter(o => o.status === '配送中').length,
                todayRevenue: todayOrders.reduce((sum, o) => sum + o.totalAmount, 0),
            });
            setLoading(false);
        };

        loadStats();
    }, []);

    const statCards = [
        {
            label: '今日营收',
            value: `¥${stats.todayRevenue.toFixed(2)}`,
            icon: TrendingUp,
            color: '#22c55e',
            bgColor: '#f0fdf4',
        },
        {
            label: '待接单',
            value: stats.pendingOrders,
            icon: Clock,
            color: '#f97316',
            bgColor: '#fff7ed',
        },
        {
            label: '配送中',
            value: stats.shippingOrders,
            icon: ShoppingCart,
            color: '#3b82f6',
            bgColor: '#eff6ff',
        },
        {
            label: '总订单',
            value: stats.totalOrders,
            icon: CheckCircle,
            color: '#8b5cf6',
            bgColor: '#f5f3ff',
        },
        {
            label: '注册用户',
            value: stats.totalUsers,
            icon: Users,
            color: '#ec4899',
            bgColor: '#fdf2f8',
        },
        {
            label: '商品数量',
            value: stats.totalProducts,
            icon: Package,
            color: '#14b8a6',
            bgColor: '#f0fdfa',
        },
    ];

    return (
        <Layout>
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>欢迎回来 👋</h1>
                <p style={{ color: '#6b7280', marginTop: '8px' }}>老巷口美味小吃店后台管理系统</p>
            </div>

            {loading ? (
                <div style={{ padding: '60px', textAlign: 'center', color: '#9ca3af' }}>
                    加载中...
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '20px',
                }}>
                    {statCards.map((card, index) => (
                        <div
                            key={index}
                            style={{
                                background: 'white',
                                borderRadius: '24px',
                                padding: '28px',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                                transition: 'all 0.3s ease',
                                cursor: 'default',
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.transform = 'translateY(-4px)';
                                e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,0,0,0.1)';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.05)';
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                                <div>
                                    <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>{card.label}</p>
                                    <p style={{
                                        fontSize: '32px',
                                        fontWeight: '700',
                                        color: '#111827',
                                    }}>{card.value}</p>
                                </div>
                                <div style={{
                                    width: '56px',
                                    height: '56px',
                                    borderRadius: '16px',
                                    background: card.bgColor,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    <card.icon size={28} color={card.color} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Quick Tips */}
            <div style={{
                marginTop: '32px',
                background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                borderRadius: '24px',
                padding: '32px',
                color: 'white',
            }}>
                <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px' }}>
                    快捷操作提示
                </h2>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '24px',
                }}>
                    <div style={{ opacity: 0.9 }}>
                        <h3 style={{ fontWeight: '600', marginBottom: '8px' }}>📦 订单处理</h3>
                        <p style={{ fontSize: '14px', opacity: 0.8 }}>
                            待接单的订单需及时处理，点击"接单"开始配送
                        </p>
                    </div>
                    <div style={{ opacity: 0.9 }}>
                        <h3 style={{ fontWeight: '600', marginBottom: '8px' }}>🛒 商品管理</h3>
                        <p style={{ fontSize: '14px', opacity: 0.8 }}>
                            可以添加、编辑商品，或将售罄商品标记为"已售罄"
                        </p>
                    </div>
                    <div style={{ opacity: 0.9 }}>
                        <h3 style={{ fontWeight: '600', marginBottom: '8px' }}>👥 用户管理</h3>
                        <p style={{ fontSize: '14px', opacity: 0.8 }}>
                            用户忘记密码时，可重置为默认密码 888888
                        </p>
                    </div>
                </div>
            </div>
        </Layout>
    );
};
