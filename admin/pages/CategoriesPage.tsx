import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Button, Input } from '../components/FormElements';
import { Modal } from '../components/Modal';
import { getCategories } from '../services/products';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, AlertTriangle, CheckCircle, Layers } from 'lucide-react';

export const CategoriesPage: React.FC = () => {
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [newCategory, setNewCategory] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [modalType, setModalType] = useState<'add' | 'delete' | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const loadCategories = async () => {
        setLoading(true);
        const { categories: data } = await getCategories();
        setCategories(data);
        setLoading(false);
    };

    useEffect(() => {
        loadCategories();
    }, []);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleAddCategory = async () => {
        if (!newCategory.trim()) {
            showToast('请输入分类名称', 'error');
            return;
        }

        if (categories.includes(newCategory.trim())) {
            showToast('该分类已存在', 'error');
            return;
        }

        setActionLoading(true);

        // Add a placeholder product with the new category
        const { error } = await supabase
            .from('products')
            .insert({
                name: `${newCategory.trim()}示例商品`,
                price: 10,
                category: newCategory.trim(),
                description: '这是一个示例商品，可以删除',
                unit: '份',
                is_sold_out: true,
            });

        if (error) {
            showToast('添加失败: ' + error.message, 'error');
        } else {
            showToast('分类添加成功', 'success');
            loadCategories();
            setNewCategory('');
        }

        setActionLoading(false);
        setModalType(null);
    };

    const handleDeleteCategory = async () => {
        if (!selectedCategory) return;

        setActionLoading(true);

        // Delete all products in this category
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('category', selectedCategory);

        if (error) {
            showToast('删除失败: ' + error.message, 'error');
        } else {
            showToast('分类及其商品已删除', 'success');
            loadCategories();
        }

        setActionLoading(false);
        setModalType(null);
        setSelectedCategory(null);
    };

    // Get product count per category
    const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});

    useEffect(() => {
        const loadCounts = async () => {
            const { data } = await supabase
                .from('products')
                .select('category');

            if (data) {
                const counts: Record<string, number> = {};
                data.forEach(item => {
                    counts[item.category] = (counts[item.category] || 0) + 1;
                });
                setCategoryCounts(counts);
            }
        };
        loadCounts();
    }, [categories]);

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
                <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>分类管理</h1>
                <p style={{ color: '#6b7280', marginTop: '8px' }}>管理商品分类</p>
            </div>

            <div style={{
                background: 'white',
                borderRadius: '24px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                padding: '24px',
            }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '24px',
                }}>
                    <span style={{ fontSize: '14px', color: '#6b7280' }}>
                        共 <strong style={{ color: '#111827' }}>{categories.length}</strong> 个分类
                    </span>
                    <Button onClick={() => setModalType('add')}>
                        <Plus size={18} />
                        添加分类
                    </Button>
                </div>

                {loading ? (
                    <div style={{ padding: '60px', textAlign: 'center', color: '#9ca3af' }}>
                        加载中...
                    </div>
                ) : categories.length === 0 ? (
                    <div style={{ padding: '60px', textAlign: 'center', color: '#9ca3af' }}>
                        暂无分类
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '16px',
                    }}>
                        {categories.map(category => (
                            <div
                                key={category}
                                style={{
                                    background: '#f9fafb',
                                    borderRadius: '16px',
                                    padding: '20px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    transition: 'all 0.2s',
                                    border: '1px solid transparent',
                                }}
                                onMouseEnter={e => {
                                    e.currentTarget.style.borderColor = '#f97316';
                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(249,115,22,0.1)';
                                }}
                                onMouseLeave={e => {
                                    e.currentTarget.style.borderColor = 'transparent';
                                    e.currentTarget.style.boxShadow = 'none';
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <div style={{
                                        width: '48px',
                                        height: '48px',
                                        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                    }}>
                                        <Layers size={24} />
                                    </div>
                                    <div>
                                        <h3 style={{
                                            fontSize: '16px',
                                            fontWeight: '600',
                                            color: '#111827',
                                        }}>{category}</h3>
                                        <p style={{
                                            fontSize: '13px',
                                            color: '#9ca3af',
                                            marginTop: '4px',
                                        }}>
                                            {categoryCounts[category] || 0} 个商品
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setSelectedCategory(category);
                                        setModalType('delete');
                                    }}
                                    style={{ color: '#ef4444' }}
                                >
                                    <Trash2 size={18} />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add Modal */}
            <Modal
                isOpen={modalType === 'add'}
                onClose={() => { setModalType(null); setNewCategory(''); }}
                title="添加分类"
            >
                <Input
                    label="分类名称"
                    value={newCategory}
                    onChange={e => setNewCategory(e.target.value)}
                    placeholder="请输入分类名称"
                />
                <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '-8px', marginBottom: '16px' }}>
                    添加分类时会创建一个示例商品，您可以在商品管理中删除或修改
                </p>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setNewCategory(''); }}
                    >
                        取消
                    </Button>
                    <Button
                        variant="primary"
                        style={{ flex: 1 }}
                        onClick={handleAddCategory}
                        disabled={actionLoading}
                    >
                        {actionLoading ? '添加中...' : '确认添加'}
                    </Button>
                </div>
            </Modal>

            {/* Delete Modal */}
            <Modal
                isOpen={modalType === 'delete'}
                onClose={() => { setModalType(null); setSelectedCategory(null); }}
                title="确认删除"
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
                        <AlertTriangle size={32} color="#ef4444" />
                    </div>
                    <p style={{ fontSize: '16px', color: '#374151', marginBottom: '8px' }}>
                        确定要删除分类 <strong>{selectedCategory}</strong> 吗？
                    </p>
                    <p style={{ fontSize: '14px', color: '#ef4444' }}>
                        ⚠️ 该分类下的所有商品都将被删除！
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setSelectedCategory(null); }}
                    >
                        取消
                    </Button>
                    <Button
                        variant="danger"
                        style={{ flex: 1 }}
                        onClick={handleDeleteCategory}
                        disabled={actionLoading}
                    >
                        {actionLoading ? '删除中...' : '确认删除'}
                    </Button>
                </div>
            </Modal>
        </Layout>
    );
};
