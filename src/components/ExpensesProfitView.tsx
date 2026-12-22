import { useMemo, useState } from 'react';
import {
  Download,
  Plus,
  Receipt,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  ExpenseCategory,
  ExpenseRecord,
  OrderRecord,
  PaymentMethod,
  ProductItem,
} from '../types/pos';
import { EXPENSE_CATEGORIES } from '../data/seedData';
import { computeFinancials, downloadCsv, formatMoney } from '../utils/format';

interface ExpensesProfitViewProps {
  orders: OrderRecord[];
  products: ProductItem[];
  expenses: ExpenseRecord[];
  currencySymbol: string;
  onAddExpense: (payload: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    paymentMethod: PaymentMethod;
  }) => void;
  onDeleteExpense: (id: string) => void;
  onGoToPrices: () => void;
}

export function ExpensesProfitView({
  orders,
  products,
  expenses,
  currencySymbol,
  onAddExpense,
  onDeleteExpense,
  onGoToPrices,
}: ExpensesProfitViewProps) {
  const [category, setCategory] = useState<ExpenseCategory>('Combustível');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Dinheiro');
  const [formError, setFormError] = useState('');

  const [filterCat, setFilterCat] = useState<'Todas' | ExpenseCategory>('Todas');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fin = useMemo(
    () => computeFinancials(orders, products, expenses),
    [orders, products, expenses]
  );

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of expenses) {
      map[e.category] = (map[e.category] || 0) + e.amount;
    }
    return Object.entries(map)
      .map(([cat, total]) => ({ cat, total }))
      .sort((a, b) => b.total - a.total);
  }, [expenses]);

  const maxCatTotal = useMemo(
    () => Math.max(1, ...byCategory.map((b) => b.total)),
    [byCategory]
  );

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (filterCat !== 'Todas' && e.category !== filterCat) return false;
      if (!q) return true;
      return (
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [expenses, filterCat, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = amountInput.replace(/\s+/g, '').replace(/\./g, '').replace(',', '.');
    const amount = Number(cleaned);
    if (!description.trim()) {
      setFormError('Descreva a despesa.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Informe um valor válido maior que zero.');
      return;
    }
    onAddExpense({
      category,
      description: description.trim(),
      amount,
      paymentMethod,
    });
    setDescription('');
    setAmountInput('');
    setFormError('');
  };

  const handleExportCsv = () => {
    downloadCsv('sweetgas-despesas-lucro.csv', [
      ['Data', 'Categoria', 'Descrição', 'Pagamento', 'Valor (Kz)', 'Operador'],
      ...expenses.map((e) => [
        e.dateLabel,
        e.category,
        e.description,
        e.paymentMethod,
        String(e.amount),
        e.operator,
      ]),
    ]);
  };

  const isPositiveNet = fin.netProfit >= 0;

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Despesas e Lucro
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Controle despesas operacionais e acompanhe o lucro líquido a partir do preço de compra e venda.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToPrices}
            className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] cursor-pointer whitespace-nowrap"
          >
            Editar Preços Compra/Venda
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Faturamento (Vendas)
          </p>
          <p className="text-[23px] font-bold tabular-nums text-[#171717] dark:text-white mt-1 tracking-[-0.02em]">
            {formatMoney(fin.totalRevenue, currencySymbol)}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1 tabular-nums">
            {orders.length} pedido(s) registados
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Custo de Compra (Botijas)
          </p>
          <p className="text-[23px] font-bold tabular-nums text-[#171717] dark:text-white mt-1 tracking-[-0.02em]">
            {formatMoney(fin.totalCost, currencySymbol)}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1 tabular-nums">
            Lucro bruto: {formatMoney(fin.grossProfit, currencySymbol)} ({fin.grossMarginPct.toFixed(1)}%)
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Total de Despesas
          </p>
          <p className="text-[23px] font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1 tracking-[-0.02em]">
            -{formatMoney(fin.totalExpenses, currencySymbol)}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1 tabular-nums">
            {expenses.length} lançamento(s)
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
              Lucro Líquido
            </p>
            {isPositiveNet ? (
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            )}
          </div>
          <p
            className={`text-[23px] font-bold tabular-nums mt-1 tracking-[-0.02em] ${
              isPositiveNet
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(fin.netProfit, currencySymbol)}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1">
            Lucro bruto menos despesas
          </p>
        </div>
      </div>

      {/* Formulário + Demonstrativo */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 space-y-4"
        >
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#171717] dark:text-white">
              Registar Nova Despesa
            </h2>
            <p className="text-[12.5px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
              Saídas de combustível, fretes, manutenção, salários ou renda.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                Método de Pagamento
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
                Descrição *
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setFormError('');
                }}
                placeholder="Ex.: Gasolina motorizada entrega"
                className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                Valor ({currencySymbol}) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setFormError('');
                }}
                placeholder="Ex.: 2500"
                className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13.5px] font-semibold tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              />
            </div>
          </div>

          {formError && (
            <p className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="sweetco-cta h-9.5 px-5 rounded-lg text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registar Despesa
            </button>
          </div>
        </form>

        {/* Demonstrativo simples de resultado + categorias */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5">
            <h2 className="text-[15px] font-semibold text-[#171717] dark:text-white mb-3">
              Resumo de Lucro
            </h2>
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#595959] dark:text-[#A1A1AA]">Vendas (produtos + entregas)</span>
                <span className="tabular-nums font-medium text-[#171717] dark:text-white">
                  {formatMoney(fin.totalRevenue, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#595959] dark:text-[#A1A1AA]">(−) Custo de compra</span>
                <span className="tabular-nums font-medium text-[#595959] dark:text-[#D4D4D8]">
                  -{formatMoney(fin.totalCost, currencySymbol)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#F2F2F2] dark:border-[#2C2F37] flex justify-between gap-2 font-semibold">
                <span className="text-[#171717] dark:text-white">Lucro Bruto</span>
                <span className="tabular-nums text-[#171717] dark:text-white">
                  {formatMoney(fin.grossProfit, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#595959] dark:text-[#A1A1AA]">(−) Despesas operacionais</span>
                <span className="tabular-nums font-medium text-rose-600 dark:text-rose-400">
                  -{formatMoney(fin.totalExpenses, currencySymbol)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#E8E8E8] dark:border-[#34373F] flex justify-between gap-2 text-[14.5px] font-bold">
                <span className="text-[#171717] dark:text-white">Lucro Líquido</span>
                <span
                  className={`tabular-nums ${
                    isPositiveNet
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(fin.netProfit, currencySymbol)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5">
            <h2 className="text-[15px] font-semibold text-[#171717] dark:text-white mb-3">
              Despesas por Categoria
            </h2>
            {byCategory.length === 0 ? (
              <p className="text-[12.5px] text-[#8C8C8C]">Sem despesas lançadas.</p>
            ) : (
              <div className="space-y-3">
                {byCategory.map((item) => (
                  <div key={item.cat}>
                    <div className="flex justify-between text-[12.5px] mb-1">
                      <span className="font-medium text-[#262626] dark:text-[#E4E4E7]">
                        {item.cat}
                      </span>
                      <span className="tabular-nums font-semibold text-[#171717] dark:text-white">
                        {formatMoney(item.total, currencySymbol)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F1F1F1] dark:bg-[#2B2E36] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F96B28]"
                        style={{ width: `${Math.max(6, (item.total / maxCatTotal) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lista de Despesas */}
      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFEF] dark:border-[#2C2F37] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-[#171717] dark:text-white">
            Histórico de Despesas
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value as 'Todas' | ExpenseCategory)}
              aria-label="Filtrar por categoria"
              className="h-8.5 px-2.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[12.5px]"
            >
              <option value="Todas">Todas as categorias</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C8C8C] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar despesa..."
                className="h-8.5 w-44 pl-8 pr-2.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[12.5px]"
              />
            </div>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt className="w-6 h-6 mx-auto text-[#8C8C8C] mb-2" />
            <p className="text-[13.5px] font-medium text-[#525252] dark:text-[#A1A1AA]">
              Nenhuma despesa encontrada.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#EFEFEF] dark:border-[#2C2F37] text-[12px] text-[#737373]">
                  <th className="py-2.5 px-5 font-medium">Data</th>
                  <th className="py-2.5 px-4 font-medium">Categoria</th>
                  <th className="py-2.5 px-4 font-medium">Descrição</th>
                  <th className="py-2.5 px-4 font-medium">Pagamento</th>
                  <th className="py-2.5 px-4 font-medium text-right">Valor</th>
                  <th className="py-2.5 px-4 w-24" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#262930]">
                    <td className="py-3 px-5 whitespace-nowrap tabular-nums text-[#737373]">
                      {exp.dateLabel}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-medium text-[#171717] dark:text-white">
                      {exp.category}
                    </td>
                    <td className="py-3 px-4 text-[#525252] dark:text-[#D4D4D8]">
                      {exp.description}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#737373] dark:text-[#A1A1AA]">
                      {exp.paymentMethod}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                      -{formatMoney(exp.amount, currencySymbol)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === exp.id ? (
                        <div className="inline-flex items-center gap-1.5 text-[11.5px]">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteExpense(exp.id);
                              setConfirmDeleteId(null);
                            }}
                            className="font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[#737373] cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(exp.id)}
                          aria-label="Remover despesa"
                          className="p-1.5 rounded-md text-[#8C8C8C] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
