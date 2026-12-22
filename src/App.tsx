import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Menu,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import type {
  AddOnOption,
  CartItem,
  CashLogEntry,
  CylinderColor,
  CylinderStock,
  ExpenseCategory,
  ExpenseRecord,
  NavSection,
  OrderRecord,
  OrderStatus,
  OrderType,
  PaymentMethod,
  ProductCategory,
  ProductItem,
  PromoCode,
  ReconciliationRecord,
  StockMovement,
  StoreSettings,
  SupplierRecord,
} from './types/pos';
import {
  CYLINDER_META,
  DEFAULT_SETTINGS,
  INITIAL_CART_ITEMS,
  INITIAL_CASH_LOG,
  INITIAL_CYLINDER_STOCK,
  INITIAL_EXPENSES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_CODES,
  INITIAL_RECONCILIATIONS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SUPPLIERS,
} from './data/seedData';
import { calculateOrderTotals, formatMoney } from './utils/format';
import { Sidebar, SweetcoLogoMark } from './components/Sidebar';
import { MenuView } from './components/MenuView';
import { OrderSummary } from './components/OrderSummary';
import { DishModal } from './components/DishModal';
import { ReceiptModal } from './components/ReceiptModal';
import { ActiveTicketsView } from './components/ActiveTicketsView';
import { StockControlView } from './components/StockControlView';
import { ReconciliationView } from './components/ReconciliationView';
import { SuppliersView } from './components/SuppliersView';
import { ExpensesProfitView } from './components/ExpensesProfitView';
import { LoginView } from './components/LoginView';
import {
  DeliveryOrderModal,
  type CreateDeliveryOrderPayload,
} from './components/DeliveryOrderModal';
import {
  CustomersView,
  DashboardView,
  HelpCenterView,
  MenuManagementView,
  SalesReportsView,
  SettingsView,
  ShiftCashLogView,
} from './components/SecondaryViews';

interface ToastPayload {
  message: string;
  variant?: 'success' | 'info' | 'warning';
  actionLabel?: string;
  onAction?: () => void;
}

const STORAGE_KEY = 'sweetgas_pos_kz_v3';
const AUTH_KEY = 'sweetgas_auth_v1';

interface PersistedState {
  products: ProductItem[];
  cylinderStock: CylinderStock[];
  movements: StockMovement[];
  orders: OrderRecord[];
  cashLog: CashLogEntry[];
  expenses: ExpenseRecord[];
  reconciliations: ReconciliationRecord[];
  suppliers: SupplierRecord[];
  cartItems: CartItem[];
  settings: StoreSettings;
  darkMode: boolean;
  nextOrderSeq: number;
}

function loadState(): PersistedState {
  const defaults: PersistedState = {
    products: INITIAL_PRODUCTS,
    cylinderStock: INITIAL_CYLINDER_STOCK,
    movements: INITIAL_STOCK_MOVEMENTS,
    orders: INITIAL_ORDERS,
    cashLog: INITIAL_CASH_LOG,
    expenses: INITIAL_EXPENSES,
    reconciliations: INITIAL_RECONCILIATIONS,
    suppliers: INITIAL_SUPPLIERS,
    cartItems: INITIAL_CART_ITEMS,
    settings: DEFAULT_SETTINGS,
    darkMode: false,
    nextOrderSeq: 2042,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : defaults.products,
      cylinderStock:
        Array.isArray(parsed.cylinderStock) && parsed.cylinderStock.length > 0
          ? parsed.cylinderStock
          : defaults.cylinderStock,
      movements: Array.isArray(parsed.movements) ? parsed.movements : defaults.movements,
      orders: Array.isArray(parsed.orders) ? parsed.orders : defaults.orders,
      cashLog: Array.isArray(parsed.cashLog) ? parsed.cashLog : defaults.cashLog,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : defaults.expenses,
      reconciliations: Array.isArray(parsed.reconciliations)
        ? parsed.reconciliations
        : defaults.reconciliations,
      suppliers:
        Array.isArray(parsed.suppliers) && parsed.suppliers.length > 0
          ? parsed.suppliers
          : defaults.suppliers,
      cartItems: Array.isArray(parsed.cartItems) ? parsed.cartItems : defaults.cartItems,
      settings: parsed.settings ? { ...DEFAULT_SETTINGS, ...parsed.settings } : defaults.settings,
      darkMode: Boolean(parsed.darkMode),
      nextOrderSeq: typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : defaults.nextOrderSeq,
    };
  } catch {
    return defaults;
  }
}

