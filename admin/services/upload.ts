import { supabase } from '../lib/supabase';

const AVATARS_BUCKET = 'avatars';
const PRODUCTS_BUCKET = 'products';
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
 * 通用上传函数
 */
async function uploadToStorage(
    bucketName: string,
    fileName: string,
    file: File
): Promise<{ url: string | null; error: string | null }> {
    // 验证文件
    const validation = validateFile(file);
    if (!validation.valid) {
        return { url: null, error: validation.error };
    }

    try {
        // 上传到 Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from(bucketName)
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: true,
            });

        if (uploadError) {
            console.error('Upload error:', uploadError);
            return { url: null, error: '上传失败，请稍后重试' };
        }

        // 获取公开URL
        const { data: urlData } = supabase.storage
            .from(bucketName)
            .getPublicUrl(fileName);

        return { url: urlData.publicUrl, error: null };
    } catch (e) {
        console.error('Upload exception:', e);
        return { url: null, error: '上传失败，请检查网络连接' };
    }
}

/**
 * 上传头像
 */
export async function uploadAvatar(
    userId: string,
    file: File
): Promise<{ url: string | null; error: string | null }> {
    const ext = getFileExtension(file);
    const fileName = `${userId}_${Date.now()}.${ext}`;
    return uploadToStorage(AVATARS_BUCKET, fileName, file);
}

/**
 * 上传商品图片
 */
export async function uploadProductImage(
    productId: string,
    file: File
): Promise<{ url: string | null; error: string | null }> {
    const ext = getFileExtension(file);
    const fileName = `${productId}_${Date.now()}.${ext}`;
    return uploadToStorage(PRODUCTS_BUCKET, fileName, file);
}

/**
 * 上传新商品图片（使用随机ID）
 */
export async function uploadNewProductImage(
    file: File
): Promise<{ url: string | null; error: string | null }> {
    const ext = getFileExtension(file);
    const randomId = Math.random().toString(36).slice(2, 10);
    const fileName = `new_${randomId}_${Date.now()}.${ext}`;
    return uploadToStorage(PRODUCTS_BUCKET, fileName, file);
}
