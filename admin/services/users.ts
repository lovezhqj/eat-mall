import { supabase, DbProfile } from '../lib/supabase';

export interface User {
    id: string;
    phone: string;
    nickname: string;
    avatarUrl: string | null;
    createdAt: string;
}

function toUser(db: DbProfile): User {
    return {
        id: db.id,
        phone: db.phone,
        nickname: db.nickname,
        avatarUrl: db.avatar_url,
        createdAt: new Date(db.created_at).toLocaleString('zh-CN'),
    };
}

// Get all users
export async function getUsers(): Promise<{ users: User[]; error: string | null }> {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        return { users: [], error: error.message };
    }

    return { users: (data || []).map(toUser), error: null };
}

// Delete user
export async function deleteUser(userId: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

    return { error: error?.message || null };
}

// Reset user password to 888888
export async function resetUserPassword(userId: string): Promise<{ error: string | null }> {
    // Call the database function to reset password
    const { error } = await supabase.rpc('reset_user_password', {
        p_user_id: userId,
    });

    if (error) {
        // If function doesn't exist, try direct update with hash
        // This is a fallback - ideally the function should be created
        console.warn('reset_user_password function not found, attempting direct update');
        const { error: updateError } = await supabase
            .from('profiles')
            .update({
                password: await hashPassword('888888'),
                updated_at: new Date().toISOString(),
            })
            .eq('id', userId);

        return { error: updateError?.message || null };
    }

    return { error: null };
}

// Helper to hash password (matches the database function)
async function hashPassword(password: string): Promise<string> {
    // Use the database function to hash
    const { data, error } = await supabase.rpc('hash_password', {
        password: password,
    });

    if (error || !data) {
        throw new Error('Failed to hash password');
    }

    return data;
}
