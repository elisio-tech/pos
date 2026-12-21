import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Scale,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type {
  CylinderColor,
  OrderRecord,
  PaymentMethod,
  ReconciliationRecord,
} from '../types/pos';
import { CYLINDER_META } from '../data/seedData';
import { downloadCsv, formatMoney } from '../utils/format';

interface ReconciliationViewProps {
  orders: OrderRecord[];
  reconciliations: ReconciliationRecord[];
  currencySymbol: string;
  operatorName: string;
  onSaveReconciliation: (record: Omit<ReconciliationRecord, 'id' | 'createdAt' | 'dateLabel' | 'operator'>) => void;
  onDeleteReconciliation: (id: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Dinheiro', 'Multicaixa', 'Transferência'];

function isSameLocalDay(isoString: string, ref: Date): boolean {
  const d = new Date(isoString);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

function parseAmount(raw: string): number {
  if (!raw.trim()) return 0;
  const cleaned = raw.replace(/\s+/g, '').replace(/\./g, '').replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function ReconciliationView({
  orders,
  reconciliations,
  currencySymbol,
  onSaveReconciliation,
  onDeleteReconciliation,
}: ReconciliationViewProps) {
  const [mode, setMode] = useState<'total' | 'payment'>('payment');
  const [singleTotalInput, setSingleTotalInput] = useState('');
  const [paymentInputs, setPaymentInputs] = useState<Record<PaymentMethod, string>>({
    Dinheiro: '',
    Multicaixa: '',
    Transferência: '',
  });
  const [countedCylindersInput, setCountedCylindersInput] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayLabel = useMemo(
    () =>
      today.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    [today]
  );

  const todayOrders = useMemo(
    () => orders.filter((o) => isSameLocalDay(o.createdAt, today)),
    [orders, today]
  );

  const summary = useMemo(() => {
    const expectedByPayment: Record<PaymentMethod, number> = {
      Dinheiro: 0,
      Multicaixa: 0,
      Transferência: 0,
    };
    const countByPayment: Record<PaymentMethod, number> = {
      Dinheiro: 0,
      Multicaixa: 0,
      Transferência: 0,
    };
    const byColor: Record<CylinderColor, { qty: number; rev: number }> = {
      laranja: { qty: 0, rev: 0 },
      azul: { qty: 0, rev: 0 },
      verde: { qty: 0, rev: 0 },
    };

    let expectedTotal = 0;
    let expectedCylinders = 0;
    let totalDeliveryFees = 0;

    for (const o of todayOrders) {
      expectedTotal += o.grandTotal;
      totalDeliveryFees += o.deliveryFee;
      expectedByPayment[o.paymentMethod] += o.grandTotal;
      countByPayment[o.paymentMethod] += 1;

      for (const item of o.items) {
        if (item.cylinderColor) {
          expectedCylinders += item.quantity;
          byColor[item.cylinderColor].qty += item.quantity;
          byColor[item.cylinderColor].rev += item.unitPrice * item.quantity;
        }
      }
    }

    return {
      expectedTotal,
      expectedByPayment,
      countByPayment,
      expectedCylinders,
      totalDeliveryFees,
      byColor,
    };
  }, [todayOrders]);

  const countedByPayment: Record<PaymentMethod, number> = useMemo(() => {
    if (mode === 'payment') {
      return {
        Dinheiro: parseAmount(paymentInputs.Dinheiro),
        Multicaixa: parseAmount(paymentInputs.Multicaixa),
        Transferência: parseAmount(paymentInputs.Transferência),
      };
    }
    return { Dinheiro: 0, Multicaixa: 0, Transferência: 0 };
  }, [mode, paymentInputs]);

  const hasAnyInput =
    mode === 'total'
      ? singleTotalInput.trim() !== ''
      : PAYMENT_METHODS.some((m) => paymentInputs[m].trim() !== '');

  const countedTotal = useMemo(() => {
    if (mode === 'total') return parseAmount(singleTotalInput);
    return (
      countedByPayment.Dinheiro +
      countedByPayment.Multicaixa +
      countedByPayment.Transferência
    );
  }, [mode, singleTotalInput, countedByPayment]);

  const difference = countedTotal - summary.expectedTotal;
  const status: 'Certo' | 'Sobra' | 'Falta' =
    Math.abs(difference) < 0.01 ? 'Certo' : difference > 0 ? 'Sobra' : 'Falta';

  const countedCylinders = countedCylindersInput.trim()
    ? Math.max(0, Math.floor(Number(countedCylindersInput) || 0))
    : undefined;

  const cylDiff =
    countedCylinders !== undefined ? countedCylinders - summary.expectedCylinders : null;

  const handleResetForm = () => {
    setSingleTotalInput('');
    setPaymentInputs({ Dinheiro: '', Multicaixa: '', Transferência: '' });
    setCountedCylindersInput('');
    setNote('');
    setFormError('');
  };

  const handleFillExpected = () => {
    if (mode === 'total') {
      setSingleTotalInput(String(summary.expectedTotal));
    } else {
      setPaymentInputs({
        Dinheiro: String(summary.expectedByPayment.Dinheiro),
        Multicaixa: String(summary.expectedByPayment.Multicaixa),
        Transferência: String(summary.expectedByPayment.Transferência),
      });
    }
    setCountedCylindersInput(String(summary.expectedCylinders));
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnyInput) {
      setFormError('Informe o valor contado hoje antes de registar a reconciliação.');
      return;
    }

    onSaveReconciliation({
      expectedTotal: summary.expectedTotal,
      countedTotal,
      difference,
      expectedByPayment: summary.expectedByPayment,
      countedByPayment:
        mode === 'payment'
          ? countedByPayment
          : { Dinheiro: countedTotal, Multicaixa: 0, Transferência: 0 },
      expectedCylinders: summary.expectedCylinders,
      countedCylinders,
      ordersCount: todayOrders.length,
      status,
      note: note.trim(),
    });

    handleResetForm();
  };

  const handleExportCsv = () => {
    downloadCsv('reconciliacao-sweetgas.csv', [
      ['Data', 'Pedidos', 'Esperado (Kz)', 'Contado (Kz)', 'Diferença (Kz)', 'Estado', 'Botijas Esperadas', 'Botijas Contadas', 'Operador', 'Observação'],
      ...reconciliations.map((r) => [
        r.dateLabel,
        String(r.ordersCount),
        String(r.expectedTotal),
        String(r.countedTotal),
        String(r.difference),
        r.status,
        String(r.expectedCylinders),
        r.countedCylinders !== undefined ? String(r.countedCylinders) : '',
        r.operator,
        r.note,
      ]),
    ]);
  };

  const diffTone = !hasAnyInput
    ? 'text-[#737373] dark:text-[#A1A1AA]'
    : status === 'Certo'
      ? 'text-emerald-600 dark:text-emerald-400'
      : status === 'Sobra'
        ? 'text-sky-600 dark:text-sky-400'
        : 'text-rose-600 dark:text-rose-400';

  const statusBannerStyle = !hasAnyInput
    ? 'bg-[#F8F8F8] dark:bg-[#1E2025] border-[#EAEAEA] dark:border-[#2E3139]'
    : status === 'Certo'
      ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
      : status === 'Sobra'
        ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30'
        : 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30';

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Contagem e Reconciliação
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5 capitalize">
            {todayLabel} · Compare o valor contado com o total esperado pelo sistema.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Esperado pelo Sistema
          </p>
          <p className="text-[24px] font-bold tabular-nums text-[#171717] dark:text-white mt-1 tracking-[-0.02em]">
            {formatMoney(summary.expectedTotal, currencySymbol)}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1 tabular-nums">
            {todayOrders.length} pedidos hoje · {summary.expectedCylinders} botijas
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Total Contado Hoje
          </p>
          <p className="text-[24px] font-bold tabular-nums text-[#171717] dark:text-white mt-1 tracking-[-0.02em]">
            {hasAnyInput ? formatMoney(countedTotal, currencySymbol) : '—'}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1">
            {mode === 'payment' ? 'Soma por método de pagamento' : 'Valor total informado'}
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Diferença
          </p>
          <p className={`text-[24px] font-bold tabular-nums mt-1 tracking-[-0.02em] ${diffTone}`}>
            {hasAnyInput
              ? `${difference > 0 ? '+' : ''}${formatMoney(difference, currencySymbol)}`
              : '—'}
          </p>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1">
            Contado menos esperado
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Estado da Conferência
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            {!hasAnyInput ? (
              <>
                <Scale className="w-5 h-5 text-[#8C8C8C]" />
                <span className="text-[18px] font-bold text-[#737373] dark:text-[#A1A1AA]">
                  Aguardando
                </span>
              </>
            ) : status === 'Certo' ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-[18px] font-bold text-emerald-600 dark:text-emerald-400">
                  Caixa Certo
                </span>
              </>
            ) : status === 'Sobra' ? (
              <>
                <TrendingUp className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span className="text-[18px] font-bold text-sky-600 dark:text-sky-400">
                  Sobra
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                <span className="text-[18px] font-bold text-rose-600 dark:text-rose-400">
                  Falta
                </span>
              </>
            )}
          </div>
          <p className="text-[11.5px] text-[#8C8C8C] mt-1">
            {reconciliations.length} conferências no histórico
          </p>
        </div>
      </div>

      {/* Área principal: Formulário + Resumo do Sistema */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#171717] dark:text-white">
                Registar Contagem de Hoje
              </h2>
              <p className="text-[12.5px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
                Insira os valores reais apurados para comparar com as vendas registadas.
              </p>
            </div>
            <div className="inline-flex items-center bg-[#F4F4F5] dark:bg-[#25272E] p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('payment')}
                className={`px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'payment'
                    ? 'bg-white dark:bg-[#32353E] text-[#171717] dark:text-white shadow-xs'
                    : 'text-[#666666] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                Por Pagamento
              </button>
              <button
                type="button"
                onClick={() => setMode('total')}
                className={`px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'total'
                    ? 'bg-white dark:bg-[#32353E] text-[#171717] dark:text-white shadow-xs'
                    : 'text-[#666666] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                Total Único
              </button>
            </div>
          </div>

          {mode === 'payment' ? (
            <div className="space-y-3">
              {PAYMENT_METHODS.map((method) => {
                const expectedVal = summary.expectedByPayment[method];
                const countedVal = countedByPayment[method];
                const hasVal = paymentInputs[method].trim() !== '';
                const delta = countedVal - expectedVal;
                return (
                  <div
                    key={method}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:items-center p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#1A1C21] border border-[#EFEFEF] dark:border-[#2C2F37]"
                  >
                    <div className="sm:col-span-4">
                      <p className="text-[13.5px] font-semibold text-[#171717] dark:text-white">
                        {method}
                      </p>
                      <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA] tabular-nums">
                        Esperado: {formatMoney(expectedVal, currencySymbol)}
                      </p>
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={paymentInputs[method]}
                        onChange={(e) => {
                          setPaymentInputs((prev) => ({ ...prev, [method]: e.target.value }));
                          setFormError('');
                        }}
                        placeholder={`Ex.: ${expectedVal}`}
                        aria-label={`Valor contado em ${method}`}
                        className="w-full h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13.5px] font-semibold tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                      />
                    </div>
                    <div className="sm:col-span-3 sm:text-right">
                      {hasVal ? (
                        <span
                          className={`text-[12px] font-semibold tabular-nums ${
                            Math.abs(delta) < 0.01
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : delta > 0
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {Math.abs(delta) < 0.01
                            ? 'Certo'
                            : `${delta > 0 ? '+' : ''}${formatMoney(delta, currencySymbol)}`}
                        </span>
                      ) : (
                        <span className="text-[11.5px] text-[#8C8C8C]">Pendente</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <label
                htmlFor="single-total-count"
                className="block text-[12.5px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1.5"
              >
                Total vendido hoje (contado por si em {currencySymbol})
              </label>
              <input
                id="single-total-count"
                type="text"
                inputMode="decimal"
                value={singleTotalInput}
                onChange={(e) => {
                  setSingleTotalInput(e.target.value);
                  setFormError('');
                }}
                placeholder={`Esperado pelo sistema: ${summary.expectedTotal}`}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#191B20] text-[16px] font-bold tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              />
            </div>
          )}

          {/* Contagem opcional de botijas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="cyl-count"
                className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1"
              >
                Botijas vendidas (contagem opcional)
              </label>
              <input
                id="cyl-count"
                type="number"
                min={0}
                value={countedCylindersInput}
                onChange={(e) => setCountedCylindersInput(e.target.value)}
                placeholder={`Sistema espera ${summary.expectedCylinders}`}
                className="w-full h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#191B20] text-[13px] tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              />
              {cylDiff !== null && (
                <p
                  className={`text-[11.5px] mt-1 font-medium tabular-nums ${
                    cylDiff === 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {cylDiff === 0
                    ? 'Quantidade de botijas confere com o sistema.'
                    : `Diferença de ${cylDiff > 0 ? '+' : ''}${cylDiff} botija(s).`}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rec-note"
                className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1"
              >
                Observação / Justificativa
              </label>
              <input
                id="rec-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex.: Troco retido, recibo pendente..."
                className="w-full h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#191B20] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
              />
            </div>
          </div>

          {/* Resultado da comparação */}
          <div className={`rounded-xl border p-4 ${statusBannerStyle}`}>
            <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
              <div>
                <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA]">Sistema espera</p>
                <p className="text-[15px] font-bold tabular-nums text-[#171717] dark:text-white mt-0.5">
                  {formatMoney(summary.expectedTotal, currencySymbol)}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA]">Você contou</p>
                <p className="text-[15px] font-bold tabular-nums text-[#171717] dark:text-white mt-0.5">
                  {hasAnyInput ? formatMoney(countedTotal, currencySymbol) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA]">Diferença</p>
                <p className={`text-[15px] font-bold tabular-nums mt-0.5 ${diffTone}`}>
                  {hasAnyInput
                    ? Math.abs(difference) < 0.01
                      ? '0,00 ' + currencySymbol
                      : `${difference > 0 ? '+' : ''}${formatMoney(difference, currencySymbol)}`
                    : '—'}
                </p>
              </div>
            </div>
          </div>

          {formError && (
            <p className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFillExpected}
                className="h-9 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[12.5px] font-medium text-[#525252] dark:text-[#D4D4D8] hover:text-[#171717] dark:hover:text-white cursor-pointer"
              >
                Preencher esperado
              </button>
              <button
                type="button"
                onClick={handleResetForm}
                className="h-9 px-3 rounded-lg text-[12.5px] font-medium text-[#737373] hover:text-[#171717] dark:hover:text-white cursor-pointer"
              >
                Limpar
              </button>
            </div>
            <button
              type="submit"
              className="sweetco-cta h-10 px-5 rounded-lg text-white text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              Registar Reconciliação
            </button>
          </div>
        </form>

        {/* Painel direito: Detalhe esperado pelo sistema */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5">
            <h2 className="text-[15px] font-semibold text-[#171717] dark:text-white mb-3">
              Esperado por Pagamento (Hoje)
            </h2>
            <div className="divide-y divide-[#F2F2F2] dark:divide-[#2C2E35]">
              {PAYMENT_METHODS.map((method) => (
                <div key={method} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                  <div>
                    <p className="font-medium text-[#171717] dark:text-white">{method}</p>
                    <p className="text-[11.5px] text-[#8C8C8C] tabular-nums">
                      {summary.countByPayment[method]} pedido(s)
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-[#171717] dark:text-white">
                    {formatMoney(summary.expectedByPayment[method], currencySymbol)}
                  </p>
                </div>
              ))}
              {summary.totalDeliveryFees > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-3 text-[12.5px] text-[#737373] dark:text-[#A1A1AA]">
                  <span>Inclui taxas de entrega</span>
                  <span className="tabular-nums font-medium">
                    {formatMoney(summary.totalDeliveryFees, currencySymbol)}
                  </span>
                </div>
              )}
              <div className="pt-3 flex items-center justify-between gap-3 text-[14px]">
                <span className="font-semibold text-[#171717] dark:text-white">Total Esperado</span>
                <span className="font-bold tabular-nums text-[#171717] dark:text-white">
                  {formatMoney(summary.expectedTotal, currencySymbol)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5">
            <h2 className="text-[15px] font-semibold text-[#171717] dark:text-white mb-3">
              Botijas Vendidas Hoje
            </h2>
            <div className="space-y-2.5">
              {(['laranja', 'azul', 'verde'] as CylinderColor[]).map((color) => {
                const meta = CYLINDER_META[color];
                const stat = summary.byColor[color];
                return (
                  <div
                    key={color}
                    className="flex items-center justify-between gap-3 py-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.swatch }}
                      />
                      <span className="text-[13px] font-medium text-[#171717] dark:text-white">
                        Botija {meta.name}
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-[13px] font-semibold text-[#171717] dark:text-white">
                        {stat.qty} unid.
                      </span>
                      <span className="text-[11.5px] text-[#8C8C8C] ml-2">
                        {formatMoney(stat.rev, currencySymbol)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Histórico de Reconciliações */}
      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F0F0F0] dark:border-[#2C2F37] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[#171717] dark:text-white">
              Histórico de Reconciliações
            </h2>
            <p className="text-[12px] text-[#8C8C8C]">
              Registos de fechamentos e conferências diárias.
            </p>
          </div>
        </div>

        {reconciliations.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-[#8C8C8C]">
            Nenhuma reconciliação registada ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFEFEF] dark:border-[#2C2F37] text-[12px] font-semibold text-[#737373] dark:text-[#A1A1AA]">
                  <th className="py-3 px-4 whitespace-nowrap">Data</th>
                  <th className="py-3 px-4 whitespace-nowrap">Pedidos</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Esperado</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Contado</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Diferença</th>
                  <th className="py-3 px-4 whitespace-nowrap">Estado</th>
                  <th className="py-3 px-4">Observação</th>
                  <th className="py-3 px-4 w-16" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F2F2] dark:divide-[#2A2D35] text-[13px]">
                {reconciliations.map((rec) => {
                  const badge =
                    rec.status === 'Certo'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : rec.status === 'Sobra'
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-rose-700 dark:text-rose-400';
                  return (
                    <tr key={rec.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#262930]">
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-[#171717] dark:text-white tabular-nums">
                        {rec.dateLabel}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums text-[#595959] dark:text-[#A1A1AA]">
                        {rec.ordersCount}
                        {rec.countedCylinders !== undefined && (
                          <span className="text-[11.5px] text-[#8C8C8C] ml-1.5">
                            ({rec.countedCylinders}/{rec.expectedCylinders} bot.)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right tabular-nums text-[#595959] dark:text-[#D4D4D8]">
                        {formatMoney(rec.expectedTotal, currencySymbol)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right tabular-nums font-semibold text-[#171717] dark:text-white">
                        {formatMoney(rec.countedTotal, currencySymbol)}
                      </td>
                      <td className={`py-3 px-4 whitespace-nowrap text-right tabular-nums font-semibold ${badge}`}>
                        {rec.difference > 0 ? '+' : ''}
                        {formatMoney(rec.difference, currencySymbol)}
                      </td>
                      <td className={`py-3 px-4 whitespace-nowrap font-semibold ${badge}`}>
                        {rec.status}
                      </td>
                      <td className="py-3 px-4 text-[#737373] dark:text-[#A1A1AA] max-w-[260px] truncate">
                        {rec.note || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {pendingDeleteId === rec.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteReconciliation(rec.id);
                                setPendingDeleteId(null);
                              }}
                              className="text-[11.5px] font-semibold text-rose-600 hover:underline cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="text-[11.5px] text-[#737373] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(rec.id)}
                            aria-label="Remover registo"
                            className="p-1.5 rounded-md text-[#8C8C8C] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
