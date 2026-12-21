import { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { AddOnOption, CartItem, CylinderStock, ProductItem } from '../types/pos';
import { formatMoney } from '../utils/format';
import { SafeImage } from './SafeImage';

interface DishModalProps {
  product: ProductItem | null;
  stockInfo?: CylinderStock;
  editingCartItem?: CartItem | null;
  currencySymbol: string;
  onClose: () => void;
  onConfirm: (payload: {
    product: ProductItem;
    editingCartItemId?: string;
    addOns: AddOnOption[];
    note: string;
    quantity: number;
  }) => void;
}

export function DishModal({
  product,
  stockInfo,
  editingCartItem,
  currencySymbol,
  onClose,
  onConfirm,
}: DishModalProps) {
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    if (editingCartItem) {
      setSelectedAddOnIds(editingCartItem.addOns.map((a) => a.id));
      setNote(editingCartItem.note);
      setQuantity(editingCartItem.quantity);
    } else {
      setSelectedAddOnIds([]);
      setNote('');
      setQuantity(1);
    }
  }, [product, editingCartItem]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const maxQty = stockInfo ? Math.max(1, stockInfo.full) : 30;
  const selectedAddOns = product.addOns.filter((a) => selectedAddOnIds.includes(a.id));
  const addOnTotal = selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  const totalPrice = (product.price + addOnTotal) * quantity;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="w-full max-w-[500px] max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#1E2025] border border-[#E5E5E5] dark:border-[#2F323B] shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] max-h-[210px] w-full bg-[#EAECEF] dark:bg-[#2A2D35] shrink-0">
          <SafeImage
            src={product.image}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de opções"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white inline-flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <p className="text-[12px] text-white/85 flex items-center gap-2">
              <span>{product.saleMode || product.category}</span>
              {stockInfo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {stockInfo.full} cheias em stock
                  </span>
                </>
              )}
            </p>
            <h2 id="product-modal-title" className="text-[19px] font-bold leading-tight mt-0.5">
              {product.name}
            </h2>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5">
          <p className="text-[13.5px] text-[#595959] dark:text-[#A1A1AA] leading-relaxed">
            {product.description}
          </p>

          {product.saleMode && (
            <div className="rounded-lg bg-[#F7F7F7] dark:bg-[#25272E] px-3.5 py-2.5 text-[12.5px] text-[#404040] dark:text-[#D4D4D8]">
              {product.saleMode === 'Recarga (Troca)'
                ? `Ao concluir este pedido, serão descontadas ${quantity} botija(s) cheia(s) e registadas ${quantity} vazia(s) devolvida(s).`
                : `Ao concluir este pedido, serão descontadas ${quantity} botija(s) cheia(s) do stock (venda de vasilhame novo).`}
            </div>
          )}

          {product.addOns.length > 0 && (
            <div>
              <h3 className="text-[13px] font-semibold text-[#171717] dark:text-white mb-2">
                Serviços e Acessórios <span className="text-[#8C8C8C] font-normal">(opcional)</span>
              </h3>
              <div className="space-y-2">
                {product.addOns.map((addon) => {
                  const checked = selectedAddOnIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddOn(addon.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-[13px] transition-colors cursor-pointer ${
                        checked
                          ? 'border-[#F96B28] bg-[#FFF4ED]/70 dark:bg-[#F96B28]/12 text-[#171717] dark:text-white'
                          : 'border-[#EAEAEA] dark:border-[#2F323B] text-[#404040] dark:text-[#D4D4D8] hover:bg-[#FAFAFA] dark:hover:bg-[#25272E]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`w-4.5 h-4.5 rounded flex items-center justify-center border transition-colors ${
                            checked
                              ? 'bg-[#F96B28] border-[#F96B28] text-white'
                              : 'border-[#CCCCCC] dark:border-[#4B505C]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                        <span className="font-medium">{addon.name}</span>
                      </span>
                      <span className="tabular-nums text-[12.5px] text-[#737373] dark:text-[#9CA3AF]">
                        +{formatMoney(addon.price, currencySymbol)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="product-note"
              className="block text-[13px] font-semibold text-[#171717] dark:text-white mb-1.5"
            >
              Observação <span className="text-[#8C8C8C] font-normal">(opcional)</span>
            </label>
            <textarea
              id="product-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Entregar no portão lateral, verificar lacre"
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#25272E] border border-[#E5E5E5] dark:border-[#34373F] text-[13px] text-[#171717] dark:text-white placeholder:text-[#A3A3A3] dark:placeholder:text-[#6B7280] focus:border-[#F96B28] resize-none"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-[#EFEFEF] dark:border-[#2C2E35] bg-[#FAFAFA] dark:bg-[#191A1E] flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center h-10 rounded-lg border border-[#E0E0E0] dark:border-[#383B44] bg-white dark:bg-[#25272E] shrink-0">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Diminuir quantidade"
              className="w-9 h-full inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] rounded-l-lg cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-[26px] text-center text-[14px] font-semibold tabular-nums text-[#171717] dark:text-white">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              aria-label="Aumentar quantidade"
              className="w-9 h-full inline-flex items-center justify-center text-[#525252] dark:text-[#D4D4D8] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] rounded-r-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onConfirm({
                product,
                editingCartItemId: editingCartItem?.cartItemId,
                addOns: selectedAddOns,
                note: note.trim(),
                quantity,
              })
            }
            className="sweetco-cta flex-1 h-10 rounded-lg text-white text-[13.5px] font-semibold cursor-pointer transition-all"
          >
            {editingCartItem ? 'Atualizar Item' : 'Adicionar ao Pedido'} ·{' '}
            <span className="tabular-nums">{formatMoney(totalPrice, currencySymbol)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
