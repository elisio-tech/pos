import { useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Eye,
  EyeOff,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  OrderType,
  PromoCode,
} from '../types/pos';
import {
  formatMoney,
  getCartItemSubtotal,
  type OrderTotals,
} from '../utils/format';
import { SafeImage } from './SafeImage';

interface OrderSummaryProps {
  cartItems: CartItem[];
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (val: string) => void;
  orderType: OrderType;
  onOrderTypeChange: (val: OrderType) => void;
  counterLabel: string;
  onCounterLabelChange: (val: string) => void;
  pickupTime: string;
  onPickupTimeChange: (val: string) => void;
  deliveryAddress: string;
  onDeliveryAddressChange: (val: string) => void;
  paymentMethod: 'Multicaixa' | 'Dinheiro' | 'Transferência';
  onPaymentMethodChange: (val: 'Multicaixa' | 'Dinheiro' | 'Transferência') => void;
  totals: OrderTotals;
  currencySymbol: string;
  promoCodes: PromoCode[];
  appliedPromo: PromoCode | null;
  onApplyPromo: (code: string) => { ok: boolean; error?: string };
  onRemovePromo: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onEditCartItem: (cartItem: CartItem) => void;
  onClearCart: () => void;
  onPlaceOrder: () => { ok: boolean; error?: string };
  compactView: boolean;
  onToggleCompactView: () => void;
  recentCustomers: string[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const COUNTER_OPTIONS = ['Balcão 01', 'Balcão 02', 'Drive-Thru'];
const PICKUP_OPTIONS = ['Agora (15 min)', 'Em 30 minutos', 'Em 1 hora', 'Final da tarde'];
const QUICK_CASH_NOTES = [2000, 5000, 10000, 20000];

function parseAmountInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/\.(?=\d{3}(\D|$))/g, '');
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export function OrderSummary({
  cartItems,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  orderType,
  onOrderTypeChange,
  counterLabel,
  onCounterLabelChange,
  pickupTime,
  onPickupTimeChange,
  deliveryAddress,
  onDeliveryAddressChange,
  paymentMethod,
  onPaymentMethodChange,
  totals,
  currencySymbol,
  promoCodes,
  appliedPromo,
  onApplyPromo,
  onRemovePromo,
  onUpdateQty,
  onRemoveItem,
  onEditCartItem,
  onClearCart,
  onPlaceOrder,
  compactView,
  onToggleCompactView,
  recentCustomers,
  mobileOpen,
  onCloseMobile,
}: OrderSummaryProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [showPromoHints, setShowPromoHints] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cashReceivedInput, setCashReceivedInput] = useState('');

  const cylinderCount = cartItems.reduce(
    (sum, item) => sum + (item.cylinderColor ? item.quantity : 0),
    0
  );
  const parsedCashReceived = parseAmountInput(cashReceivedInput);
  const changeDue =
    paymentMethod === 'Dinheiro' && parsedCashReceived !== null
      ? parsedCashReceived - totals.grandTotal
      : null;

  const handleApplyPromo = (codeOverride?: string) => {
    const code = (codeOverride ?? promoInput).trim();
    if (!code) {
      setPromoError('Digite um código de cupom primeiro.');
      return;
    }
    const res = onApplyPromo(code);
    if (res.ok) {
      setPromoInput('');
      setPromoError(null);
      setShowPromoHints(false);
    } else {
      setPromoError(res.error || 'Cupom inválido.');
    }
  };

  const handleSubmit = () => {
    if (
      paymentMethod === 'Dinheiro' &&
      parsedCashReceived !== null &&
      parsedCashReceived < totals.grandTotal
    ) {
      const missing = totals.grandTotal - parsedCashReceived;
      setSubmitError(
        `Valor em dinheiro insuficiente. Faltam ${formatMoney(missing, currencySymbol)}.`
      );
      return;
    }

    const res = onPlaceOrder();
    if (!res.ok) {
      setSubmitError(res.error || 'Revise os dados do pedido.');
    } else {
      setSubmitError(null);
      setCashReceivedInput('');
      onCloseMobile();
    }
  };

