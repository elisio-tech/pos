import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, MapPin, Phone, Plus, Truck } from 'lucide-react';
import type { OrderRecord, OrderStatus } from '../types/pos';
import { formatMoney, formatRelativeTime } from '../utils/format';

interface ActiveTicketsViewProps {
  orders: OrderRecord[];
  currencySymbol: string;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onOpenCatalog: () => void;
  onOpenDeliveryModal?: () => void;
  title?: string;
  onlyDeliveries?: boolean;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Pendente: 'Em Rota',
  'Em Rota': 'Entregue',
  Entregue: 'Pago',
  Pago: null,
};

const ACTION_LABEL: Record<OrderStatus, string> = {
  Pendente: 'Enviar para Rota',
  'Em Rota': 'Marcar Entregue',
  Entregue: 'Confirmar Pagamento',
  Pago: 'Pago',
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pendente: 'text-amber-700 dark:text-amber-400',
  'Em Rota': 'text-sky-700 dark:text-sky-400',
  Entregue: 'text-indigo-700 dark:text-indigo-400',
  Pago: 'text-emerald-700 dark:text-emerald-400',
};

export function ActiveTicketsView({
  orders,
  currencySymbol,
  onAdvanceStatus,
  onOpenCatalog,
  onOpenDeliveryModal,
  title,
  onlyDeliveries = false,
}: ActiveTicketsViewProps) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  const baseList = onlyDeliveries ? orders.filter((o) => o.orderType === 'Entrega') : orders;
  const filtered = baseList.filter((o) => (filter === 'all' ? true : o.status === filter));

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6">
      {title && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
              {title}
            </h1>
            <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
              Acompanhe saídas de botijas e atualize o estado de cada entrega.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCatalog}
              className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] cursor-pointer whitespace-nowrap"
            >
              Catálogo
            </button>
            {onOpenDeliveryModal && (
              <button
                type="button"
                onClick={onOpenDeliveryModal}
                className="sweetco-cta h-9 px-4 rounded-lg text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Nova Entrega
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['all', 'Pendente', 'Em Rota', 'Entregue', 'Pago'] as const).map((status) => {
            const count =
              status === 'all'
                ? baseList.length
                : baseList.filter((o) => o.status === status).length;
            const active = filter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#282B33] text-[#171717] dark:text-white border-[#DCDCDC] dark:border-[#404450] font-semibold'
                    : 'bg-[#F5F5F5] dark:bg-[#22242A] text-[#595959] dark:text-[#A1A1AA] border-transparent font-medium hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                {status === 'all' ? 'Todos' : status}
                <span className="ml-1.5 text-[11px] tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        {!title && (
          <div className="flex items-center gap-3">
            {onOpenDeliveryModal && (
              <button
                type="button"
                onClick={onOpenDeliveryModal}
                className="sweetco-cta h-8.5 px-3 rounded-lg text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Entrega
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCatalog}
              className="text-[12.5px] font-semibold text-[#C2410C] dark:text-[#FB8B47] hover:underline cursor-pointer whitespace-nowrap"
            >
              Voltar às Botijas
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-[#DCDCDC] dark:border-[#34373F]">
          <Truck className="w-6 h-6 mx-auto text-[#8C8C8C] mb-2" />
          <p className="text-[14.5px] font-semibold text-[#171717] dark:text-white">
            Nenhum pedido neste estado
          </p>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-1">
            Crie um pedido no catálogo para acompanhar aqui.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-16 lg:pb-4">
          {filtered.map((order) => {
            const nextStatus = NEXT_STATUS[order.status];
            return (
              <div
                key={order.id}
                className="flex flex-col rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4"
              >
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F2F2F2] dark:border-[#2C2E35]">
                  <div className="min-w-0">
                    <p className="font-mono text-[13px] font-semibold text-[#171717] dark:text-white tabular-nums">
                      #{order.orderNumber}
                    </p>
                    <p className="text-[12.5px] text-[#525252] dark:text-[#D4D4D8] font-medium mt-0.5 truncate">
                      {order.customerName || 'Cliente avulso'}
                    </p>
                    <p className="text-[11.5px] text-[#737373] dark:text-[#9CA3AF]">
                      {order.orderType} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-[12px] font-semibold ${STATUS_STYLE[order.status]}`}>
                      {order.status}
                    </span>
                    <p className="text-[11px] text-[#8C8C8C] flex items-center justify-end gap-1 mt-0.5 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(order.createdAt)}
                    </p>
                  </div>
                </div>

                {(order.deliveryAddress || order.customerPhone) && (
                  <div className="py-2.5 border-b border-[#F2F2F2] dark:border-[#2C2E35] space-y-1 text-[12px] text-[#595959] dark:text-[#A1A1AA]">
                    {order.deliveryAddress && (
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F96B28]" />
                        <span>{order.deliveryAddress}</span>
                      </p>
                    )}
                    {order.customerPhone && (
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 shrink-0 text-[#8C8C8C]" />
                        <span>{order.customerPhone}</span>
                      </p>
                    )}
                  </div>
                )}

                <ul className="py-3 space-y-1.5 flex-1 text-[13px]">
                  {order.items.map((item) => (
                    <li key={item.cartItemId} className="flex justify-between gap-2">
                      <span className="text-[#262626] dark:text-[#E4E4E7] truncate">
                        <span className="tabular-nums font-semibold mr-1.5 text-[#737373]">
                          {item.quantity}×
                        </span>
                        {item.name}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-[#F2F2F2] dark:border-[#2C2E35] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#8C8C8C]">Total</p>
                    <p className="text-[15px] font-bold tabular-nums text-[#171717] dark:text-white">
                      {formatMoney(order.grandTotal, currencySymbol)}
                    </p>
                  </div>
                  {nextStatus ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(order.id, nextStatus)}
                      className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-lg bg-[#171717] dark:bg-white text-white dark:text-[#171717] text-[12px] font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                    >
                      {ACTION_LABEL[order.status]}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Finalizado
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
