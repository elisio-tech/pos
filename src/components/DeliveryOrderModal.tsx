import { useEffect, useMemo, useState } from 'react';
import { MapPin, Minus, Phone, Plus, Truck, User, X } from 'lucide-react';
import type {
  CartItem,
  CylinderColor,
  CylinderStock,
  OrderStatus,
  PaymentMethod,
  ProductItem,
} from '../types/pos';
import { CYLINDER_META } from '../data/seedData';
import { formatMoney } from '../utils/format';
import { SafeImage } from './SafeImage';

export interface CreateDeliveryOrderPayload {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryFee: number;
  paymentMethod: PaymentMethod;
  initialStatus: Extract<OrderStatus, 'Pendente' | 'Em Rota'>;
  note: string;
  items: CartItem[];
}

interface DeliveryOrderModalProps {
  open: boolean;
  products: ProductItem[];
  cylinderStock: CylinderStock[];
  defaultDeliveryFee: number;
  currencySymbol: string;
  onClose: () => void;
  onCreate: (payload: CreateDeliveryOrderPayload) => { ok: boolean; error?: string };
}

export function DeliveryOrderModal({
  open,
  products,
  cylinderStock,
  defaultDeliveryFee,
  currencySymbol,
  onClose,
  onCreate,
}: DeliveryOrderModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFeeInput, setDeliveryFeeInput] = useState(String(defaultDeliveryFee));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Dinheiro');
  const [initialStatus, setInitialStatus] = useState<'Pendente' | 'Em Rota'>('Pendente');
  const [note, setNote] = useState('');
  const [qtyByProduct, setQtyByProduct] = useState<Record<string, number>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setDeliveryFeeInput(String(defaultDeliveryFee));
    setError('');

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, defaultDeliveryFee, onClose]);

  const activeProducts = useMemo(
    () => products.filter((p) => p.available),
    [products]
  );

  const stockByColor = useMemo(() => {
    const map: Partial<Record<CylinderColor, CylinderStock>> = {};
    for (const s of cylinderStock) map[s.color] = s;
    return map;
  }, [cylinderStock]);

  const selectedQtyByColor = useMemo(() => {
    const map: Record<CylinderColor, number> = { laranja: 0, azul: 0, verde: 0 };
    for (const p of activeProducts) {
      if (p.cylinderColor && qtyByProduct[p.id]) {
        map[p.cylinderColor] += qtyByProduct[p.id];
      }
    }
    return map;
  }, [activeProducts, qtyByProduct]);

  const selectedItems: CartItem[] = useMemo(() => {
    const items: CartItem[] = [];
    for (const p of activeProducts) {
      const qty = qtyByProduct[p.id] || 0;
      if (qty <= 0) continue;
      items.push({
        cartItemId: `del-${p.id}-${Date.now()}`,
        productId: p.id,
        name: p.name,
        image: p.image,
        cylinderColor: p.cylinderColor,
        saleMode: p.saleMode,
        unitCost: p.costPrice,
        unitPrice: p.price,
        quantity: qty,
        addOns: [],
        note: note.trim(),
      });
    }
    return items;
  }, [activeProducts, qtyByProduct, note]);

  const subtotal = useMemo(
    () => selectedItems.reduce((s, item) => s + item.unitPrice * item.quantity, 0),
    [selectedItems]
  );

  const deliveryFee = Math.max(0, Number(deliveryFeeInput.replace(',', '.')) || 0);
  const grandTotal = subtotal + deliveryFee;

  if (!open) return null;

  const updateQty = (product: ProductItem, delta: number) => {
    setError('');
    setQtyByProduct((prev) => {
      const current = prev[product.id] || 0;
      const next = current + delta;
      if (next < 0) return prev;
      if (delta > 0 && product.cylinderColor) {
        const stock = stockByColor[product.cylinderColor];
        const usedColor = selectedQtyByColor[product.cylinderColor];
        if (stock && usedColor + delta > stock.full) {
          setError(
            `Stock insuficiente de ${stock.label}: restam ${stock.full} cheias disponíveis.`
          );
          return prev;
        }
      }
      const updated = { ...prev };
      if (next === 0) delete updated[product.id];
      else updated[product.id] = next;
      return updated;
    });
  };

  const resetAndClose = () => {
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setNote('');
    setQtyByProduct({});
    setInitialStatus('Pendente');
    setError('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Informe o nome do cliente.');
      return;
    }
    if (!deliveryAddress.trim()) {
      setError('Informe o endereço completo de entrega.');
      return;
    }
    if (selectedItems.length === 0) {
      setError('Selecione pelo menos uma botija ou acessório para entrega.');
      return;
    }

    const res = onCreate({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryFee,
      paymentMethod,
      initialStatus,
      note: note.trim(),
      items: selectedItems,
    });

    if (!res.ok) {
      setError(res.error || 'Não foi possível criar o pedido de entrega.');
      return;
    }
    resetAndClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#1E2025] border border-[#E6E6E6] dark:border-[#32353E] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFEFEF] dark:border-[#2C2F37] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#FFF4ED] dark:bg-[#F96B28]/15 text-[#F96B28] inline-flex items-center justify-center">
              <Truck className="w-[18px] h-[18px]" />
            </span>
            <div>
              <h2
                id="delivery-modal-title"
                className="text-[16.5px] font-bold tracking-[-0.01em] text-[#171717] dark:text-white"
              >
                Novo Pedido de Entrega
              </h2>
              <p className="text-[12px] text-[#737373] dark:text-[#A1A1AA]">
                Registe os dados do cliente e escolha as botijas para despacho.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Fechar modal"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#737373] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5">
            {/* Dados do cliente */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Nome do Cliente *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      setError('');
                    }}
                    placeholder="Ex.: Joaquim Santos"
                    className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Telefone
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="923 000 000"
                    className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Endereço de Entrega *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#F96B28] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      setError('');
                    }}
                    placeholder="Bairro, rua, número da casa ou ponto de referência"
                    className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>
              </div>
            </div>

            {/* Opções de entrega */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                >
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Multicaixa">Multicaixa</option>
                  <option value="Transferência">Transferência</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Estado Inicial
                </label>
                <select
                  value={initialStatus}
                  onChange={(e) =>
                    setInitialStatus(e.target.value as 'Pendente' | 'Em Rota')
                  }
                  className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                >
                  <option value="Pendente">Pendente (aguardar estafeta)</option>
                  <option value="Em Rota">Em Rota (saída imediata)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Taxa de Entrega ({currencySymbol})
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={deliveryFeeInput}
                  onChange={(e) => setDeliveryFeeInput(e.target.value)}
                  className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                />
              </div>
            </div>

            {/* Seleção de produtos */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-[13px] font-semibold text-[#171717] dark:text-white">
                  Botijas e Acessórios
                </h3>
                <span className="text-[11.5px] text-[#8C8C8C] tabular-nums">
                  {selectedItems.reduce((s, i) => s + i.quantity, 0)} item(s) selecionado(s)
                </span>
              </div>

              <div className="divide-y divide-[#F1F1F1] dark:divide-[#2B2E36] rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] overflow-hidden">
                {activeProducts.map((product) => {
                  const qty = qtyByProduct[product.id] || 0;
                  const stock = product.cylinderColor
                    ? stockByColor[product.cylinderColor]
                    : undefined;
                  const remaining = stock
                    ? Math.max(0, stock.full - selectedQtyByColor[product.cylinderColor!])
                    : null;
                  const colorMeta = product.cylinderColor
                    ? CYLINDER_META[product.cylinderColor]
                    : null;

                  return (
                    <div
                      key={product.id}
                      className={`px-3 py-2.5 flex items-center gap-3 transition-colors ${
                        qty > 0
                          ? 'bg-[#FFF8F4] dark:bg-[#F96B28]/8'
                          : 'bg-white dark:bg-[#212328]'
                      }`}
                    >
                      <SafeImage
                        src={product.image}
                        alt={product.name}
                        fallbackLabel={product.name.slice(0, 2)}
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-black/5 dark:border-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {colorMeta && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: colorMeta.swatch }}
                            />
                          )}
                          <p className="text-[13px] font-semibold text-[#171717] dark:text-white truncate">
                            {product.name}
                          </p>
                        </div>
                        <p className="text-[12px] text-[#737373] dark:text-[#A1A1AA] tabular-nums">
                          {formatMoney(product.price, currencySymbol)}
                          {remaining !== null && (
                            <span className="ml-2 text-[#8C8C8C]">
                              · {remaining} disp.
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(product, -1)}
                          disabled={qty === 0}
                          aria-label={`Diminuir ${product.name}`}
                          className="w-7.5 h-7.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#282B33] inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-[13px] font-bold tabular-nums text-[#171717] dark:text-white">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(product, 1)}
                          disabled={remaining !== null && remaining <= 0}
                          aria-label={`Adicionar ${product.name}`}
                          className="w-7.5 h-7.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#282B33] inline-flex items-center justify-center text-[#171717] dark:text-white hover:border-[#F96B28] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                Observação para o estafeta (opcional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex.: Ligar ao chegar, portão azul, trazer troco..."
                className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              />
            </div>

            {error && (
              <p className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[#EFEFEF] dark:border-[#2C2F37] bg-[#FAFAFA] dark:bg-[#181A1F] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="tabular-nums">
              <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA]">
                Subtotal {formatMoney(subtotal, currencySymbol)} + Entrega{' '}
                {formatMoney(deliveryFee, currencySymbol)}
              </p>
              <p className="text-[17px] font-bold text-[#171717] dark:text-white leading-tight">
                {formatMoney(grandTotal, currencySymbol)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="h-9.5 px-4 rounded-lg border border-[#DCDCDC] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#525252] dark:text-[#D4D4D8] hover:text-[#171717] dark:hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="sweetco-cta h-9.5 px-5 rounded-lg text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Criar Pedido de Entrega
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
