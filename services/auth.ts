import { supabase } from '../lib/supabase';

export interface AuthUser {
    id: string;
    phone: string;
    nickname: string;
    avatarUrl?: string;
}

// 本地存储的 key
const AUTH_STORAGE_KEY = 'eat-mall-user';

// 从本地存储获取用户
function getStoredUser(): AuthUser | null {
    try {
        const stored = localStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {
        console.error('Failed to parse stored user:', e);
    }
    return null;
}

// 保存用户到本地存储
function storeUser(user: AuthUser | null): void {
    if (user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
    }
}

// 用户注册
export async function signUp(
    phone: string,
    password: string,
    nickname: string
): Promise<{ user: AuthUser | null; error: string | null }> {
    try {
        // 调用注册存储过程
        const { data, error } = await supabase.rpc('register_user', {
            p_phone: phone,
            p_password: password,
            p_nickname: nickname || '用户',
        });

        if (error) {
            console.error('Registration error:', error);
            return { user: null, error: error.message };
        }

        // 存储过程返回数组，取第一个结果
        const result = Array.isArray(data) ? data[0] : data;

        if (result?.error_message) {
            return { user: null, error: result.error_message };
        }

        if (result?.id) {
            const user: AuthUser = {
                id: result.id,
                phone: result.phone,
                nickname: result.nickname || '用户',
                avatarUrl: result.avatar_url || undefined,
            };
            storeUser(user);
            return { user, error: null };
        }

        return { user: null, error: '注册失败，请重试' };
    } catch (e) {
        console.error('Registration exception:', e);
        return { user: null, error: '注册失败，请检查网络连接' };
    }
}

// 用户登录
export async function signIn(
    phone: string,
    password: string
): Promise<{ user: AuthUser | null; error: string | null }> {
    try {
        // 调用登录存储过程
        const { data, error } = await supabase.rpc('login_user', {
            p_phone: phone,
            p_password: password,
        });

        if (error) {
            console.error('Login error:', error);
            return { user: null, error: error.message };
        }

        // 存储过程返回数组，取第一个结果
        const result = Array.isArray(data) ? data[0] : data;

        if (result?.error_message) {
            return { user: null, error: result.error_message };
        }

        if (result?.id) {
            const user: AuthUser = {
                id: result.id,
                phone: result.phone,
                nickname: result.nickname || '用户',
                avatarUrl: result.avatar_url || undefined,
            };
            storeUser(user);
            return { user, error: null };
        }

        return { user: null, error: '登录失败，请重试' };
    } catch (e) {
        console.error('Login exception:', e);
        return { user: null, error: '登录失败，请检查网络连接' };
    }
}

// 用户登出
export async function signOut(): Promise<{ error: string | null }> {
    storeUser(null);
    return { error: null };
}

// 获取当前用户
export async function getCurrentUser(): Promise<AuthUser | null> {
    return getStoredUser();
}

// 监听认证状态变化（简化版，使用 storage 事件）
export function onAuthStateChange(
    callback: (user: AuthUser | null) => void
): { data: { subscription: { unsubscribe: () => void } } } {
    // 初始化时调用一次
    const currentUser = getStoredUser();
    setTimeout(() => callback(currentUser), 0);

    // 监听 storage 事件（跨标签页同步）
    const handleStorage = (e: StorageEvent) => {
        if (e.key === AUTH_STORAGE_KEY) {
            callback(getStoredUser());
        }
    };

    window.addEventListener('storage', handleStorage);

    return {
        data: {
            subscription: {
                unsubscribe: () => {
                    window.removeEventListener('storage', handleStorage);
                },
            },
        },
    };
}

// 检查手机号是否可用
export async function checkPhoneAvailable(
    phone: string,
    excludeUserId?: string
): Promise<{ available: boolean; error: string | null }> {
    try {
        let query = supabase
            .from('profiles')
            .select('id')
            .eq('phone', phone);

        if (excludeUserId) {
            query = query.neq('id', excludeUserId);
        }

        const { data, error } = await query;

        if (error) {
            return { available: false, error: error.message };
        }

        return { available: !data || data.length === 0, error: null };
    } catch (e) {
        console.error('Check phone error:', e);
        return { available: false, error: '检查失败，请重试' };
    }
}

// 更新用户资料
export async function updateProfile(
    userId: string,
    data: { nickname?: string; phone?: string; avatar_url?: string }
): Promise<{ error: string | null }> {
    // 如果要更新手机号，先检查是否被其他人使用
    if (data.phone) {
        const { available, error: checkError } = await checkPhoneAvailable(data.phone, userId);
        if (checkError) {
            return { error: checkError };
        }
        if (!available) {
            return { error: '该手机号已被其他用户使用' };
        }
    }

    const { error } = await supabase
        .from('profiles')
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq('id', userId);

    if (error) {
        return { error: error.message };
    }

    // 更新本地存储
    const currentUser = getStoredUser();
    if (currentUser && currentUser.id === userId) {
        storeUser({
            ...currentUser,
            nickname: data.nickname || currentUser.nickname,
            phone: data.phone || currentUser.phone,
            avatarUrl: data.avatar_url || currentUser.avatarUrl,
        });
    }

    return { error: null };
}

// 手机号格式验证
export function validatePhone(phone: string): { valid: boolean; error: string | null } {
    if (!phone) {
        return { valid: false, error: '请输入手机号' };
    }
    // 中国手机号格式：1开头，第二位3-9，共11位
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
        return { valid: false, error: '请输入正确的手机号格式' };
    }
    return { valid: true, error: null };
}

// 修改密码
export async function updatePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
): Promise<{ success: boolean; error: string | null }> {
    try {
        const { data, error } = await supabase.rpc('update_user_password', {
            p_user_id: userId,
            p_current_password: currentPassword,
            p_new_password: newPassword,
        });

        if (error) {
            console.error('Update password RPC error:', error);
            return { success: false, error: '修改失败，请稍后重试' };
        }

        // 存储过程返回数组
        const result = Array.isArray(data) ? data[0] : data;

        if (result && !result.success) {
            return { success: false, error: result.error_message };
        }

        return { success: true, error: null };
    } catch (e) {
        console.error('Update password error:', e);
        return { success: false, error: '网络错误，请稍后重试' };
    }
}

