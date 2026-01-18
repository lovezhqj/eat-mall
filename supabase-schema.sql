-- ============================================
-- Eat-Mall Supabase Database Schema
-- ============================================
-- 请在 Supabase Dashboard > SQL Editor 中执行此脚本
-- ============================================

-- 启用 UUID 扩展 和 加密扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- 1. 用户表 (独立的用户表，不依赖 auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  phone TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,  -- 使用 crypt() 加密存储
  nickname TEXT DEFAULT '用户',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for profiles (允许匿名访问用于注册登录)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 允许匿名用户注册（插入）
CREATE POLICY "Anyone can register" ON public.profiles
  FOR INSERT WITH CHECK (true);

-- 允许匿名用户登录查询（通过手机号查找）
CREATE POLICY "Anyone can check phone for login" ON public.profiles
  FOR SELECT USING (true);

-- 允许用户更新自己的资料（通过应用层控制）
CREATE POLICY "Users can update profiles" ON public.profiles
  FOR UPDATE USING (true);

-- ============================================
-- 2. 商品表
-- ============================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  image TEXT,
  category TEXT NOT NULL,
  description TEXT,
  is_sold_out BOOLEAN DEFAULT FALSE,
  unit TEXT DEFAULT '份',
  sales_count INTEGER DEFAULT 0,  -- 真实销量
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for products (公开可读)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Products are viewable by everyone" ON public.products
  FOR SELECT USING (true);

-- ============================================
-- 3. 地址表
-- ============================================
CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  detail TEXT NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for addresses
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Addresses are accessible" ON public.addresses
  FOR ALL USING (true);

-- ============================================
-- 4. 订单表
-- ============================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  address_snapshot JSONB NOT NULL, -- 地址快照，防止地址删除后丢失信息
  total_amount DECIMAL(10, 2) NOT NULL,
  status TEXT DEFAULT '待接单' CHECK (status IN ('待接单', '配送中', '已完成', '已取消')),
  remark TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Orders are accessible" ON public.orders
  FOR ALL USING (true);

-- ============================================
-- 5. 订单商品表
-- ============================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_snapshot JSONB NOT NULL, -- 商品快照
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for order_items
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Order items are accessible" ON public.order_items
  FOR ALL USING (true);

-- ============================================
-- 6. 购物车表
-- ============================================
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- RLS for cart_items
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cart items are accessible" ON public.cart_items
  FOR ALL USING (true);

-- ============================================
-- 7. 插入初始商品数据
-- ============================================
INSERT INTO public.products (name, price, image, category, description, is_sold_out, unit) VALUES
  ('招牌炸香肠', 3.50, 'https://picsum.photos/400/300?random=1', '炸串', '外酥里嫩，秘制酱料。可选辣/不辣。', false, '串'),
  ('香辣烤翅', 12.00, 'https://picsum.photos/400/300?random=2', '烧烤', '鲜嫩多汁，炭火直烤。', false, '对'),
  ('特色卤牛肉', 38.00, 'https://picsum.photos/400/300?random=3', '卤味', '精选腱子肉，十八种香料熬制。', false, '份'),
  ('冰镇手打柠檬茶', 15.00, 'https://picsum.photos/400/300?random=4', '饮品', '清新爽口，解腻神器。', false, '杯'),
  ('黄金炸馒头', 5.00, 'https://picsum.photos/400/300?random=5', '炸串', '搭配炼乳，甜而不腻。', false, '份'),
  ('炭烤生蚝', 10.00, 'https://picsum.photos/400/300?random=6', '烧烤', '蒜蓉味浓，每天新鲜到货。', true, '只')
ON CONFLICT DO NOTHING;

-- ============================================
-- 8. 密码加密函数
-- ============================================

-- 创建密码加密函数
CREATE OR REPLACE FUNCTION public.hash_password(password TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN crypt(password, gen_salt('bf'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 创建密码验证函数
CREATE OR REPLACE FUNCTION public.verify_password(password TEXT, hashed_password TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN hashed_password = crypt(password, hashed_password);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 9. 用户注册存储过程
-- ============================================
CREATE OR REPLACE FUNCTION public.register_user(
  p_phone TEXT,
  p_password TEXT,
  p_nickname TEXT DEFAULT '用户'
)
RETURNS TABLE(
  id UUID,
  phone TEXT,
  nickname TEXT,
  error_message TEXT
) AS $$
DECLARE
  v_user_id UUID;
  v_existing UUID;
BEGIN
  -- 检查手机号是否已存在
  SELECT profiles.id INTO v_existing FROM public.profiles WHERE profiles.phone = p_phone;
  
  IF v_existing IS NOT NULL THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, '该手机号已被注册'::TEXT;
    RETURN;
  END IF;
  
  -- 插入新用户
  INSERT INTO public.profiles (phone, password, nickname)
  VALUES (p_phone, public.hash_password(p_password), p_nickname)
  RETURNING profiles.id INTO v_user_id;
  
  RETURN QUERY SELECT v_user_id, p_phone, p_nickname, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 10. 用户登录存储过程
-- ============================================
CREATE OR REPLACE FUNCTION public.login_user(
  p_phone TEXT,
  p_password TEXT
)
RETURNS TABLE(
  id UUID,
  phone TEXT,
  nickname TEXT,
  error_message TEXT
) AS $$
DECLARE
  v_user RECORD;
BEGIN


  -- 查找用户
  SELECT profiles.id, profiles.phone, profiles.password, profiles.nickname 
  INTO v_user 
  FROM public.profiles 
  WHERE profiles.phone = p_phone;
  
  IF v_user IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, '用户不存在'::TEXT;
    RETURN;
  END IF;
  
  -- 验证密码
  IF NOT public.verify_password(p_password, v_user.password) THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, '密码错误'::TEXT;
    RETURN;
  END IF;
  
  RETURN QUERY SELECT v_user.id, v_user.phone, v_user.nickname, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 11. 更新商品销量的函数
-- ============================================
CREATE OR REPLACE FUNCTION public.increment_sales_count(
  product_id UUID,
  quantity INTEGER
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.products
  SET sales_count = sales_count + quantity,
      updated_at = NOW()
  WHERE id = product_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 12. 管理员表
-- ============================================
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,  -- 使用 crypt() 加密存储
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for admins
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins are accessible" ON public.admins
  FOR ALL USING (true);

-- 插入默认管理员 (admin / admin8888)
INSERT INTO public.admins (username, password) 
VALUES ('admin', public.hash_password('admin8888'))
ON CONFLICT (username) DO NOTHING;

-- ============================================
-- 13. 管理员登录存储过程
-- ============================================
CREATE OR REPLACE FUNCTION public.login_admin(
  p_username TEXT,
  p_password TEXT
)
RETURNS TABLE(
  id UUID,
  username TEXT,
  error_message TEXT
) AS $$
DECLARE
  v_admin RECORD;
BEGIN
  -- 查找管理员
  SELECT admins.id, admins.username, admins.password 
  INTO v_admin 
  FROM public.admins 
  WHERE admins.username = p_username;
  
  IF v_admin IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, '用户名不存在'::TEXT;
    RETURN;
  END IF;
  
  -- 验证密码
  IF NOT public.verify_password(p_password, v_admin.password) THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, '密码错误'::TEXT;
    RETURN;
  END IF;
  
  RETURN QUERY SELECT v_admin.id, v_admin.username, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 14. 管理员修改密码存储过程
-- ============================================
CREATE OR REPLACE FUNCTION public.update_admin_password(
  p_admin_id UUID,
  p_current_password TEXT,
  p_new_password TEXT,
  p_new_username TEXT DEFAULT NULL
)
RETURNS TABLE(
  success BOOLEAN,
  error_message TEXT
) AS $$
DECLARE
  v_admin RECORD;
BEGIN
  -- 查找管理员
  SELECT admins.id, admins.password 
  INTO v_admin 
  FROM public.admins 
  WHERE admins.id = p_admin_id;
  
  IF v_admin IS NULL THEN
    RETURN QUERY SELECT FALSE, '管理员不存在'::TEXT;
    RETURN;
  END IF;
  
  -- 验证当前密码
  IF NOT public.verify_password(p_current_password, v_admin.password) THEN
    RETURN QUERY SELECT FALSE, '当前密码错误'::TEXT;
    RETURN;
  END IF;
  
  -- 如果提供了新用户名，检查是否已存在
  IF p_new_username IS NOT NULL AND p_new_username != '' THEN
    IF EXISTS (SELECT 1 FROM public.admins WHERE admins.username = p_new_username AND admins.id != p_admin_id) THEN
      RETURN QUERY SELECT FALSE, '用户名已存在'::TEXT;
      RETURN;
    END IF;
    
    -- 更新用户名和密码
    UPDATE public.admins 
    SET username = p_new_username,
        password = public.hash_password(p_new_password),
        updated_at = NOW()
    WHERE id = p_admin_id;
  ELSE
    -- 只更新密码
    UPDATE public.admins 
    SET password = public.hash_password(p_new_password),
        updated_at = NOW()
    WHERE id = p_admin_id;
  END IF;
  
  RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 15. 用户密码修改存储过程
-- ============================================
CREATE OR REPLACE FUNCTION public.update_user_password(
  p_user_id UUID,
  p_current_password TEXT,
  p_new_password TEXT
)
RETURNS TABLE(
  success BOOLEAN,
  error_message TEXT
) AS $$
DECLARE
  v_user RECORD;
BEGIN
  -- 查找用户
  SELECT profiles.id, profiles.password 
  INTO v_user 
  FROM public.profiles 
  WHERE profiles.id = p_user_id;
  
  IF v_user IS NULL THEN
    RETURN QUERY SELECT FALSE, '用户不存在'::TEXT;
    RETURN;
  END IF;
  
  -- 验证当前密码
  IF NOT public.verify_password(p_current_password, v_user.password) THEN
    RETURN QUERY SELECT FALSE, '当前密码错误'::TEXT;
    RETURN;
  END IF;
  
  -- 更新密码
  UPDATE public.profiles 
  SET password = public.hash_password(p_new_password),
      updated_at = NOW()
  WHERE id = p_user_id;
  
  RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 16. Storage Bucket RLS Policies (avatars)
-- ============================================
-- 请在 Supabase Dashboard > SQL Editor 中执行以下脚本
-- 为 avatars bucket 创建 RLS 策略

-- 允许任何人上传文件到 avatars bucket
CREATE POLICY "Allow public uploads to avatars"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars');

-- 允许任何人更新 avatars bucket 中的文件
CREATE POLICY "Allow public updates to avatars"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars');

-- 允许任何人读取 avatars bucket 中的文件
CREATE POLICY "Allow public reads from avatars"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

-- 允许任何人删除 avatars bucket 中的文件
CREATE POLICY "Allow public deletes from avatars"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars');

-- ============================================
-- 17. Storage Bucket RLS Policies (products)
-- ============================================
-- 为 products bucket 创建 RLS 策略

-- 允许任何人上传文件到 products bucket
CREATE POLICY "Allow public uploads to products"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'products');

-- 允许任何人更新 products bucket 中的文件
CREATE POLICY "Allow public updates to products"
ON storage.objects FOR UPDATE
USING (bucket_id = 'products');

-- 允许任何人读取 products bucket 中的文件
CREATE POLICY "Allow public reads from products"
ON storage.objects FOR SELECT
USING (bucket_id = 'products');

-- 允许任何人删除 products bucket 中的文件
CREATE POLICY "Allow public deletes from products"
ON storage.objects FOR DELETE
USING (bucket_id = 'products');
