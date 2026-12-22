import {
  BarChart3,
  Building2,
  ClipboardCheck,
  Flame,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  PanelLeft,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShoppingCart,
  Sun,
  Tag,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { NavSection, StoreSettings } from '../types/pos';
import { MANAGER_AVATAR } from '../data/seedData';
import { SafeImage } from './SafeImage';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  activeOrdersCount: number;
  lowStockCount: number;
  settings: StoreSettings;
  onLogout: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  countKey?: 'orders' | 'inventory';
}

const MAIN_NAV: NavItemConfig[] = [
  { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
  { id: 'orders', label: 'Pedidos', icon: ShoppingCart, countKey: 'orders' },
  { id: 'inventory', label: 'Controle de Stock', icon: Package, countKey: 'inventory' },
  { id: 'deliveries', label: 'Entregas', icon: Truck },
  { id: 'reconciliation', label: 'Contagem', icon: ClipboardCheck },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
];

const OPERATIONS_NAV: NavItemConfig[] = [
  { id: 'expenses', label: 'Despesas e Lucro', icon: Receipt },
  { id: 'suppliers', label: 'Fornecedores', icon: Building2 },
  { id: 'menu-management', label: 'Preços e Catálogo', icon: Tag },
  { id: 'shift-log', label: 'Turno e Caixa', icon: Wallet },
  { id: 'customers', label: 'Clientes', icon: Users },
];

export function SweetcoLogoMark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-[9px]';
  const icon = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  return (
    <span className={`sweetco-logo-mark ${box} inline-flex items-center justify-center shrink-0`}>
      <Flame className={`${icon} text-white`} strokeWidth={2.2} fill="rgba(255,255,255,0.28)" />
    </span>
  );
}

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  darkMode,
  onToggleDarkMode,
  activeOrdersCount,
  lowStockCount,
  settings,
  onLogout,
}: SidebarProps) {
  const renderNavItem = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const count =
      item.countKey === 'orders'
        ? activeOrdersCount
        : item.countKey === 'inventory'
          ? lowStockCount
          : 0;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectSection(item.id);
          onCloseMobile();
        }}
        title={collapsed ? item.label : undefined}
        className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] transition-colors cursor-pointer whitespace-nowrap ${
          isActive
            ? 'bg-white dark:bg-[#23252A] text-[#171717] dark:text-white font-semibold border border-[#E7E7E7] dark:border-[#34373F] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
            : 'text-[#525252] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] font-medium border border-transparent'
        } ${collapsed ? 'justify-center px-2' : ''}`}
      >
        <Icon
          className={`w-[17px] h-[17px] shrink-0 transition-colors ${
            isActive
              ? 'text-[#171717] dark:text-[#FB8B47]'
              : 'text-[#6B6B6B] dark:text-[#8E8E95] group-hover:text-[#171717] dark:group-hover:text-white'
          }`}
          strokeWidth={isActive ? 2 : 1.75}
        />
        {!collapsed && (
          <>
            <span className="truncate flex-1 text-left">{item.label}</span>
            {count > 0 && item.countKey === 'orders' && (
              <span className="text-[11px] font-medium tabular-nums text-[#737373] dark:text-[#A1A1AA]">
                {count}
              </span>
            )}
            {count > 0 && item.countKey === 'inventory' && (
              <span
                className="text-[11px] font-semibold tabular-nums text-[#C2410C] dark:text-[#FB8B47]"
                title={`${count} botija(s) com stock baixo`}
              >
                {count} baixo
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FBFBFB] dark:bg-[#16171A] border-r border-[#EAEAEA] dark:border-[#26282E] select-none">
      <div
        className={`flex items-center h-[64px] px-4 shrink-0 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectSection('orders');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 cursor-pointer group min-w-0"
          aria-label={`${settings.storeName} Início`}
        >
          <SweetcoLogoMark />
          {!collapsed && (
            <span className="text-[17px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white truncate">
              {settings.storeName}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          title={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          className={`hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer ${
            collapsed ? 'absolute -right-3.5 top-4 bg-white dark:bg-[#23252A] border border-[#E5E5E5] dark:border-[#34373F] shadow-sm z-20' : ''
          }`}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeft className="w-[17px] h-[17px]" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu de navegação"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#737373] dark:text-[#A1A1AA] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto custom-scroll px-3 py-2 space-y-6" aria-label="Navegação principal">
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[11.5px] font-medium text-[#8C8C8C] dark:text-[#71717A]">
              Principal
            </p>
          )}
          <div className="space-y-1">{MAIN_NAV.map(renderNavItem)}</div>
        </div>

        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[11.5px] font-medium text-[#8C8C8C] dark:text-[#71717A]">
              Operações
            </p>
          )}
          <div className="space-y-1">{OPERATIONS_NAV.map(renderNavItem)}</div>
        </div>
      </nav>

      <div className="px-3 pt-3 pb-3 border-t border-[#ECECEC] dark:border-[#26282E] space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectSection('settings');
            onCloseMobile();
          }}
          title={collapsed ? 'Configurações' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer whitespace-nowrap ${
            activeSection === 'settings'
              ? 'bg-white dark:bg-[#23252A] text-[#171717] dark:text-white font-semibold border border-[#E7E7E7] dark:border-[#34373F]'
              : 'text-[#525252] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] font-medium border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
        >
          <Settings className="w-[17px] h-[17px] shrink-0 text-[#6B6B6B] dark:text-[#8E8E95]" strokeWidth={1.75} />
          {!collapsed && <span className="truncate">Configurações</span>}
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          role="switch"
          aria-checked={darkMode}
          title={collapsed ? (darkMode ? 'Modo Claro' : 'Modo Escuro') : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] text-[#525252] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          {darkMode ? (
            <Sun className="w-[17px] h-[17px] shrink-0 text-[#FB8B47]" strokeWidth={1.75} />
          ) : (
            <Moon className="w-[17px] h-[17px] shrink-0 text-[#6B6B6B]" strokeWidth={1.75} />
          )}
          {!collapsed && (
            <>
              <span className="flex-1 text-left truncate">Modo Escuro</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors ${
                  darkMode ? 'bg-[#F96B28]' : 'bg-[#D4D4D8]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                    darkMode ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectSection('help');
            onCloseMobile();
          }}
          title={collapsed ? 'Central de Ajuda' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer whitespace-nowrap ${
            activeSection === 'help'
              ? 'bg-white dark:bg-[#23252A] text-[#171717] dark:text-white font-semibold border border-[#E7E7E7] dark:border-[#34373F]'
              : 'text-[#525252] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] font-medium border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
        >
          <HelpCircle className="w-[17px] h-[17px] shrink-0 text-[#6B6B6B] dark:text-[#8E8E95]" strokeWidth={1.75} />
          {!collapsed && <span className="truncate">Central de Ajuda</span>}
        </button>

        <div
          className={`mt-3 pt-3 border-t border-[#ECECEC] dark:border-[#26282E] flex items-center gap-2.5 ${
            collapsed ? 'justify-center px-0' : 'px-2'
          }`}
        >
          <SafeImage
            src={MANAGER_AVATAR}
            alt={settings.managerName}
            fallbackLabel="HA"
            className="w-9 h-9 rounded-lg object-cover shrink-0 border border-black/5 dark:border-white/10"
          />
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#171717] dark:text-white truncate leading-tight">
                  {settings.managerName}
                </p>
                <p className="text-[11.5px] text-[#737373] dark:text-[#8E8E95] truncate leading-tight mt-0.5">
                  {settings.managerEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Terminar sessão"
                aria-label="Terminar sessão"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#737373] dark:text-[#8E8E95] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={onLogout}
            title="Terminar sessão"
            aria-label="Terminar sessão"
            className="w-full flex items-center justify-center py-2 rounded-lg text-[#737373] dark:text-[#8E8E95] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block relative shrink-0 transition-[width] duration-200 ease-out h-full ${
          collapsed ? 'w-[72px]' : 'w-[236px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