  const panelContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#1B1C20] border-l border-[#EAEAEA] dark:border-[#2A2C33]">
      <div className="px-5 pt-4 sm:pt-5 pb-3.5 border-b border-[#EFEFEF] dark:border-[#2A2C33] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#171717] dark:text-white whitespace-nowrap">
            Resumo do Pedido
          </h2>
          {totals.itemCount > 0 && (
            <span className="text-[12px] font-semibold tabular-nums text-[#737373] dark:text-[#A1A1AA]">
              ({totals.itemCount})
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleCompactView}
            title={compactView ? 'Mostrar detalhes e adicionais' : 'Visualização compacta'}
            aria-label={compactView ? 'Mostrar detalhes e adicionais' : 'Visualização compacta'}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#272A31] transition-colors cursor-pointer"
          >
            {compactView ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar resumo do pedido"
            className="lg:hidden w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#737373] hover:bg-[#F4F4F5] dark:hover:bg-[#272A31] cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll px-5 py-4 space-y-4">
        <div className="space-y-3">
          <div>
            <label
              htmlFor="pos-customer-name"
              className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
            >
              Nome do Cliente
            </label>
            <input
              id="pos-customer-name"
              type="text"
              list="sweetgas-recent-customers"
              value={customerName}
              onChange={(e) => {
                onCustomerNameChange(e.target.value);
                if (submitError) setSubmitError(null);
              }}
              placeholder="Nome ou empresa (opcional)"
              className="w-full h-9.5 px-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13.5px] text-[#171717] dark:text-white placeholder:text-[#A3A3A3] dark:placeholder:text-[#6B7280] focus:border-[#F96B28] transition-colors"
            />
            <datalist id="sweetgas-recent-customers">
              {recentCustomers.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="pos-order-type"
                className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
              >
                Atendimento
              </label>
              <select
                id="pos-order-type"
                value={orderType}
                onChange={(e) => {
                  onOrderTypeChange(e.target.value as OrderType);
                  if (submitError) setSubmitError(null);
                }}
                className="w-full h-9.5 px-2.5 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13px] text-[#171717] dark:text-white focus:border-[#F96B28] cursor-pointer"
              >
                <option value="Balcão">Balcão</option>
                <option value="Entrega">Entrega</option>
                <option value="Retirada">Retirada</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pos-payment-method"
                className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
              >
                Pagamento
              </label>
              <select
                id="pos-payment-method"
                value={paymentMethod}
                onChange={(e) => {
                  const next = e.target.value as 'Multicaixa' | 'Dinheiro' | 'Transferência';
                  onPaymentMethodChange(next);
                  if (next !== 'Dinheiro') {
                    setCashReceivedInput('');
                  }
                  if (submitError) setSubmitError(null);
                }}
                className="w-full h-9.5 px-2.5 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13px] text-[#171717] dark:text-white focus:border-[#F96B28] cursor-pointer"
              >
                <option value="Multicaixa">Multicaixa</option>
                <option value="Dinheiro">Dinheiro</option>
                <option value="Transferência">Transferência</option>
              </select>
            </div>
          </div>

          {paymentMethod === 'Dinheiro' && (
            <div className="rounded-xl border border-[#F96B28]/30 dark:border-[#F96B28]/35 bg-[#FFF7F2] dark:bg-[#271F1B] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#9A3412] dark:text-[#FDBA74]">
                  <Banknote className="w-4 h-4 shrink-0" />
                  <span>Troco em Dinheiro</span>
                </div>
                <span className="text-[11.5px] font-semibold tabular-nums text-[#7C2D12] dark:text-[#FED7AA]">
                  {cylinderCount > 0
                    ? `${cylinderCount} ${cylinderCount === 1 ? 'botija' : 'botijas'}`
                    : `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'itens'}`}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                <div>
                  <label
                    htmlFor="pos-cash-received"
                    className="block text-[11px] font-semibold text-[#78716C] dark:text-[#D6D3D1] mb-1"
                  >
                    Valor entregue ({currencySymbol})
                  </label>
                  <input
                    id="pos-cash-received"
                    type="text"
                    inputMode="decimal"
                    value={cashReceivedInput}
                    onChange={(e) => {
                      setCashReceivedInput(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="Ex.: 5000"
                    className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1B1C20] border border-[#E7CFC2] dark:border-[#4A352A] text-[13.5px] font-semibold tabular-nums text-[#171717] dark:text-white placeholder:text-[#A8A29E] placeholder:font-normal focus:border-[#F96B28] transition-colors"
                  />
                </div>
                <div className="text-right pb-1">
                  <span className="block text-[10.5px] font-medium text-[#78716C] dark:text-[#A8A29E]">
                    Total
                  </span>
                  <span className="text-[13.5px] font-bold tabular-nums text-[#171717] dark:text-white whitespace-nowrap">
                    {formatMoney(totals.grandTotal, currencySymbol)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {totals.grandTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCashReceivedInput(String(totals.grandTotal));
                      if (submitError) setSubmitError(null);
                    }}
                    className={`h-7 px-2 rounded-md text-[11px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                      parsedCashReceived === totals.grandTotal
                        ? 'bg-[#F96B28] border-[#F96B28] text-white'
                        : 'bg-white dark:bg-[#1B1C20] border-[#E7CFC2] dark:border-[#4A352A] text-[#9A3412] dark:text-[#FDBA74] hover:border-[#F96B28]'
                    }`}
                  >
                    Exato
                  </button>
                )}
                {QUICK_CASH_NOTES.map((note) => (
                  <button
                    key={note}
                    type="button"
                    onClick={() => {
                      setCashReceivedInput(String(note));
                      if (submitError) setSubmitError(null);
                    }}
                    className={`h-7 px-2 rounded-md text-[11px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                      parsedCashReceived === note
                        ? 'bg-[#F96B28] border-[#F96B28] text-white'
                        : 'bg-white dark:bg-[#1B1C20] border-[#E7CFC2] dark:border-[#4A352A] text-[#44403C] dark:text-[#E7E5E4] hover:border-[#F96B28]'
                    }`}
                  >
                    {note.toLocaleString('pt-AO')}
                  </button>
                ))}
              </div>

              {cartItems.length === 0 ? (
                <p className="text-[11.5px] text-[#78716C] dark:text-[#A8A29E]">
                  Adicione botijas para calcular o troco automaticamente.
                </p>
              ) : changeDue === null ? (
                <p className="text-[11.5px] text-[#78716C] dark:text-[#A8A29E]">
                  Digite a nota recebida ou escolha um valor acima para ver o troco.
                </p>
              ) : changeDue >= 0 ? (
                <div className="flex items-center justify-between rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2">
                  <span className="text-[12px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Troco a devolver
                  </span>
                  <span className="text-[15px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatMoney(changeDue, currencySymbol)}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-3 py-2">
                  <span className="text-[12px] font-semibold text-rose-800 dark:text-rose-300">
                    Falta receber
                  </span>
                  <span className="text-[14.5px] font-bold tabular-nums text-rose-700 dark:text-rose-300">
                    {formatMoney(Math.abs(changeDue), currencySymbol)}
                  </span>
                </div>
              )}
            </div>
          )}

          {orderType === 'Balcão' && (
            <div>
              <label
                htmlFor="pos-counter"
                className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
              >
                Ponto de Atendimento
              </label>
              <select
                id="pos-counter"
                value={counterLabel}
                onChange={(e) => onCounterLabelChange(e.target.value)}
                className="w-full h-9.5 px-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13.5px] text-[#171717] dark:text-white focus:border-[#F96B28] cursor-pointer"
              >
                {COUNTER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          {orderType === 'Retirada' && (
            <div>
              <label
                htmlFor="pos-pickup-time"
                className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
              >
                Horário de Retirada
              </label>
              <select
                id="pos-pickup-time"
                value={pickupTime}
                onChange={(e) => onPickupTimeChange(e.target.value)}
                className="w-full h-9.5 px-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13.5px] text-[#171717] dark:text-white focus:border-[#F96B28] cursor-pointer"
              >
                {PICKUP_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          {orderType === 'Entrega' && (
            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="pos-delivery-address"
                  className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
                >
                  Endereço de Entrega
                </label>
                <input
                  id="pos-delivery-address"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => {
                    onDeliveryAddressChange(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder="Bairro, rua, casa ou referência"
                  className="w-full h-9.5 px-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13.5px] text-[#171717] dark:text-white placeholder:text-[#A3A3A3] dark:placeholder:text-[#6B7280] focus:border-[#F96B28]"
                />
              </div>
              <div>
                <label
                  htmlFor="pos-customer-phone"
                  className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5"
                >
                  Telefone do Cliente <span className="font-normal text-[#8C8C8C]">(opcional)</span>
                </label>
                <input
                  id="pos-customer-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => onCustomerPhoneChange(e.target.value)}
                  placeholder="Ex.: 923 000 000"
                  className="w-full h-9.5 px-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13.5px] text-[#171717] dark:text-white placeholder:text-[#A3A3A3] dark:placeholder:text-[#6B7280] focus:border-[#F96B28]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Itens */}
        <div className="pt-3 border-t border-[#EFEFEF] dark:border-[#2A2C33]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14.5px] font-bold text-[#171717] dark:text-white">
              Itens do Pedido
            </h3>
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCashReceivedInput('');
                  onClearCart();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FEECEB] dark:bg-red-500/15 text-[#C6382E] dark:text-red-400 hover:bg-[#FCDAD8] dark:hover:bg-red-500/25 text-[12px] font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DCDCDC] dark:border-[#34373F] py-8 px-4 text-center">
              <div className="w-10 h-10 rounded-full bg-[#F5F5F5] dark:bg-[#25272E] mx-auto flex items-center justify-center text-[#8C8C8C] mb-2.5">
                <ShoppingBag className="w-4.5 h-4.5" />
              </div>
              <p className="text-[13.5px] font-semibold text-[#262626] dark:text-[#E4E4E7]">
                Nenhum item selecionado
              </p>
              <p className="text-[12px] text-[#787878] dark:text-[#9CA3AF] mt-1">
                Escolha botijas laranja, azul ou verde no catálogo ao lado.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cartItems.map((item) => {
                const lineSubtotal = getCartItemSubtotal(item);
                return (
                  <div
                    key={item.cartItemId}
                    className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#22242A] overflow-hidden"
                  >
                    <div className="p-2.5 flex gap-3">
                      <SafeImage
                        src={item.image}
                        alt={item.name}
                        fallbackLabel={item.name}
                        className="w-[62px] h-[62px] rounded-lg object-cover shrink-0 bg-[#EAECEF] dark:bg-[#2A2D35]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-[13px] font-semibold text-[#171717] dark:text-white leading-snug line-clamp-2">
                            {item.name}
                          </h4>
                          <span className="text-[12px] font-semibold tabular-nums text-[#737373] dark:text-[#A1A1AA] shrink-0">
                            ×{item.quantity}
                          </span>
                        </div>

                        {!compactView && (
                          <div className="mt-1 space-y-0.5 text-[11.5px] text-[#6B6B6B] dark:text-[#9CA3AF]">
                            {item.saleMode && (
                              <p>
                                {item.saleMode === 'Recarga (Troca)'
                                  ? 'Troca de vasilhame (+vazia no stock)'
                                  : 'Vasilhame novo (sem devolução)'}
                              </p>
                            )}
                            {item.addOns.length > 0 && (
                              <ul className="pl-2.5 space-y-0.5 mt-0.5">
                                {item.addOns.map((addon) => (
                                  <li key={addon.id} className="truncate">
                                    · {addon.name} (+{formatMoney(addon.price, currencySymbol)})
                                  </li>
                                ))}
                              </ul>
                            )}
                            {item.note && (
                              <p className="italic text-[#737373] dark:text-[#A1A1AA] truncate">
                                Obs.: {item.note}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center h-6.5 rounded-md border border-[#E5E5E5] dark:border-[#373A44] bg-[#FAFAFA] dark:bg-[#2A2D35]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartItemId, -1)}
                              aria-label={`Diminuir quantidade de ${item.name}`}
                              className="w-6 h-full inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] rounded-l-md cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-[11.5px] font-semibold tabular-nums text-[#171717] dark:text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartItemId, 1)}
                              aria-label={`Aumentar quantidade de ${item.name}`}
                              className="w-6 h-full inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] rounded-r-md cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditCartItem(item)}
                              title="Editar adicionais e observações"
                              aria-label={`Editar ${item.name}`}
                              className="p-1.5 rounded-md text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#32353E] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.cartItemId)}
                              title="Remover item"
                              aria-label={`Remover ${item.name}`}
                              className="p-1.5 rounded-md text-[#737373] dark:text-[#A1A1AA] hover:text-[#C6382E] dark:hover:text-red-400 hover:bg-[#FEECEB] dark:hover:bg-red-500/15 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-3 py-1.5 bg-[#F5F5F5] dark:bg-[#2A2D35] flex items-center justify-between text-[12px]">
                      <span className="text-[#666666] dark:text-[#A1A1AA] font-medium">
                        Subtotal
                      </span>
                      <span className="font-semibold tabular-nums text-[#171717] dark:text-white">
                        {formatMoney(lineSubtotal, currencySymbol)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Rodapé de pagamento */}
      <div className="px-5 pt-4 pb-5 border-t border-[#ECECEC] dark:border-[#2A2C33] bg-[#FDFDFD] dark:bg-[#191A1E] shrink-0 space-y-3">
        <div className="space-y-1.5 text-[13px]">
          <p className="text-[13.5px] font-bold text-[#171717] dark:text-white mb-2">
            Pagamento total
          </p>
          <div className="flex items-center justify-between text-[#595959] dark:text-[#A1A1AA]">
            <span>Subtotal</span>
            <span className="tabular-nums font-medium text-[#262626] dark:text-[#E4E4E7]">
              {formatMoney(totals.subtotal, currencySymbol)}
            </span>
          </div>
          {orderType === 'Entrega' && (
            <div className="flex items-center justify-between text-[#595959] dark:text-[#A1A1AA]">
              <span>Taxa de entrega</span>
              <span className="tabular-nums font-medium text-[#262626] dark:text-[#E4E4E7]">
                {formatMoney(totals.deliveryFee, currencySymbol)}
              </span>
            </div>
          )}
          {(appliedPromo || totals.discount > 0) && (
            <div className="flex items-center justify-between text-[#595959] dark:text-[#A1A1AA]">
              <span className="flex items-center gap-1.5 min-w-0">
                <span>Desconto</span>
                {appliedPromo && (
                  <button
                    type="button"
                    onClick={onRemovePromo}
                    title="Remover cupom"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2410C] dark:text-[#FB8B47] hover:underline cursor-pointer"
                  >
                    ({appliedPromo.code} ×)
                  </button>
                )}
              </span>
              <span
                className={`tabular-nums font-medium ${
                  totals.discount > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-[#262626] dark:text-[#E4E4E7]'
                }`}
              >
                {totals.discount > 0 ? '-' : ''}
                {formatMoney(totals.discount, currencySymbol)}
              </span>
            </div>
          )}
          <div className="pt-2 mt-1 border-t border-[#EFEFEF] dark:border-[#2C2E35] flex items-center justify-between">
            <div>
              <span className="text-[15px] font-bold text-[#171717] dark:text-white block">
                Total Geral
              </span>
              {totals.itemCount > 0 && (
                <span className="text-[11px] font-medium text-[#737373] dark:text-[#A1A1AA] tabular-nums">
                  {cylinderCount > 0
                    ? `${cylinderCount} ${cylinderCount === 1 ? 'botija' : 'botijas'}${
                        totals.itemCount > cylinderCount
                          ? ` + ${totals.itemCount - cylinderCount} extra`
                          : ''
                      }`
                    : `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'itens'}`}
                </span>
              )}
            </div>
            <span className="text-[17px] font-bold tabular-nums text-[#171717] dark:text-white">
              {formatMoney(totals.grandTotal, currencySymbol)}
            </span>
          </div>
          {paymentMethod === 'Dinheiro' && changeDue !== null && cartItems.length > 0 && (
            <div className="flex items-center justify-between text-[12.5px] pt-1">
              <span className="text-[#595959] dark:text-[#A1A1AA]">
                {changeDue >= 0 ? 'Troco' : 'Falta'}
              </span>
              <span
                className={`tabular-nums font-bold ${
                  changeDue >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatMoney(Math.abs(changeDue), currencySymbol)}
              </span>
            </div>
          )}
        </div>

        {/* Cupom oculto temporariamente */}
        <div className="hidden space-y-1.5" aria-hidden="true">
          <div className="flex gap-2">
            <input
              type="text"
              value={promoInput}
              onFocus={() => setShowPromoHints(true)}
              onChange={(e) => {
                setPromoInput(e.target.value.toUpperCase());
                if (promoError) setPromoError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyPromo();
                }
              }}
              placeholder="Digite o cupom"
              aria-label="Código promocional"
              className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13px] text-[#171717] dark:text-white placeholder:text-[#A3A3A3] dark:placeholder:text-[#6B7280] focus:border-[#F96B28]"
            />
            <button
              type="button"
              onClick={() => handleApplyPromo()}
              className="h-9 px-4 rounded-lg bg-white dark:bg-[#272A31] border border-[#E0E0E0] dark:border-[#3A3D47] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#32353E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Aplicar
            </button>
          </div>

          {promoError && (
            <p className="text-[11.5px] text-[#C6382E] dark:text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {promoError}
            </p>
          )}

          {showPromoHints && !appliedPromo && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px] text-[#737373] dark:text-[#9CA3AF]">
              <Tag className="w-3 h-3 shrink-0" />
              <span>Teste:</span>
              {promoCodes.map((p) => (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => handleApplyPromo(p.code)}
                  className="font-mono font-medium text-[#C2410C] dark:text-[#FB8B47] hover:underline cursor-pointer"
                >
                  {p.code}
                </button>
              ))}
            </div>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-[#FEECEB] dark:bg-red-500/15 px-3 py-2 text-[12px] text-[#B42318] dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={cartItems.length === 0}
          className="sweetco-cta w-full h-11 rounded-lg text-white text-[14px] font-semibold tracking-[-0.01em] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
        >
          <span>
            {orderType === 'Retirada'
              ? 'Fazer Reserva'
              : orderType === 'Entrega'
                ? 'Reservar Entrega'
                : 'Concluir Pedido'}
          </span>
          {cartItems.length > 0 && (
            <span className="tabular-nums opacity-95">
              · {formatMoney(totals.grandTotal, currencySymbol)}
            </span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[330px] xl:w-[360px] shrink-0 h-full">
        {panelContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-[380px] h-full shadow-2xl">
            {panelContent}
          </aside>
        </div>
      )}
    </>
  );
}
