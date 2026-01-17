import { supabase, DbProduct } from '../lib/supabase';
import { Product } from '../types';

// 转换数据库格式到前端格式
function toProduct(dbProduct: DbProduct): Product {
    return {
        id: dbProduct.id,
        name: dbProduct.name,
        price: Number(dbProduct.price),
        image: dbProduct.image || 'https://picsum.photos/400/300',
        category: dbProduct.category,
        description: dbProduct.description || '',
        isSoldOut: dbProduct.is_sold_out,
        unit: dbProduct.unit,
        salesCount: dbProduct.sales_count || 0,
    };
}

// 获取所有商品
export async function getProducts(): Promise<{
    products: Product[];
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('sales_count', { ascending: false });

    if (error) {
        return { products: [], error: error.message };
    }

    return {
        products: (data || []).map(toProduct),
        error: null,
    };
}

// 获取单个商品
export async function getProductById(id: string): Promise<{
    product: Product | null;
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        return { product: null, error: error.message };
    }

    return {
        product: data ? toProduct(data) : null,
        error: null,
    };
}

// 按分类获取商品
export async function getProductsByCategory(category: string): Promise<{
    products: Product[];
    error: string | null;
}> {
    let query = supabase.from('products').select('*');

    if (category === '特色推荐') {
        // 特色推荐：价格 > 10 的商品
        query = query.gt('price', 10);
    } else {
        query = query.eq('category', category);
    }

    const { data, error } = await query.order('sales_count', { ascending: false });

    if (error) {
        return { products: [], error: error.message };
    }

    return {
        products: (data || []).map(toProduct),
        error: null,
    };
}

// 获取所有分类
export async function getCategories(): Promise<{
    categories: string[];
    error: string | null;
}> {
    const { data, error } = await supabase
        .from('products')
        .select('category')
        .order('category');

    if (error) {
        return { categories: [], error: error.message };
    }

    // 去重并添加特色推荐
    const uniqueCategories = ['特色推荐', ...new Set(data?.map((d) => d.category) || [])];
    return { categories: uniqueCategories, error: null };
}
