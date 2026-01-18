import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Users, Package, ShoppingCart, LogOut, Home, Layers, Settings } from 'lucide-react';
import { adminLogout } from '../services/admin-auth';

const menuItems = [
    { path: '/', icon: Home, label: '首页' },
    { path: '/users', icon: Users, label: '用户管理' },
    { path: '/categories', icon: Layers, label: '分类管理' },
    { path: '/products', icon: Package, label: '商品管理' },
    { path: '/orders', icon: ShoppingCart, label: '订单管理' },
    { path: '/settings', icon: Settings, label: '系统设置' },
];

export const Sidebar: React.FC = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        adminLogout();
        navigate('/login');
    };

    return (
        <aside style={{
            width: '240px',
            height: '100vh',
            background: 'linear-gradient(180deg, #1f2937 0%, #111827 100%)',
            color: 'white',
            display: 'flex',
            flexDirection: 'column',
            position: 'fixed',
            left: 0,
            top: 0,
        }}>
            {/* Logo */}
            <div style={{
                padding: '24px',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
            }}>
                <h1 style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                }}>
                    <span style={{
                        width: '40px',
                        height: '40px',
                        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        <Package size={20} />
                    </span>
                    老巷口后台
                </h1>
            </div>

            {/* Navigation */}
            <nav style={{ flex: 1, padding: '16px 12px' }}>
                {menuItems.map(item => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        style={({ isActive }) => ({
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 16px',
                            marginBottom: '4px',
                            borderRadius: '12px',
                            color: isActive ? 'white' : 'rgba(255,255,255,0.6)',
                            background: isActive ? 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' : 'transparent',
                            textDecoration: 'none',
                            fontSize: '14px',
                            fontWeight: isActive ? '600' : '400',
                            transition: 'all 0.2s ease',
                        })}
                    >
                        <item.icon size={18} />
                        {item.label}
                    </NavLink>
                ))}
            </nav>

            {/* Logout */}
            <div style={{
                padding: '16px 12px',
                borderTop: '1px solid rgba(255,255,255,0.1)',
            }}>
                <button
                    onClick={handleLogout}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        width: '100%',
                        borderRadius: '12px',
                        color: 'rgba(255,255,255,0.6)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '14px',
                        transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={e => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.color = 'white';
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                    }}
                >
                    <LogOut size={18} />
                    退出登录
                </button>
            </div>
        </aside>
    );
};
