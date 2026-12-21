import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Clock,
  Download,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { CylinderColor, SupplierRecord } from '../types/pos';
import { CYLINDER_META } from '../data/seedData';
import { downloadCsv } from '../utils/format';

interface SuppliersViewProps {
  suppliers: SupplierRecord[];
  onAddSupplier: (supplier: Omit<SupplierRecord, 'id'>) => void;
  onUpdateSupplier: (id: string, patch: Partial<SupplierRecord>) => void;
  onDeleteSupplier: (id: string) => void;
}

type FilterKey = 'todos' | CylinderColor | 'acessorios' | 'inativos';

const EMPTY_FORM: Omit<SupplierRecord, 'id'> = {
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  colors: ['laranja'],
  suppliesAccessories: false,
  leadTime: '24 horas',
  unitCostNote: '',
  active: true,
  lastDelivery: '',
  notes: '',
};

export function SuppliersView({
  suppliers,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
}: SuppliersViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SupplierRecord, 'id'>>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (filter === 'inativos' && s.active) return false;
      if (filter === 'acessorios' && !s.suppliesAccessories) return false;
      if (
        (filter === 'laranja' || filter === 'azul' || filter === 'verde') &&
        !s.colors.includes(filter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q)
      );
    });
  }, [suppliers, search, filter]);

  const stats = useMemo(() => {
    const active = suppliers.filter((s) => s.active).length;
    const withLaranja = suppliers.filter((s) => s.active && s.colors.includes('laranja')).length;
    const withAzul = suppliers.filter((s) => s.active && s.colors.includes('azul')).length;
    const withVerde = suppliers.filter((s) => s.active && s.colors.includes('verde')).length;
    return { total: suppliers.length, active, withLaranja, withAzul, withVerde };
  }, [suppliers]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (supplier: SupplierRecord) => {
    setEditingId(supplier.id);
    setForm({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      colors: [...supplier.colors],
      suppliesAccessories: supplier.suppliesAccessories,
      leadTime: supplier.leadTime,
      unitCostNote: supplier.unitCostNote,
      active: supplier.active,
      lastDelivery: supplier.lastDelivery || '',
      notes: supplier.notes || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const toggleColor = (color: CylinderColor) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.includes(color)
        ? prev.colors.filter((c) => c !== color)
        : [...prev.colors, color],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Informe o nome do fornecedor.');
      return;
    }
    if (!form.phone.trim()) {
      setFormError('Informe o telefone de contacto.');
      return;
    }
    if (form.colors.length === 0 && !form.suppliesAccessories) {
      setFormError('Selecione pelo menos um tipo de botija ou acessórios.');
      return;
    }

    if (editingId) {
      onUpdateSupplier(editingId, form);
    } else {
      onAddSupplier(form);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    downloadCsv('fornecedores-sweetgas.csv', [
      ['Empresa', 'Contacto', 'Telefone', 'Email', 'Endereço', 'Botijas', 'Acessórios', 'Prazo', 'Custo Ref.', 'Ativo'],
      ...suppliers.map((s) => [
        s.name,
        s.contactPerson,
        s.phone,
        s.email,
        s.address,
        s.colors.map((c) => CYLINDER_META[c].name).join(' / '),
        s.suppliesAccessories ? 'Sim' : 'Não',
        s.leadTime,
        s.unitCostNote,
        s.active ? 'Sim' : 'Não',
      ]),
    ]);
  };

  const filterTabs: { id: FilterKey; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'laranja', label: 'Laranja' },
    { id: 'azul', label: 'Azul' },
    { id: 'verde', label: 'Verde' },
    { id: 'acessorios', label: 'Acessórios' },
    { id: 'inativos', label: 'Inativos' },
  ];

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
            Fornecedores
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Lista de distribuidores de botijas Laranja, Azul, Verde e acessórios de gás.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#171717] dark:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#2D3038] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="sweetco-cta h-9 px-4 rounded-lg text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo Fornecedor
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4">
          <p className="text-[12px] font-medium text-[#737373] dark:text-[#A1A1AA]">
            Fornecedores Ativos
          </p>
          <p className="text-[22px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
            {stats.active}
            <span className="text-[13px] font-medium text-[#8C8C8C] ml-1">/ {stats.total}</span>
          </p>
        </div>
        {(['laranja', 'azul', 'verde'] as CylinderColor[]).map((color) => {
          const count =
            color === 'laranja'
              ? stats.withLaranja
              : color === 'azul'
                ? stats.withAzul
                : stats.withVerde;
          return (
            <div
              key={color}
              className="rounded-xl border border-[#EAEAEA] dark:border-[#2E3139] bg-white dark:bg-[#212328] p-4"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: CYLINDER_META[color].swatch }}
                />
                <p className="text-[12px] font-medium text-[#737373] dark:text-[#A1A1AA]">
                  Botija {CYLINDER_META[color].name}
                </p>
              </div>
              <p className="text-[22px] font-bold tabular-nums text-[#171717] dark:text-white mt-1">
                {count}
                <span className="text-[12px] font-normal text-[#8C8C8C] ml-1.5">
                  fornecedor(es)
                </span>
              </p>
            </div>
          );
        })}
      </div>

      {/* Filtros e busca */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#282B33] text-[#171717] dark:text-white border-[#DCDCDC] dark:border-[#404450] font-semibold'
                    : 'bg-[#F5F5F5] dark:bg-[#22242A] text-[#595959] dark:text-[#A1A1AA] border-transparent font-medium hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Procurar fornecedor..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
          />
        </div>
      </div>

      {/* Lista em cards */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-[#DCDCDC] dark:border-[#34373F]">
          <Building2 className="w-6 h-6 mx-auto text-[#8C8C8C] mb-2" />
          <p className="text-[14.5px] font-semibold text-[#171717] dark:text-white">
            Nenhum fornecedor encontrado
          </p>
          <p className="text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-1">
            Ajuste os filtros ou adicione um novo distribuidor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-8">
          {filtered.map((supplier) => (
            <div
              key={supplier.id}
              className={`flex flex-col rounded-xl border bg-white dark:bg-[#212328] p-4 transition-opacity ${
                supplier.active
                  ? 'border-[#EAEAEA] dark:border-[#2E3139]'
                  : 'border-[#EAEAEA] dark:border-[#2E3139] opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F2F2F2] dark:border-[#2C2F37]">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold text-[#171717] dark:text-white truncate">
                    {supplier.name}
                  </h3>
                  <p className="text-[12px] text-[#737373] dark:text-[#A1A1AA] flex items-center gap-1 mt-0.5 truncate">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    {supplier.contactPerson || 'Contacto geral'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSupplier(supplier.id, { active: !supplier.active })
                  }
                  className={`text-[11.5px] font-semibold px-2 py-0.5 rounded-md border shrink-0 cursor-pointer ${
                    supplier.active
                      ? 'text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10'
                      : 'text-[#737373] border-[#E0E0E0] dark:border-[#34373F] bg-[#F5F5F5] dark:bg-[#2A2D35]'
                  }`}
                >
                  {supplier.active ? 'Ativo' : 'Inativo'}
                </button>
              </div>

              {/* Tipos fornecidos */}
              <div className="py-3 flex flex-wrap items-center gap-2 border-b border-[#F2F2F2] dark:border-[#2C2F37]">
                {supplier.colors.map((color) => (
                  <span
                    key={color}
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#262626] dark:text-[#E4E4E7]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CYLINDER_META[color].swatch }}
                    />
                    {CYLINDER_META[color].name}
                  </span>
                ))}
                {supplier.suppliesAccessories && (
                  <span className="text-[11.5px] font-medium text-[#595959] dark:text-[#A1A1AA]">
                    · Acessórios
                  </span>
                )}
              </div>

              {/* Contactos e detalhes */}
              <div className="py-3 space-y-1.5 flex-1 text-[12.5px] text-[#525252] dark:text-[#C4C4CC]">
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#8C8C8C] shrink-0" />
                  <span>{supplier.phone}</span>
                </p>
                {supplier.email && (
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-[#8C8C8C] shrink-0" />
                    <span className="truncate">{supplier.email}</span>
                  </p>
                )}
                {supplier.address && (
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#8C8C8C] shrink-0 mt-0.5" />
                    <span>{supplier.address}</span>
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#8C8C8C] shrink-0" />
                  <span>
                    Prazo: <strong className="font-medium text-[#171717] dark:text-white">{supplier.leadTime}</strong>
                    {supplier.lastDelivery ? ` · Última: ${supplier.lastDelivery}` : ''}
                  </span>
                </p>
                {supplier.unitCostNote && (
                  <p className="text-[12px] text-[#737373] dark:text-[#A1A1AA] pt-1">
                    Custo ref.: {supplier.unitCostNote}
                  </p>
                )}
                {supplier.notes && (
                  <p className="text-[11.5px] text-[#8C8C8C] italic pt-0.5">
                    {supplier.notes}
                  </p>
                )}
              </div>

              {/* Ações */}
              <div className="pt-3 border-t border-[#F2F2F2] dark:border-[#2C2F37] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(supplier)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#171717] dark:text-white hover:text-[#F96B28] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>

                {confirmDeleteId === supplier.id ? (
                  <div className="inline-flex items-center gap-2 text-[12px]">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteSupplier(supplier.id);
                        setConfirmDeleteId(null);
                      }}
                      className="font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-[#737373] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(supplier.id)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#8C8C8C] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remover
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Adicionar / Editar Fornecedor */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45 backdrop-blur-[1px]"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="supplier-modal-title"
        >
          <div
            className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#1E2025] border border-[#E6E6E6] dark:border-[#32353E] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EFEFEF] dark:border-[#2C2F37] flex items-center justify-between">
              <h2
                id="supplier-modal-title"
                className="text-[16px] font-bold text-[#171717] dark:text-white"
              >
                {editingId ? 'Editar Fornecedor' : 'Novo Fornecedor'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar modal"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#737373] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto custom-scroll p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Nome da Empresa *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Ex.: Sonangás Distribuição"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Pessoa de Contacto
                  </label>
                  <input
                    type="text"
                    value={form.contactPerson}
                    onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
                    placeholder="Nome do responsável"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Telefone *
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="923 000 000"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] tabular-nums text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="comercial@empresa.co.ao"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Prazo de Entrega
                  </label>
                  <input
                    type="text"
                    value={form.leadTime}
                    onChange={(e) => setForm((f) => ({ ...f, leadTime: e.target.value }))}
                    placeholder="Ex.: Mesmo dia (4h)"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Endereço / Armazém
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="Zona industrial, rua ou referência"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>
              </div>

              <div>
                <p className="text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-2">
                  Produtos fornecidos *
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['laranja', 'azul', 'verde'] as CylinderColor[]).map((color) => {
                    const checked = form.colors.includes(color);
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={`h-8.5 px-3 rounded-lg border text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-white dark:bg-[#2A2D36] border-[#F96B28] text-[#171717] dark:text-white'
                            : 'bg-[#F5F5F5] dark:bg-[#1A1C21] border-transparent text-[#666666] dark:text-[#A1A1AA]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: CYLINDER_META[color].swatch }}
                        />
                        {CYLINDER_META[color].name}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, suppliesAccessories: !f.suppliesAccessories }))
                    }
                    className={`h-8.5 px-3 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-colors ${
                      form.suppliesAccessories
                        ? 'bg-white dark:bg-[#2A2D36] border-[#F96B28] text-[#171717] dark:text-white'
                        : 'bg-[#F5F5F5] dark:bg-[#1A1C21] border-transparent text-[#666666] dark:text-[#A1A1AA]'
                    }`}
                  >
                    Acessórios
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Custo de Referência
                  </label>
                  <input
                    type="text"
                    value={form.unitCostNote}
                    onChange={(e) => setForm((f) => ({ ...f, unitCostNote: e.target.value }))}
                    placeholder="Ex.: Laranja 1.150 Kz / unid."
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                    Última Entrega
                  </label>
                  <input
                    type="text"
                    value={form.lastDelivery}
                    onChange={(e) => setForm((f) => ({ ...f, lastDelivery: e.target.value }))}
                    placeholder="Ex.: Hoje, 08:15"
                    className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#525252] dark:text-[#D4D4D8] mb-1">
                  Observações
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Pedido mínimo, condições de pagamento..."
                  className="w-full h-9.5 px-3 rounded-lg border border-[#E0E0E0] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#16181C] text-[13px] text-[#171717] dark:text-white focus:outline-none focus:border-[#F96B28]"
                />
              </div>

              {formError && (
                <p className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F0F0F0] dark:border-[#2C2F37]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9.5 px-4 rounded-lg border border-[#DCDCDC] dark:border-[#34373F] bg-white dark:bg-[#23252B] text-[13px] font-semibold text-[#525252] dark:text-[#D4D4D8] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="sweetco-cta h-9.5 px-5 rounded-lg text-white text-[13px] font-semibold cursor-pointer"
                >
                  {editingId ? 'Guardar Alterações' : 'Adicionar Fornecedor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
