import { useState, useEffect, useCallback } from 'react';
import { AuthUser, getCurrentUser, signIn, signUp, signOut, onAuthStateChange } from '../services/auth';

export function useAuth() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // 初始化时获取当前用户
    useEffect(() => {
        const initAuth = async () => {
            setLoading(true);
            const currentUser = await getCurrentUser();
            setUser(currentUser);
            setLoading(false);
        };

        initAuth();

        // 监听认证状态变化
        const { data: { subscription } } = onAuthStateChange((user) => {
            setUser(user);
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // 登录
    const login = useCallback(async (phone: string, password: string) => {
        setLoading(true);
        setError(null);

        const result = await signIn(phone, password);

        if (result.error) {
            setError(result.error);
            setLoading(false);
            return false;
        }

        setUser(result.user);
        setLoading(false);
        return true;
    }, []);

    // 注册
    const register = useCallback(async (phone: string, password: string, nickname: string) => {
        setLoading(true);
        setError(null);

        const result = await signUp(phone, password, nickname);

        if (result.error) {
            setError(result.error);
            setLoading(false);
            return false;
        }

        // 注册后自动登录
        if (result.user) {
            setUser(result.user);
        }
        setLoading(false);
        return true;
    }, []);

    // 登出
    const logout = useCallback(async () => {
        setLoading(true);
        await signOut();
        setUser(null);
        setLoading(false);
    }, []);

    return {
        user,
        isLoggedIn: !!user,
        loading,
        error,
        login,
        register,
        logout,
        clearError: () => setError(null),
    };
}
