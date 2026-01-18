import React, { useState, useEffect, useRef } from 'react';
import { Layout } from '../components/Layout';
import { Table } from '../components/Table';
import { Button, Input, Select, Textarea } from '../components/FormElements';
import { Modal } from '../components/Modal';
import { getProducts, getCategories, createProduct, updateProduct, deleteProduct, Product } from '../services/products';
import { uploadNewProductImage } from '../services/upload';
import { Plus, Edit2, Trash2, AlertTriangle, CheckCircle, Image, Upload, Loader2 } from 'lucide-react';

export const ProductsPage: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterCategory, setFilterCategory] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [modalType, setModalType] = useState<'add' | 'edit' | 'delete' | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        price: '',
        image: '',
        category: '',
        description: '',
        unit: '份',
        isSoldOut: false,
    });
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const loadData = async () => {
        setLoading(true);
        const [productsRes, categoriesRes] = await Promise.all([
            getProducts(),
            getCategories(),
        ]);
        if (!productsRes.error) {
            setProducts(productsRes.products);
        }
        if (!categoriesRes.error) {
            setCategories(categoriesRes.categories);
        }
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const resetForm = () => {
        setFormData({
            name: '',
            price: '',
            image: '',
            category: categories[0] || '',
            description: '',
            unit: '份',
            isSoldOut: false,
        });
        setImagePreview(null);
    };

    const openAddModal = () => {
        resetForm();
        if (categories.length > 0) {
            setFormData(prev => ({ ...prev, category: categories[0] }));
        }
        setModalType('add');
    };

    const openEditModal = (product: Product) => {
        setSelectedProduct(product);
        setFormData({
            name: product.name,
            price: String(product.price),
            image: product.image,
            category: product.category,
            description: product.description,
            unit: product.unit,
            isSoldOut: product.isSoldOut,
        });
        setImagePreview(product.image);
        setModalType('edit');
    };

    // 处理图片文件选择
    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // 显示预览
        const reader = new FileReader();
        reader.onload = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(file);

        // 上传到 Supabase Storage
        setUploadingImage(true);

        const result = await uploadNewProductImage(file);

        if (result.error) {
            showToast(result.error, 'error');
            setImagePreview(null);
        } else if (result.url) {
            setFormData(prev => ({ ...prev, image: result.url! }));
        }

        setUploadingImage(false);
    };

    const handleSubmit = async () => {
        if (!formData.name || !formData.price || !formData.category) {
            showToast('请填写必要信息', 'error');
            return;
        }

        setActionLoading(true);

        if (modalType === 'add') {
            const { error } = await createProduct({
                name: formData.name,
                price: parseFloat(formData.price),
                image: formData.image || 'https://picsum.photos/400/300',
                category: formData.category,
                description: formData.description,
                unit: formData.unit,
                isSoldOut: formData.isSoldOut,
            });
            if (error) {
                showToast('添加失败: ' + error, 'error');
            } else {
                showToast('商品添加成功', 'success');
                loadData();
            }
        } else if (modalType === 'edit' && selectedProduct) {
            const { error } = await updateProduct(selectedProduct.id, {
                name: formData.name,
                price: parseFloat(formData.price),
                image: formData.image,
                category: formData.category,
                description: formData.description,
                unit: formData.unit,
                isSoldOut: formData.isSoldOut,
            });
            if (error) {
                showToast('更新失败: ' + error, 'error');
            } else {
                showToast('商品更新成功', 'success');
                loadData();
            }
        }

        setActionLoading(false);
        setModalType(null);
        setSelectedProduct(null);
    };

    const handleDelete = async () => {
        if (!selectedProduct) return;
        setActionLoading(true);
        const { error } = await deleteProduct(selectedProduct.id);
        if (error) {
            showToast('删除失败: ' + error, 'error');
        } else {
            showToast('商品已删除', 'success');
            loadData();
        }
        setActionLoading(false);
        setModalType(null);
        setSelectedProduct(null);
    };

    const filteredProducts = filterCategory
        ? products.filter(p => p.category === filterCategory)
        : products;

    const columns = [
        {
            key: 'image',
            header: '图片',
            width: '80px',
            render: (product: Product) => (
                <img
                    src={product.image}
                    alt={product.name}
                    style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '12px',
                        objectFit: 'cover',
                    }}
                />
            ),
        },
        { key: 'name', header: '商品名称', width: '20%' },
        { key: 'category', header: '分类', width: '12%' },
        {
            key: 'price',
            header: '价格',
            width: '12%',
            render: (product: Product) => (
                <span style={{ color: '#f97316', fontWeight: '600' }}>¥{product.price.toFixed(2)}</span>
            ),
        },
        { key: 'unit', header: '单位', width: '8%' },
        {
            key: 'salesCount',
            header: '销量',
            width: '10%',
            render: (product: Product) => (
                <span style={{ color: '#6b7280' }}>{product.salesCount}</span>
            ),
        },
        {
            key: 'status',
            header: '状态',
            width: '10%',
            render: (product: Product) => (
                <span style={{
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: '500',
                    background: product.isSoldOut ? '#fef2f2' : '#f0fdf4',
                    color: product.isSoldOut ? '#ef4444' : '#22c55e',
                }}>
                    {product.isSoldOut ? '已售罄' : '在售'}
                </span>
            ),
        },
        {
            key: 'actions',
            header: '操作',
            render: (product: Product) => (
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="secondary" size="sm" onClick={() => openEditModal(product)}>
                        <Edit2 size={14} />
                        编辑
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                            setSelectedProduct(product);
                            setModalType('delete');
                        }}
                    >
                        <Trash2 size={14} />
                        删除
                    </Button>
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
                <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>商品管理</h1>
                <p style={{ color: '#6b7280', marginTop: '8px' }}>管理店铺商品信息</p>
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
                    flexWrap: 'wrap',
                    gap: '16px',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <span style={{ fontSize: '14px', color: '#6b7280' }}>
                            共 <strong style={{ color: '#111827' }}>{filteredProducts.length}</strong> 个商品
                        </span>
                        <select
                            value={filterCategory}
                            onChange={e => setFilterCategory(e.target.value)}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '8px',
                                border: '1px solid #e5e7eb',
                                fontSize: '14px',
                                cursor: 'pointer',
                            }}
                        >
                            <option value="">全部分类</option>
                            {categories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <Button onClick={openAddModal}>
                        <Plus size={18} />
                        添加商品
                    </Button>
                </div>
                <Table columns={columns} data={filteredProducts} keyField="id" loading={loading} emptyMessage="暂无商品" />
            </div>

            {/* Add/Edit Modal */}
            <Modal
                isOpen={modalType === 'add' || modalType === 'edit'}
                onClose={() => { setModalType(null); setSelectedProduct(null); }}
                title={modalType === 'add' ? '添加商品' : '编辑商品'}
                width="560px"
            >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                        <Input
                            label="商品名称 *"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                            placeholder="请输入商品名称"
                        />
                    </div>
                    <Input
                        label="价格 *"
                        type="number"
                        value={formData.price}
                        onChange={e => setFormData({ ...formData, price: e.target.value })}
                        placeholder="0.00"
                    />
                    <Select
                        label="分类 *"
                        value={formData.category}
                        onChange={e => setFormData({ ...formData, category: e.target.value })}
                        options={categories.map(c => ({ value: c, label: c }))}
                    />
                    <Input
                        label="单位"
                        value={formData.unit}
                        onChange={e => setFormData({ ...formData, unit: e.target.value })}
                        placeholder="份"
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingTop: '28px' }}>
                        <input
                            type="checkbox"
                            checked={formData.isSoldOut}
                            onChange={e => setFormData({ ...formData, isSoldOut: e.target.checked })}
                            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                        />
                        <label style={{ fontSize: '14px', color: '#374151' }}>已售罄</label>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151', display: 'block', marginBottom: '8px' }}>
                            商品图片
                        </label>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageChange}
                            accept="image/jpeg,image/png,image/gif,image/webp"
                            style={{ display: 'none' }}
                        />
                        <div
                            onClick={() => !uploadingImage && fileInputRef.current?.click()}
                            style={{
                                border: '2px dashed #e5e7eb',
                                borderRadius: '16px',
                                padding: '24px',
                                textAlign: 'center',
                                cursor: uploadingImage ? 'wait' : 'pointer',
                                background: '#fafafa',
                                transition: 'all 0.2s',
                            }}
                        >
                            {uploadingImage ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                                    <Loader2 size={32} color="#f97316" style={{ animation: 'spin 1s linear infinite' }} />
                                    <span style={{ color: '#6b7280', fontSize: '14px' }}>上传中...</span>
                                </div>
                            ) : imagePreview ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                                    <img src={imagePreview} alt="预览" style={{ maxWidth: '200px', maxHeight: '150px', borderRadius: '12px', objectFit: 'cover' }} />
                                    <span style={{ color: '#6b7280', fontSize: '14px' }}>点击更换图片</span>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                                    <Upload size={32} color="#9ca3af" />
                                    <span style={{ color: '#6b7280', fontSize: '14px' }}>点击上传商品图片</span>
                                    <span style={{ color: '#9ca3af', fontSize: '12px' }}>支持 JPG、PNG、GIF、WEBP，最大5MB</span>
                                </div>
                            )}
                        </div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                        <Textarea
                            label="商品描述"
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                            placeholder="请输入商品描述"
                        />
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setSelectedProduct(null); }}
                    >
                        取消
                    </Button>
                    <Button
                        variant="primary"
                        style={{ flex: 1 }}
                        onClick={handleSubmit}
                        disabled={actionLoading}
                    >
                        {actionLoading ? '保存中...' : (modalType === 'add' ? '添加' : '保存')}
                    </Button>
                </div>
            </Modal>

            {/* Delete Modal */}
            <Modal
                isOpen={modalType === 'delete'}
                onClose={() => { setModalType(null); setSelectedProduct(null); }}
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
                    <p style={{ fontSize: '16px', color: '#374151' }}>
                        确定要删除商品 <strong>{selectedProduct?.name}</strong> 吗？
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setSelectedProduct(null); }}
                    >
                        取消
                    </Button>
                    <Button
                        variant="danger"
                        style={{ flex: 1 }}
                        onClick={handleDelete}
                        disabled={actionLoading}
                    >
                        {actionLoading ? '删除中...' : '确认删除'}
                    </Button>
                </div>
            </Modal>
        </Layout>
    );
};
