import { supabase, DbProduct } from '../lib/supabase';

export interface Product {
    id: string;
    name: string;
    price: number;
    image: string;
    category: string;
    description: string;
    isSoldOut: boolean;
    unit: string;
    salesCount: number;
    createdAt: string;
}

function toProduct(db: DbProduct): Product {
    return {
        id: db.id,
        name: db.name,
        price: Number(db.price),
        image: db.image || 'https://picsum.photos/400/300',
        category: db.category,
        description: db.description || '',
        isSoldOut: db.is_sold_out,
        unit: db.unit,
        salesCount: db.sales_count || 0,
        createdAt: new Date(db.created_at).toLocaleString('zh-CN'),
    };
}

// Get all products
export async function getProducts(): Promise<{ products: Product[]; error: string | null }> {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('category')
        .order('sales_count', { ascending: false });

    if (error) {
        return { products: [], error: error.message };
    }

    return { products: (data || []).map(toProduct), error: null };
}

// Get all categories
export async function getCategories(): Promise<{ categories: string[]; error: string | null }> {
    const { data, error } = await supabase
        .from('products')
        .select('category');

    if (error) {
        return { categories: [], error: error.message };
    }

    const uniqueCategories = [...new Set(data?.map(d => d.category) || [])];
    return { categories: uniqueCategories, error: null };
}

// Create product
export async function createProduct(product: {
    name: string;
    price: number;
    image: string;
    category: string;
    description: string;
    unit: string;
    isSoldOut?: boolean;
}): Promise<{ product: Product | null; error: string | null }> {
    const { data, error } = await supabase
        .from('products')
        .insert({
            name: product.name,
            price: product.price,
            image: product.image,
            category: product.category,
            description: product.description,
            unit: product.unit,
            is_sold_out: product.isSoldOut || false,
        })
        .select()
        .single();

    if (error) {
        return { product: null, error: error.message };
    }

    return { product: data ? toProduct(data) : null, error: null };
}

// Update product
export async function updateProduct(
    id: string,
    updates: Partial<{
        name: string;
        price: number;
        image: string;
        category: string;
        description: string;
        unit: string;
        isSoldOut: boolean;
    }>
): Promise<{ error: string | null }> {
    const dbUpdates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
    };

    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.price !== undefined) dbUpdates.price = updates.price;
    if (updates.image !== undefined) dbUpdates.image = updates.image;
    if (updates.category !== undefined) dbUpdates.category = updates.category;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.unit !== undefined) dbUpdates.unit = updates.unit;
    if (updates.isSoldOut !== undefined) dbUpdates.is_sold_out = updates.isSoldOut;

    const { error } = await supabase
        .from('products')
        .update(dbUpdates)
        .eq('id', id);

    return { error: error?.message || null };
}

// Delete product
export async function deleteProduct(id: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

    return { error: error?.message || null };
}
