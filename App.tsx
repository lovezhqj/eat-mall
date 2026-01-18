
import React, { useState, useMemo, useEffect, createContext, useContext } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation, useNavigate, useParams, Navigate } from 'react-router-dom';
import { ShoppingCart, Home, List, User, ChevronRight, MapPin, Phone, Clock, Plus, Minus, Trash2, ArrowLeft, LogOut, CheckCircle2, Flame, Megaphone, Truck, Sparkles, Loader2, Edit3, Camera } from 'lucide-react';
import { Product, CartItem, Address, Order, OrderStatus } from './types';
import { SHOP_INFO } from './constants';
import { useAuth } from './hooks/useAuth';
import { useProducts, useProduct, useCategories } from './hooks/useProducts';
import { useCart } from './hooks/useCart';
import { useOrders, useOrder } from './hooks/useOrders';
import { useAddresses } from './hooks/useAddresses';
import { validatePhone, updateProfile, updatePassword } from './services/auth';
import { uploadAvatar } from './services/upload';

// --- Context for sharing auth and data state ---

interface AppContextType {
  user: { id: string; nickname?: string; phone?: string; avatarUrl?: string } | null;
  isLoggedIn: boolean;
  cart: CartItem[];
  cartTotal: number;
  cartCount: number;
  updateCart: (product: Product, delta: number) => void;
  clearCart: () => void;
  orders: Order[];
  createOrder: (items: CartItem[], address: Address, remark?: string) => Promise<string | null>;
  cancelOrder: (orderId: string) => Promise<boolean>;
  refreshOrders: () => void;
  addresses: Address[];
  addAddress: (address: Omit<Address, 'id'>) => Promise<string | null>;
  deleteAddress: (addressId: string) => Promise<boolean>;
  getDefaultAddress: () => Address | null;
  refreshAddresses: () => void;
  products: Product[];
  productsLoading: boolean;
  logout: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
}

// --- Loading Component ---

const LoadingSpinner = ({ message = '加载中...' }: { message?: string }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
    <Loader2 size={40} className="text-orange-500 animate-spin mb-4" />
    <p className="text-gray-400 text-sm">{message}</p>
  </div>
);

// --- Components ---

