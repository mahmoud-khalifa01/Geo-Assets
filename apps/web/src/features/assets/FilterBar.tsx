import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import {
  Button,
  Checkbox,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchBox,
  TextInput,
} from '@dev-dga/react';
import { AssetStatus, Limits } from '@geo-assets/shared';
import { categoriesQuery } from '../../api/resources';
import { categoryName } from '../../components/category-name';
import { StatusSymbol } from '../../components/StatusChip';
import { PHONE, useMediaQuery } from '../../hooks/useMediaQuery';
import { useReturnFocus } from '../../hooks/useReturnFocus';
import { formatDate } from '../../i18n/format';
import { useText } from '../../i18n/useText';
import {
  countFilters,
  datesInOrder,
  NO_FILTERS,
  type AssetFilters,
  type useAssetFilters,
} from './filters';

const SEARCH_DELAY_MS = 250;
const STATUSES = [AssetStatus.good, AssetStatus.needsMaintenance, AssetStatus.outOfService];

type Change = (change: Partial<AssetFilters>) => void;

const toggled = <T,>(list: readonly T[], item: T, on: boolean): T[] =>
  on ? [...list, item] : list.filter((other) => other !== item);

function FilterFields({ value, onChange }: { value: AssetFilters; onChange: Change }) {
  const { t, locale } = useText();
  const { data: categories = [] } = useQuery(categoriesQuery);
  const wrongDates = !datesInOrder(value);
  return (
    <div className="ga-filters">
      <fieldset>
        <legend>{t('common.category')}</legend>
        {categories.map((category) => (
          <Checkbox
            key={category.id}
            label={
              <>
                {categoryName(category, locale)}
                {category.state === 'inactive' && ` (${t('state.inactive')})`}
              </>
            }
            checked={value.categoryId.includes(category.id)}
            onCheckedChange={(on) =>
              onChange({ categoryId: toggled(value.categoryId, category.id, on === true) })
            }
          />
        ))}
      </fieldset>
      <fieldset>
        <legend>{t('common.status')}</legend>
        {STATUSES.map((status) => (
          <Checkbox
            key={status}
            label={
              <span className={`ga-inline ga-status--${status}`}>
                <StatusSymbol status={status} size={16} />
                {t(`status.${status}`)}
              </span>
            }
            checked={value.status.includes(status)}
            onCheckedChange={(on) =>
              onChange({ status: toggled(value.status, status, on === true) })
            }
          />
        ))}
      </fieldset>
      <fieldset>
        <legend>{t('asset.registered_at')}</legend>
        <div className="ga-filters__dates">
          <TextInput
            type="date"
            label={t('filter.from')}
            value={value.from}
            max={value.to || undefined}
            onChange={(event) => onChange({ from: event.target.value })}
          />
          <TextInput
            type="date"
            label={t('filter.to')}
            value={value.to}
            min={value.from || undefined}
            error={wrongDates}
            errorMessage={wrongDates && t('filter.dates_invalid')}
            onChange={(event) => onChange({ to: event.target.value })}
          />
        </div>
      </fieldset>
    </div>
  );
}

