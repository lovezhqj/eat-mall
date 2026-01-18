import { useState, useEffect, useCallback } from 'react';
import { Product } from '../types';
import { getProducts, getProductById, getProductsByCategory, getCategories } from '../services/products';

export function useProducts() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // 加载所有商品
    const loadProducts = useCallback(async () => {
        setLoading(true);
        setError(null);

        const result = await getProducts();

        if (result.error) {
            setError(result.error);
        } else {
            setProducts(result.products);
        }

        setLoading(false);
    }, []);

    // 按分类加载商品
    const loadByCategory = useCallback(async (category: string) => {
        setLoading(true);
        setError(null);

        const result = await getProductsByCategory(category);

        if (result.error) {
            setError(result.error);
        } else {
            setProducts(result.products);
        }

        setLoading(false);
    }, []);

    // 初始化加载
    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    return {
        products,
        loading,
        error,
        refresh: loadProducts,
        loadByCategory,
    };
}

export function useCategories() {
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadCategories = async () => {
            const result = await getCategories();
            if (!result.error) {
                setCategories(result.categories);
            }
            setLoading(false);
        };
        loadCategories();
    }, []);

    return { categories, loading };
}

export function useProduct(productId: string | undefined) {
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!productId) {
            setProduct(null);
            setLoading(false);
            return;
        }

        const loadProduct = async () => {
            setLoading(true);
            setError(null);

            const result = await getProductById(productId);

            if (result.error) {
                setError(result.error);
            } else {
                setProduct(result.product);
            }

            setLoading(false);
        };

        loadProduct();
    }, [productId]);

    return { product, loading, error };
}
