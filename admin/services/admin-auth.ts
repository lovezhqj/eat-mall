import { supabase } from '../lib/supabase';

const ADMIN_STORAGE_KEY = 'eat-mall-admin';

export interface AdminUser {
    id: string;
    username: string;
    isAuthenticated: boolean;
}

export function getStoredAdmin(): AdminUser | null {
    try {
        const stored = localStorage.getItem(ADMIN_STORAGE_KEY);
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {
        console.error('Failed to parse stored admin:', e);
    }
    return null;
}

function storeAdmin(admin: AdminUser | null): void {
    if (admin) {
        localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(admin));
    } else {
        localStorage.removeItem(ADMIN_STORAGE_KEY);
    }
}

export async function adminLogin(username: string, password: string): Promise<{ success: boolean; error: string | null }> {
    try {
        const { data, error } = await supabase.rpc('login_admin', {
            p_username: username,
            p_password: password,
        });

        if (error) {
            console.error('Login RPC error:', error);
            return { success: false, error: '登录失败，请稍后重试' };
        }

        if (data && data.length > 0) {
            const result = data[0];
            if (result.error_message) {
                return { success: false, error: result.error_message };
            }
            storeAdmin({
                id: result.id,
                username: result.username,
                isAuthenticated: true,
            });
            return { success: true, error: null };
        }

        return { success: false, error: '登录失败' };
    } catch (e) {
        console.error('Login error:', e);
        return { success: false, error: '网络错误，请稍后重试' };
    }
}

export function adminLogout(): void {
    storeAdmin(null);
}

export function isAdminAuthenticated(): boolean {
    const admin = getStoredAdmin();
    return admin?.isAuthenticated || false;
}

export async function updateAdminPassword(
    currentPassword: string,
    newPassword: string,
    newUsername?: string
): Promise<{ success: boolean; error: string | null }> {
    const admin = getStoredAdmin();
    if (!admin) {
        return { success: false, error: '未登录' };
    }

    try {
        const { data, error } = await supabase.rpc('update_admin_password', {
            p_admin_id: admin.id,
            p_current_password: currentPassword,
            p_new_password: newPassword,
            p_new_username: newUsername || null,
        });

        if (error) {
            console.error('Update password RPC error:', error);
            return { success: false, error: '修改失败，请稍后重试' };
        }

        if (data && data.length > 0) {
            const result = data[0];
            if (!result.success) {
                return { success: false, error: result.error_message };
            }
            // Update stored admin info if username changed
            if (newUsername) {
                storeAdmin({
                    ...admin,
                    username: newUsername,
                });
            }
            return { success: true, error: null };
        }

        return { success: false, error: '修改失败' };
    } catch (e) {
        console.error('Update password error:', e);
        return { success: false, error: '网络错误，请稍后重试' };
    }
}
