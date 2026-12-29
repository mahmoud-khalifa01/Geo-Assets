import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Select, SelectItem } from '@dev-dga/react';
import { useText } from '../i18n/useText';
import { PAGE_SIZES } from '../features/assets/filters';

interface PagerProps {
  page: number;
  pageSize: number;
  totalPages: number;
  onPage: (page: number) => void;
  onPageSize: (pageSize: number) => void;
}

export function Pager({ page, pageSize, totalPages, onPage, onPageSize }: PagerProps) {
  const { t } = useText();
  const last = Math.max(1, totalPages);
  return (
    <nav className="ga-pager" aria-label={t('pager.label')}>
      <Select
        aria-label={t('pager.size')}
        value={String(pageSize)}
        onValueChange={(value) => onPageSize(Number(value))}
      >
        {PAGE_SIZES.map((size) => (
          <SelectItem key={size} value={String(size)}>
            {t('pager.per_page', { size })}
          </SelectItem>
        ))}
      </Select>
      <div className="ga-pager__pages">
        <Button
          variant="outline"
          size="icon"
          aria-label={t('pager.previous')}
          disabled={page <= 1}
          onClick={() => onPage(Math.min(page - 1, last))}
        >
          <ChevronLeft aria-hidden="true" className="ddga-icon-flip" />
        </Button>
        <span aria-live="polite">{t('pager.position', { page, pages: last })}</span>
        <Button
          variant="outline"
          size="icon"
          aria-label={t('pager.next')}
          disabled={page >= last}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight aria-hidden="true" className="ddga-icon-flip" />
        </Button>
      </div>
    </nav>
  );
}
