
export enum OrderStatus {
  PENDING = '待接单',
  SHIPPING = '配送中',
  COMPLETED = '已完成',
  CANCELED = '已取消'
}

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  description: string;
  isSoldOut: boolean;
  unit: string;
  salesCount: number;  // 真实销量
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Address {
  id: string;
  name: string;
  phone: string;
  detail: string;
  isDefault: boolean;
}

export interface Order {
  id: string;
  items: CartItem[];
  totalAmount: number;
  address: Address;
  status: OrderStatus;
  createTime: string;
  remark?: string;
}

export interface ShopInfo {
  name: string;
  hours: string;
  deliveryRange: string;
  phone: string;
  announcements: string[];
}
