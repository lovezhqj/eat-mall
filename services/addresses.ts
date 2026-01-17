import { supabase, DbAddress } from '../lib/supabase';
import { Address } from '../types';

// 转换数据库格式到前端格式
function toAddress(dbAddress: DbAddress): Address {
    return {
        id: dbAddress.id,
        name: dbAddress.name,
        phone: dbAddress.phone,
        detail: dbAddress.detail,
        isDefault: dbAddress.is_default,
    };
}

// 获取用户地址列表
export async function getAddresses(userId: string): Promise<{
    addresses: Address[];
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

    if (error) {
        return { addresses: [], error: error.message };
    }

    return {
        addresses: (data || []).map(toAddress),
        error: null,
    };
}

// 获取单个地址
export async function getAddressById(addressId: string): Promise<{
    address: Address | null;
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('id', addressId)
        .single();

    if (error) {
        return { address: null, error: error.message };
    }

    return {
        address: data ? toAddress(data) : null,
        error: null,
    };
}

// 添加地址
export async function addAddress(
    userId: string,
    address: Omit<Address, 'id'>
): Promise<{ addressId: string | null; error: string | null }> {
    // 如果是默认地址，先取消其他默认
    if (address.isDefault) {
        await supabase
            .from('addresses')
            .update({ is_default: false })
            .eq('user_id', userId);
    }

    const { data, error } = await supabase
        .from('addresses')
        .insert({
            user_id: userId,
            name: address.name,
            phone: address.phone,
            detail: address.detail,
            is_default: address.isDefault,
        })
        .select()
        .single();

    if (error) {
        return { addressId: null, error: error.message };
    }

    return { addressId: data?.id || null, error: null };
}

// 更新地址
export async function updateAddress(
    addressId: string,
    address: Partial<Omit<Address, 'id'>>
): Promise<{ error: string | null }> {
    const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
    };

    if (address.name !== undefined) updateData.name = address.name;
    if (address.phone !== undefined) updateData.phone = address.phone;
    if (address.detail !== undefined) updateData.detail = address.detail;
    if (address.isDefault !== undefined) updateData.is_default = address.isDefault;

    const { error } = await supabase
        .from('addresses')
        .update(updateData)
        .eq('id', addressId);

    return { error: error?.message || null };
}

// 删除地址
export async function deleteAddress(addressId: string): Promise<{
    error: string | null;
}> {
    const { error } = await supabase
        .from('addresses')
        .delete()
        .eq('id', addressId);

    return { error: error?.message || null };
}

// 设为默认地址
export async function setDefaultAddress(
    userId: string,
    addressId: string
): Promise<{ error: string | null }> {
    // 先取消所有默认
    await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', userId);

    // 设置新默认
    const { error } = await supabase
        .from('addresses')
        .update({
            is_default: true,
            updated_at: new Date().toISOString(),
        })
        .eq('id', addressId);

    return { error: error?.message || null };
}

// 获取默认地址
export async function getDefaultAddress(userId: string): Promise<{
    address: Address | null;
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .eq('is_default', true)
        .single();

    if (error && error.code !== 'PGRST116') {
        // PGRST116 = no rows found
        return { address: null, error: error.message };
    }

    return {
        address: data ? toAddress(data) : null,
        error: null,
    };
}
