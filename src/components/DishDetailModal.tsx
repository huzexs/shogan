import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MenuItem } from '../types';
import { formatCurrency } from '../utils/restaurantLogic';

interface DishDetailModalProps {
  dish: MenuItem | null;
  onClose: () => void;
  onAdd: (item: MenuItem, quantity: number, specialInstructions: string) => void;
}

export function DishDetailModal({ dish, onClose, onAdd }: DishDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setNotes('');
    setImgError(false);
  }, [dish?.id]);

  useEffect(() => {
    if (!dish) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dish, onClose]);

  if (!dish) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-smoked border hairline overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] bg-charcoal overflow-hidden">
          {dish.image && !imgError ? (
            <img
              src={dish.image}
              alt={dish.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1915] to-[#0E0D0B]">
              <span className="font-display text-5xl text-bronze/80 mb-2">
                {dish.japaneseName || '将軍'}
              </span>
              <span className="text-xs tracking-[0.08em] text-stone">{dish.category}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-smoked via-transparent to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center bg-obsidian/80 border hairline text-ivory hover:text-bronze hover:border-bronze transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 md:p-8 space-y-6">
          <div>
            <p className="text-[12px] text-stone mb-1.5">
              {dish.category}
              {dish.japaneseName && (
                <>
                  <span className="mx-2 text-stone/50">·</span>
                  <span>{dish.japaneseName}</span>
                </>
              )}
              {dish.dietary.length > 0 && (
                <>
                  <span className="mx-2 text-stone/50">·</span>
                  <span className="text-bronze">{dish.dietary.join(', ')}</span>
                </>
              )}
            </p>
            <div className="flex items-baseline justify-between gap-4">
              <h3 id="dish-modal-title" className="font-display text-3xl text-ivory">
                {dish.name}
              </h3>
              <span className="text-lg font-medium text-ivory tabular-nums shrink-0">
                {formatCurrency(dish.price)}
              </span>
            </div>
          </div>

          <p className="text-[15px] leading-relaxed text-ivory/85">{dish.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y hairline text-[13px]">
            <div>
              <p className="text-stone mb-1">Serving &amp; Allergens</p>
              <p className="text-ivory">{dish.servingNote}</p>
              <p className="text-stone/85 mt-1">
                {dish.allergens.length > 0
                  ? `Contains: ${dish.allergens.join(', ')}`
                  : 'No common listed allergens'}
              </p>
            </div>
            <div>
              <p className="text-stone mb-1">Recommended Pairing</p>
              <p className="text-ivory">{dish.pairing || 'Ask our sommelier for seasonal sake'}</p>
              <p className="text-stone/85 mt-1">Spice level: {dish.spiceLevel} / 3</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="dish-instructions"
              className="block text-xs text-stone mb-2"
            >
              Kitchen or Dietary Instructions (optional)
            </label>
            <textarea
              id="dish-instructions"
              rows={2}
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., extra ginger, no sesame garnish, sauce on the side"
              className="w-full bg-obsidian border hairline px-3.5 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze transition-colors resize-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div className="inline-flex items-center border hairline bg-obsidian self-start">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center text-ivory hover:text-bronze cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-medium text-ivory tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="w-10 h-10 flex items-center justify-center text-ivory hover:text-bronze cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onAdd(dish, quantity, notes);
                onClose();
              }}
              className="flex-1 sm:flex-initial px-7 py-3 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors tabular-nums cursor-pointer"
            >
              Add to Order · {formatCurrency(dish.price * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
