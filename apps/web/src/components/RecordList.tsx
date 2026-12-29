import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@dev-dga/react';
import { PHONE, useMediaQuery } from '../hooks/useMediaQuery';

export interface Column<T> {
  label: string;
  cell: (item: T) => ReactNode;
}

interface RecordListProps<T> {
  label: string;
  items: readonly T[];
  columns: Column<T>[];
  actionsLabel: string;
  actions: (item: T) => ReactNode;
}

/** Administration records: a table, or cards with the same labels on a phone. */
export function RecordList<T extends { id: string }>({
  label,
  items,
  columns,
  actionsLabel,
  actions,
}: RecordListProps<T>) {
  const isPhone = useMediaQuery(PHONE);
  if (isPhone) {
    return (
      <ul className="ga-cards" aria-label={label}>
        {items.map((item) => (
          <li key={item.id} className="ga-panel">
            <dl className="ga-facts">
              {columns.map((column) => (
                <div key={column.label}>
                  <dt>{column.label}</dt>
                  <dd>{column.cell(item)}</dd>
                </div>
              ))}
            </dl>
            <div className="ga-actions">{actions(item)}</div>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <Table contained aria-label={label}>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column.label}>{column.label}</TableHead>
          ))}
          <TableHead>{actionsLabel}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            {columns.map((column) => (
              <TableCell key={column.label} className="ga-wrap">
                {column.cell(item)}
              </TableCell>
            ))}
            <TableCell>
              <div className="ga-actions">{actions(item)}</div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
