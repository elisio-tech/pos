import { useEffect } from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import type { OrderRecord } from '../types/pos';
import { formatMoney, formatTimeClock, getCartItemSubtotal } from '../utils/format';

interface ReceiptModalProps {
  order: OrderRecord | null;
  storeName: string;
  currencySymbol: string;
  onClose: () => void;
  onViewActiveOrders: () => void;
}

export function ReceiptModal({
  order,
  storeName,
  currencySymbol,
  onClose,
  onViewActiveOrders,
}: ReceiptModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div
        className="w-full max-w-[440px] rounded-2xl bg-white dark:bg-[#1E2025] border border-[#E5E5E5] dark:border-[#2F323B] shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 pb-4 border-b border-[#EFEFEF] dark:border-[#2C2E35] flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="receipt-modal-title" className="text-[17px] font-bold text-[#171717] dark:text-white">
                Pedido Registado
              </h2>
              <p className="text-[12.5px] text-[#737373] dark:text-[#A1A1AA] font-mono tabular-nums mt-0.5">
                #{order.orderNumber} · {formatTimeClock(order.createdAt)} · Stock atualizado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar comprovante"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#737373] hover:bg-[#F4F4F5] dark:hover:bg-[#2A2D35] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-[12.5px] pb-3 border-b border-dashed border-[#E0E0E0] dark:border-[#34373F]">
            <div>
              <span className="text-[#8C8C8C] dark:text-[#71717A] block">Cliente</span>
              <span className="font-semibold text-[#171717] dark:text-white">
                {order.customerName || 'Cliente avulso'}
              </span>
            </div>
            <div>
              <span className="text-[#8C8C8C] dark:text-[#71717A] block">Atendimento / Pag.</span>
              <span className="font-semibold text-[#171717] dark:text-white">
                {order.orderType} · {order.paymentMethod}
              </span>
            </div>
            {order.counterLabel && (
              <div className="col-span-2">
                <span className="text-[#8C8C8C] dark:text-[#71717A] block">Ponto de Atendimento</span>
                <span className="font-medium text-[#171717] dark:text-white">
                  {order.counterLabel}
                </span>
              </div>
            )}
            {order.pickupTime && (
              <div className="col-span-2">
                <span className="text-[#8C8C8C] dark:text-[#71717A] block">Horário de Retirada</span>
                <span className="font-medium text-[#171717] dark:text-white">
                  {order.pickupTime}
                </span>
              </div>
            )}
            {order.deliveryAddress && (
              <div className="col-span-2">
                <span className="text-[#8C8C8C] dark:text-[#71717A] block">Endereço de Entrega</span>
                <span className="font-medium text-[#171717] dark:text-white">
                  {order.deliveryAddress}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scroll pr-1">
            {order.items.map((item) => (
              <div key={item.cartItemId} className="flex items-start justify-between gap-3 text-[13px]">
                <div className="min-w-0">
                  <p className="font-medium text-[#171717] dark:text-white">
                    <span className="tabular-nums text-[#737373] mr-1.5">{item.quantity}×</span>
                    {item.name}
                  </p>
                  {item.addOns.length > 0 && (
                    <p className="text-[11.5px] text-[#737373] dark:text-[#9CA3AF] pl-5">
                      {item.addOns.map((a) => a.name).join(', ')}
                    </p>
                  )}
                </div>
                <span className="tabular-nums font-medium text-[#171717] dark:text-white shrink-0">
                  {formatMoney(getCartItemSubtotal(item), currencySymbol)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-dashed border-[#E0E0E0] dark:border-[#34373F] space-y-1 text-[13px]">
            <div className="flex justify-between text-[#666666] dark:text-[#A1A1AA]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMoney(order.subtotal, currencySymbol)}</span>
            </div>
            {order.deliveryFee > 0 && (
              <div className="flex justify-between text-[#666666] dark:text-[#A1A1AA]">
                <span>Taxa de entrega</span>
                <span className="tabular-nums">{formatMoney(order.deliveryFee, currencySymbol)}</span>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Desconto{order.promoCode ? ` (${order.promoCode})` : ''}</span>
                <span className="tabular-nums">-{formatMoney(order.discount, currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 text-[15px] font-bold text-[#171717] dark:text-white">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(order.grandTotal, currencySymbol)}</span>
            </div>
            <p className="text-[11.5px] text-[#8C8C8C] text-center pt-2">
              Obrigado pela preferência na {storeName}.
            </p>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-[#EFEFEF] dark:border-[#2C2E35] bg-[#FAFAFA] dark:bg-[#191A1E] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9.5 px-3.5 rounded-lg border border-[#DCDCDC] dark:border-[#383B44] bg-white dark:bg-[#25272E] text-[13px] font-semibold text-[#171717] dark:text-white inline-flex items-center gap-1.5 hover:bg-[#F5F5F5] dark:hover:bg-[#32353E] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={onViewActiveOrders}
            className="h-9.5 px-3.5 rounded-lg border border-[#DCDCDC] dark:border-[#383B44] bg-white dark:bg-[#25272E] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#32353E] transition-colors cursor-pointer whitespace-nowrap"
          >
            Ver Entregas
          </button>
          <button
            type="button"
            onClick={onClose}
            className="sweetco-cta flex-1 h-9.5 rounded-lg text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Novo Pedido
          </button>
        </div>
      </div>
    </div>
  );
}
