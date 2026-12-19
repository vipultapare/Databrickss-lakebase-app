import { useMemo, useState, type ReactNode } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import { Inbox } from 'lucide-react';
import { LoadingState } from './LoadingState';

export interface TableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  hideOnMobile?: boolean;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  onRowClick?: (row: T) => void;
  defaultSortKey?: string;
  defaultSortDir?: 'asc' | 'desc';
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  loading = false,
  emptyTitle = 'No matching records found',
  emptySubtitle = 'Try adjusting your search or filter criteria.',
  onRowClick,
  defaultSortKey,
  defaultSortDir = 'asc',
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | undefined>(defaultSortKey);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [rows, columns, sortKey, sortDir]);

  if (loading) {
    return <LoadingState variant="table" rows={5} />;
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#dce3df] bg-[#fafbfb] px-6 py-12 text-center">
        <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e6f5ee] text-[#135036]">
          <Inbox className="h-5 w-5" />
        </span>
        <p className="text-sm font-semibold text-[#141c18]">{emptyTitle}</p>
        <p className="mt-1 text-xs text-[#68756e]">{emptySubtitle}</p>
      </div>
    );
  }

  return (
    <TableContainer
      sx={{
        borderRadius: '16px',
        border: '1px solid #ecefec',
        overflowX: 'auto',
      }}
    >
      <Table size="medium" aria-label="data table">
        <TableHead>
          <TableRow>
            {columns.map((col) => (
              <TableCell
                key={col.key}
                align={col.align ?? 'left'}
                className={col.hideOnMobile ? 'hidden md:table-cell' : ''}
                sx={{ whiteSpace: 'nowrap', py: 1.5 }}
              >
                {col.sortable && col.sortValue ? (
                  <TableSortLabel
                    active={sortKey === col.key}
                    direction={sortKey === col.key ? sortDir : 'asc'}
                    onClick={() => handleSort(col.key)}
                    sx={{
                      '&.Mui-active': { color: '#135036' },
                      '& .MuiTableSortLabel-icon': { color: '#135036 !important' },
                    }}
                  >
                    {col.label}
                  </TableSortLabel>
                ) : (
                  col.label
                )}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedRows.map((row) => (
            <TableRow
              key={row.id}
              hover
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              sx={{
                cursor: onRowClick ? 'pointer' : 'default',
                transition: 'background-color 140ms ease',
                '&:last-child td': { borderBottom: 0 },
                '&:hover': {
                  backgroundColor: '#f4f9f6 !important',
                },
              }}
            >
              {columns.map((col) => (
                <TableCell
                  key={col.key}
                  align={col.align ?? 'left'}
                  className={col.hideOnMobile ? 'hidden md:table-cell' : ''}
                  sx={{ py: 1.65 }}
                >
                  {col.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
