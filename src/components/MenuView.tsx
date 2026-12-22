import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  CartItem,
  CylinderColor,
  CylinderStock,
  ProductCategory,
  ProductItem,
} from '../types/pos';
import { CYLINDER_META, PRODUCT_CATEGORIES } from '../data/seedData';
import { formatMoney } from '../utils/format';
import { SafeImage } from './SafeImage';

interface MenuViewProps {
  products: ProductItem[];
  cylinderStock: CylinderStock[];
  cartItems: CartItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: ProductCategory;
  onSelectCategory: (cat: ProductCategory) => void;
  onQuickAdd: (item: ProductItem, qty: number) => void;
  onOpenCustomize: (item: ProductItem) => void;
  onIncrementCartItem: (productId: string) => void;
  onDecrementCartItem: (productId: string) => void;
  currencySymbol: string;
  activeTab: 'catalog' | 'tickets';
  onTabChange: (tab: 'catalog' | 'tickets') => void;
  activeTicketCount: number;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function MenuView({
  products,
  cylinderStock,
  cartItems,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onQuickAdd,
  onOpenCustomize,
  onIncrementCartItem,
  onDecrementCartItem,
  currencySymbol,
  activeTab,
  onTabChange,
  activeTicketCount,
  searchInputRef,
}: MenuViewProps) {
  const [stagedQty, setStagedQty] = useState<Record<string, number>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const stockByColor = useMemo(() => {
    const map: Partial<Record<CylinderColor, CylinderStock>> = {};
    for (const s of cylinderStock) map[s.color] = s;
    return map;
  }, [cylinderStock]);

  const cartQtyByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cartItems) {
      map[item.productId] = (map[item.productId] || 0) + item.quantity;
    }
    return map;
  }, [cartItems]);

  const cartQtyByColor = useMemo(() => {
    const map: Record<CylinderColor, number> = { laranja: 0, azul: 0, verde: 0 };
    for (const item of cartItems) {
      if (item.cylinderColor) {
        map[item.cylinderColor] += item.quantity;
      }
    }
    return map;
  }, [cartItems]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Todos: products.length };
    for (const item of products) {
      if (item.category === 'Laranja') counts.Laranja = (counts.Laranja || 0) + 1;
      if (item.category === 'Azul') counts.Azul = (counts.Azul || 0) + 1;
      if (item.category === 'Verde') counts.Verde = (counts.Verde || 0) + 1;
      if (item.saleMode === 'Recarga (Troca)') counts.Recarga = (counts.Recarga || 0) + 1;
      if (item.saleMode === 'Botija Nova') counts['Botija Nova'] = (counts['Botija Nova'] || 0) + 1;
      if (item.category === 'Acessórios') counts['Acessórios'] = (counts['Acessórios'] || 0) + 1;
      // Count color cards across recarga & nova too
      if (item.cylinderColor === 'laranja' && item.category !== 'Laranja') {
        counts.Laranja = (counts.Laranja || 0) + 1;
      }
      if (item.cylinderColor === 'azul' && item.category !== 'Azul') {
        counts.Azul = (counts.Azul || 0) + 1;
      }
      if (item.cylinderColor === 'verde' && item.category !== 'Verde') {
        counts.Verde = (counts.Verde || 0) + 1;
      }
    }
    return counts;
  }, [products]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      let matchesCat = true;
      if (selectedCategory === 'Laranja') matchesCat = item.cylinderColor === 'laranja';
      else if (selectedCategory === 'Azul') matchesCat = item.cylinderColor === 'azul';
      else if (selectedCategory === 'Verde') matchesCat = item.cylinderColor === 'verde';
      else if (selectedCategory === 'Recarga') matchesCat = item.saleMode === 'Recarga (Troca)';
      else if (selectedCategory === 'Botija Nova') matchesCat = item.saleMode === 'Botija Nova';
      else if (selectedCategory === 'Acessórios') matchesCat = item.category === 'Acessórios';
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.cylinderColor?.includes(q) ?? false) ||
        (item.saleMode?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const handleAddClick = (item: ProductItem) => {
    if (!item.available) return;
    const pending = stagedQty[item.id] ?? 0;
    const amountToAdd = pending > 0 ? pending : 1;
    onQuickAdd(item, amountToAdd);
    setStagedQty((prev) => ({ ...prev, [item.id]: 0 }));

    setJustAddedId(item.id);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAddedId(null);
    }, 900);
  };

  const handleStageChange = (item: ProductItem, delta: number) => {
    const inCart = cartQtyByProduct[item.id] || 0;
    if (inCart > 0) {
      if (delta > 0) onIncrementCartItem(item.id);
      else onDecrementCartItem(item.id);
      return;
    }
    setStagedQty((prev) => {
      const current = prev[item.id] ?? 0;
      const next = Math.max(0, Math.min(30, current + delta));
      return { ...prev, [item.id]: next };
    });
  };

  return (
    <div className="flex flex-col h-full min-w-0 bg-white dark:bg-[#1B1C20]">
      {/* Cabeçalho: título Pedidos + busca */}
      <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[#EFEFEF] dark:border-[#2A2C33] shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <h1 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white whitespace-nowrap">
              Pedidos
            </h1>
            <div className="inline-flex items-center bg-[#F4F4F5] dark:bg-[#25272E] p-0.5 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => onTabChange('catalog')}
                className={`px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'bg-white dark:bg-[#32353E] text-[#171717] dark:text-white shadow-xs'
                    : 'text-[#666666] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                Botijas
              </button>
              <button
                type="button"
                onClick={() => onTabChange('tickets')}
                className={`px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === 'tickets'
                    ? 'bg-white dark:bg-[#32353E] text-[#171717] dark:text-white shadow-xs'
                    : 'text-[#666666] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                Pedidos Ativos
                {activeTicketCount > 0 && (
                  <span className="tabular-nums text-[11px] font-semibold text-[#C2410C] dark:text-[#FB8B47]">
                    {activeTicketCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {activeTab === 'catalog' && (
            <div className="relative w-full sm:w-[270px] md:w-[290px] shrink-0">
              <Search className="w-4 h-4 text-[#8C8C8C] dark:text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar botija ou acessório"
                aria-label="Buscar botija ou acessório"
                className="w-full h-9 pl-9 pr-16 rounded-lg bg-[#F5F5F5] dark:bg-[#25272E] border border-[#EAEAEA] dark:border-[#32353E] text-[13.5px] text-[#171717] dark:text-white placeholder:text-[#8C8C8C] dark:placeholder:text-[#71717A] focus:bg-white dark:focus:bg-[#1B1C20] focus:border-[#F96B28] transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717] dark:hover:text-white p-1 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border border-[#E0E0E0] dark:border-[#3B3E47] bg-white dark:bg-[#1F2127] font-mono text-[10.5px] text-[#737373] dark:text-[#A1A1AA] pointer-events-none">
                  ⌘K
                </kbd>
              )}
            </div>
          )}
        </div>

        {/* Filtros de categoria + resumo rápido de stock das 3 botijas */}
        {activeTab === 'catalog' && (
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              role="tablist"
              aria-label="Categorias de botijas"
            >
              {PRODUCT_CATEGORIES.map((category) => {
                const isActive = selectedCategory === category;
                const count = categoryCounts[category] || 0;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectCategory(category)}
                    className={`px-3.5 py-1.5 rounded-lg text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      isActive
                        ? 'bg-white dark:bg-[#282B33] text-[#171717] dark:text-white font-semibold border-[#DCDCDC] dark:border-[#404450] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                        : 'bg-[#F7F7F7] dark:bg-[#22242A] text-[#595959] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-white hover:bg-[#EFEFEF] dark:hover:bg-[#2A2D35] border-transparent font-medium'
                    }`}
                  >
                    {category}
                    <span
                      className={`ml-1.5 text-[11px] tabular-nums ${
                        isActive ? 'text-[#737373] dark:text-[#A1A1AA]' : 'text-[#9CA3AF] dark:text-[#6B7280]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grade de produtos */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6">
        {filteredItems.length === 0 ? (
          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-xl bg-[#F5F5F5] dark:bg-[#25272E] flex items-center justify-center mb-3 text-[#8C8C8C]">
              <Search className="w-5 h-5" />
            </div>
            <h2 className="text-[16px] font-semibold text-[#171717] dark:text-white">
              Nenhum produto encontrado
            </h2>
            <p className="text-[13.5px] text-[#737373] dark:text-[#A1A1AA] mt-1 max-w-xs">
              Tente outro termo de busca ou volte para todos os produtos.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('Todos');
              }}
              className="mt-4 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[#171717] dark:bg-white text-white dark:text-[#171717] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 pb-16 lg:pb-4">
            {filteredItems.map((item) => {
              const inCartQty = cartQtyByProduct[item.id] || 0;
              const displayQty = inCartQty > 0 ? inCartQty : stagedQty[item.id] ?? 0;
              const isJustAdded = justAddedId === item.id;
              const stockInfo = item.cylinderColor ? stockByColor[item.cylinderColor] : undefined;
              const remainingFull = stockInfo
                ? Math.max(0, stockInfo.full - cartQtyByColor[stockInfo.color])
                : undefined;
              const isLow = stockInfo ? stockInfo.full <= stockInfo.minFull : false;
              const outOfStock = !item.available || (stockInfo ? stockInfo.full <= 0 : false);
              const colorMeta = item.cylinderColor ? CYLINDER_META[item.cylinderColor] : null;

              return (
                <article
                  key={item.id}
                  className={`group flex flex-col rounded-xl bg-white dark:bg-[#212328] border transition-all duration-150 ${
                    inCartQty > 0
                      ? 'border-[#FB8B47]/65 dark:border-[#F96B28]/55 shadow-[0_2px_8px_-2px_rgba(249,107,40,0.12)]'
                      : 'border-[#EBEBEB] dark:border-[#2E3139] hover:border-[#D4D4D8] dark:hover:border-[#3F434D]'
                  } ${outOfStock ? 'opacity-65' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => !outOfStock && onOpenCustomize(item)}
                    disabled={outOfStock}
                    aria-label={`Personalizar ${item.name}`}
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[11px] bg-[#EAECEF] dark:bg-[#2A2D35] cursor-pointer disabled:cursor-not-allowed text-left"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      fallbackLabel={item.name}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                    {outOfStock && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <span className="text-[12px] font-semibold text-white tracking-wide">
                          {item.available ? 'Sem Stock' : 'Indisponível'}
                        </span>
                      </div>
                    )}
                    {!outOfStock && (
                      <span className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/70 text-white text-[11px] font-medium backdrop-blur-xs">
                        <SlidersHorizontal className="w-3 h-3" />
                        Opções
                      </span>
                    )}
                  </button>

                  <div className="flex flex-col flex-1 p-3">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className={`font-medium truncate ${colorMeta ? colorMeta.badgeText : 'text-[#787878] dark:text-[#9CA3AF]'}`}>
                        {item.saleMode || item.category}
                      </span>
                      {item.highlight && (
                        <span className="text-[#787878] dark:text-[#9CA3AF] shrink-0 font-medium">
                          {item.highlight}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => !outOfStock && onOpenCustomize(item)}
                      disabled={outOfStock}
                      className="text-left mt-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <h2 className="text-[14px] font-semibold text-[#171717] dark:text-white leading-snug line-clamp-1 group-hover:text-[#EA5512] dark:group-hover:text-[#FB8B47] transition-colors">
                        {item.name}
                      </h2>
                    </button>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <p className="text-[13.5px] tabular-nums text-[#262626] dark:text-[#E4E4E7]">
                        <span className="font-semibold">
                          {formatMoney(item.price, currencySymbol)}
                        </span>
                        <span className="text-[#787878] dark:text-[#8E8E95] text-[11.5px]">
                          {' '}
                          / {item.unit}
                        </span>
                      </p>
                    </div>

                    {stockInfo && (
                      <p className={`mt-1 text-[11.5px] tabular-nums ${isLow ? 'text-[#C2410C] dark:text-[#FB8B47] font-semibold' : 'text-[#737373] dark:text-[#9CA3AF]'}`}>
                        {remainingFull} cheias disp. · {stockInfo.empty} vazias
                      </p>
                    )}

                    <div className="mt-auto pt-3">
                      <div className="pt-2.5 border-t border-[#F2F2F2] dark:border-[#2C2E35] flex flex-wrap items-center gap-2">
                        <div
                          className="inline-flex items-center justify-between h-8.5 rounded-lg border border-[#EAEAEA] dark:border-[#34373F] bg-[#FAFAFA] dark:bg-[#272A31] shrink-0"
                          aria-label={`Quantidade para ${item.name}`}
                        >
                          <button
                            type="button"
                            onClick={() => handleStageChange(item, -1)}
                            disabled={outOfStock || displayQty === 0}
                            aria-label={`Diminuir quantidade de ${item.name}`}
                            className="w-7.5 h-full inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] rounded-l-lg disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[22px] text-center text-[12.5px] font-semibold tabular-nums text-[#171717] dark:text-white">
                            {displayQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStageChange(item, 1)}
                            disabled={outOfStock}
                            aria-label={`Aumentar quantidade de ${item.name}`}
                            className="w-7.5 h-full inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] rounded-r-lg disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAddClick(item)}
                          disabled={outOfStock}
                          className={`flex-1 min-w-[96px] h-8.5 px-3 rounded-lg text-[12.5px] font-semibold inline-flex items-center justify-center transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            isJustAdded
                              ? 'bg-emerald-600 text-white border border-emerald-600'
                              : inCartQty > 0
                                ? 'bg-[#FFF4ED] dark:bg-[#F96B28]/15 text-[#C2410C] dark:text-[#FB8B47] border border-[#FECBA8] dark:border-[#F96B28]/35 hover:bg-[#FFE6D5] dark:hover:bg-[#F96B28]/25'
                                : 'bg-[#F5F5F5] dark:bg-[#2A2D35] text-[#171717] dark:text-white border border-[#E7E7E7] dark:border-[#393C46] hover:bg-[#171717] hover:text-white hover:border-[#171717] dark:hover:bg-white dark:hover:text-[#171717]'
                          }`}
                        >
                          {isJustAdded
                            ? 'Adicionado'
                            : inCartQty > 0
                              ? 'Mais +1'
                              : 'Adicionar'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
