// ============ EXISTING ENTITIES (formalized) ============

export interface Vendor {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  logoUrl: string;
  category?: string;
  createdAt: number;
}

export interface Branch {
  id: string;
  vendorId: string;
  name: string;
  address: string;
  phone: string;
  isOpen: boolean;
  tableCount?: number;
  createdAt: number;
}

export interface MenuItem {
  id: string;
  branchId: string;
  vendorId: string;
  name: string;
  description: string;
  price: number;
  category: string;
  status: 'active' | 'out_of_stock';
  imageUrl?: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

// ============ NEW ENTITIES ============

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  vendorId: string;
  branchId: string;
  tableNumber?: string;
  items: OrderItem[];
  subtotal: number;
  serviceFee: number;
  total: number;
  status: OrderStatus;
  customerName?: string;
  customerPhone?: string;
  pagaloTransactionId?: string;
  paymentStatus?: 'pending' | 'succeeded' | 'failed';
  createdAt: number;
  updatedAt: number;
  paidAt?: number;
}

export interface Transaction {
  id: string;
  orderId: string;
  vendorId: string;
  branchId: string;
  amount: number;
  serviceFee: number;
  vendorAmount: number;
  pagaloTransactionId?: string;
  currency: 'gtq';
  status: 'succeeded' | 'failed' | 'refunded';
  createdAt: number;
}

export type WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'rejected';

export interface Wallet {
  id: string;
  vendorId: string;
  ownerId: string;
  balance: number;
  totalEarned: number;
  totalWithdrawn: number;
  updatedAt: number;
}

export interface WithdrawalRequest {
  id: string;
  vendorId: string;
  ownerId: string;
  amount: number;
  status: WithdrawalStatus;
  bankInfo?: string;
  requestedAt: number;
  processedAt?: number;
  notes?: string;
}

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}