/** On a phone the choices take effect with "Apply"; on larger screens at once. */
function FilterPanel({ filters, onChange }: { filters: AssetFilters; onChange: Change }) {
  const { t } = useText();
  const isPhone = useMediaQuery(PHONE);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const active = countFilters(filters);
  const returnFocus = useReturnFocus();

  const show = (next: boolean) => {
    if (next) setDraft(filters);
    setOpen(next);
  };
  const button = (
    <Button
      variant="outline"
      size="lg"
      startIcon={<SlidersHorizontal aria-hidden="true" />}
      onClick={isPhone ? () => show(true) : undefined}
      aria-haspopup="dialog"
    >
      {active > 0 ? t('filter.open_count', { count: active }) : t('filter.open')}
    </Button>
  );

  if (isPhone) {
    return (
      <>
        {button}
        <Drawer open={open} onOpenChange={show}>
          <DrawerContent
            {...returnFocus}
            side="bottom"
            size="full"
            className="ga-sheet"
            aria-describedby={undefined}
          >
            <DrawerHeader>
              <DrawerTitle>{t('filter.open')}</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <FilterFields
                value={draft}
                onChange={(change) => setDraft((current) => ({ ...current, ...change }))}
              />
            </DrawerBody>
            <DrawerFooter>
              <Button
                variant="outline"
                size="lg"
                onClick={() => setDraft({ ...NO_FILTERS, q: filters.q })}
              >
                {t('filter.clear')}
              </Button>
              <Button
                size="lg"
                disabled={!datesInOrder(draft)}
                onClick={() => {
                  onChange({ ...draft, q: filters.q });
                  setOpen(false);
                }}
              >
                {t('filter.apply')}
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  const changeNow: Change = (change) => {
    const next = { ...draft, ...change };
    setDraft(next);
    if (datesInOrder(next)) onChange(change);
  };
  return (
    <Popover open={open} onOpenChange={show}>
      <PopoverTrigger asChild>{button}</PopoverTrigger>
      <PopoverContent align="start" aria-label={t('filter.open')} className="ga-filter-popover">
        <FilterFields value={draft} onChange={changeNow} />
      </PopoverContent>
    </Popover>
  );
}

export const focusSearch = () => document.querySelector<HTMLElement>('.ga-search input')?.focus();

function Search({ value, onChange }: { value: string; onChange: (q: string) => void }) {
  const { t } = useText();
  const [text, setText] = useState(value);
  const sent = useRef(value);

  // The address changed elsewhere (Clear, Back): show it. Typing itself is left alone.
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(value);
  }, [value]);

  useEffect(() => {
    const q = text.trim();
    if (q === sent.current) return undefined;
    const timer = setTimeout(() => {
      sent.current = q;
      onChange(q);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, onChange]);

  return (
    <SearchBox
      size="lg"
      className="ga-search"
      aria-label={t('filter.search')}
      placeholder={t('filter.search')}
      clearLabel={t('filter.clear_search')}
      voiceSearch={false}
      dir="auto"
      maxLength={Limits.searchQueryMaxLength}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}

function Chips({
  filters,
  onChange,
  onClear,
}: {
  filters: AssetFilters;
  onChange: Change;
  onClear: () => void;
}) {
  const { t, locale } = useText();
  const { data: categories = [] } = useQuery(categoriesQuery);
  const chips = [
    ...filters.categoryId.map((id) => {
      const category = categories.find((item) => item.id === id);
      return {
        key: id,
        label: category ? categoryName(category, locale) : t('common.category'),
        remove: { categoryId: toggled(filters.categoryId, id, false) },
      };
    }),
    ...filters.status.map((status) => ({
      key: status,
      label: t(`status.${status}`),
      remove: { status: toggled(filters.status, status, false) },
    })),
    ...(filters.from
      ? [
          {
            key: 'from',
            label: t('filter.from_date', { date: formatDate(filters.from) }),
            remove: { from: '' },
          },
        ]
      : []),
    ...(filters.to
      ? [
          {
            key: 'to',
            label: t('filter.to_date', { date: formatDate(filters.to) }),
            remove: { to: '' },
          },
        ]
      : []),
  ];
  if (chips.length === 0 && !filters.q) return null;
  return (
    <ul className="ga-chips" aria-label={t('filter.active')}>
      {chips.map(({ key, label, remove }) => (
        <li key={key}>
          <button
            type="button"
            className="ga-chip"
            aria-label={t('filter.remove', { name: label })}
            onClick={({ currentTarget }) => {
              // This button disappears, so the next one gets the focus first.
              const next = currentTarget.closest('li')?.nextElementSibling?.querySelector('button');
              if (next && (chips.length > 1 || filters.q)) next.focus();
              else focusSearch();
              onChange(remove);
            }}
          >
            {label}
            <X aria-hidden="true" />
          </button>
        </li>
      ))}
      <li>
        <Button
          variant="ghost"
          onClick={() => {
            focusSearch();
            onClear();
          }}
        >
          {t('filter.clear')}
        </Button>
      </li>
    </ul>
  );
}

/** Search, filters and active criteria: the same controls above the list and the map. */
export function FilterBar({
  filters,
  setFilters,
  clear,
}: Pick<ReturnType<typeof useAssetFilters>, 'filters' | 'setFilters' | 'clear'>) {
  return (
    <div role="search" className="ga-filter-bar">
      <div className="ga-filter-bar__row">
        <Search value={filters.q} onChange={(q) => setFilters({ q })} />
        <FilterPanel filters={filters} onChange={setFilters} />
      </div>
      <Chips filters={filters} onChange={setFilters} onClear={clear} />
    </div>
  );
}