function nowClock(): string {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function App() {
  const initial = useMemo(() => loadState(), []);

  const [products, setProducts] = useState<ProductItem[]>(initial.products);
  const [cylinderStock, setCylinderStock] = useState<CylinderStock[]>(initial.cylinderStock);
  const [movements, setMovements] = useState<StockMovement[]>(initial.movements);
  const [orders, setOrders] = useState<OrderRecord[]>(initial.orders);
  const [cashLog, setCashLog] = useState<CashLogEntry[]>(initial.cashLog);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(initial.expenses);
  const [reconciliations, setReconciliations] = useState<ReconciliationRecord[]>(
    initial.reconciliations
  );
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(initial.suppliers);
  const [cartItems, setCartItems] = useState<CartItem[]>(initial.cartItems);
  const [settings, setSettings] = useState<StoreSettings>(initial.settings);
  const [darkMode, setDarkMode] = useState<boolean>(initial.darkMode);
  const [nextOrderSeq, setNextOrderSeq] = useState<number>(initial.nextOrderSeq);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem(AUTH_KEY) === '1' ||
        sessionStorage.getItem(AUTH_KEY) === '1'
      );
    } catch {
      return false;
    }
  });

  const [activeSection, setActiveSection] = useState<NavSection>('orders');
  const [ordersTab, setOrdersTab] = useState<'catalog' | 'tickets'>('catalog');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Todos');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('Balcão');
  const [counterLabel, setCounterLabel] = useState('Balcão 01');
  const [pickupTime, setPickupTime] = useState('Agora (15 min)');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Multicaixa' | 'Dinheiro' | 'Transferência'>('Multicaixa');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);

  const [customizingProduct, setCustomizingProduct] = useState<ProductItem | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  const showToast = useCallback((next: ToastPayload) => {
    const Icon =
      next.variant === 'warning'
        ? AlertCircle
        : next.variant === 'info'
          ? Info
          : CheckCircle2;

    const iconColor =
      next.variant === 'warning'
        ? 'text-amber-500'
        : next.variant === 'info'
          ? 'text-sky-500'
          : 'text-emerald-500';

    if (next.actionLabel && next.onAction) {
      toast.custom(
        (t) => (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center gap-3 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-white dark:text-[#18181B] px-4 py-3 shadow-xl border border-white/10 dark:border-black/10 max-w-md w-full transition-all duration-200 ${
              t.visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
            <p className="text-[13.5px] font-medium flex-1 leading-snug">{next.message}</p>
            <button
              type="button"
              onClick={() => {
                next.onAction?.();
                toast.dismiss(t.id);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB8B47] dark:text-[#EA5512] hover:underline whitespace-nowrap shrink-0 px-2 py-1 rounded-md hover:bg-white/10 dark:hover:bg-black/5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {next.actionLabel}
            </button>
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              aria-label="Fechar notificação"
              className="text-white/60 dark:text-black/50 hover:text-white dark:hover:text-black p-1 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
        { duration: 4500 }
      );
      return;
    }

    if (next.variant === 'warning') {
      toast(next.message, {
        icon: <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />,
        duration: 4200,
      });
    } else if (next.variant === 'info') {
      toast(next.message, {
        icon: <Info className="w-4 h-4 text-sky-500 shrink-0" />,
        duration: 3800,
      });
    } else {
      toast.success(next.message, { duration: 3600 });
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        products,
        cylinderStock,
        movements,
        orders,
        cashLog,
        expenses,
        reconciliations,
        suppliers,
        cartItems,
        settings,
        darkMode,
        nextOrderSeq,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora erro de cota
    }
  }, [
    products,
    cylinderStock,
    movements,
    orders,
    cashLog,
    expenses,
    reconciliations,
    suppliers,
    cartItems,
    settings,
    darkMode,
    nextOrderSeq,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveSection('orders');
        setOrdersTab('catalog');
        window.setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 40);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const deliveryFeeActive = orderType === 'Entrega' ? settings.deliveryFee : 0;

  const totals = useMemo(
    () => calculateOrderTotals(cartItems, deliveryFeeActive, appliedPromo),
    [cartItems, deliveryFeeActive, appliedPromo]
  );

  useEffect(() => {
    if (appliedPromo && totals.subtotal < appliedPromo.minSubtotal) {
      setAppliedPromo(null);
      showToast({
        variant: 'info',
        message: `Cupom ${appliedPromo.code} removido (mín. ${formatMoney(appliedPromo.minSubtotal, settings.currencySymbol)}).`,
      });
    }
  }, [appliedPromo, totals.subtotal, settings.currencySymbol, showToast]);

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'Pago').length,
    [orders]
  );

  const lowStockCount = useMemo(
    () => cylinderStock.filter((c) => c.full <= c.minFull).length,
    [cylinderStock]
  );

  const recentCustomers = useMemo(() => {
    const unique = new Set<string>();
    for (const o of orders) {
      if (o.customerName?.trim()) unique.add(o.customerName.trim());
    }
    return Array.from(unique);
  }, [orders]);

  const getCartQtyByColor = useCallback(
    (color: CylinderColor, list: CartItem[] = cartItems) =>
      list.reduce((sum, ci) => (ci.cylinderColor === color ? sum + ci.quantity : sum), 0),
    [cartItems]
  );

  /* ---------------- Ações do Carrinho ---------------- */

  const handleQuickAdd = (product: ProductItem, qty: number) => {
    if (product.cylinderColor) {
      const stock = cylinderStock.find((s) => s.color === product.cylinderColor);
      const alreadyInCart = getCartQtyByColor(product.cylinderColor);
      if (stock && alreadyInCart + qty > stock.full) {
        showToast({
          variant: 'warning',
          message: `Stock insuficiente de ${stock.label}: restam ${Math.max(0, stock.full - alreadyInCart)} cheias.`,
        });
        return;
      }
    }

    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (ci) => ci.productId === product.id && ci.addOns.length === 0 && ci.note === ''
      );
      if (existingIndex >= 0) {
        return prev.map((ci, idx) =>
          idx === existingIndex ? { ...ci, quantity: ci.quantity + qty } : ci
        );
      }
      return [
        ...prev,
        {
          cartItemId: `ci-${product.id}-${Date.now()}`,
          productId: product.id,
          name: product.name,
          image: product.image,
          cylinderColor: product.cylinderColor,
          saleMode: product.saleMode,
          unitCost: product.costPrice,
          unitPrice: product.price,
          quantity: qty,
          addOns: [],
          note: '',
        },
      ];
    });
  };

  const handleIncrementProduct = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product?.cylinderColor) {
      const stock = cylinderStock.find((s) => s.color === product.cylinderColor);
      const alreadyInCart = getCartQtyByColor(product.cylinderColor);
      if (stock && alreadyInCart + 1 > stock.full) {
        showToast({
          variant: 'warning',
          message: `Limite de stock atingido para ${stock.label} (${stock.full} cheias).`,
        });
        return;
      }
    }
    setCartItems((prev) => {
      const idx = prev.findIndex((c) => c.productId === productId);
      if (idx === -1) return prev;
      return prev.map((c, i) => (i === idx ? { ...c, quantity: c.quantity + 1 } : c));
    });
  };

  const handleDecrementProduct = (productId: string) => {
    setCartItems((prev) => {
      const idx = [...prev].reverse().findIndex((c) => c.productId === productId);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      const target = prev[realIdx];
      if (target.quantity <= 1) return prev.filter((_, i) => i !== realIdx);
      return prev.map((c, i) => (i === realIdx ? { ...c, quantity: c.quantity - 1 } : c));
    });
  };

  const handleConfirmProductModal = (payload: {
    product: ProductItem;
    editingCartItemId?: string;
    addOns: AddOnOption[];
    note: string;
    quantity: number;
  }) => {
    const { product, editingCartItemId, addOns, note, quantity } = payload;

    if (product.cylinderColor) {
      const stock = cylinderStock.find((s) => s.color === product.cylinderColor);
      const otherInCart = cartItems
        .filter((ci) => ci.cylinderColor === product.cylinderColor && ci.cartItemId !== editingCartItemId)
        .reduce((s, ci) => s + ci.quantity, 0);
      if (stock && otherInCart + quantity > stock.full) {
        showToast({
          variant: 'warning',
          message: `Stock insuficiente de ${stock.label}: máximo disponível é ${Math.max(0, stock.full - otherInCart)}.`,
        });
        return;
      }
    }

    if (editingCartItemId) {
      setCartItems((prev) =>
        prev.map((ci) =>
          ci.cartItemId === editingCartItemId ? { ...ci, addOns, note, quantity } : ci
        )
      );
      showToast({ variant: 'success', message: `${product.name} atualizado.` });
    } else {
      const addOnKey = addOns
        .map((a) => a.id)
        .sort()
        .join(',');
      setCartItems((prev) => {
        const matchIdx = prev.findIndex(
          (ci) =>
            ci.productId === product.id &&
            ci.note === note &&
            ci.addOns
              .map((a) => a.id)
              .sort()
              .join(',') === addOnKey
        );
        if (matchIdx >= 0) {
          return prev.map((ci, idx) =>
            idx === matchIdx ? { ...ci, quantity: ci.quantity + quantity } : ci
          );
        }
        return [
          ...prev,
          {
            cartItemId: `ci-${product.id}-${Date.now()}`,
            productId: product.id,
            name: product.name,
            image: product.image,
            cylinderColor: product.cylinderColor,
            saleMode: product.saleMode,
            unitCost: product.costPrice,
            unitPrice: product.price,
            quantity,
            addOns,
            note,
          },
        ];
      });
      showToast({ variant: 'success', message: `Adicionado: ${quantity}× ${product.name}.` });
    }
    setCustomizingProduct(null);
    setEditingCartItem(null);
  };

  const handleUpdateCartQty = (cartItemId: string, delta: number) => {
    const target = cartItems.find((c) => c.cartItemId === cartItemId);
    if (!target) return;

    if (delta > 0 && target.cylinderColor) {
      const stock = cylinderStock.find((s) => s.color === target.cylinderColor);
      const alreadyInCart = getCartQtyByColor(target.cylinderColor);
      if (stock && alreadyInCart + delta > stock.full) {
        showToast({
          variant: 'warning',
          message: `Sem mais ${stock.label} cheias em stock (${stock.full}).`,
        });
        return;
      }
    }

    setCartItems((prev) => {
      if (target.quantity + delta <= 0) {
        const snapshot = [...prev];
        showToast({
          variant: 'info',
          message: `${target.name} removido do pedido.`,
          actionLabel: 'Desfazer',
          onAction: () => setCartItems(snapshot),
        });
        return prev.filter((c) => c.cartItemId !== cartItemId);
      }
      return prev.map((c) =>
        c.cartItemId === cartItemId ? { ...c, quantity: c.quantity + delta } : c
      );
    });
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    const snapshot = [...cartItems];
    const target = cartItems.find((c) => c.cartItemId === cartItemId);
    setCartItems((prev) => prev.filter((c) => c.cartItemId !== cartItemId));
    if (target) {
      showToast({
        variant: 'info',
        message: `${target.name} removido.`,
        actionLabel: 'Desfazer',
        onAction: () => setCartItems(snapshot),
      });
    }
  };

  const handleClearCart = () => {
    if (cartItems.length === 0) return;
    const snapshot = [...cartItems];
    const promoSnapshot = appliedPromo;
    setCartItems([]);
    setAppliedPromo(null);
    showToast({
      variant: 'info',
      message: 'Pedido limpo.',
      actionLabel: 'Desfazer',
      onAction: () => {
        setCartItems(snapshot);
        setAppliedPromo(promoSnapshot);
      },
    });
  };

  const handleApplyPromo = (rawCode: string): { ok: boolean; error?: string } => {
    const found = INITIAL_PROMO_CODES.find(
      (p) => p.code.toUpperCase() === rawCode.trim().toUpperCase()
    );
    if (!found) {
      return { ok: false, error: 'Cupom inválido. Teste GAS10, REVENDEDOR ou PRIMEIRA5.' };
    }
    if (totals.subtotal < found.minSubtotal) {
      return {
        ok: false,
        error: `${found.code} exige subtotal mínimo de ${formatMoney(found.minSubtotal, settings.currencySymbol)}.`,
      };
    }
    setAppliedPromo(found);
    showToast({ variant: 'success', message: `Cupom ${found.code} aplicado (${found.label}).` });
    return { ok: true };
  };

  /* ---------------- Concluir Pedido + Baixa Real no Stock ---------------- */

  const handlePlaceOrder = (): { ok: boolean; error?: string } => {
    if (cartItems.length === 0) {
      return { ok: false, error: 'Adicione pelo menos uma botija ou acessório.' };
    }
    if (orderType === 'Entrega' && !deliveryAddress.trim()) {
      return { ok: false, error: 'Informe o endereço de entrega para continuar.' };
    }

    // Validar stock de cada cor antes de concluir
    for (const cyl of cylinderStock) {
      const requested = getCartQtyByColor(cyl.color);
      if (requested > cyl.full) {
        return {
          ok: false,
          error: `Stock insuficiente de ${cyl.label}: solicitou ${requested}, mas restam ${cyl.full} cheias.`,
        };
      }
    }

    const orderNumber = `GS-${nextOrderSeq}`;
    const clock = nowClock();

    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim() || 'Cliente avulso',
      customerPhone: customerPhone.trim() || undefined,
      orderType,
      counterLabel: orderType === 'Balcão' ? counterLabel : undefined,
      pickupTime: orderType === 'Retirada' ? pickupTime : undefined,
      deliveryAddress: orderType === 'Entrega' ? deliveryAddress.trim() : undefined,
      deliveryFee: deliveryFeeActive,
      items: cartItems,
      subtotal: totals.subtotal,
      discount: totals.discount,
      promoCode: appliedPromo?.code,
      grandTotal: totals.grandTotal,
      status: orderType === 'Entrega' ? 'Pendente' : 'Pago',
      paymentMethod,
    };

    // Atualizar stock real de cheias e vazias (quando for troca/recarga)
    const newMovements: StockMovement[] = [];
    const deltaByColor: Record<CylinderColor, { full: number; empty: number }> = {
      laranja: { full: 0, empty: 0 },
      azul: { full: 0, empty: 0 },
      verde: { full: 0, empty: 0 },
    };

    for (const item of cartItems) {
      if (!item.cylinderColor) continue;
      const isSwap = item.saleMode === 'Recarga (Troca)';
      deltaByColor[item.cylinderColor].full -= item.quantity;
      if (isSwap) {
        deltaByColor[item.cylinderColor].empty += item.quantity;
      }

      newMovements.push({
        id: `mv-${Date.now()}-${item.cartItemId}`,
        timestamp: clock,
        color: item.cylinderColor,
        type: isSwap ? 'Venda (Troca)' : 'Venda (Nova)',
        fullDelta: -item.quantity,
        emptyDelta: isSwap ? item.quantity : 0,
        note: `Pedido #${orderNumber} — ${newOrder.customerName}`,
        operator: settings.managerName,
      });
    }

    setCylinderStock((prev) =>
      prev.map((c) => {
        const d = deltaByColor[c.color];
        if (d.full === 0 && d.empty === 0) return c;
        return {
          ...c,
          full: Math.max(0, c.full + d.full),
          empty: Math.max(0, c.empty + d.empty),
          lastUpdated: `Hoje, ${clock}`,
        };
      })
    );

    if (newMovements.length > 0) {
      setMovements((prev) => [...newMovements, ...prev]);
    }

    if (paymentMethod === 'Dinheiro') {
      setCashLog((prev) => [
        {
          id: `cl-${Date.now()}`,
          timestamp: clock,
          type: 'Venda',
          description: `Pedido #${orderNumber} (Dinheiro)`,
          amount: newOrder.grandTotal,
          operator: settings.managerName,
        },
        ...prev,
      ]);
    }

    setOrders((prev) => [newOrder, ...prev]);
    setNextOrderSeq((seq) => seq + 1);
    setCartItems([]);
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setAppliedPromo(null);
    setReceiptOrder(newOrder);
    showToast({
      variant: 'success',
      message:
        orderType === 'Retirada'
          ? `Reserva #${orderNumber} feita com sucesso!`
          : orderType === 'Entrega'
            ? `Reserva de entrega #${orderNumber} feita com sucesso!`
            : `Pedido #${orderNumber} concluído com sucesso!`,
    });
    return { ok: true };
  };

  /* ---------------- Controle de Stock Manual ---------------- */

  const handleRestockFull = (color: CylinderColor, qty: number, note: string) => {
    const clock = nowClock();
    setCylinderStock((prev) =>
      prev.map((c) =>
        c.color === color
          ? { ...c, full: c.full + qty, lastUpdated: `Hoje, ${clock}` }
          : c
      )
    );
    setMovements((prev) => [
      {
        id: `mv-${Date.now()}`,
        timestamp: clock,
        color,
        type: 'Reposição',
        fullDelta: qty,
        emptyDelta: 0,
        note,
        operator: settings.managerName,
      },
      ...prev,
    ]);
    showToast({
      variant: 'success',
      message: `+${qty} botijas ${CYLINDER_META[color].name.toLowerCase()} cheias adicionadas ao stock.`,
    });
  };

  const handleRefillEmpties = (color: CylinderColor, requestedQty: number) => {
    const target = cylinderStock.find((c) => c.color === color);
    if (!target || target.empty <= 0) {
      showToast({ variant: 'warning', message: 'Não há botijas vazias para recarregar.' });
      return;
    }
    const qty = Math.min(requestedQty, target.empty);
    const clock = nowClock();
    setCylinderStock((prev) =>
      prev.map((c) =>
        c.color === color
          ? { ...c, full: c.full + qty, empty: c.empty - qty, lastUpdated: `Hoje, ${clock}` }
          : c
      )
    );
    setMovements((prev) => [
      {
        id: `mv-${Date.now()}`,
        timestamp: clock,
        color,
        type: 'Recarga Vazias',
        fullDelta: qty,
        emptyDelta: -qty,
        note: `Recarga de ${qty} vasilhames vazios para cheios`,
        operator: settings.managerName,
      },
      ...prev,
    ]);
    showToast({
      variant: 'success',
      message: `${qty} botijas ${CYLINDER_META[color].name.toLowerCase()} recarregadas (vazias → cheias).`,
    });
  };

  const handleAdjustStock = (
    color: CylinderColor,
    fullDelta: number,
    emptyDelta: number,
    note: string
  ) => {
    const clock = nowClock();
    setCylinderStock((prev) =>
      prev.map((c) =>
        c.color === color
          ? {
              ...c,
              full: Math.max(0, c.full + fullDelta),
              empty: Math.max(0, c.empty + emptyDelta),
              lastUpdated: `Hoje, ${clock}`,
            }
          : c
      )
    );
    setMovements((prev) => [
      {
        id: `mv-${Date.now()}`,
        timestamp: clock,
        color,
        type: 'Ajuste',
        fullDelta,
        emptyDelta,
        note,
        operator: settings.managerName,
      },
      ...prev,
    ]);
    showToast({ variant: 'success', message: 'Ajuste de stock registado.' });
  };

  const handleUpdateProductPrice = (id: string, price: number) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, price } : p)));
    const target = products.find((p) => p.id === id);
    if (target?.cylinderColor) {
      setCylinderStock((prev) =>
        prev.map((c) => {
          if (c.color !== target.cylinderColor) return c;
          return target.saleMode === 'Recarga (Troca)'
            ? { ...c, refillPrice: price }
            : { ...c, newPrice: price };
        })
      );
    }
  };

  const handleUpdateProductCostPrice = (id: string, costPrice: number) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, costPrice } : p)));
    const target = products.find((p) => p.id === id);
    if (target?.cylinderColor) {
      setCylinderStock((prev) =>
        prev.map((c) => {
          if (c.color !== target.cylinderColor) return c;
          return target.saleMode === 'Recarga (Troca)'
            ? { ...c, refillCost: costPrice }
            : { ...c, newCost: costPrice };
        })
      );
    }
  };

  const handleAddExpense = (payload: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    paymentMethod: PaymentMethod;
  }) => {
    const clock = nowClock();
    const record: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      dateLabel: new Date().toLocaleDateString('pt-BR'),
      createdAt: new Date().toISOString(),
      category: payload.category,
      description: payload.description,
      amount: payload.amount,
      paymentMethod: payload.paymentMethod,
      operator: settings.managerName,
    };
    setExpenses((prev) => [record, ...prev]);

    if (payload.paymentMethod === 'Dinheiro') {
      setCashLog((prev) => [
        {
          id: `cl-${Date.now()}`,
          timestamp: clock,
          type: 'Sangria',
          description: `Despesa: ${payload.description}`,
          amount: -Math.abs(payload.amount),
          operator: settings.managerName,
        },
        ...prev,
      ]);
    }

    showToast({
      variant: 'success',
      message: `Despesa de ${formatMoney(payload.amount, settings.currencySymbol)} registada.`,
    });
  };

  const handleAdvanceOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
    if (target) {
      showToast({
        variant: 'success',
        message: `Pedido #${target.orderNumber} marcado como ${nextStatus}.`,
      });
    }
  };

  const handleCreateDeliveryOrder = (
    payload: CreateDeliveryOrderPayload
  ): { ok: boolean; error?: string } => {
    for (const cyl of cylinderStock) {
      const requested = payload.items.reduce(
        (sum, item) => (item.cylinderColor === cyl.color ? sum + item.quantity : sum),
        0
      );
      if (requested > cyl.full) {
        return {
          ok: false,
          error: `Stock insuficiente de ${cyl.label}: solicitou ${requested}, restam ${cyl.full} cheias.`,
        };
      }
    }

    const orderNumber = `GS-${nextOrderSeq}`;
    const clock = nowClock();
    const subtotal = payload.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const grandTotal = subtotal + payload.deliveryFee;

    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      customerName: payload.customerName,
      customerPhone: payload.customerPhone || undefined,
      orderType: 'Entrega',
      deliveryAddress: payload.deliveryAddress,
      deliveryFee: payload.deliveryFee,
      items: payload.items,
      subtotal,
      discount: 0,
      grandTotal,
      status: payload.initialStatus,
      paymentMethod: payload.paymentMethod,
    };

    const newMovements: StockMovement[] = [];
    const deltaByColor: Record<CylinderColor, { full: number; empty: number }> = {
      laranja: { full: 0, empty: 0 },
      azul: { full: 0, empty: 0 },
      verde: { full: 0, empty: 0 },
    };

    for (const item of payload.items) {
      if (!item.cylinderColor) continue;
      const isSwap = item.saleMode === 'Recarga (Troca)';
      deltaByColor[item.cylinderColor].full -= item.quantity;
      if (isSwap) deltaByColor[item.cylinderColor].empty += item.quantity;
      newMovements.push({
        id: `mv-${Date.now()}-${item.cartItemId}`,
        timestamp: clock,
        color: item.cylinderColor,
        type: isSwap ? 'Venda (Troca)' : 'Venda (Nova)',
        fullDelta: -item.quantity,
        emptyDelta: isSwap ? item.quantity : 0,
        note: `Entrega #${orderNumber} — ${payload.customerName}`,
        operator: settings.managerName,
      });
    }

    setCylinderStock((prev) =>
      prev.map((c) => {
        const d = deltaByColor[c.color];
        if (d.full === 0 && d.empty === 0) return c;
        return {
          ...c,
          full: Math.max(0, c.full + d.full),
          empty: Math.max(0, c.empty + d.empty),
          lastUpdated: `Hoje, ${clock}`,
        };
      })
    );

    if (newMovements.length > 0) {
      setMovements((prev) => [...newMovements, ...prev]);
    }

    if (payload.paymentMethod === 'Dinheiro') {
      setCashLog((prev) => [
        {
          id: `cl-${Date.now()}`,
          timestamp: clock,
          type: 'Venda',
          description: `Entrega #${orderNumber} (Dinheiro)`,
          amount: grandTotal,
          operator: settings.managerName,
        },
        ...prev,
      ]);
    }

    setOrders((prev) => [newOrder, ...prev]);
    setNextOrderSeq((seq) => seq + 1);
    setReceiptOrder(newOrder);
    showToast({
      variant: 'success',
      message: `Entrega #${orderNumber} criada (${payload.initialStatus}).`,
    });
    return { ok: true };
  };

  const handleSaveReconciliation = (
    payload: Omit<ReconciliationRecord, 'id' | 'createdAt' | 'dateLabel' | 'operator'>
  ) => {
    const newRecord: ReconciliationRecord = {
      ...payload,
      id: `rec-${Date.now()}`,
      createdAt: new Date().toISOString(),
      dateLabel: new Date().toLocaleDateString('pt-BR'),
      operator: settings.managerName,
    };
    setReconciliations((prev) => [newRecord, ...prev]);
    showToast({
      variant: newRecord.status === 'Certo' ? 'success' : 'warning',
      message:
        newRecord.status === 'Certo'
          ? 'Reconciliação registada: caixa certo!'
          : `Reconciliação registada com ${newRecord.status.toLowerCase()} de ${formatMoney(Math.abs(newRecord.difference), settings.currencySymbol)}.`,
    });
  };

  const handleResetDemoData = () => {
    setProducts(INITIAL_PRODUCTS);
    setCylinderStock(INITIAL_CYLINDER_STOCK);
    setMovements(INITIAL_STOCK_MOVEMENTS);
    setOrders(INITIAL_ORDERS);
    setCashLog(INITIAL_CASH_LOG);
    setExpenses(INITIAL_EXPENSES);
    setReconciliations(INITIAL_RECONCILIATIONS);
    setSuppliers(INITIAL_SUPPLIERS);
    setCartItems(INITIAL_CART_ITEMS);
    setSettings(DEFAULT_SETTINGS);
    setAppliedPromo(null);
    setNextOrderSeq(2042);
    localStorage.removeItem(STORAGE_KEY);
    showToast({ variant: 'success', message: 'Dados iniciais restaurados.' });
  };

  const handleLoginSuccess = ({
    name,
    email,
    remember,
  }: {
    name: string;
    email: string;
    remember: boolean;
  }) => {
    setSettings((prev) => ({
      ...prev,
      managerName: name,
      managerEmail: email,
    }));
    try {
      if (remember) {
        localStorage.setItem(AUTH_KEY, '1');
        sessionStorage.removeItem(AUTH_KEY);
      } else {
        sessionStorage.setItem(AUTH_KEY, '1');
        localStorage.removeItem(AUTH_KEY);
      }
    } catch {
      // Ignora erro de cota
    }
    setIsAuthenticated(true);
    showToast({ variant: 'success', message: `Bem-vindo, ${name}!` });
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // Ignora erro de armazenamento
    }
    setIsAuthenticated(false);
    setMobileNavOpen(false);
    setMobileCartOpen(false);
    showToast({ variant: 'info', message: 'Sessão terminada.' });
  };

  const toasterElement = (
    <Toaster
      position="bottom-center"
      gutter={10}
      toastOptions={{
        duration: 3800,
        style: {
          background: darkMode ? '#F4F4F5' : '#18181B',
          color: darkMode ? '#18181B' : '#FFFFFF',
          borderRadius: '12px',
          padding: '10px 14px',
          fontSize: '13.5px',
          fontWeight: 500,
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.22)',
          maxWidth: '440px',
        },
        success: {
          iconTheme: {
            primary: '#10B981',
            secondary: '#FFFFFF',
          },
        },
        error: {
          iconTheme: {
            primary: '#EF4444',
            secondary: '#FFFFFF',
          },
        },
      }}
    />
  );

  if (!isAuthenticated) {
    return (
      <>
        <LoginView
          settings={settings}
          orders={orders}
          products={products}
          expenses={expenses}
          cylinderStock={cylinderStock}
          onLoginSuccess={handleLoginSuccess}
          onNotify={(message, variant = 'info') => showToast({ message, variant })}
        />
        {toasterElement}
      </>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col lg:flex-row bg-[#F7F7F7] dark:bg-[#111214] text-[#171717] dark:text-[#F4F4F5]">
      <header className="lg:hidden h-14 px-4 flex items-center justify-between bg-white dark:bg-[#16171A] border-b border-[#EAEAEA] dark:border-[#26282E] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Abrir menu de navegação"
            className="w-9 h-9 -ml-1.5 rounded-lg inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <SweetcoLogoMark size="sm" />
          <span className="text-[16px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white truncate">
            {settings.storeName}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="sweetco-cta h-9 px-3 rounded-lg text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">{totals.itemCount}</span>
        </button>
      </header>

      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        activeOrdersCount={activeOrdersCount}
        lowStockCount={lowStockCount}
        settings={settings}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-white dark:bg-[#1B1C20]">
        {activeSection === 'orders' && ordersTab === 'catalog' && (
          <MenuView
            products={products}
            cylinderStock={cylinderStock}
            cartItems={cartItems}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onQuickAdd={handleQuickAdd}
            onOpenCustomize={(prod) => {
              setEditingCartItem(null);
              setCustomizingProduct(prod);
            }}
            onIncrementCartItem={handleIncrementProduct}
            onDecrementCartItem={handleDecrementProduct}
            currencySymbol={settings.currencySymbol}
            activeTab={ordersTab}
            onTabChange={setOrdersTab}
            activeTicketCount={activeOrdersCount}
            searchInputRef={searchInputRef}
          />
        )}

        {activeSection === 'orders' && ordersTab === 'tickets' && (
          <div className="flex flex-col h-full min-w-0">
            <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[#EFEFEF] dark:border-[#2A2C33] flex items-center gap-4 shrink-0">
              <h1 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
                Pedidos
              </h1>
              <div className="inline-flex items-center bg-[#F4F4F5] dark:bg-[#25272E] p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOrdersTab('catalog')}
                  className="px-2.5 py-1 text-[12px] font-medium rounded-md text-[#666666] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                >
                  Botijas
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersTab('tickets')}
                  className="px-2.5 py-1 text-[12px] font-medium rounded-md bg-white dark:bg-[#32353E] text-[#171717] dark:text-white shadow-xs cursor-pointer"
                >
                  Pedidos Ativos
                </button>
              </div>
            </div>
            <ActiveTicketsView
              orders={orders}
              currencySymbol={settings.currencySymbol}
              onAdvanceStatus={handleAdvanceOrderStatus}
              onOpenCatalog={() => setOrdersTab('catalog')}
              onOpenDeliveryModal={() => setDeliveryModalOpen(true)}
            />
          </div>
        )}

        {activeSection === 'inventory' && (
          <StockControlView
            cylinderStock={cylinderStock}
            movements={movements}
            currencySymbol={settings.currencySymbol}
            onRestockFull={handleRestockFull}
            onRefillEmpties={handleRefillEmpties}
            onAdjustStock={handleAdjustStock}
            onGoToOrders={() => {
              setActiveSection('orders');
              setOrdersTab('catalog');
            }}
          />
        )}

        {activeSection === 'deliveries' && (
          <ActiveTicketsView
            orders={orders}
            currencySymbol={settings.currencySymbol}
            onAdvanceStatus={handleAdvanceOrderStatus}
            onOpenCatalog={() => {
              setActiveSection('orders');
              setOrdersTab('catalog');
            }}
            onOpenDeliveryModal={() => setDeliveryModalOpen(true)}
            title="Entregas e Rotas"
            onlyDeliveries
          />
        )}

        {activeSection === 'reconciliation' && (
          <ReconciliationView
            orders={orders}
            reconciliations={reconciliations}
            currencySymbol={settings.currencySymbol}
            operatorName={settings.managerName}
            onSaveReconciliation={handleSaveReconciliation}
            onDeleteReconciliation={(id) => {
              setReconciliations((prev) => prev.filter((r) => r.id !== id));
              showToast({ variant: 'info', message: 'Registo de reconciliação removido.' });
            }}
          />
        )}

        {activeSection === 'suppliers' && (
          <SuppliersView
            suppliers={suppliers}
            onAddSupplier={(data) => {
              setSuppliers((prev) => [{ ...data, id: `sup-${Date.now()}` }, ...prev]);
              showToast({ variant: 'success', message: `Fornecedor ${data.name} adicionado.` });
            }}
            onUpdateSupplier={(id, patch) => {
              setSuppliers((prev) =>
                prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
              );
              showToast({ variant: 'success', message: 'Fornecedor atualizado.' });
            }}
            onDeleteSupplier={(id) => {
              const target = suppliers.find((s) => s.id === id);
              setSuppliers((prev) => prev.filter((s) => s.id !== id));
              showToast({
                variant: 'info',
                message: target
                  ? `Fornecedor ${target.name} removido.`
                  : 'Fornecedor removido.',
              });
            }}
          />
        )}

        {activeSection === 'expenses' && (
          <ExpensesProfitView
            orders={orders}
            products={products}
            expenses={expenses}
            currencySymbol={settings.currencySymbol}
            onAddExpense={handleAddExpense}
            onDeleteExpense={(id) => {
              setExpenses((prev) => prev.filter((e) => e.id !== id));
              showToast({ variant: 'info', message: 'Despesa removida.' });
            }}
            onGoToPrices={() => setActiveSection('menu-management')}
          />
        )}

        {activeSection === 'dashboard' && (
          <DashboardView
            orders={orders}
            products={products}
            expenses={expenses}
            cylinderStock={cylinderStock}
            currencySymbol={settings.currencySymbol}
            onGoToPOS={() => {
              setActiveSection('orders');
              setOrdersTab('catalog');
            }}
            onGoToStock={() => setActiveSection('inventory')}
            onGoToExpenses={() => setActiveSection('expenses')}
          />
        )}

        {activeSection === 'reports' && (
          <SalesReportsView
            orders={orders}
            products={products}
            expenses={expenses}
            currencySymbol={settings.currencySymbol}
          />
        )}

        {activeSection === 'menu-management' && (
          <MenuManagementView
            products={products}
            currencySymbol={settings.currencySymbol}
            onToggleAvailability={(id) =>
              setProducts((prev) =>
                prev.map((p) => (p.id === id ? { ...p, available: !p.available } : p))
              )
            }
            onUpdatePrice={handleUpdateProductPrice}
            onUpdateCostPrice={handleUpdateProductCostPrice}
          />
        )}

        {activeSection === 'shift-log' && (
          <ShiftCashLogView
            entries={cashLog}
            currencySymbol={settings.currencySymbol}
            onAddEntry={(type, description, amount) => {
              const signed = type === 'Sangria' ? -Math.abs(amount) : Math.abs(amount);
              setCashLog((prev) => [
                {
                  id: `cl-${Date.now()}`,
                  timestamp: nowClock(),
                  type,
                  description,
                  amount: signed,
                  operator: settings.managerName,
                },
                ...prev,
              ]);
              showToast({ variant: 'success', message: `${type} registada no caixa.` });
            }}
          />
        )}

        {activeSection === 'customers' && (
          <CustomersView orders={orders} currencySymbol={settings.currencySymbol} />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onResetDemoData={handleResetDemoData}
          />
        )}

        {activeSection === 'help' && (
          <HelpCenterView
            promoCodes={INITIAL_PROMO_CODES}
            currencySymbol={settings.currencySymbol}
          />
        )}
      </main>

      {(activeSection === 'orders' || mobileCartOpen) && (
        <OrderSummary
          cartItems={cartItems}
          customerName={customerName}
          onCustomerNameChange={setCustomerName}
          customerPhone={customerPhone}
          onCustomerPhoneChange={setCustomerPhone}
          orderType={orderType}
          onOrderTypeChange={setOrderType}
          counterLabel={counterLabel}
          onCounterLabelChange={setCounterLabel}
          pickupTime={pickupTime}
          onPickupTimeChange={setPickupTime}
          deliveryAddress={deliveryAddress}
          onDeliveryAddressChange={setDeliveryAddress}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          totals={totals}
          currencySymbol={settings.currencySymbol}
          promoCodes={INITIAL_PROMO_CODES}
          appliedPromo={appliedPromo}
          onApplyPromo={handleApplyPromo}
          onRemovePromo={() => setAppliedPromo(null)}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onEditCartItem={(cartItem) => {
            const prod = products.find((p) => p.id === cartItem.productId);
            if (!prod) return;
            setEditingCartItem(cartItem);
            setCustomizingProduct(prod);
          }}
          onClearCart={handleClearCart}
          onPlaceOrder={handlePlaceOrder}
          compactView={settings.compactOrderPanel}
          onToggleCompactView={() =>
            setSettings((prev) => ({ ...prev, compactOrderPanel: !prev.compactOrderPanel }))
          }
          recentCustomers={recentCustomers}
          mobileOpen={mobileCartOpen}
          onCloseMobile={() => setMobileCartOpen(false)}
        />
      )}

      <DishModal
        product={customizingProduct}
        stockInfo={
          customizingProduct?.cylinderColor
            ? cylinderStock.find((s) => s.color === customizingProduct.cylinderColor)
            : undefined
        }
        editingCartItem={editingCartItem}
        currencySymbol={settings.currencySymbol}
        onClose={() => {
          setCustomizingProduct(null);
          setEditingCartItem(null);
        }}
        onConfirm={handleConfirmProductModal}
      />

      <ReceiptModal
        order={receiptOrder}
        storeName={settings.storeName}
        currencySymbol={settings.currencySymbol}
        onClose={() => setReceiptOrder(null)}
        onViewActiveOrders={() => {
          setReceiptOrder(null);
          setActiveSection('deliveries');
        }}
      />

      <DeliveryOrderModal
        open={deliveryModalOpen}
        products={products}
        cylinderStock={cylinderStock}
        defaultDeliveryFee={settings.deliveryFee}
        currencySymbol={settings.currencySymbol}
        onClose={() => setDeliveryModalOpen(false)}
        onCreate={handleCreateDeliveryOrder}
      />

      {toasterElement}
    </div>
  );
}
