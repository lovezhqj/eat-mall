import React, { useState } from 'react';
import { Layout } from '../components/Layout';
import { Save, Loader2, Eye, EyeOff } from 'lucide-react';
import { getStoredAdmin, updateAdminPassword, adminLogout } from '../services/admin-auth';
import { useNavigate } from 'react-router-dom';

export const SettingsPage: React.FC = () => {
    const navigate = useNavigate();
    const admin = getStoredAdmin();

    const [currentPassword, setCurrentPassword] = useState('');
    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!currentPassword) {
            setError('请输入当前密码');
            return;
        }

        if (!newPassword) {
            setError('请输入新密码');
            return;
        }

        if (newPassword.length < 6) {
            setError('新密码至少需要6个字符');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('两次输入的新密码不一致');
            return;
        }

        setLoading(true);

        const { success: updateSuccess, error: updateError } = await updateAdminPassword(
            currentPassword,
            newPassword,
            newUsername || undefined
        );

        if (updateSuccess) {
            setSuccess('密码修改成功！请重新登录');
            setCurrentPassword('');
            setNewUsername('');
            setNewPassword('');
            setConfirmPassword('');
            // Logout and redirect to login page after a delay
            setTimeout(() => {
                adminLogout();
                navigate('/login');
            }, 2000);
        } else {
            setError(updateError || '修改失败');
        }

        setLoading(false);
    };

    const inputStyle: React.CSSProperties = {
        width: '100%',
        padding: '12px 16px',
        fontSize: '14px',
        border: '1px solid #d1d5db',
        borderRadius: '12px',
        outline: 'none',
        transition: 'all 0.2s',
        boxSizing: 'border-box',
    };

    const labelStyle: React.CSSProperties = {
        display: 'block',
        fontSize: '14px',
        fontWeight: '500',
        color: '#374151',
        marginBottom: '8px',
    };

    return (
        <Layout title="系统设置">
            <div style={{ maxWidth: '500px', margin: '0 auto' }}>
                <div style={{
                    background: 'white',
                    borderRadius: '16px',
                    padding: '32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}>
                    <h2 style={{
                        fontSize: '18px',
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: '24px',
                    }}>修改账号信息</h2>

                    <div style={{
                        padding: '12px 16px',
                        background: '#f3f4f6',
                        borderRadius: '8px',
                        marginBottom: '24px',
                    }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>当前登录：</span>
                        <span style={{ color: '#111827', fontWeight: '500', fontSize: '14px' }}>
                            {admin?.username || '未知'}
                        </span>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {error && (
                            <div style={{
                                padding: '12px 16px',
                                background: '#fef2f2',
                                color: '#ef4444',
                                borderRadius: '8px',
                                fontSize: '14px',
                                marginBottom: '16px',
                            }}>
                                {error}
                            </div>
                        )}

                        {success && (
                            <div style={{
                                padding: '12px 16px',
                                background: '#f0fdf4',
                                color: '#16a34a',
                                borderRadius: '8px',
                                fontSize: '14px',
                                marginBottom: '16px',
                            }}>
                                {success}
                            </div>
                        )}

                        <div style={{ marginBottom: '16px' }}>
                            <label style={labelStyle}>当前密码 *</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showCurrentPassword ? 'text' : 'password'}
                                    value={currentPassword}
                                    onChange={e => setCurrentPassword(e.target.value)}
                                    style={{ ...inputStyle, paddingRight: '44px' }}
                                    placeholder="请输入当前密码"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#9ca3af',
                                    }}
                                >
                                    {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={labelStyle}>新用户名（可选）</label>
                            <input
                                type="text"
                                value={newUsername}
                                onChange={e => setNewUsername(e.target.value)}
                                style={inputStyle}
                                placeholder="留空则不修改用户名"
                            />
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={labelStyle}>新密码 *</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showNewPassword ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    style={{ ...inputStyle, paddingRight: '44px' }}
                                    placeholder="请输入新密码（至少6位）"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#9ca3af',
                                    }}
                                >
                                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={labelStyle}>确认新密码 *</label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                style={inputStyle}
                                placeholder="请再次输入新密码"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: '100%',
                                padding: '14px',
                                background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '12px',
                                fontSize: '15px',
                                fontWeight: '600',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                opacity: loading ? 0.7 : 1,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                            }}
                        >
                            {loading ? (
                                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                            ) : (
                                <Save size={18} />
                            )}
                            {loading ? '保存中...' : '保存修改'}
                        </button>
                    </form>
                </div>
            </div>

            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </Layout>
    );
};
