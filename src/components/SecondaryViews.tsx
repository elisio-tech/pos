import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Keyboard,
  RotateCcw,
  Search,
  Tag,
  Users,
} from 'lucide-react';
import type {
  CashLogEntry,
  CylinderColor,
  CylinderStock,
  OrderRecord,
  ProductItem,
  PromoCode,
  StoreSettings,
} from '../types/pos';
import { CYLINDER_META } from '../data/seedData';
import {
  downloadCsv,
  formatMoney,
  formatRelativeTime,
} from '../utils/format';
import { SafeImage } from './SafeImage';

/* ----------------------------- 1. Painel ----------------------------- */

export function DashboardView({
  orders,
  cylinderStock,
  currencySymbol,
  onGoToPOS,
  onGoToStock,
}: {
  orders: OrderRecord[];
  cylinderStock: CylinderStock[];
  currencySymbol: string;
  onGoToPOS: () => void;
  onGoToStock: () => void;
}) {
  const totalRevenue = orders.reduce((s, o) => s + o.grandTotal, 0);
  const totalFull = cylinderStock.reduce((s, c) => s + c.full, 0);
  const totalEmpty = cylinderStock.reduce((s, c) => s + c.empty, 0);
  const pendingDeliveries = orders.filter(
    (o) => o.orderType === 'Entrega' && o.status !== 'Pago' && o.status !== 'Entregue'
  ).length;

  const salesByColor = useMemo(() => {
    const res: Record<CylinderColor, { qty: number; rev: number }> = {
      laranja: { qty: 0, rev: 0 },
      azul: { qty: 0, rev: 0 },
      verde: { qty: 0, rev: 0 },
    };
    for (const o of orders) {
      for (const item of o.items) {
        if (item.cylinderColor) {
          res[item.cylinderColor].qty += item.quantity;
          res[item.cylinderColor].rev += item.unitPrice * item.quantity;
        }
      }
    }
    return res;
  }, [orders]);

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Painel
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Resumo diário da agência de gás — Laranja, Azul e Verde.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToStock}
            className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] transition-colors cursor-pointer"
          >
            Controle de Stock
          </button>
          <button
            type="button"
            onClick={onGoToPOS}
            className="sweetco-cta h-9 px-4 rounded-lg text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            Novo Pedido
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Faturamento Hoje', value: formatMoney(totalRevenue, currencySymbol), note: `${orders.length} pedidos registados` },
          { label: 'Botijas Cheias', value: String(totalFull), note: 'Disponíveis para venda' },
          { label: 'Botijas Vazias', value: String(totalEmpty), note: 'Para envio à recarga' },
          { label: 'Entregas Ativas', value: String(pendingDeliveries), note: 'Pendentes ou em rota' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4"
          >
            <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
              {kpi.label}
            </p>
            <p className="text-[24px] font-bold tabular-nums text-[#171717] dark:text-white mt-1 tracking-[-0.02em]">
              {kpi.value}
            </p>
            <p className="text-[11.5px] text-[#8C8C8C] mt-1">{kpi.note}</p>
          </div>
        ))}
      </div>

      {/* Resumo das 3 botijas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cylinderStock.map((cyl) => {
          const meta = CYLINDER_META[cyl.color];
          const sold = salesByColor[cyl.color];
          const isLow = cyl.full <= cyl.minFull;
          return (
            <div
              key={cyl.color}
              className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4 flex gap-3.5 items-center"
            >
              <SafeImage
                src={cyl.image}
                alt={cyl.label}
                className="w-18 h-18 rounded-lg object-cover shrink-0 bg-[#EAECEF]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-bold text-[#171717] dark:text-white truncate">
                    {cyl.label}
                  </h2>
                  <span
                    className={`text-[11px] font-semibold ${
                      isLow ? 'text-[#C2410C] dark:text-[#FB8B47]' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isLow ? 'Baixo' : 'OK'}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#525252] dark:text-[#D4D4D8] tabular-nums mt-0.5">
                  {cyl.full} cheias · {cyl.empty} vazias
                </p>
                <p className="text-[11.5px] text-[#737373] dark:text-[#9CA3AF] tabular-nums mt-1">
                  Recarga: <strong style={{ color: meta.swatch }}>{formatMoney(cyl.refillPrice, currencySymbol)}</strong> · {sold.qty} vendidas
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Últimos pedidos */}
      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFEF] dark:border-[#2C2E35]">
          <h2 className="text-[15px] font-bold text-[#171717] dark:text-white">
            Pedidos Recentes
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#EFEFEF] dark:border-[#2C2E35] text-[12px] text-[#737373]">
                <th className="py-2.5 px-5 font-medium">Pedido</th>
                <th className="py-2.5 px-4 font-medium">Cliente</th>
                <th className="py-2.5 px-4 font-medium">Atendimento</th>
                <th className="py-2.5 px-4 font-medium">Estado</th>
                <th className="py-2.5 px-4 font-medium">Tempo</th>
                <th className="py-2.5 px-5 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
              {orders.slice(0, 6).map((o) => (
                <tr key={o.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#26282F]">
                  <td className="py-3 px-5 font-mono font-medium text-[#171717] dark:text-white tabular-nums">
                    #{o.orderNumber}
                  </td>
                  <td className="py-3 px-4 text-[#262626] dark:text-[#E4E4E7]">
                    {o.customerName || 'Cliente avulso'}
                  </td>
                  <td className="py-3 px-4 text-[#666666] dark:text-[#A1A1AA]">
                    {o.orderType} · {o.paymentMethod}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#262626] dark:text-[#E4E4E7]">
                    {o.status}
                  </td>
                  <td className="py-3 px-4 text-[#737373] dark:text-[#9CA3AF] tabular-nums">
                    {formatRelativeTime(o.createdAt)}
                  </td>
                  <td className="py-3 px-5 text-right font-semibold tabular-nums text-[#171717] dark:text-white">
                    {formatMoney(o.grandTotal, currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- 2. Relatórios de Vendas ----------------------------- */

export function SalesReportsView({
  orders,
  currencySymbol,
}: {
  orders: OrderRecord[];
  currencySymbol: string;
}) {
  const byType = useMemo(() => {
    const map: Record<string, { label: string; qty: number; revenue: number }> = {
      'Botija Laranja': { label: 'Botija Laranja (mais barata)', qty: 0, revenue: 0 },
      'Botija Azul': { label: 'Botija Azul', qty: 0, revenue: 0 },
      'Botija Verde': { label: 'Botija Verde', qty: 0, revenue: 0 },
      'Acessórios': { label: 'Acessórios & Serviços', qty: 0, revenue: 0 },
    };
    for (const o of orders) {
      for (const item of o.items) {
        const key =
          item.cylinderColor === 'laranja'
            ? 'Botija Laranja'
            : item.cylinderColor === 'azul'
              ? 'Botija Azul'
              : item.cylinderColor === 'verde'
                ? 'Botija Verde'
                : 'Acessórios';
        map[key].qty += item.quantity;
        map[key].revenue += item.unitPrice * item.quantity;
        for (const a of item.addOns) {
          map['Acessórios'].revenue += a.price * item.quantity;
        }
      }
    }
    return Object.values(map);
  }, [orders]);

  const totalRevenue = orders.reduce((s, o) => s + o.grandTotal, 0);
  const totalDeliveryFees = orders.reduce((s, o) => s + o.deliveryFee, 0);
  const totalDiscount = orders.reduce((s, o) => s + o.discount, 0);

  const handleExport = () => {
    const rows = [
      ['Pedido', 'Cliente', 'Atendimento', 'Pagamento', 'Estado', 'Subtotal', 'Entrega', 'Desconto', 'Total'],
      ...orders.map((o) => [
        o.orderNumber,
        o.customerName || 'Avulso',
        o.orderType,
        o.paymentMethod,
        o.status,
        o.subtotal.toFixed(2),
        o.deliveryFee.toFixed(2),
        o.discount.toFixed(2),
        o.grandTotal.toFixed(2),
      ]),
    ];
    downloadCsv('sweetgas-relatorio-vendas.csv', rows);
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Relatórios de Vendas
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Faturamento por cor de botija, taxas de entrega e descontos aplicados.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="h-9 px-3.5 rounded-lg border border-[#DCDCDC] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white inline-flex items-center gap-2 hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] text-[#737373]">Receita Bruta</p>
          <p className="text-[24px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
            {formatMoney(totalRevenue, currencySymbol)}
          </p>
        </div>
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] text-[#737373]">Taxas de Entrega</p>
          <p className="text-[24px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
            {formatMoney(totalDeliveryFees, currencySymbol)}
          </p>
        </div>
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] text-[#737373]">Descontos em Cupons</p>
          <p className="text-[24px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            -{formatMoney(totalDiscount, currencySymbol)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFEF] dark:border-[#2C2E35]">
          <h2 className="text-[15px] font-bold text-[#171717] dark:text-white">
            Vendas por Tipo de Botija
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#EFEFEF] dark:border-[#2C2E35] text-[12px] text-[#737373]">
                <th className="py-2.5 px-5 font-medium">Produto</th>
                <th className="py-2.5 px-4 font-medium text-right">Unidades</th>
                <th className="py-2.5 px-5 font-medium text-right">Receita</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
              {byType.map((row) => (
                <tr key={row.label}>
                  <td className="py-3 px-5 font-medium text-[#171717] dark:text-white">
                    {row.label}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#595959] dark:text-[#A1A1AA]">
                    {row.qty}
                  </td>
                  <td className="py-3 px-5 text-right tabular-nums font-semibold text-[#171717] dark:text-white">
                    {formatMoney(row.revenue, currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- 3. Preços e Catálogo ----------------------------- */

export function MenuManagementView({
  products,
  currencySymbol,
  onToggleAvailability,
  onUpdatePrice,
}: {
  products: ProductItem[];
  currencySymbol: string;
  onToggleAvailability: (id: string) => void;
  onUpdatePrice: (id: string, price: number) => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-5">
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
          Preços e Catálogo
        </h1>
        <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
          Ajuste preços de recarga, botija nova ou pause produtos em tempo real.
        </p>
      </div>

      <div className="relative max-w-xs">
        <Search className="w-4 h-4 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar produtos..."
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13px]"
        />
      </div>

      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#EFEFEF] dark:border-[#2C2E35] text-[12px] text-[#737373]">
                <th className="py-2.5 px-5 font-medium">Produto</th>
                <th className="py-2.5 px-4 font-medium">Modalidade</th>
                <th className="py-2.5 px-4 font-medium text-right">Preço ({currencySymbol})</th>
                <th className="py-2.5 px-5 font-medium text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#26282F]">
                  <td className="py-2.5 px-5">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={item.image}
                        alt={item.name}
                        className="w-9 h-9 rounded-lg object-cover shrink-0 bg-[#EAECEF]"
                      />
                      <span className="font-semibold text-[#171717] dark:text-white">
                        {item.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-[#666666] dark:text-[#A1A1AA]">
                    {item.saleMode || item.category}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <input
                      type="number"
                      step="100"
                      min="100"
                      aria-label={`Preço de ${item.name}`}
                      value={item.price}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val) && val > 0) onUpdatePrice(item.id, val);
                      }}
                      className="w-28 h-8 px-2 text-right rounded-md border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#25272E] tabular-nums text-[13px]"
                    />
                  </td>
                  <td className="py-2.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onToggleAvailability(item.id)}
                      className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                        item.available
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100'
                          : 'bg-[#FEECEB] dark:bg-red-500/15 text-[#C6382E] dark:text-red-400 hover:bg-[#FCDAD8]'
                      }`}
                    >
                      {item.available ? 'Ativo' : 'Pausado'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- 4. Turno e Caixa ----------------------------- */

export function ShiftCashLogView({
  entries,
  currencySymbol,
  onAddEntry,
}: {
  entries: CashLogEntry[];
  currencySymbol: string;
  onAddEntry: (type: 'Entrada' | 'Sangria', description: string, amount: number) => void;
}) {
  const [type, setType] = useState<'Entrada' | 'Sangria'>('Entrada');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');

  const balance = entries.reduce((sum, e) => sum + e.amount, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!desc.trim() || !Number.isFinite(num) || num <= 0) return;
    onAddEntry(type, desc.trim(), num);
    setDesc('');
    setAmount('');
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Turno e Caixa
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Saldo esperado em Kwanzas e movimentações do turno.
          </p>
        </div>
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] px-4 py-2 text-right">
          <p className="text-[11px] text-[#737373]">Saldo Esperado em Caixa</p>
          <p className="text-[20px] font-bold tabular-nums text-[#171717] dark:text-white">
            {formatMoney(balance, currencySymbol)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-[12px] font-semibold text-[#525252] dark:text-[#A1A1AA] mb-1">
            Tipo
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'Entrada' | 'Sangria')}
            className="w-full h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px]"
          >
            <option value="Entrada">Entrada</option>
            <option value="Sangria">Sangria</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[12px] font-semibold text-[#525252] dark:text-[#A1A1AA] mb-1">
            Descrição
          </label>
          <input
            type="text"
            required
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Motivo da movimentação"
            className="w-full h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px]"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            step="100"
            min="100"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            aria-label="Valor"
            className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px] tabular-nums"
          />
          <button
            type="submit"
            className="sweetco-cta h-9 px-3.5 rounded-lg text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Registar
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[#EFEFEF] dark:border-[#2C2E35] text-[12px] text-[#737373]">
              <th className="py-2.5 px-5 font-medium">Hora</th>
              <th className="py-2.5 px-4 font-medium">Tipo</th>
              <th className="py-2.5 px-4 font-medium">Descrição</th>
              <th className="py-2.5 px-5 font-medium text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="py-3 px-5 font-mono text-[#737373] tabular-nums">
                  {entry.timestamp}
                </td>
                <td className="py-3 px-4 font-medium text-[#262626] dark:text-[#E4E4E7]">
                  {entry.type}
                </td>
                <td className="py-3 px-4 text-[#595959] dark:text-[#A1A1AA]">
                  {entry.description}
                </td>
                <td
                  className={`py-3 px-5 text-right tabular-nums font-semibold ${
                    entry.amount < 0
                      ? 'text-[#C6382E] dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {entry.amount > 0 ? '+' : ''}
                  {formatMoney(entry.amount, currencySymbol)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ----------------------------- 5. Clientes ----------------------------- */

export function CustomersView({
  orders,
  currencySymbol,
}: {
  orders: OrderRecord[];
  currencySymbol: string;
}) {
  const [query, setQuery] = useState('');
  const customers = useMemo(() => {
    const map: Record<string, { name: string; visits: number; spent: number; lastOrder: string; phone?: string }> = {};
    for (const o of orders) {
      const name = o.customerName?.trim() || 'Cliente avulso';
      const entry = map[name] || {
        name,
        visits: 0,
        spent: 0,
        lastOrder: o.createdAt,
        phone: o.customerPhone,
      };
      entry.visits += 1;
      entry.spent += o.grandTotal;
      if (o.customerPhone && !entry.phone) entry.phone = o.customerPhone;
      if (new Date(o.createdAt) > new Date(entry.lastOrder)) {
        entry.lastOrder = o.createdAt;
      }
      map[name] = entry;
    }
    return Object.values(map)
      .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => b.spent - a.spent);
  }, [orders, query]);

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-5">
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
          Clientes
        </h1>
        <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
          Residências e empresas atendidas pela agência.
        </p>
      </div>

      <div className="relative max-w-xs">
        <Search className="w-4 h-4 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar clientes..."
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#23252B] border border-[#E5E5E5] dark:border-[#34373F] text-[13px]"
        />
      </div>

      {customers.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-[#DCDCDC] dark:border-[#34373F]">
          <Users className="w-6 h-6 mx-auto text-[#8C8C8C] mb-2" />
          <p className="text-[14px] font-medium text-[#525252] dark:text-[#A1A1AA]">
            Nenhum cliente encontrado.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#EFEFEF] dark:border-[#2C2E35] text-[12px] text-[#737373]">
                <th className="py-2.5 px-5 font-medium">Cliente</th>
                <th className="py-2.5 px-4 font-medium">Telefone</th>
                <th className="py-2.5 px-4 font-medium text-right">Pedidos</th>
                <th className="py-2.5 px-4 font-medium">Último Pedido</th>
                <th className="py-2.5 px-5 font-medium text-right">Total Gasto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
              {customers.map((c) => (
                <tr key={c.name}>
                  <td className="py-3 px-5 font-semibold text-[#171717] dark:text-white">
                    {c.name}
                  </td>
                  <td className="py-3 px-4 text-[#666666] dark:text-[#A1A1AA] tabular-nums">
                    {c.phone || '—'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#595959] dark:text-[#A1A1AA]">
                    {c.visits}
                  </td>
                  <td className="py-3 px-4 text-[#737373] dark:text-[#9CA3AF] tabular-nums">
                    {formatRelativeTime(c.lastOrder)}
                  </td>
                  <td className="py-3 px-5 text-right tabular-nums font-semibold text-[#171717] dark:text-white">
                    {formatMoney(c.spent, currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ----------------------------- 6. Configurações ----------------------------- */

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetDemoData,
}: {
  settings: StoreSettings;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  onResetDemoData: () => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
      <div className="max-w-xl space-y-6">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Configurações
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Defina o nome da agência, taxa de entrega padrão e moeda.
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 space-y-4">
          <div>
            <label className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5">
              Nome da Agência
            </label>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => onUpdateSettings({ storeName: e.target.value })}
              className="w-full h-9.5 px-3 rounded-lg border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13.5px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5">
                Taxa de Entrega ({settings.currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={settings.deliveryFee}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (Number.isFinite(v) && v >= 0) {
                    onUpdateSettings({ deliveryFee: v });
                  }
                }}
                className="w-full h-9.5 px-3 rounded-lg border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13.5px] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5">
                Moeda
              </label>
              <select
                value={settings.currencySymbol}
                onChange={(e) => onUpdateSettings({ currencySymbol: e.target.value })}
                className="w-full h-9.5 px-3 rounded-lg border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13.5px]"
              >
                <option value="Kz">AOA (Kz)</option>
                <option value="R$">BRL (R$)</option>
                <option value="$">USD ($)</option>
                <option value="€">EUR (€)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F2F2F2] dark:border-[#2C2E35]">
            <div>
              <label className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5">
                Gerente
              </label>
              <input
                type="text"
                value={settings.managerName}
                onChange={(e) => onUpdateSettings({ managerName: e.target.value })}
                className="w-full h-9.5 px-3 rounded-lg border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#262626] dark:text-[#E4E4E7] mb-1.5">
                E-mail
              </label>
              <input
                type="email"
                value={settings.managerEmail}
                onChange={(e) => onUpdateSettings({ managerEmail: e.target.value })}
                className="w-full h-9.5 px-3 rounded-lg border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13.5px]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[14px] font-semibold text-[#171717] dark:text-white">
              Restaurar Dados de Exemplo
            </p>
            <p className="text-[12.5px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
              Repõe os valores iniciais de botijas, stock e pedidos.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemoData}
            className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] text-[12.5px] font-semibold text-[#C6382E] dark:text-red-400 hover:bg-[#FEECEB] dark:hover:bg-red-500/15 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- 7. Central de Ajuda ----------------------------- */

export function HelpCenterView({
  promoCodes,
  currencySymbol,
}: {
  promoCodes: PromoCode[];
  currencySymbol: string;
}) {
  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Central de Ajuda
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Atalhos rápidos e cupons ativos para agilizar o atendimento da agência.
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 space-y-3">
          <h2 className="text-[15px] font-bold text-[#171717] dark:text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#F96B28]" />
            Atalhos de Teclado
          </h2>
          <div className="divide-y divide-[#F2F2F2] dark:divide-[#2C2E35] text-[13px]">
            {[
              { key: '⌘ K / Ctrl K', desc: 'Focar imediatamente na busca de botijas' },
              { key: 'Esc', desc: 'Fechar janelas abertas' },
              { key: 'Enter', desc: 'Aplicar cupom promocional' },
            ].map((item) => (
              <div key={item.key} className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-[#525252] dark:text-[#A1A1AA]">{item.desc}</span>
                <kbd className="px-2 py-0.5 rounded border border-[#E0E0E0] dark:border-[#3A3D47] bg-[#FAFAFA] dark:bg-[#272A31] font-mono text-[11.5px] text-[#171717] dark:text-white whitespace-nowrap">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 space-y-3">
          <h2 className="text-[15px] font-bold text-[#171717] dark:text-white flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#F96B28]" />
            Cupons Ativos
          </h2>
          <div className="divide-y divide-[#F2F2F2] dark:divide-[#2C2E35] text-[13px]">
            {promoCodes.map((p) => (
              <div key={p.code} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono font-semibold text-[#C2410C] dark:text-[#FB8B47]">
                    {p.code}
                  </span>
                  <p className="text-[12px] text-[#737373]">{p.label}</p>
                </div>
                <span className="text-[12px] text-[#737373] tabular-nums">
                  Mín. {formatMoney(p.minSubtotal, currencySymbol)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
