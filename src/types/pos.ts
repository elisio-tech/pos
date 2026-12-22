export type CylinderColor = 'laranja' | 'azul' | 'verde';

export type ProductCategory =
  | 'Todos'
  | 'Laranja'
  | 'Azul'
  | 'Verde'
  | 'Recarga'
  | 'Botija Nova'
  | 'Acessórios';

export type SaleMode = 'Recarga (Troca)' | 'Botija Nova';

export type OrderType = 'Balcão' | 'Entrega' | 'Retirada';

export type OrderStatus = 'Pendente' | 'Em Rota' | 'Entregue' | 'Pago';

export type NavSection =
  | 'dashboard'
  | 'orders'
  | 'inventory'
  | 'deliveries'
  | 'reconciliation'
  | 'reports'
  | 'expenses'
  | 'suppliers'
  | 'menu-management'
  | 'shift-log'
  | 'customers'
  | 'settings'
  | 'help';

export interface AddOnOption {
  id: string;
  name: string;
  price: number;
}

export interface ProductItem {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'Todos'>;
  cylinderColor?: CylinderColor;
  saleMode?: SaleMode;
  costPrice: number;
  price: number;
  unit: string;
  image: string;
  description: string;
  available: boolean;
  highlight?: string;
  addOns: AddOnOption[];
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  image: string;
  cylinderColor?: CylinderColor;
  saleMode?: SaleMode;
  unitCost?: number;
  unitPrice: number;
  quantity: number;
  addOns: AddOnOption[];
  note: string;
}

export interface PromoCode {
  code: string;
  label: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone?: string;
  orderType: OrderType;
  counterLabel?: string;
  pickupTime?: string;
  deliveryAddress?: string;
  deliveryFee: number;
  items: CartItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  grandTotal: number;
  status: OrderStatus;
  paymentMethod: 'Multicaixa' | 'Dinheiro' | 'Transferência';
}

export interface CylinderStock {
  color: CylinderColor;
  label: string;
  image: string;
  weightKg: number;
  refillCost: number;
  refillPrice: number;
  newCost: number;
  newPrice: number;
  full: number;
  empty: number;
  minFull: number;
  capacity: number;
  supplier: string;
  lastUpdated: string;
}

export interface StockMovement {
  id: string;
  timestamp: string;
  color: CylinderColor;
  type: 'Venda (Troca)' | 'Venda (Nova)' | 'Reposição' | 'Recarga Vazias' | 'Ajuste';
  fullDelta: number;
  emptyDelta: number;
  note: string;
  operator: string;
}

export interface CashLogEntry {
  id: string;
  timestamp: string;
  type: 'Abertura' | 'Venda' | 'Entrada' | 'Sangria';
  description: string;
  amount: number;
  operator: string;
}

export interface StoreSettings {
  storeName: string;
  deliveryFee: number;
  currencySymbol: string;
  managerName: string;
  managerEmail: string;
  compactOrderPanel: boolean;
}

export type PaymentMethod = 'Multicaixa' | 'Dinheiro' | 'Transferência';

export interface ReconciliationRecord {
  id: string;
  dateLabel: string;
  createdAt: string;
  expectedTotal: number;
  countedTotal: number;
  difference: number;
  expectedByPayment: Record<PaymentMethod, number>;
  countedByPayment: Record<PaymentMethod, number>;
  expectedCylinders: number;
  countedCylinders?: number;
  ordersCount: number;
  status: 'Certo' | 'Sobra' | 'Falta';
  note: string;
  operator: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  colors: CylinderColor[];
  suppliesAccessories: boolean;
  leadTime: string;
  unitCostNote: string;
  active: boolean;
  lastDelivery?: string;
  notes?: string;
}

export type ExpenseCategory =
  | 'Combustível'
  | 'Compra de Gás'
  | 'Salários'
  | 'Renda'
  | 'Transporte'
  | 'Manutenção'
  | 'Outros';

export interface ExpenseRecord {
  id: string;
  dateLabel: string;
  createdAt: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  operator: string;
}

