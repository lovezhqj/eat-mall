import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Table } from '../components/Table';
import { Button, Select } from '../components/FormElements';
import { Modal } from '../components/Modal';
import { getOrders, acceptOrder, completeOrder, cancelOrder, Order, OrderStatus } from '../services/orders';
import { CheckCircle, XCircle, Truck, AlertTriangle, Eye, Package } from 'lucide-react';

const statusColors: Record<OrderStatus, { bg: string; text: string }> = {
    '待接单': { bg: '#fff7ed', text: '#f97316' },
    '配送中': { bg: '#eff6ff', text: '#3b82f6' },
    '已完成': { bg: '#f0fdf4', text: '#22c55e' },
    '已取消': { bg: '#f3f4f6', text: '#9ca3af' },
};

export const OrdersPage: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<OrderStatus | ''>('');
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [modalType, setModalType] = useState<'detail' | 'cancel' | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const loadOrders = async () => {
        setLoading(true);
        const { orders: data, error } = await getOrders(
            filterStatus ? { status: filterStatus } : undefined
        );
        if (!error) {
            setOrders(data);
        }
        setLoading(false);
    };

    useEffect(() => {
        loadOrders();
    }, [filterStatus]);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleAccept = async (orderId: string) => {
        setActionLoading(true);
        const { error } = await acceptOrder(orderId);
        if (error) {
            showToast('接单失败: ' + error, 'error');
        } else {
            showToast('已接单，开始配送', 'success');
            loadOrders();
        }
        setActionLoading(false);
    };

    const handleComplete = async (orderId: string) => {
        setActionLoading(true);
        const { error } = await completeOrder(orderId);
        if (error) {
            showToast('操作失败: ' + error, 'error');
        } else {
            showToast('订单已完成', 'success');
            loadOrders();
        }
        setActionLoading(false);
    };

    const handleCancel = async () => {
        if (!selectedOrder) return;
        setActionLoading(true);
        const { error } = await cancelOrder(selectedOrder.id);
        if (error) {
            showToast('取消失败: ' + error, 'error');
        } else {
            showToast('订单已取消', 'success');
            loadOrders();
        }
        setActionLoading(false);
        setModalType(null);
        setSelectedOrder(null);
    };

    const columns = [
        {
            key: 'id',
            header: '订单号',
            width: '15%',
            render: (order: Order) => (
                <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                    {order.id.slice(0, 8).toUpperCase()}
                </span>
            ),
        },
        {
            key: 'items',
            header: '商品',
            width: '25%',
            render: (order: Order) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {order.items.slice(0, 2).map((item, i) => (
                        <img
                            key={i}
                            src={item.image}
                            alt={item.name}
                            style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '8px',
                                objectFit: 'cover',
                            }}
                        />
                    ))}
                    {order.items.length > 2 && (
                        <span style={{
                            fontSize: '12px',
                            color: '#9ca3af',
                        }}>+{order.items.length - 2}</span>
                    )}
                    <span style={{ fontSize: '13px', color: '#6b7280' }}>
                        共{order.items.reduce((a, b) => a + b.quantity, 0)}件
                    </span>
                </div>
            ),
        },
        {
            key: 'totalAmount',
            header: '金额',
            width: '10%',
            render: (order: Order) => (
                <span style={{ color: '#f97316', fontWeight: '600' }}>¥{order.totalAmount.toFixed(2)}</span>
            ),
        },
        {
            key: 'address',
            header: '收货信息',
            width: '20%',
            render: (order: Order) => (
                <div style={{ fontSize: '13px' }}>
                    <div style={{ color: '#374151', fontWeight: '500' }}>{order.address.name} {order.address.phone}</div>
                    <div style={{ color: '#9ca3af', marginTop: '2px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {order.address.detail}
                    </div>
                </div>
            ),
        },
        {
            key: 'status',
            header: '状态',
            width: '10%',
            render: (order: Order) => (
                <span style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: '600',
                    background: statusColors[order.status].bg,
                    color: statusColors[order.status].text,
                }}>
                    {order.status}
                </span>
            ),
        },
        { key: 'createdAt', header: '下单时间', width: '12%' },
        {
            key: 'actions',
            header: '操作',
            render: (order: Order) => (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setSelectedOrder(order);
                            setModalType('detail');
                        }}
                    >
                        <Eye size={14} />
                        详情
                    </Button>
                    {order.status === '待接单' && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleAccept(order.id)}
                            disabled={actionLoading}
                        >
                            <Truck size={14} />
                            接单
                        </Button>
                    )}
                    {order.status === '配送中' && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleComplete(order.id)}
                            disabled={actionLoading}
                            style={{ background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' }}
                        >
                            <CheckCircle size={14} />
                            完成
                        </Button>
                    )}
                    {order.status !== '已取消' && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setSelectedOrder(order);
                                setModalType('cancel');
                            }}
                            style={{ color: '#ef4444' }}
                        >
                            <XCircle size={14} />
                            取消
                        </Button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <Layout>
            {/* Toast */}
            {toast && (
                <div style={{
                    position: 'fixed',
                    top: '24px',
                    right: '24px',
                    padding: '16px 24px',
                    background: toast.type === 'success' ? '#10b981' : '#ef4444',
                    color: 'white',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                    zIndex: 2000,
                }}>
                    {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
                    {toast.message}
                </div>
            )}

            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>订单管理</h1>
                <p style={{ color: '#6b7280', marginTop: '8px' }}>处理客户订单</p>
            </div>

            {/* Stats Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '16px',
                marginBottom: '24px',
            }}>
                {(['待接单', '配送中', '已完成', '已取消'] as OrderStatus[]).map(status => {
                    const count = orders.filter(o => o.status === status).length;
                    return (
                        <div
                            key={status}
                            onClick={() => setFilterStatus(filterStatus === status ? '' : status)}
                            style={{
                                background: filterStatus === status ? statusColors[status].bg : 'white',
                                borderRadius: '16px',
                                padding: '20px',
                                cursor: 'pointer',
                                border: filterStatus === status ? `2px solid ${statusColors[status].text}` : '2px solid transparent',
                                transition: 'all 0.2s',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                            }}
                        >
                            <div style={{
                                fontSize: '28px',
                                fontWeight: '700',
                                color: statusColors[status].text,
                            }}>{count}</div>
                            <div style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>{status}</div>
                        </div>
                    );
                })}
            </div>

            <div style={{
                background: 'white',
                borderRadius: '24px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                overflow: 'hidden',
            }}>
                <div style={{
                    padding: '20px 24px',
                    borderBottom: '1px solid #f3f4f6',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                }}>
                    <span style={{ fontSize: '14px', color: '#6b7280' }}>
                        {filterStatus ? `${filterStatus}订单` : '全部订单'}
                        <strong style={{ color: '#111827', marginLeft: '8px' }}>{orders.length}</strong> 条
                    </span>
                    {filterStatus && (
                        <Button variant="ghost" size="sm" onClick={() => setFilterStatus('')}>
                            清除筛选
                        </Button>
                    )}
                </div>
                <Table columns={columns} data={orders} keyField="id" loading={loading} emptyMessage="暂无订单" />
            </div>

            {/* Order Detail Modal */}
            <Modal
                isOpen={modalType === 'detail'}
                onClose={() => { setModalType(null); setSelectedOrder(null); }}
                title="订单详情"
                width="600px"
            >
                {selectedOrder && (
                    <div>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '20px',
                            padding: '16px',
                            background: statusColors[selectedOrder.status].bg,
                            borderRadius: '12px',
                        }}>
                            <div>
                                <div style={{ fontSize: '12px', color: '#6b7280' }}>订单号</div>
                                <div style={{ fontFamily: 'monospace', fontWeight: '600' }}>
                                    {selectedOrder.id.slice(0, 8).toUpperCase()}
                                </div>
                            </div>
                            <span style={{
                                padding: '6px 16px',
                                borderRadius: '20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                background: 'white',
                                color: statusColors[selectedOrder.status].text,
                            }}>
                                {selectedOrder.status}
                            </span>
                        </div>

                        <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                            商品清单
                        </h4>
                        <div style={{ marginBottom: '20px' }}>
                            {selectedOrder.items.map((item, i) => (
                                <div
                                    key={i}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '12px',
                                        background: '#f9fafb',
                                        borderRadius: '12px',
                                        marginBottom: '8px',
                                    }}
                                >
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        style={{
                                            width: '50px',
                                            height: '50px',
                                            borderRadius: '8px',
                                            objectFit: 'cover',
                                        }}
                                    />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: '500' }}>{item.name}</div>
                                        <div style={{ fontSize: '13px', color: '#9ca3af' }}>x{item.quantity}</div>
                                    </div>
                                    <div style={{ fontWeight: '600', color: '#f97316' }}>
                                        ¥{(item.price * item.quantity).toFixed(2)}
                                    </div>
                                </div>
                            ))}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '16px 12px',
                                borderTop: '1px solid #e5e7eb',
                                marginTop: '12px',
                            }}>
                                <span style={{ fontWeight: '600' }}>合计</span>
                                <span style={{ fontSize: '18px', fontWeight: '700', color: '#f97316' }}>
                                    ¥{selectedOrder.totalAmount.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                            收货信息
                        </h4>
                        <div style={{
                            padding: '16px',
                            background: '#f9fafb',
                            borderRadius: '12px',
                            marginBottom: '20px',
                        }}>
                            <div style={{ fontWeight: '500' }}>{selectedOrder.address.name}</div>
                            <div style={{ color: '#6b7280', marginTop: '4px' }}>{selectedOrder.address.phone}</div>
                            <div style={{ color: '#6b7280', marginTop: '4px' }}>{selectedOrder.address.detail}</div>
                        </div>

                        {selectedOrder.remark && (
                            <>
                                <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                    订单备注
                                </h4>
                                <div style={{
                                    padding: '16px',
                                    background: '#fff7ed',
                                    borderRadius: '12px',
                                    color: '#f97316',
                                    fontStyle: 'italic',
                                }}>
                                    "{selectedOrder.remark}"
                                </div>
                            </>
                        )}

                        <div style={{ fontSize: '13px', color: '#9ca3af', marginTop: '20px' }}>
                            下单时间: {selectedOrder.createdAt}
                        </div>
                    </div>
                )}
            </Modal>

            {/* Cancel Modal */}
            <Modal
                isOpen={modalType === 'cancel'}
                onClose={() => { setModalType(null); setSelectedOrder(null); }}
                title="取消订单"
            >
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{
                        width: '64px',
                        height: '64px',
                        background: '#fef2f2',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 20px',
                    }}>
                        <XCircle size={32} color="#ef4444" />
                    </div>
                    <p style={{ fontSize: '16px', color: '#374151' }}>
                        确定要取消订单 <strong>{selectedOrder?.id.slice(0, 8).toUpperCase()}</strong> 吗？
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setSelectedOrder(null); }}
                    >
                        返回
                    </Button>
                    <Button
                        variant="danger"
                        style={{ flex: 1 }}
                        onClick={handleCancel}
                        disabled={actionLoading}
                    >
                        {actionLoading ? '取消中...' : '确认取消'}
                    </Button>
                </div>
            </Modal>
        </Layout>
    );
};
