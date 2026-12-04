import {
    CalendarOutlined,
    CreditCardOutlined,
    DownOutlined,
} from '@ant-design/icons';
import { DatePicker, Dropdown, Form } from 'antd';
import plPL from 'antd/es/date-picker/locale/pl_PL';
import dayjs from 'dayjs';
import Button from '@/components/Button';
import { paymentMethods, today } from '@/pages/expenses/data';

type Props = {
    dateFrom: string | null;
    dateTo: string | null;
    paymentMethod: string;
    setDateFrom: (value: string | null) => void;
    setDateTo: (value: string | null) => void;
    setPaymentMethod: (value: string) => void;
    onFilterChange: () => void;
};

export default function ExpenseFilterControls({
    dateFrom,
    dateTo,
    paymentMethod,
    setDateFrom,
    setDateTo,
    setPaymentMethod,
    onFilterChange,
}: Props) {
    const currentDay = today();
    const currentDate = dayjs(currentDay);
    const periodPresets = [
        { key: 'all', label: 'Wszystkie daty', from: null, to: null },
        { key: 'today', label: 'Dzisiaj', from: currentDay, to: currentDay },
        {
            key: 'week',
            label: 'Ten tydzień',
            from: currentDate
                .subtract((currentDate.day() + 6) % 7, 'day')
                .format('YYYY-MM-DD'),
            to: currentDay,
        },
        {
            key: 'month',
            label: 'Ten miesiąc',
            from: currentDate.startOf('month').format('YYYY-MM-DD'),
            to: currentDay,
        },
        {
            key: 'sixMonths',
            label: 'Ostatnie 6 miesięcy',
            from: currentDate
                .startOf('month')
                .subtract(5, 'month')
                .format('YYYY-MM-DD'),
            to: currentDay,
        },
    ];
    const selectedPreset = periodPresets.find(
        (preset) => preset.from === dateFrom && preset.to === dateTo,
    );

    return (
        <Form
            layout="vertical"
            component="div"
            className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end"
        >
            <Form.Item label="Od daty" className="mb-0! min-w-0 sm:w-44!">
                <DatePicker
                    aria-label="Wydatki od daty"
                    size="large"
                    className="w-full!"
                    locale={plPL}
                    format="DD.MM.YYYY"
                    placeholder="Wybierz"
                    value={dateFrom ? dayjs(dateFrom) : null}
                    disabledDate={(date) =>
                        date.isAfter(currentDate, 'day') ||
                        Boolean(dateTo && date.isAfter(dayjs(dateTo), 'day'))
                    }
                    onChange={(date) => {
                        setDateFrom(date?.format('YYYY-MM-DD') ?? null);
                        onFilterChange();
                    }}
                />
            </Form.Item>
            <Form.Item label="Do daty" className="mb-0! min-w-0 sm:w-44!">
                <DatePicker
                    aria-label="Wydatki do daty"
                    size="large"
                    className="w-full!"
                    locale={plPL}
                    format="DD.MM.YYYY"
                    placeholder="Wybierz"
                    value={dateTo ? dayjs(dateTo) : null}
                    disabledDate={(date) =>
                        date.isAfter(currentDate, 'day') ||
                        Boolean(
                            dateFrom && date.isBefore(dayjs(dateFrom), 'day'),
                        )
                    }
                    onChange={(date) => {
                        setDateTo(date?.format('YYYY-MM-DD') ?? null);
                        onFilterChange();
                    }}
                />
            </Form.Item>
            <div className="col-span-2 flex flex-wrap gap-2 sm:items-end">
                <Dropdown
                    trigger={['click']}
                    classNames={{
                        root: 'expense-filter-dropdown',
                    }}
                    menu={{
                        selectedKeys: selectedPreset
                            ? [selectedPreset.key]
                            : [],
                        items: periodPresets.map((preset) => ({
                            key: preset.key,
                            label: preset.label,
                        })),
                        onClick: ({ key }) => {
                            const preset = periodPresets.find(
                                (item) => item.key === key,
                            );

                            setDateFrom(preset?.from ?? null);
                            setDateTo(preset?.to ?? null);
                            onFilterChange();
                        },
                    }}
                >
                    <Button
                        type="secondary"
                        size="small"
                        icon={<CalendarOutlined />}
                        className="h-10!"
                    >
                        {selectedPreset?.label ?? 'Własny okres'}
                        <DownOutlined aria-hidden="true" className="text-xs" />
                    </Button>
                </Dropdown>
                <Dropdown
                    trigger={['click']}
                    classNames={{
                        root: 'expense-filter-dropdown',
                    }}
                    menu={{
                        selectedKeys: [paymentMethod],
                        items: [
                            {
                                key: 'all',
                                label: 'Wszystkie płatności',
                            },
                            ...paymentMethods.map((method) => ({
                                key: method,
                                label: method,
                            })),
                        ],
                        onClick: ({ key }) => {
                            setPaymentMethod(key);
                            onFilterChange();
                        },
                    }}
                >
                    <Button
                        type="secondary"
                        size="small"
                        icon={<CreditCardOutlined />}
                        className="h-10!"
                        aria-label={`Sposób płatności: ${paymentMethod === 'all' ? 'Wszystkie' : paymentMethod}`}
                    >
                        {paymentMethod === 'all' ? 'Wszystkie' : paymentMethod}
                        <DownOutlined aria-hidden="true" className="text-xs" />
                    </Button>
                </Dropdown>
            </div>
        </Form>
    );
}