const Navbar = ({ isLoggedIn }: { isLoggedIn: boolean }) => {
  const location = useLocation();
  const mainTabs = ['/', '/menu', '/orders', '/profile'];
  const isMainTab = mainTabs.includes(location.pathname);

  // 仅在已登录且处于主页签（首页、菜单、订单列表、个人中心）时显示底部导航栏
  if (!isLoggedIn || !isMainTab) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around items-center h-16 safe-bottom z-50 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] lg:max-w-md lg:mx-auto">
      {[{ path: '/', icon: Home, label: '首页' },
      { path: '/menu', icon: List, label: '点餐' },
      { path: '/orders', icon: ShoppingCart, label: '订单' },
      { path: '/profile', icon: User, label: '我的' }
      ].map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link key={item.path} to={item.path} className={`flex flex-col items-center space-y-1 flex-1 py-2 ${isActive ? 'text-orange-500' : 'text-gray-400'}`}>
            <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

// --- Auth Pages ---

const LoginPage = ({ onLogin, authError }: { onLogin: (phone: string, password: string) => Promise<boolean>; authError?: string | null }) => {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 组合本地错误和传入的认证错误
  const displayError = error || authError || '';

  const handleSubmit = async () => {
    if (!phone || !password) {
      setError('请填写手机号和密码');
      return;
    }
    setLoading(true);
    setError('');

    const success = await onLogin(phone, password);

    if (success) {
      navigate('/');
    } else {
      setError('手机号或密码错误');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-white p-8 flex flex-col justify-center">
      <div className="mb-10 text-center">
        <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
          <ShoppingCart size={40} className="text-orange-500" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800">欢迎回来</h1>
        <p className="text-gray-400 mt-2">登录您的账号开启美食之旅</p>
      </div>
      <div className="space-y-4">
        {displayError && (
          <div className="p-3 bg-red-50 text-red-500 text-sm rounded-xl text-center">
            {displayError}
          </div>
        )}
        <input
          className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-orange-500 outline-none text-sm"
          placeholder="手机号"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-orange-500 outline-none text-sm"
          type="password"
          placeholder="密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-4 bg-orange-500 text-white font-bold rounded-xl shadow-lg shadow-orange-200 active:scale-[0.98] transition-transform disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : '立即登录'}
        </button>
      </div>
      <p className="text-center mt-6 text-sm text-gray-500">
        没有账号？ <Link to="/register" className="text-orange-500 font-bold">立即注册</Link>
      </p>
    </div>
  );
};

const RegisterPage = ({ onRegister, authError }: { onRegister: (phone: string, password: string, nickname: string) => Promise<boolean>; authError?: string | null }) => {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 组合本地错误和传入的认证错误
  const displayError = error || authError || '';

  const handleSubmit = async () => {
    if (!nickname || !phone || !password) {
      setError('请填写所有信息');
      return;
    }

    // 验证手机号格式
    const phoneValidation = validatePhone(phone);
    if (!phoneValidation.valid) {
      setError(phoneValidation.error || '手机号格式不正确');
      return;
    }

    if (password.length < 6) {
      setError('密码至少6位');
      return;
    }
    setLoading(true);
    setError('');

    const success = await onRegister(phone, password, nickname);

    if (success) {
      navigate('/');
    } else {
      setError('注册失败，手机号可能已被使用');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-white p-8 flex flex-col justify-center">
      <button onClick={() => navigate('/login')} className="absolute top-8 left-8 p-2 bg-gray-50 rounded-full"><ArrowLeft size={20} /></button>
      <div className="mb-10">
        <h1 className="text-2xl font-bold text-gray-800">创建账号</h1>
        <p className="text-gray-400 mt-2">填写以下信息完成注册</p>
      </div>
      <div className="space-y-4">
        {displayError && (
          <div className="p-3 bg-red-50 text-red-500 text-sm rounded-xl text-center">
            {displayError}
          </div>
        )}
        <input
          className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-orange-500 outline-none text-sm"
          placeholder="昵称"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
        />
        <input
          className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-orange-500 outline-none text-sm"
          placeholder="手机号"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-orange-500 outline-none text-sm"
          type="password"
          placeholder="设置密码（至少6位）"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-4 bg-gray-900 text-white font-bold rounded-xl shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : '完成注册'}
        </button>
      </div>
    </div>
  );
};

// --- Business Pages ---

const HomePage = () => {
  const { products, productsLoading } = useAppContext();

  // 公告项对应的图标和颜色
  const announcementDetails = [
    { icon: <Flame size={14} className="text-orange-500" />, bgColor: 'bg-orange-50' },
    { icon: <Megaphone size={14} className="text-blue-500" />, bgColor: 'bg-blue-50' },
    { icon: <Truck size={14} className="text-green-500" />, bgColor: 'bg-green-50' }
  ];

  const featuredProducts = useMemo(() => products.slice(0, 4), [products]);

  return (
    <div className="p-4 space-y-6">
      <div className="bg-gradient-to-br from-orange-400 to-red-500 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-2xl font-bold">{SHOP_INFO.name}</h1>
          <div className="mt-4 flex items-center text-sm bg-white/20 w-fit px-3 py-1 rounded-full backdrop-blur-sm">
            <Clock size={12} className="mr-1.5" />
            <span>{SHOP_INFO.hours}</span>
          </div>
          <div className="mt-2 flex items-center text-xs opacity-90">
            <MapPin size={12} className="mr-1.5" />
            <span>{SHOP_INFO.deliveryRange}</span>
          </div>
        </div>
        <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
      </div>

      <section>
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-1 h-5 bg-orange-500 rounded-full"></div>
          <h2 className="text-lg font-bold">商家公告</h2>
        </div>
        <div className="bg-white rounded-2xl p-3 shadow-sm border border-gray-50 space-y-2">
          {SHOP_INFO.announcements.map((msg, i) => (
            <div key={i} className={`p-3 rounded-xl flex items-center space-x-3 ${announcementDetails[i % announcementDetails.length].bgColor}`}>
              <div className="flex-shrink-0">
                {announcementDetails[i % announcementDetails.length].icon}
              </div>
              <span className="text-xs text-gray-700 font-medium">{msg.replace(/^[🔥📢🛵]\s*/, '')}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <Sparkles size={20} className="text-orange-500" />
            <h2 className="text-lg font-bold">爆款推荐</h2>
          </div>
          <Link to="/menu" className="text-orange-500 text-sm font-medium flex items-center">进入菜单 <ChevronRight size={14} /></Link>
        </div>
        {productsLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 size={24} className="text-orange-500 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {featuredProducts.map(product => (
              <Link to={`/product/${product.id}`} key={product.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow active:scale-95 duration-200">
                <img src={product.image} alt={product.name} className="w-full h-36 object-cover" />
                <div className="p-3">
                  <h3 className="font-semibold text-gray-800 text-sm truncate">{product.name}</h3>
                  <div className="mt-1 flex justify-between items-center">
                    <span className="text-orange-600 font-bold">¥{product.price.toFixed(2)}</span>
                    <span className="text-[10px] text-gray-400">{product.unit}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const MenuPage = () => {
  const { cart, updateCart, products, productsLoading } = useAppContext();
  const { categories, loading: categoriesLoading } = useCategories();
  const [activeCategory, setActiveCategory] = useState('');

  // Set initial category when categories are loaded
  useEffect(() => {
    if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0]);
    }
  }, [categories, activeCategory]);

  const filteredProducts = useMemo(() => {
    if (!activeCategory) return [];
    // Products already sorted by sales_count descending from backend
    return products.filter(p => p.category === activeCategory || (activeCategory === '特色推荐' && p.price > 10));
  }, [activeCategory, products]);

  if (productsLoading || categoriesLoading) {
    return <LoadingSpinner message="加载菜单中..." />;
  }

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-white">
      <div className="w-24 bg-gray-50 flex-shrink-0 overflow-y-auto pb-20">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`w-full py-5 px-2 text-xs text-center relative transition-all ${activeCategory === cat ? 'bg-white text-orange-600 font-bold' : 'text-gray-400'}`}
          >
            {activeCategory === cat && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-orange-500 rounded-r-full"></div>}
            {cat}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-24">
        <h2 className="text-sm font-bold text-gray-400 mb-4 tracking-widest uppercase">{activeCategory}</h2>
        <div className="space-y-4">
          {filteredProducts.map((product, index) => {
            const cartItem = cart.find(i => i.id === product.id);
            const qty = cartItem?.quantity || 0;
            const isTopSeller = index === 0 && product.salesCount > 0;

            return (
              <div key={product.id} className="bg-gradient-to-br from-white to-gray-50/50 rounded-2xl p-3 shadow-sm border border-gray-100/50 hover:shadow-md transition-shadow">
                <div className="flex space-x-4">
                  {/* Product Image with badge */}
                  <Link to={`/product/${product.id}`} className="flex-shrink-0 relative">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-24 h-24 rounded-xl object-cover shadow-md"
                    />
                    {/* Top seller badge - top right corner */}
                    {isTopSeller && (
                      <div className="absolute -top-1.5 -right-1.5 z-10 bg-gradient-to-r from-red-500 to-orange-500 text-white text-[9px] font-bold px-2 py-1 rounded-lg shadow-lg flex items-center animate-pulse">
                        <Flame size={10} className="mr-0.5" />
                        热销
                      </div>
                    )}
                    {/* Sold out overlay */}
                    {product.isSoldOut && (
                      <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center">
                        <span className="text-white text-xs font-bold">已售罄</span>
                      </div>
                    )}
                  </Link>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div>
                      <h3 className="font-bold text-gray-800 text-[15px] truncate">{product.name}</h3>
                      <p className="text-[11px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">{product.description}</p>
                    </div>

                    <div className="flex justify-between items-end mt-2">
                      <div>
                        <span className="text-orange-500 font-bold text-lg">¥{product.price.toFixed(2)}</span>
                        <span className="text-gray-300 text-[10px] ml-1">/{product.unit}</span>
                        {product.salesCount > 0 && (
                          <p className="text-[10px] text-gray-400 mt-0.5 flex items-center">
                            <Flame size={10} className="mr-0.5 text-orange-400" />
                            已售 {product.salesCount}
                          </p>
                        )}
                      </div>

                      {/* Add to cart controls */}
                      <div className="flex items-center space-x-2">
                        {qty > 0 && (
                          <>
                            <button
                              onClick={() => updateCart(product, -1)}
                              className="w-7 h-7 flex items-center justify-center bg-white border border-orange-200 text-orange-500 rounded-full shadow-sm hover:bg-orange-50 transition-colors"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="text-sm font-bold w-5 text-center text-gray-800">{qty}</span>
                          </>
                        )}
                        <button
                          onClick={() => !product.isSoldOut && updateCart(product, 1)}
                          disabled={product.isSoldOut}
                          className={`w-7 h-7 flex items-center justify-center rounded-full shadow-md transition-all ${product.isSoldOut
                            ? 'bg-gray-200 text-gray-400'
                            : 'bg-gradient-to-br from-orange-400 to-orange-600 text-white hover:from-orange-500 hover:to-orange-700 active:scale-95'
                            }`}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { updateCart, products } = useAppContext();

  // 先从已加载的 products 中查找，避免额外请求
  const product = useMemo(() => products.find(p => p.id === id), [products, id]);

  if (!product) return <div className="p-10 text-center">商品未找到</div>;

  return (
    <div className="bg-white min-h-screen pb-24 relative">
      <div className="relative h-80">
        <button onClick={() => navigate(-1)} className="absolute top-6 left-6 z-10 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/30">
          <ArrowLeft size={20} />
        </button>
        <img src={product.image} className="w-full h-full object-cover" alt={product.name} />
      </div>
      <div className="px-6 -mt-6 relative bg-white rounded-t-3xl pt-8 pb-10">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-gray-800">{product.name}</h1>
          <div className="bg-orange-50 px-3 py-1 rounded-lg">
            <span className="text-orange-600 font-bold text-xl">¥{product.price.toFixed(2)}</span>
            <span className="text-orange-400 text-xs ml-1">/{product.unit}</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-xs text-gray-400 mb-6">
          <span className="bg-gray-100 px-2 py-0.5 rounded">已售 {product.salesCount} 份</span>
          <span className="bg-gray-100 px-2 py-0.5 rounded">好评率 99%</span>
        </div>
        <p className="text-gray-500 leading-relaxed text-sm">{product.description}</p>
        <div className="mt-8">
          <h3 className="font-bold text-gray-800 mb-3">规格及备注</h3>
          <div className="flex flex-wrap gap-2">
            {['标准分量', '少辣', '加辣', '多放醋'].map(tag => (
              <span key={tag} className="px-3 py-1.5 bg-gray-50 text-gray-600 text-xs rounded-full border border-gray-100">{tag}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-xl border-t safe-bottom lg:max-w-md lg:mx-auto z-[60]">
        <button
          onClick={() => { updateCart(product, 1); navigate('/menu'); }}
          disabled={product.isSoldOut}
          className={`w-full py-4 rounded-2xl font-bold text-white shadow-xl ${product.isSoldOut ? 'bg-gray-300' : 'bg-orange-500 hover:bg-orange-600 transition-colors'}`}
        >
          {product.isSoldOut ? '已售罄' : '加入购物车'}
        </button>
      </div>
    </div>
  );
};

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, cancelOrder } = useAppContext();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const order = useMemo(() => orders.find(o => o.id === id), [orders, id]);

  if (!order) return <div className="p-10 text-center">订单不存在</div>;

  const handleCancel = async () => {
    await cancelOrder(order.id);
    setShowCancelConfirm(false);
    navigate(-1);
  };

  return (
    <div className="p-4 pb-24 min-h-screen bg-gray-50">
      {/* Cancel confirmation modal */}
      {showCancelConfirm && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-bold text-gray-800 mb-2">确认取消订单？</h3>
            <p className="text-sm text-gray-500 mb-6">取消后订单将无法恢复，确定要取消吗？</p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold"
              >
                再想想
              </button>
              <button
                onClick={handleCancel}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold"
              >
                确认取消
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 bg-white rounded-full shadow-sm"><ArrowLeft size={20} /></button>
        <h1 className="text-xl font-bold">订单详情</h1>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm mb-4 flex items-center space-x-4">
        <div className="bg-orange-100 p-3 rounded-full text-orange-500">
          <Clock size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-800">{order.status}</h2>
          <p className="text-xs text-gray-400 mt-1">感谢您选择{SHOP_INFO.name}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-widest">配送信息</h3>
        <div className="flex items-start space-x-3">
          <MapPin size={18} className="text-gray-400 mt-1" />
          <div>
            <p className="font-bold text-gray-800">{order.address.detail}</p>
            <p className="text-sm text-gray-500 mt-1">{order.address.name} {order.address.phone}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-widest">商品清单</h3>
        <div className="space-y-4">
          {order.items.map((item, index) => (
            <div key={index} className="flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <img src={item.image} className="w-12 h-12 rounded-xl object-cover" />
                <div>
                  <p className="text-sm font-bold text-gray-800">{item.name}</p>
                  <p className="text-xs text-gray-400">x{item.quantity}</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-700">¥{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 pt-6 border-t flex justify-between items-center">
          <span className="text-gray-500 text-sm">合计金额</span>
          <span className="text-xl font-bold text-orange-600">¥{order.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-widest">订单信息</h3>
        <div className="space-y-3">
          <div className="flex justify-between text-xs">
            <span className="text-gray-400">订单编号</span>
            <span className="text-gray-600">{order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-400">下单时间</span>
            <span className="text-gray-600">{order.createTime}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-400">支付方式</span>
            <span className="text-gray-600">货到付款</span>
          </div>
          {order.remark && (
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">备注</span>
              <span className="text-gray-600 italic">"{order.remark}"</span>
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t safe-bottom lg:max-w-md lg:mx-auto flex space-x-3 z-[60]">
        {order.status === OrderStatus.PENDING && (
          <button onClick={() => setShowCancelConfirm(true)} className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-xl font-bold">取消订单</button>
        )}
        <button onClick={() => window.open(`tel:${SHOP_INFO.phone}`)} className="flex-1 py-3 bg-orange-500 text-white rounded-xl font-bold shadow-lg shadow-orange-100 flex items-center justify-center">
          <Phone size={18} className="mr-2" /> 联系商家
        </button>
      </div>
    </div>
  );
};

const OrdersPage = () => {
  const { orders } = useAppContext();
  const [activeTab, setActiveTab] = useState<'全部' | OrderStatus>('全部');
  const navigate = useNavigate();

  const tabs: ('全部' | OrderStatus)[] = ['全部', OrderStatus.PENDING, OrderStatus.SHIPPING, OrderStatus.COMPLETED, OrderStatus.CANCELED];

  const filteredOrders = useMemo(() => {
    if (activeTab === '全部') return orders;
    return orders.filter(o => o.status === activeTab);
  }, [orders, activeTab]);

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-white sticky top-0 z-20">
        <h1 className="text-xl font-bold p-4 pb-2">我的订单</h1>
        <div className="flex overflow-x-auto no-scrollbar px-2 border-b border-gray-50">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-shrink-0 px-4 py-3 text-sm transition-all relative ${activeTab === tab ? 'text-orange-600 font-bold' : 'text-gray-400'}`}
            >
              {tab}
              {activeTab === tab && <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-orange-500 rounded-full"></div>}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="py-20 flex flex-col items-center opacity-30">
            <ShoppingCart size={60} strokeWidth={1} />
            <p className="mt-4 text-sm italic">暂无相关订单</p>
          </div>
        ) : (
          filteredOrders.map(order => (
            <div
              key={order.id}
              onClick={() => navigate(`/order/${order.id}`)}
              className="bg-white rounded-2xl p-4 shadow-sm active:scale-[0.98] transition-all duration-200 border border-transparent hover:border-orange-100"
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-gray-800">单号: {order.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${order.status === OrderStatus.PENDING ? 'bg-orange-50 text-orange-500' :
                  order.status === OrderStatus.SHIPPING ? 'bg-blue-50 text-blue-500' :
                    order.status === OrderStatus.COMPLETED ? 'bg-green-50 text-green-500' : 'bg-gray-100 text-gray-400'
                  }`}>{order.status}</span>
              </div>
              <div className="flex space-x-3 overflow-hidden">
                {order.items.slice(0, 3).map((item, index) => (
                  <img key={index} src={item.image} className="w-14 h-14 rounded-xl object-cover shadow-sm border border-gray-50" />
                ))}
                {order.items.length > 3 && (
                  <div className="w-14 h-14 bg-gray-50 rounded-xl flex items-center justify-center text-xs text-gray-400 border border-gray-50">
                    +{order.items.length - 3}
                  </div>
                )}
              </div>
              <div className="mt-4 flex justify-between items-end">
                <span className="text-[10px] text-gray-400">{order.createTime}</span>
                <div className="text-right">
                  <span className="text-xs text-gray-400 mr-2">共{order.items.reduce((a, b) => a + b.quantity, 0)}件</span>
                  <span className="font-bold text-lg text-gray-800">¥{order.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, clearCart, createOrder, addresses, getDefaultAddress } = useAppContext();
  const [remark, setRemark] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedAddress = getDefaultAddress();
  const total = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const handleSubmit = async () => {
    if (!selectedAddress) return alert('请添加地址');
    setLoading(true);

    const orderId = await createOrder(cart, selectedAddress, remark);

    if (orderId) {
      await clearCart();
      navigate('/order-success');
    }
    setLoading(false);
  };

  return (
    <div className="p-4 space-y-4 pb-32 min-h-screen">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 bg-white rounded-full shadow-sm"><ArrowLeft size={20} /></button>
        <h1 className="text-xl font-bold">提交订单</h1>
      </div>
      <div className="bg-white p-6 rounded-3xl shadow-sm" onClick={() => navigate('/addresses')}>
        <p className="text-[10px] text-gray-400 mb-2 font-bold uppercase tracking-widest">收货地址</p>
        {selectedAddress ? (
          <div className="flex justify-between items-center">
            <div className="flex-1 pr-4">
              <p className="font-bold text-gray-800 line-clamp-1">{selectedAddress.detail}</p>
              <p className="text-sm text-gray-500">{selectedAddress.name} {selectedAddress.phone}</p>
            </div>
            <ChevronRight size={20} className="text-gray-300 flex-shrink-0" />
          </div>
        ) : <p className="text-orange-500 font-bold">+ 点击添加地址</p>}
      </div>
      <div className="bg-white p-6 rounded-3xl shadow-sm space-y-4">
        {cart.map((item) => (
          <div key={item.id} className="flex justify-between items-center">
            <span className="text-sm text-gray-600">{item.name} x{item.quantity}</span>
            <span className="text-sm font-bold">¥{(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div className="border-t pt-4 flex justify-between items-center">
          <span className="font-bold">实付款</span>
          <span className="text-2xl font-bold text-orange-600">¥{total.toFixed(2)}</span>
        </div>
      </div>
      <div className="bg-white p-6 rounded-3xl shadow-sm">
        <p className="text-[10px] text-gray-400 mb-3 font-bold uppercase tracking-widest">订单备注</p>
        <textarea
          value={remark}
          onChange={e => setRemark(e.target.value)}
          placeholder="口味、偏好等要求..."
          className="w-full bg-gray-50 p-4 rounded-2xl text-sm focus:outline-none focus:ring-1 focus:ring-orange-200 min-h-[100px]"
        />
      </div>
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t safe-bottom lg:max-w-md lg:mx-auto z-[60]">
        <button
          onClick={handleSubmit}
          disabled={loading || cart.length === 0}
          className="w-full py-4 bg-orange-500 text-white font-bold rounded-2xl shadow-xl shadow-orange-100 active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : '确认下单 (货到付款)'}
        </button>
      </div>
    </div>
  );
};

const OrderSuccessPage = () => (
  <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-white text-center">
    <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center text-green-500 mb-8 animate-bounce">
      <CheckCircle2 size={50} />
    </div>
    <h1 className="text-2xl font-bold text-gray-800">下单成功</h1>
    <p className="mt-4 text-gray-400">商家正火速为您准备餐点，请保持通讯畅通</p>
    <div className="mt-12 space-y-3 w-full">
      <Link to="/orders" className="block w-full py-4 bg-orange-500 text-white font-bold rounded-2xl">查看我的订单</Link>
      <Link to="/" className="block w-full py-4 bg-gray-50 text-gray-600 font-bold rounded-2xl">返回首页</Link>
    </div>
  </div>
);

const ProfilePage = () => {
  const { user, logout } = useAppContext();
  const navigate = useNavigate();

  return (
    <div className="p-4 space-y-4">
      <div className="bg-white p-8 rounded-[40px] shadow-sm flex flex-col items-center text-center mt-6 relative">
        <button
          onClick={() => navigate('/profile/edit')}
          className="absolute top-4 right-4 p-2 bg-gray-50 rounded-full hover:bg-gray-100"
        >
          <Edit3 size={16} className="text-gray-500" />
        </button>
        <div className="w-20 h-20 rounded-3xl flex items-center justify-center text-orange-500 mb-4 overflow-hidden bg-orange-100">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="头像" className="w-full h-full object-cover" />
          ) : (
            <User size={40} />
          )}
        </div>
        <h2 className="text-xl font-bold text-gray-800">{user?.nickname || '美食达人'}</h2>
        <p className="text-sm text-gray-400 mt-1">{user?.phone || '138****8888'}</p>
      </div>
      <div className="bg-white rounded-3xl overflow-hidden shadow-sm divide-y">
        <Link to="/profile/edit" className="flex justify-between items-center p-5 hover:bg-gray-50">
          <div className="flex items-center space-x-3">
            <Edit3 size={20} className="text-purple-500" />
            <span className="font-bold text-gray-700">编辑资料</span>
          </div>
          <ChevronRight size={18} className="text-gray-300" />
        </Link>
        <Link to="/addresses" className="flex justify-between items-center p-5 hover:bg-gray-50">
          <div className="flex items-center space-x-3">
            <MapPin size={20} className="text-blue-500" />
            <span className="font-bold text-gray-700">收货地址</span>
          </div>
          <ChevronRight size={18} className="text-gray-300" />
        </Link>
        <div className="flex justify-between items-center p-5 hover:bg-gray-50 cursor-pointer" onClick={() => window.open(`tel:${SHOP_INFO.phone}`)}>
          <div className="flex items-center space-x-3">
            <Phone size={20} className="text-green-500" />
            <span className="font-bold text-gray-700">联系客服</span>
          </div>
          <ChevronRight size={18} className="text-gray-300" />
        </div>
      </div>
      <button
        onClick={() => { logout(); navigate('/login'); }}
        className="w-full py-5 mt-8 bg-white text-red-500 font-bold rounded-3xl border border-red-50 shadow-sm flex items-center justify-center active:scale-95 transition-transform"
      >
        <LogOut size={18} className="mr-2" /> 退出当前登录
      </button>
    </div>
  );
};

const ProfileEditPage = () => {
  const navigate = useNavigate();
  const auth = useAuth();
  const [nickname, setNickname] = useState(auth.user?.nickname || '');
  const [phone, setPhone] = useState(auth.user?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(auth.user?.avatarUrl || '');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // 密码修改状态
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // 更新本地状态当用户变化时
  useEffect(() => {
    if (auth.user) {
      setNickname(auth.user.nickname || '');
      setPhone(auth.user.phone || '');
      setAvatarUrl(auth.user.avatarUrl || '');
    }
  }, [auth.user]);

  // 处理头像文件选择
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 显示预览
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);

    // 上传到 Supabase Storage
    setUploadingAvatar(true);
    setError('');

    const result = await uploadAvatar(auth.user!.id, file);

    if (result.error) {
      setError(result.error);
      setAvatarPreview(null);
    } else if (result.url) {
      setAvatarUrl(result.url);
    }

    setUploadingAvatar(false);
  };

  const handleSave = async () => {
    if (!nickname.trim()) {
      setError('昵称不能为空');
      return;
    }

    // 验证手机号格式
    const phoneValidation = validatePhone(phone);
    if (!phoneValidation.valid) {
      setError(phoneValidation.error || '手机号格式不正确');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    // 准备更新数据
    const updateData: { nickname?: string; phone?: string; avatar_url?: string } = {};

    if (nickname !== auth.user?.nickname) {
      updateData.nickname = nickname.trim();
    }
    if (phone !== auth.user?.phone) {
      updateData.phone = phone;
    }
    if (avatarUrl && avatarUrl !== auth.user?.avatarUrl) {
      updateData.avatar_url = avatarUrl;
    }

    // 如果没有任何变更
    if (Object.keys(updateData).length === 0) {
      setSuccess('没有需要保存的更改');
      setLoading(false);
      return;
    }

    const result = await updateProfile(auth.user!.id, updateData);

    if (result.error) {
      setError(result.error);
    } else {
      setSuccess('保存成功！');
      // 刷新页面以获取最新的用户信息
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
    setLoading(false);
  };

  const handlePasswordChange = async () => {
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword) {
      setPasswordError('请输入当前密码');
      return;
    }
    if (!newPassword) {
      setPasswordError('请输入新密码');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('新密码至少需要6位');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的新密码不一致');
      return;
    }

    setPasswordLoading(true);

    const result = await updatePassword(auth.user!.id, currentPassword, newPassword);

    if (result.success) {
      setPasswordSuccess('密码修改成功！');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setPasswordError(result.error || '修改失败');
    }

    setPasswordLoading(false);
  };

  return (
    <div className="p-4 pb-24 min-h-screen bg-gray-50">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold">编辑资料</h1>
      </div>

      {/* 头像编辑区域 */}
      <div className="bg-white p-6 rounded-3xl shadow-sm mb-4 flex flex-col items-center">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleAvatarChange}
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="hidden"
        />
        <div
          className="relative cursor-pointer"
          onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
        >
          <div className="w-24 h-24 bg-orange-100 rounded-3xl flex items-center justify-center text-orange-500 overflow-hidden">
            {uploadingAvatar ? (
              <Loader2 size={32} className="animate-spin" />
            ) : avatarPreview || avatarUrl ? (
              <img src={avatarPreview || avatarUrl} alt="头像" className="w-full h-full object-cover" />
            ) : (
              <User size={48} />
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-lg">
            <Camera size={16} />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          {uploadingAvatar ? '上传中...' : '点击更换头像'}
        </p>
      </div>

      {/* 基本信息表单 */}
      <div className="bg-white p-6 rounded-3xl shadow-sm space-y-4 mb-4">
        <h3 className="text-sm font-bold text-gray-500">基本信息</h3>
        {error && (
          <div className="p-3 bg-red-50 text-red-500 text-sm rounded-xl text-center">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 bg-green-50 text-green-600 text-sm rounded-xl text-center">
            {success}
          </div>
        )}

        <div>
          <label className="text-xs text-gray-400 font-bold uppercase tracking-widest">昵称</label>
          <input
            className="w-full mt-2 p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="请输入昵称"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs text-gray-400 font-bold uppercase tracking-widest">手机号</label>
          <input
            className="w-full mt-2 p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="请输入手机号"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">修改手机号后需要重新登录</p>
        </div>

        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full py-3 bg-orange-500 text-white font-bold rounded-xl active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : '保存基本信息'}
        </button>
      </div>

      {/* 修改密码表单 */}
      <div className="bg-white p-6 rounded-3xl shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-gray-500">修改密码</h3>
        {passwordError && (
          <div className="p-3 bg-red-50 text-red-500 text-sm rounded-xl text-center">
            {passwordError}
          </div>
        )}
        {passwordSuccess && (
          <div className="p-3 bg-green-50 text-green-600 text-sm rounded-xl text-center">
            {passwordSuccess}
          </div>
        )}

        <div>
          <label className="text-xs text-gray-400 font-bold uppercase tracking-widest">当前密码</label>
          <input
            type="password"
            className="w-full mt-2 p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="请输入当前密码"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs text-gray-400 font-bold uppercase tracking-widest">新密码</label>
          <input
            type="password"
            className="w-full mt-2 p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="请输入新密码（至少6位）"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs text-gray-400 font-bold uppercase tracking-widest">确认新密码</label>
          <input
            type="password"
            className="w-full mt-2 p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="请再次输入新密码"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        <button
          onClick={handlePasswordChange}
          disabled={passwordLoading}
          className="w-full py-3 bg-gray-800 text-white font-bold rounded-xl active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center"
        >
          {passwordLoading ? <Loader2 className="animate-spin" size={20} /> : '修改密码'}
        </button>
      </div>
    </div>
  );
};

const AddressPage = () => {
  const navigate = useNavigate();
  const { addresses, deleteAddress, addAddress } = useAppContext();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '', detail: '' });
  const [loading, setLoading] = useState(false);

  const handleAddAddress = async () => {
    if (!formData.name || !formData.phone || !formData.detail) {
      alert('请填写完整信息');
      return;
    }
    setLoading(true);
    await addAddress({
      name: formData.name,
      phone: formData.phone,
      detail: formData.detail,
      isDefault: addresses.length === 0, // 第一个地址设为默认
    });
    setFormData({ name: '', phone: '', detail: '' });
    setShowForm(false);
    setLoading(false);
  };

  return (
    <div className="p-4 pb-20">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 bg-white rounded-full shadow-sm"><ArrowLeft size={20} /></button>
        <h1 className="text-xl font-bold">地址管理</h1>
      </div>
      <div className="space-y-3">
        {addresses.map((a) => (
          <div key={a.id} className="bg-white p-5 rounded-3xl shadow-sm flex justify-between items-center">
            <div className="flex-1 pr-4">
              <div className="flex items-center space-x-2">
                <p className="font-bold text-gray-800">{a.detail}</p>
                {a.isDefault && (
                  <span className="text-[10px] bg-orange-100 text-orange-500 px-2 py-0.5 rounded">默认</span>
                )}
              </div>
              <p className="text-sm text-gray-500">{a.name} {a.phone}</p>
            </div>
            <button onClick={() => deleteAddress(a.id)} className="text-gray-300 hover:text-red-500 p-2"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      {showForm ? (
        <div className="mt-6 bg-white p-6 rounded-3xl shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800">新增地址</h3>
          <input
            className="w-full p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-orange-200"
            placeholder="收货人姓名"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <input
            className="w-full p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-orange-200"
            placeholder="手机号"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <textarea
            className="w-full p-4 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-orange-200 min-h-[80px]"
            placeholder="详细地址"
            value={formData.detail}
            onChange={(e) => setFormData({ ...formData, detail: e.target.value })}
          />
          <div className="flex space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-xl font-bold"
            >
              取消
            </button>
            <button
              onClick={handleAddAddress}
              disabled={loading}
              className="flex-1 py-3 bg-orange-500 text-white rounded-xl font-bold flex items-center justify-center"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : '保存'}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-4 mt-8 border-2 border-dashed border-orange-200 text-orange-500 font-bold rounded-2xl active:scale-95"
        >
          + 新增收货地址
        </button>
      )}
    </div>
  );
};

// --- App Content with Context Provider ---

const AppContent = () => {
  const location = useLocation();
  const mainTabs = ['/', '/menu', '/orders', '/profile'];
  const isMainTab = mainTabs.includes(location.pathname);

  const context = useContext(AppContext);
  if (!context) return null;

  const { isLoggedIn, cartCount, cartTotal } = context;

  return (
    <div className={`bg-gray-50 min-h-screen max-w-md mx-auto relative shadow-2xl ${isMainTab && isLoggedIn ? 'pb-16' : ''}`}>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={context.user ? async () => true : async (phone, password) => {
          // This will be handled by the wrapper
          return false;
        }} />} />
        <Route path="/register" element={<RegisterPage onRegister={async () => false} />} />

        <Route path="/" element={isLoggedIn ? <HomePage /> : <Navigate to="/login" />} />
        <Route path="/menu" element={isLoggedIn ? <MenuPage /> : <Navigate to="/login" />} />
        <Route path="/product/:id" element={isLoggedIn ? <ProductDetailPage /> : <Navigate to="/login" />} />
        <Route path="/checkout" element={isLoggedIn ? <CheckoutPage /> : <Navigate to="/login" />} />
        <Route path="/order-success" element={isLoggedIn ? <OrderSuccessPage /> : <Navigate to="/login" />} />
        <Route path="/orders" element={isLoggedIn ? <OrdersPage /> : <Navigate to="/login" />} />
        <Route path="/order/:id" element={isLoggedIn ? <OrderDetailPage /> : <Navigate to="/login" />} />
        <Route path="/profile" element={isLoggedIn ? <ProfilePage /> : <Navigate to="/login" />} />
        <Route path="/profile/edit" element={isLoggedIn ? <ProfileEditPage /> : <Navigate to="/login" />} />
        <Route path="/addresses" element={isLoggedIn ? <AddressPage /> : <Navigate to="/login" />} />
      </Routes>

      <Navbar isLoggedIn={isLoggedIn} />

      {/* Floating Cart Button */}
      {cartCount > 0 && location.pathname === '/menu' && (
        <Link to="/checkout" className="fixed bottom-20 left-4 right-4 bg-gray-900/95 backdrop-blur-md text-white p-4 rounded-3xl flex justify-between items-center z-50 shadow-2xl border border-white/10 lg:max-w-[calc(448px-2rem)] animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center">
            <div className="relative mr-4">
              <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center">
                <ShoppingCart size={24} />
              </div>
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-gray-900">{cartCount}</span>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">预计到手</p>
              <p className="font-bold text-xl">¥{cartTotal.toFixed(2)}</p>
            </div>
          </div>
          <span className="bg-orange-500 px-6 py-2 rounded-xl font-bold text-sm active:scale-95 transition-transform">去结算</span>
        </Link>
      )}
    </div>
  );
};

// --- App Provider Wrapper ---

const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const auth = useAuth();
  const { products, loading: productsLoading } = useProducts();
  const cartHook = useCart(auth.user?.id);
  const ordersHook = useOrders(auth.user?.id);
  const addressesHook = useAddresses(auth.user?.id);

  // 初始化加载状态
  if (auth.loading) {
    return <LoadingSpinner message="正在加载..." />;
  }

  const contextValue: AppContextType = {
    user: auth.user,
    isLoggedIn: auth.isLoggedIn,
    cart: cartHook.cart,
    cartTotal: cartHook.cartTotal,
    cartCount: cartHook.cartCount,
    updateCart: cartHook.updateCart,
    clearCart: cartHook.clearCart,
    orders: ordersHook.orders,
    createOrder: ordersHook.createOrder,
    cancelOrder: ordersHook.cancelOrder,
    refreshOrders: ordersHook.refresh,
    addresses: addressesHook.addresses,
    addAddress: addressesHook.addAddress,
    deleteAddress: addressesHook.deleteAddress,
    getDefaultAddress: addressesHook.getDefaultAddress,
    refreshAddresses: addressesHook.refresh,
    products,
    productsLoading,
    logout: auth.logout,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// --- Auth Routes Wrapper ---

const AuthRoutesWrapper = () => {
  const auth = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (phone: string, password: string) => {
    return await auth.login(phone, password);
  };

  const handleRegister = async (phone: string, password: string, nickname: string) => {
    return await auth.register(phone, password, nickname);
  };

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
      <Route path="/register" element={<RegisterPage onRegister={handleRegister} />} />
      <Route path="*" element={<AppProvider><AppContent /></AppProvider>} />
    </Routes>
  );
};

function App() {
  return (
    <Router>
      <AppProvider>
        <AppContentWithAuth />
      </AppProvider>
    </Router>
  );
}

// --- App Content with Auth Handlers ---

const AppContentWithAuth = () => {
  const auth = useAuth();
  const location = useLocation();
  const mainTabs = ['/', '/menu', '/orders', '/profile'];
  const isMainTab = mainTabs.includes(location.pathname);

  const { products, loading: productsLoading } = useProducts();
  const cartHook = useCart(auth.user?.id);
  const ordersHook = useOrders(auth.user?.id);
  const addressesHook = useAddresses(auth.user?.id);

  const contextValue: AppContextType = {
    user: auth.user,
    isLoggedIn: auth.isLoggedIn,
    cart: cartHook.cart,
    cartTotal: cartHook.cartTotal,
    cartCount: cartHook.cartCount,
    updateCart: cartHook.updateCart,
    clearCart: cartHook.clearCart,
    orders: ordersHook.orders,
    createOrder: ordersHook.createOrder,
    cancelOrder: ordersHook.cancelOrder,
    refreshOrders: ordersHook.refresh,
    addresses: addressesHook.addresses,
    addAddress: addressesHook.addAddress,
    deleteAddress: addressesHook.deleteAddress,
    getDefaultAddress: addressesHook.getDefaultAddress,
    refreshAddresses: addressesHook.refresh,
    products,
    productsLoading,
    logout: auth.logout,
  };

  // 初始化加载状态
  if (auth.loading) {
    return <LoadingSpinner message="正在加载..." />;
  }

  return (
    <AppContext.Provider value={contextValue}>
      <div className={`bg-gray-50 min-h-screen max-w-md mx-auto relative shadow-2xl ${isMainTab && auth.isLoggedIn ? 'pb-16' : ''}`}>
        <Routes>
          <Route path="/login" element={<LoginPage onLogin={auth.login} authError={auth.error} />} />
          <Route path="/register" element={<RegisterPage onRegister={auth.register} authError={auth.error} />} />

          <Route path="/" element={auth.isLoggedIn ? <HomePage /> : <Navigate to="/login" />} />
          <Route path="/menu" element={auth.isLoggedIn ? <MenuPage /> : <Navigate to="/login" />} />
          <Route path="/product/:id" element={auth.isLoggedIn ? <ProductDetailPage /> : <Navigate to="/login" />} />
          <Route path="/checkout" element={auth.isLoggedIn ? <CheckoutPage /> : <Navigate to="/login" />} />
          <Route path="/order-success" element={auth.isLoggedIn ? <OrderSuccessPage /> : <Navigate to="/login" />} />
          <Route path="/orders" element={auth.isLoggedIn ? <OrdersPage /> : <Navigate to="/login" />} />
          <Route path="/order/:id" element={auth.isLoggedIn ? <OrderDetailPage /> : <Navigate to="/login" />} />
          <Route path="/profile" element={auth.isLoggedIn ? <ProfilePage /> : <Navigate to="/login" />} />
          <Route path="/profile/edit" element={auth.isLoggedIn ? <ProfileEditPage /> : <Navigate to="/login" />} />
          <Route path="/addresses" element={auth.isLoggedIn ? <AddressPage /> : <Navigate to="/login" />} />
        </Routes>

        <Navbar isLoggedIn={auth.isLoggedIn} />

        {/* Floating Cart Button */}
        {cartHook.cartCount > 0 && location.pathname === '/menu' && (
          <Link to="/checkout" className="fixed bottom-20 left-4 right-4 bg-gray-900/95 backdrop-blur-md text-white p-4 rounded-3xl flex justify-between items-center z-50 shadow-2xl border border-white/10 lg:max-w-[calc(448px-2rem)] animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center">
              <div className="relative mr-4">
                <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center">
                  <ShoppingCart size={24} />
                </div>
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-gray-900">{cartHook.cartCount}</span>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">预计到手</p>
                <p className="font-bold text-xl">¥{cartHook.cartTotal.toFixed(2)}</p>
              </div>
            </div>
            <span className="bg-orange-500 px-6 py-2 rounded-xl font-bold text-sm active:scale-95 transition-transform">去结算</span>
          </Link>
        )}
      </div>
    </AppContext.Provider>
  );
};

export default App;
