import { Plus, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MENU_ITEMS } from '../data/shogunData';
import { DietaryTag, MenuCategory, MenuItem } from '../types';
import { filterMenuItems, formatCurrency } from '../utils/restaurantLogic';

interface MenuSectionProps {
  cartItemCount: number;
  cartSubtotal: number;
  itemQuantities: Record<string, number>;
  onOpenCart: () => void;
  onQuickAdd: (item: MenuItem) => void;
  onSelectDish: (item: MenuItem) => void;
}

const CATEGORIES: MenuCategory[] = [
  'All',
  'Sushi & Sashimi',
  'Hot Plates',
  'Robatayaki & Grill',
  'Soups & Salads',
  'Cocktails & Sake',
];

const DIETARY_FILTERS: DietaryTag[] = [
  'Signature',
  'Vegetarian',
  'Spicy',
  'Shellfish-Free',
];

function DishMediaFallback({ item }: { item: MenuItem }) {
  return (
    <div className="w-full h-full bg-gradient-to-br from-[#1C1915] via-[#151310] to-[#0E0D0B] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
      <div
        className="w-24 h-24 rounded-full border border-bronze/20 flex items-center justify-center mb-3"
        aria-hidden="true"
      >
        <span className="font-display text-2xl tracking-[0.12em] text-bronze/85">
          {item.japaneseName ? item.japaneseName.slice(0, 2) : '将軍'}
        </span>
      </div>
      <span className="text-[11px] tracking-[0.08em] text-stone/80">
        {item.category}
      </span>
    </div>
  );
}

function DishCard({
  item,
  qtyInCart,
  onQuickAdd,
  onSelectDish,
}: {
  item: MenuItem;
  qtyInCart: number;
  onQuickAdd: (item: MenuItem) => void;
  onSelectDish: (item: MenuItem) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="group flex flex-col bg-smoked border hairline hover:border-bronze/40 transition-colors">
      <button
        type="button"
        onClick={() => onSelectDish(item)}
        aria-label={`View details for ${item.name}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-bronze"
      >
        {item.image && !imgFailed ? (
          <img
            src={item.image}
            alt={`${item.name} at Shogan Restaurant`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <DishMediaFallback item={item} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/55 via-transparent to-transparent pointer-events-none" />
      </button>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-[12px] text-stone mb-1.5">
          <span>
            {item.category}
            {item.dietary.length > 0 && (
              <>
                <span className="mx-1.5 text-stone/50" aria-hidden="true">·</span>
                <span className="text-bronze">{item.dietary[0]}</span>
              </>
            )}
          </span>
          {item.spiceLevel > 0 && (
            <span className="text-stone/90">
              Spice {item.spiceLevel}/3
            </span>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-3 mb-2">
          <button
            type="button"
            onClick={() => onSelectDish(item)}
            className="font-display text-[22px] leading-snug text-ivory group-hover:text-bronze transition-colors text-left cursor-pointer"
          >
            {item.name}
          </button>
          <span className="text-[14px] font-medium text-ivory tabular-nums shrink-0">
            {formatCurrency(item.price)}
          </span>
        </div>

        <p className="text-[13.5px] leading-relaxed text-stone mb-5 flex-1">
          {item.description}
        </p>

        <div className="flex items-center justify-between gap-3 pt-4 border-t hairline">
          <span className="text-[12px] text-stone/85 truncate">{item.servingNote}</span>
          <button
            type="button"
            onClick={() => onQuickAdd(item)}
            aria-label={`Add ${item.name} to order`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border hairline text-xs font-medium text-ivory hover:bg-bronze hover:text-obsidian hover:border-bronze transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {qtyInCart > 0 ? `Add (${qtyInCart})` : 'Add to Order'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function MenuSection({
  cartItemCount,
  cartSubtotal,
  itemQuantities,
  onOpenCart,
  onQuickAdd,
  onSelectDish,
}: MenuSectionProps) {
  const [category, setCategory] = useState<MenuCategory>('All');
  const [query, setQuery] = useState('');
  const [selectedDietary, setSelectedDietary] = useState<DietaryTag[]>([]);

  const filteredItems = useMemo(() => {
    const matches = filterMenuItems(MENU_ITEMS, { category, query, dietary: selectedDietary });
    return [...matches].sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));
  }, [category, query, selectedDietary]);

  function toggleDietary(tag: DietaryTag) {
    setSelectedDietary((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

  return (
    <section id="menu" className="scroll-mt-16 py-20 md:py-24 bg-obsidian border-b hairline">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {/* Section header with Order Bag action */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-[12px] tracking-[0.06em] text-bronze mb-3">
              Seasonal Kitchen &amp; Bar
            </p>
            <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-normal text-ivory text-balance mb-3">
              Interactive Menu &amp; Direct Ordering
            </h2>
            <p className="text-[15px] text-stone leading-relaxed">
              Every sushi roll, robatayaki skewer, and cocktail is prepared to order. Select any
              dish for allergens and sake pairings, or build a pickup, dine-in pre-order, or
              delivery bag.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center justify-center gap-3 px-5 py-3 bg-charcoal border hairline-strong text-ivory hover:bg-bronze hover:text-obsidian transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="text-sm font-medium">Order Bag</span>
            <span className="text-sm tabular-nums opacity-85">
              ({cartItemCount})
              {cartItemCount > 0 && ` · ${formatCurrency(cartSubtotal)}`}
            </span>
          </button>
        </div>

        {/* Interactive Category Tabs */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="flex items-center gap-6 overflow-x-auto border-b hairline pb-px mb-6"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`pb-3.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-ivory border-bronze'
                    : 'text-stone border-transparent hover:text-ivory'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search & Dietary Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div className="relative w-full md:max-w-sm">
            <Search className="w-4 h-4 text-stone absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sushi, duck rolls, sake..."
              aria-label="Search menu items"
              className="w-full bg-smoked border hairline pl-10 pr-9 py-2.5 text-sm text-ivory placeholder:text-stone/70 focus:outline-none focus:border-bronze transition-colors"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone hover:text-ivory cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-stone mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filter:
            </span>
            {DIETARY_FILTERS.map((tag) => {
              const active = selectedDietary.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDietary(tag)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-bronze text-obsidian border-bronze'
                      : 'bg-smoked text-stone border-[rgba(242,236,225,0.12)] hover:text-ivory hover:border-bronze/50'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
            {(selectedDietary.length > 0 || query || category !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setQuery('');
                  setSelectedDietary([]);
                }}
                className="text-xs text-bronze hover:text-bronze-hover underline underline-offset-4 ml-2 cursor-pointer whitespace-nowrap"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Result Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-smoked border hairline p-12 text-center">
            <h3 className="font-display text-2xl text-ivory mb-2">
              No dishes match your selection
            </h3>
            <p className="text-sm text-stone mb-6">
              Try clearing a dietary filter or searching for another ingredient.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setQuery('');
                setSelectedDietary([]);
              }}
              className="px-5 py-2.5 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors cursor-pointer"
            >
              Show Full Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-7">
            {filteredItems.map((item) => (
              <DishCard
                key={item.id}
                item={item}
                qtyInCart={itemQuantities[item.id] ?? 0}
                onQuickAdd={onQuickAdd}
                onSelectDish={onSelectDish}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
