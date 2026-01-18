import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Table } from '../components/Table';
import { Button } from '../components/FormElements';
import { Modal } from '../components/Modal';
import { getUsers, deleteUser, resetUserPassword, User } from '../services/users';
import { Trash2, Key, AlertTriangle, CheckCircle, User as UserIcon } from 'lucide-react';

export const UsersPage: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [modalType, setModalType] = useState<'delete' | 'reset' | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const loadUsers = async () => {
        setLoading(true);
        const { users: data, error } = await getUsers();
        if (!error) {
            setUsers(data);
        }
        setLoading(false);
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleDelete = async () => {
        if (!selectedUser) return;
        setActionLoading(true);
        const { error } = await deleteUser(selectedUser.id);
        if (error) {
            showToast('删除失败: ' + error, 'error');
        } else {
            showToast('用户已删除', 'success');
            loadUsers();
        }
        setActionLoading(false);
        setModalType(null);
        setSelectedUser(null);
    };

    const handleResetPassword = async () => {
        if (!selectedUser) return;
        setActionLoading(true);
        const { error } = await resetUserPassword(selectedUser.id);
        if (error) {
            showToast('重置失败: ' + error, 'error');
        } else {
            showToast('密码已重置为 888888', 'success');
        }
        setActionLoading(false);
        setModalType(null);
        setSelectedUser(null);
    };

    const columns = [
        {
            key: 'avatar',
            header: '头像',
            width: '60px',
            render: (user: User) => (
                <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#fff7ed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                }}>
                    {user.avatarUrl ? (
                        <img
                            src={user.avatarUrl}
                            alt={user.nickname}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    ) : (
                        <UserIcon size={20} color="#f97316" />
                    )}
                </div>
            ),
        },
        { key: 'nickname', header: '昵称', width: '18%' },
        { key: 'phone', header: '手机号', width: '22%' },
        { key: 'createdAt', header: '注册时间', width: '25%' },
        {
            key: 'actions',
            header: '操作',
            width: '20%',
            render: (user: User) => (
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setSelectedUser(user);
                            setModalType('reset');
                        }}
                    >
                        <Key size={14} />
                        重置密码
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                            setSelectedUser(user);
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
                    animation: 'slideIn 0.3s ease',
                }}>
                    {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
                    {toast.message}
                </div>
            )}

            <style>{`
                @keyframes slideIn {
                    from { transform: translateX(100px); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `}</style>

            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>用户管理</h1>
                <p style={{ color: '#6b7280', marginTop: '8px' }}>管理平台注册用户</p>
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
                        共 <strong style={{ color: '#111827' }}>{users.length}</strong> 位用户
                    </span>
                </div>
                <Table columns={columns} data={users} keyField="id" loading={loading} emptyMessage="暂无用户" />
            </div>

            {/* Delete Modal */}
            <Modal
                isOpen={modalType === 'delete'}
                onClose={() => { setModalType(null); setSelectedUser(null); }}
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
                        确定要删除用户 <strong>{selectedUser?.nickname}</strong> 吗？
                    </p>
                    <p style={{ fontSize: '14px', color: '#9ca3af' }}>
                        此操作将删除该用户的所有数据，且无法恢复
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setSelectedUser(null); }}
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

            {/* Reset Password Modal */}
            <Modal
                isOpen={modalType === 'reset'}
                onClose={() => { setModalType(null); setSelectedUser(null); }}
                title="重置密码"
            >
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{
                        width: '64px',
                        height: '64px',
                        background: '#fff7ed',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 20px',
                    }}>
                        <Key size={32} color="#f97316" />
                    </div>
                    <p style={{ fontSize: '16px', color: '#374151', marginBottom: '8px' }}>
                        确定要重置用户 <strong>{selectedUser?.nickname}</strong> 的密码吗？
                    </p>
                    <p style={{ fontSize: '14px', color: '#9ca3af' }}>
                        密码将被重置为 <strong style={{ color: '#f97316' }}>888888</strong>
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => { setModalType(null); setSelectedUser(null); }}
                    >
                        取消
                    </Button>
                    <Button
                        variant="primary"
                        style={{ flex: 1 }}
                        onClick={handleResetPassword}
                        disabled={actionLoading}
                    >
                        {actionLoading ? '重置中...' : '确认重置'}
                    </Button>
                </div>
            </Modal>
        </Layout>
    );
};
