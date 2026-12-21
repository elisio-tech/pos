import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Download,
  PackagePlus,
  RefreshCw,
} from 'lucide-react';
import type {
  CylinderColor,
  CylinderStock,
  StockMovement,
} from '../types/pos';
import { CYLINDER_META } from '../data/seedData';
import { downloadCsv, formatMoney } from '../utils/format';
import { SafeImage } from './SafeImage';

interface StockControlViewProps {
  cylinderStock: CylinderStock[];
  movements: StockMovement[];
  currencySymbol: string;
  onRestockFull: (color: CylinderColor, qty: number, note: string) => void;
  onRefillEmpties: (color: CylinderColor, qty: number) => void;
  onAdjustStock: (
    color: CylinderColor,
    fullDelta: number,
    emptyDelta: number,
    note: string
  ) => void;
  onGoToOrders: () => void;
}

export function StockControlView({
  cylinderStock,
  movements,
  currencySymbol,
  onRestockFull,
  onRefillEmpties,
  onAdjustStock,
  onGoToOrders,
}: StockControlViewProps) {
  const [filterColor, setFilterColor] = useState<'todas' | CylinderColor>('todas');

  // Form ajuste manual
  const [adjColor, setAdjColor] = useState<CylinderColor>('laranja');
  const [adjType, setAdjType] = useState<
    'repor_cheias' | 'recarregar_vazias' | 'entrada_vazias' | 'saida_avaria'
  >('repor_cheias');
  const [adjQty, setAdjQty] = useState('10');
  const [adjNote, setAdjNote] = useState('');

  const totalFull = cylinderStock.reduce((s, c) => s + c.full, 0);
  const totalEmpty = cylinderStock.reduce((s, c) => s + c.empty, 0);
  const totalCylinders = totalFull + totalEmpty;
  const lowCount = cylinderStock.filter((c) => c.full <= c.minFull).length;

  const filteredMovements = useMemo(
    () =>
      movements.filter((m) =>
        filterColor === 'todas' ? true : m.color === filterColor
      ),
    [movements, filterColor]
  );

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Math.floor(Number(adjQty)));
    if (!Number.isFinite(qty) || qty <= 0) return;
    const note = adjNote.trim();

    if (adjType === 'repor_cheias') {
      onRestockFull(adjColor, qty, note || 'Reposição de camião distribuidor');
    } else if (adjType === 'recarregar_vazias') {
      onRefillEmpties(adjColor, qty);
    } else if (adjType === 'entrada_vazias') {
      onAdjustStock(adjColor, 0, qty, note || 'Entrada manual de vasilhames vazios');
    } else {
      onAdjustStock(adjColor, -qty, 0, note || 'Saída manual / avaria');
    }
    setAdjNote('');
  };

  const handleExportMovements = () => {
    const rows = [
      ['Hora', 'Botija', 'Tipo', 'Delta Cheias', 'Delta Vazias', 'Observação', 'Operador'],
      ...filteredMovements.map((m) => [
        m.timestamp,
        CYLINDER_META[m.color].name,
        m.type,
        String(m.fullDelta),
        String(m.emptyDelta),
        m.note,
        m.operator,
      ]),
    ];
    downloadCsv('sweetgas-movimentacoes-stock.csv', rows);
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Controle de Stock
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Gestão em tempo real de botijas cheias e vazias (Laranja, Azul e Verde).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportMovements}
            className="h-9 px-3.5 rounded-lg border border-[#DCDCDC] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white inline-flex items-center gap-2 hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onGoToOrders}
            className="sweetco-cta h-9 px-4 rounded-lg text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Ir para Pedidos
          </button>
        </div>
      </div>

      {/* KPIs de stock */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Botijas Cheias
          </p>
          <p className="text-[26px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
            {totalFull}
          </p>
          <p className="text-[11.5px] text-emerald-700 dark:text-emerald-400 mt-0.5">
            Prontas para venda
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Botijas Vazias
          </p>
          <p className="text-[26px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
            {totalEmpty}
          </p>
          <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Aguardando recarga
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Total de Vasilhames
          </p>
          <p className="text-[26px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
            {totalCylinders}
          </p>
          <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Em pátio / agência
          </p>
        </div>

        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12.5px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Alertas de Stock
          </p>
          <p
            className={`text-[26px] font-bold tabular-nums mt-1 ${
              lowCount > 0 ? 'text-[#C2410C] dark:text-[#FB8B47]' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {lowCount}
          </p>
          <p className="text-[11.5px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            {lowCount > 0 ? 'Abaixo do mínimo' : 'Todos os níveis OK'}
          </p>
        </div>
      </div>

      {/* 3 Cards das Botijas Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {cylinderStock.map((cyl) => {
          const meta = CYLINDER_META[cyl.color];
          const isLow = cyl.full <= cyl.minFull;
          const fullPct = Math.min(100, Math.round((cyl.full / cyl.capacity) * 100));
          const emptyPct = Math.min(100 - fullPct, Math.round((cyl.empty / cyl.capacity) * 100));

          return (
            <div
              key={cyl.color}
              className="flex flex-col rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden"
            >
              <div className="relative h-[168px] bg-[#EAECEF] dark:bg-[#2A2D35]">
                <SafeImage
                  src={cyl.image}
                  alt={cyl.label}
                  className="w-full h-full object-cover"
                />
                {isLow && (
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#C2410C] text-white text-[11.5px] font-semibold shadow-sm">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Stock Baixo
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-bold text-[#171717] dark:text-white flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.swatch }}
                        aria-hidden="true"
                      />
                      {cyl.label} {cyl.weightKg} kg
                    </h2>
                    <p className="text-[12px] text-[#737373] dark:text-[#9CA3AF] mt-0.5">
                      {cyl.supplier} · {cyl.lastUpdated}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[13px] font-bold tabular-nums text-[#171717] dark:text-white">
                      {formatMoney(cyl.refillPrice, currencySymbol)}
                    </p>
                    <p className="text-[11px] text-[#8C8C8C]">
                      Nova: {formatMoney(cyl.newPrice, currencySymbol)}
                    </p>
                  </div>
                </div>

                {/* Cheias vs Vazias */}
                <div className="grid grid-cols-3 gap-2 text-center rounded-lg bg-[#F8F8F8] dark:bg-[#272A31] p-2.5 border border-[#EFEFEF] dark:border-[#32353E]">
                  <div>
                    <p className="text-[11px] text-[#737373] dark:text-[#9CA3AF]">Cheias</p>
                    <p className={`text-[20px] font-bold tabular-nums ${isLow ? 'text-[#C2410C] dark:text-[#FB8B47]' : 'text-[#171717] dark:text-white'}`}>
                      {cyl.full}
                    </p>
                  </div>
                  <div className="border-x border-[#E5E5E5] dark:border-[#34373F]">
                    <p className="text-[11px] text-[#737373] dark:text-[#9CA3AF]">Vazias</p>
                    <p className="text-[20px] font-bold tabular-nums text-[#525252] dark:text-[#D4D4D8]">
                      {cyl.empty}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#737373] dark:text-[#9CA3AF]">Mínimo</p>
                    <p className="text-[20px] font-bold tabular-nums text-[#737373] dark:text-[#A1A1AA]">
                      {cyl.minFull}
                    </p>
                  </div>
                </div>

                {/* Barra de ocupação do pátio */}
                <div>
                  <div className="flex justify-between text-[11.5px] text-[#737373] dark:text-[#9CA3AF] mb-1.5 tabular-nums">
                    <span>Ocupação do pátio</span>
                    <span>
                      {cyl.full + cyl.empty} / {cyl.capacity} unid.
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#EFEFEF] dark:bg-[#30333B] overflow-hidden flex">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${fullPct}%`, backgroundColor: meta.swatch }}
                      title={`${cyl.full} cheias`}
                    />
                    <div
                      className="h-full bg-[#A1A1AA]/70 dark:bg-[#71717A] transition-all duration-300"
                      style={{ width: `${emptyPct}%` }}
                      title={`${cyl.empty} vazias`}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#787878] dark:text-[#9CA3AF]">
                    <span>Cor cheia: prontas</span>
                    <span>Cinza: vazias</span>
                  </div>
                </div>

                {/* Ações rápidas */}
                <div className="grid grid-cols-2 gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => onRestockFull(cyl.color, 10, 'Reposição rápida (+10 cheias)')}
                    className="h-9 px-2.5 rounded-lg bg-[#171717] dark:bg-white text-white dark:text-[#171717] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    +10 Cheias
                  </button>
                  <button
                    type="button"
                    disabled={cyl.empty === 0}
                    onClick={() => onRefillEmpties(cyl.color, Math.min(10, cyl.empty))}
                    className="h-9 px-2.5 rounded-lg border border-[#DCDCDC] dark:border-[#3A3D47] bg-white dark:bg-[#25272E] text-[12px] font-semibold text-[#171717] dark:text-white inline-flex items-center justify-center gap-1.5 hover:bg-[#F4F4F5] dark:hover:bg-[#30333B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Recarregar
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Formulário de Movimentação Manual */}
      <form
        onSubmit={handleManualSubmit}
        className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="w-4.5 h-4.5 text-[#F96B28]" />
          <h2 className="text-[15px] font-bold text-[#171717] dark:text-white">
            Registar Movimentação Manual
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[12px] font-semibold text-[#525252] dark:text-[#A1A1AA] mb-1">
              Tipo de Botija
            </label>
            <select
              value={adjColor}
              onChange={(e) => setAdjColor(e.target.value as CylinderColor)}
              className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px]"
            >
              <option value="laranja">Botija Laranja</option>
              <option value="azul">Botija Azul</option>
              <option value="verde">Botija Verde</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#525252] dark:text-[#A1A1AA] mb-1">
              Operação
            </label>
            <select
              value={adjType}
              onChange={(e) =>
                setAdjType(
                  e.target.value as
                    | 'repor_cheias'
                    | 'recarregar_vazias'
                    | 'entrada_vazias'
                    | 'saida_avaria'
                )
              }
              className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px]"
            >
              <option value="repor_cheias">Entrada de Cheias (Fornecedor)</option>
              <option value="recarregar_vazias">Recarregar Vazias → Cheias</option>
              <option value="entrada_vazias">Entrada de Vazias</option>
              <option value="saida_avaria">Saída Manual / Avaria</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#525252] dark:text-[#A1A1AA] mb-1">
              Quantidade
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={adjQty}
              onChange={(e) => setAdjQty(e.target.value)}
              className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px] tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#525252] dark:text-[#A1A1AA] mb-1">
              Motivo / Guia
            </label>
            <input
              type="text"
              value={adjNote}
              onChange={(e) => setAdjNote(e.target.value)}
              placeholder="Ex.: Guia #4502"
              className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#25272E] text-[13px]"
            />
          </div>

          <button
            type="submit"
            className="sweetco-cta h-9.5 px-4 rounded-lg text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Confirmar
          </button>
        </div>
      </form>

      {/* Histórico de Movimentações */}
      <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFEF] dark:border-[#2C2E35] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-bold text-[#171717] dark:text-white">
            Histórico de Movimentações
          </h2>
          <div className="flex items-center gap-1 bg-[#F4F4F5] dark:bg-[#25272E] p-0.5 rounded-lg">
            {(['todas', 'laranja', 'azul', 'verde'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilterColor(c)}
                className={`px-2.5 py-1 rounded-md text-[12px] capitalize cursor-pointer transition-colors ${
                  filterColor === c
                    ? 'bg-white dark:bg-[#32353E] text-[#171717] dark:text-white font-semibold shadow-xs'
                    : 'text-[#666666] dark:text-[#A1A1AA] font-medium hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#EFEFEF] dark:border-[#2C2E35] text-[12px] text-[#737373]">
                <th className="py-2.5 px-5 font-medium">Hora</th>
                <th className="py-2.5 px-4 font-medium">Botija</th>
                <th className="py-2.5 px-4 font-medium">Operação</th>
                <th className="py-2.5 px-4 font-medium text-right">Cheias</th>
                <th className="py-2.5 px-4 font-medium text-right">Vazias</th>
                <th className="py-2.5 px-5 font-medium">Observação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3] dark:divide-[#2A2C33]">
              {filteredMovements.map((m) => {
                const meta = CYLINDER_META[m.color];
                return (
                  <tr key={m.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#26282F]">
                    <td className="py-3 px-5 font-mono text-[#737373] tabular-nums">
                      {m.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#171717] dark:text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: meta.swatch }}
                        />
                        {meta.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#404040] dark:text-[#D4D4D8]">
                      {m.type}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold tabular-nums ${
                        m.fullDelta > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : m.fullDelta < 0
                            ? 'text-[#C6382E] dark:text-red-400'
                            : 'text-[#8C8C8C]'
                      }`}
                    >
                      {m.fullDelta > 0 ? `+${m.fullDelta}` : m.fullDelta}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold tabular-nums ${
                        m.emptyDelta > 0
                          ? 'text-[#171717] dark:text-white'
                          : m.emptyDelta < 0
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-[#8C8C8C]'
                      }`}
                    >
                      {m.emptyDelta > 0 ? `+${m.emptyDelta}` : m.emptyDelta}
                    </td>
                    <td className="py-3 px-5 text-[#666666] dark:text-[#A1A1AA]">
                      {m.note}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
