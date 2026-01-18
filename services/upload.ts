import { supabase } from '../lib/supabase';

const BUCKET_NAME = 'avatars';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

/**
 * 验证文件格式和大小
 */
function validateFile(file: File): { valid: boolean; error: string | null } {
    if (!ALLOWED_TYPES.includes(file.type)) {
        return { valid: false, error: '仅支持 JPG、PNG、GIF、WEBP 格式' };
    }
    if (file.size > MAX_FILE_SIZE) {
        return { valid: false, error: '图片大小不能超过 5MB' };
    }
    return { valid: true, error: null };
}

/**
 * 获取文件扩展名
 */
function getFileExtension(file: File): string {
    const typeMap: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/gif': 'gif',
        'image/webp': 'webp',
    };
    return typeMap[file.type] || 'jpg';
}

/**
 * 上传头像到 Supabase Storage
 * @param userId 用户ID
 * @param file 要上传的文件
 * @returns 公开访问URL或错误信息
 */
export async function uploadAvatar(
    userId: string,
    file: File
): Promise<{ url: string | null; error: string | null }> {
    // 验证文件
    const validation = validateFile(file);
    if (!validation.valid) {
        return { url: null, error: validation.error };
    }

    try {
        // 生成唯一文件名: userId_timestamp.ext
        const ext = getFileExtension(file);
        const fileName = `${userId}_${Date.now()}.${ext}`;
        const filePath = `${fileName}`;

        // 上传到 Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from(BUCKET_NAME)
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: true, // 覆盖同名文件
            });

        if (uploadError) {
            console.error('Upload error:', uploadError);
            return { url: null, error: '上传失败，请稍后重试' };
        }

        // 获取公开URL
        const { data: urlData } = supabase.storage
            .from(BUCKET_NAME)
            .getPublicUrl(filePath);

        return { url: urlData.publicUrl, error: null };
    } catch (e) {
        console.error('Upload exception:', e);
        return { url: null, error: '上传失败，请检查网络连接' };
    }
}

/**
 * 从URL提取文件路径（用于删除旧头像）
 */
function extractFilePath(url: string): string | null {
    try {
        const urlObj = new URL(url);
        const pathParts = urlObj.pathname.split('/');
        // 路径格式: /storage/v1/object/public/avatars/filename
        const bucketIndex = pathParts.indexOf(BUCKET_NAME);
        if (bucketIndex !== -1 && bucketIndex < pathParts.length - 1) {
            return pathParts.slice(bucketIndex + 1).join('/');
        }
    } catch {
        // URL 解析失败
    }
    return null;
}

/**
 * 删除旧头像
 * @param avatarUrl 要删除的头像URL
 */
export async function deleteAvatar(avatarUrl: string): Promise<void> {
    const filePath = extractFilePath(avatarUrl);
    if (!filePath) return;

    try {
        await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    } catch (e) {
        console.error('Delete avatar error:', e);
        // 删除失败不影响主流程
    }
}
