import {
    CopyOutlined,
    DeleteOutlined,
    EditOutlined,
    MoreOutlined,
} from '@ant-design/icons';
import type { TableProps } from 'antd';
import { Dropdown, Grid, Table } from 'antd';
import Button from '@/components/Button';
import { formatDate } from '@/lib/utils';
import type { Expense } from '@/pages/expenses/data';
import { formatAmount } from '@/pages/expenses/data';

type Props = {
    items: Expense[];
    page: number;
    onPageChange: (page: number) => void;
    onEdit: (expense: Expense) => void;
    onAddSimilar: (expense: Expense) => void;
    onDelete: (expense: Expense) => void;
    emptyText: string;
};

export default function ExpenseHistoryTable({
    items,
    page,
    onPageChange,
    onEdit,
    onAddSimilar,
    onDelete,
    emptyText,
}: Props) {
    const isMobile = !Grid.useBreakpoint().xl;
    const actions = (expense: Expense) => (
        <Dropdown
            trigger={['click']}
            placement="bottomRight"
            menu={{
                items: [
                    {
                        key: 'edit',
                        label: 'Edytuj',
                        icon: <EditOutlined />,
                        onClick: () => onEdit(expense),
                    },
                    {
                        key: 'similar',
                        label: 'Dodaj podobny',
                        icon: <CopyOutlined />,
                        onClick: () => onAddSimilar(expense),
                    },
                    {
                        key: 'delete',
                        label: 'Usuń',
                        icon: <DeleteOutlined />,
                        danger: true,
                        onClick: () => onDelete(expense),
                    },
                ],
            }}
        >
            <Button
                type="text"
                size="small"
                icon={<MoreOutlined />}
                aria-label={`Akcje wydatku: ${expense.name}`}
            />
        </Dropdown>
    );
    const columns: TableProps<Expense>['columns'] = isMobile
        ? [
              {
                  key: 'expense',
                  title: 'Wydatek',
                  render: (_, expense) => (
                      <div className="flex min-w-0 items-center gap-2">
                          <div className="min-w-0 flex-1">
                              <button
                                  type="button"
                                  className="block max-w-full truncate text-left text-sm font-semibold text-foreground hover:text-primary"
                                  title={expense.notes || undefined}
                                  onClick={() => onEdit(expense)}
                              >
                                  {expense.name}
                              </button>
                              <div className="flex min-w-0 gap-1.5 text-xs text-(--button-text)">
                                  <span className="shrink-0">
                                      {formatDate(expense.date)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">
                                      {expense.category}
                                  </span>
                              </div>
                          </div>
                          <span className="shrink-0 text-right text-sm font-semibold whitespace-nowrap text-foreground">
                              {formatAmount(expense.amount)}
                          </span>
                          {actions(expense)}
                      </div>
                  ),
              },
          ]
        : [
              {
                  title: 'Data',
                  dataIndex: 'date',
                  width: 120,
                  render: (date: string) => formatDate(date),
              },
              {
                  title: 'Wydatek',
                  dataIndex: 'name',
                  render: (name: string, expense) => (
                      <button
                          type="button"
                          className="block max-w-full truncate text-left font-semibold text-foreground hover:text-primary"
                          title={expense.notes || undefined}
                          onClick={() => onEdit(expense)}
                      >
                          {name}
                      </button>
                  ),
              },
              { title: 'Kategoria', dataIndex: 'category', width: 140 },
              {
                  title: 'Płatność',
                  dataIndex: 'paymentMethod',
                  width: 125,
              },
              {
                  title: 'Kwota',
                  dataIndex: 'amount',
                  align: 'right',
                  width: 145,
                  render: (amount: number) => (
                      <span className="font-semibold whitespace-nowrap">
                          {formatAmount(amount)}
                      </span>
                  ),
              },
              {
                  key: 'actions',
                  align: 'right',
                  width: 56,
                  render: (_, expense) => actions(expense),
              },
          ];

    return (
        <Table<Expense>
            rowKey="id"
            className="expense-history-table"
            size="small"
            columns={columns}
            dataSource={items}
            locale={{ emptyText }}
            pagination={{
                current: page,
                pageSize: 20,
                onChange: onPageChange,
                showSizeChanger: false,
                showLessItems: true,
                responsive: true,
                showTotal: (total, [start, end]) =>
                    `Wyświetlono ${start}–${end} z ${total} wydatków`,
            }}
        />
    );
}
