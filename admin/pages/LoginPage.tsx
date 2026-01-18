import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Loader2 } from 'lucide-react';
import { adminLogin } from '../services/admin-auth';

export const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username) {
            setError('请输入用户名');
            return;
        }
        if (!password) {
            setError('请输入密码');
            return;
        }

        setLoading(true);
        setError('');

        const { success, error: loginError } = await adminLogin(username, password);

        if (success) {
            navigate('/');
        } else {
            setError(loginError || '登录失败');
        }
        setLoading(false);
    };

    const inputStyle: React.CSSProperties = {
        width: '100%',
        padding: '16px 20px',
        fontSize: '16px',
        border: '1px solid #e5e7eb',
        borderRadius: '16px',
        outline: 'none',
        background: '#f9fafb',
        transition: 'all 0.2s',
        boxSizing: 'border-box',
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
        }}>
            <div style={{
                background: 'white',
                borderRadius: '32px',
                padding: '48px',
                width: '100%',
                maxWidth: '420px',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}>
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <div style={{
                        width: '80px',
                        height: '80px',
                        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                        borderRadius: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 20px',
                        boxShadow: '0 10px 30px rgba(249,115,22,0.4)',
                    }}>
                        <ShoppingCart size={36} color="white" />
                    </div>
                    <h1 style={{
                        fontSize: '24px',
                        fontWeight: '700',
                        color: '#111827',
                        marginBottom: '8px',
                    }}>后台管理系统</h1>
                    <p style={{
                        fontSize: '14px',
                        color: '#9ca3af',
                    }}>老巷口美味小吃店</p>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && (
                        <div style={{
                            padding: '12px 16px',
                            background: '#fef2f2',
                            color: '#ef4444',
                            borderRadius: '12px',
                            fontSize: '14px',
                            marginBottom: '20px',
                            textAlign: 'center',
                        }}>
                            {error}
                        </div>
                    )}

                    <div style={{ marginBottom: '16px' }}>
                        <label style={{
                            display: 'block',
                            fontSize: '14px',
                            fontWeight: '500',
                            color: '#374151',
                            marginBottom: '8px',
                        }}>用户名</label>
                        <input
                            type="text"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="请输入用户名"
                            style={inputStyle}
                            onFocus={e => {
                                e.currentTarget.style.borderColor = '#f97316';
                                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(249,115,22,0.1)';
                            }}
                            onBlur={e => {
                                e.currentTarget.style.borderColor = '#e5e7eb';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        />
                    </div>

                    <div style={{ marginBottom: '24px' }}>
                        <label style={{
                            display: 'block',
                            fontSize: '14px',
                            fontWeight: '500',
                            color: '#374151',
                            marginBottom: '8px',
                        }}>密码</label>
                        <input
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="请输入密码"
                            style={inputStyle}
                            onFocus={e => {
                                e.currentTarget.style.borderColor = '#f97316';
                                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(249,115,22,0.1)';
                            }}
                            onBlur={e => {
                                e.currentTarget.style.borderColor = '#e5e7eb';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '16px',
                            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '16px',
                            fontSize: '16px',
                            fontWeight: '600',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            opacity: loading ? 0.7 : 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: '0 10px 30px rgba(249,115,22,0.3)',
                            transition: 'all 0.2s',
                        }}
                    >
                        {loading ? <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} /> : null}
                        {loading ? '登录中...' : '登录'}
                    </button>
                </form>
            </div>

            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};
