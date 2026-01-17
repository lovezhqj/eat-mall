import { useState, useEffect, useCallback } from 'react';
import { Address } from '../types';
import {
    getAddresses,
    addAddress as addAddressService,
    updateAddress as updateAddressService,
    deleteAddress as deleteAddressService,
    setDefaultAddress as setDefaultAddressService
} from '../services/addresses';

export function useAddresses(userId: string | undefined) {
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // 加载地址列表
    const loadAddresses = useCallback(async () => {
        if (!userId) {
            setAddresses([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        const result = await getAddresses(userId);

        if (result.error) {
            setError(result.error);
        } else {
            setAddresses(result.addresses);
        }

        setLoading(false);
    }, [userId]);

    // 添加地址
    const addAddress = useCallback(async (address: Omit<Address, 'id'>) => {
        if (!userId) return null;

        setError(null);

        const result = await addAddressService(userId, address);

        if (result.error) {
            setError(result.error);
            return null;
        }

        await loadAddresses();
        return result.addressId;
    }, [userId, loadAddresses]);

    // 更新地址
    const updateAddress = useCallback(async (
        addressId: string,
        address: Partial<Omit<Address, 'id'>>
    ) => {
        setError(null);

        const result = await updateAddressService(addressId, address);

        if (result.error) {
            setError(result.error);
            return false;
        }

        // 乐观更新
        setAddresses(prev =>
            prev.map(a =>
                a.id === addressId ? { ...a, ...address } : a
            )
        );

        return true;
    }, []);

    // 删除地址
    const deleteAddress = useCallback(async (addressId: string) => {
        const result = await deleteAddressService(addressId);

        if (result.error) {
            setError(result.error);
            return false;
        }

        // 乐观更新
        setAddresses(prev => prev.filter(a => a.id !== addressId));

        return true;
    }, []);

    // 设为默认地址
    const setDefaultAddress = useCallback(async (addressId: string) => {
        if (!userId) return false;

        const result = await setDefaultAddressService(userId, addressId);

        if (result.error) {
            setError(result.error);
            return false;
        }

        // 乐观更新
        setAddresses(prev =>
            prev.map(a => ({
                ...a,
                isDefault: a.id === addressId,
            }))
        );

        return true;
    }, [userId]);

    // 获取默认地址
    const getDefaultAddress = useCallback(() => {
        return addresses.find(a => a.isDefault) || addresses[0] || null;
    }, [addresses]);

    // 初始化加载
    useEffect(() => {
        loadAddresses();
    }, [loadAddresses]);

    return {
        addresses,
        loading,
        error,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        getDefaultAddress,
        refresh: loadAddresses,
    };
}
