import { DatePicker, Select } from 'antd';
import dayjs from 'dayjs';
import styles from './styles.module.css';
import type { MonthRange } from './types';
import { Period } from './types';

type Props = {
    months: { key: string }[];
    label: string;
    period: Period;
    range: MonthRange;
    onPeriodChange: (period: Period) => void;
    onRangeChange: (range: MonthRange) => void;
};

export default function PeriodControl({
    months,
    label,
    period,
    range,
    onPeriodChange,
    onRangeChange,
}: Props) {
    return (
        <div className="mb-3 flex flex-wrap items-center gap-2">
            <Select<Period>
                aria-label={'Okres: ' + label}
                placeholder="Okres"
                value={period}
                classNames={{ popup: { root: styles.periodDropdown } }}
                options={[
                    { label: '3 miesiące', value: Period.Quarter },
                    { label: '6 miesięcy', value: Period.HalfYear },
                    { label: '12 miesięcy', value: Period.Year },
                    { label: 'Własny zakres', value: Period.Custom },
                ]}
                onChange={(value) => {
                    if (value === Period.Custom && period !== Period.Custom) {
                        onRangeChange([
                            months.at(-period)!.key,
                            months.at(-1)!.key,
                        ]);
                    }

                    onPeriodChange(value);
                }}
                className={`${styles.periodSelect} w-35`}
            />
            {period === 'custom' && (
                <div className="grid w-full max-w-80 grid-cols-2 gap-2">
                    <DatePicker
                        aria-label={'Od miesiąca: ' + label}
                        picker="month"
                        format="MM.YYYY"
                        placeholder="Od"
                        allowClear={false}
                        value={dayjs(range[0])}
                        disabledDate={(date) =>
                            date.isBefore(dayjs(months[0].key), 'month') ||
                            date.isAfter(dayjs(range[1]), 'month')
                        }
                        onChange={(date) => {
                            if (date) {
                                onRangeChange([
                                    date.format('YYYY-MM'),
                                    range[1],
                                ]);
                            }
                        }}
                        classNames={{
                            popup: { root: styles.periodCalendar },
                        }}
                        className={`${styles.periodPicker} w-full min-w-0 border-(--neutral) bg-(--tertiary)`}
                    />
                    <DatePicker
                        aria-label={'Do miesiąca: ' + label}
                        picker="month"
                        format="MM.YYYY"
                        placeholder="Do"
                        allowClear={false}
                        value={dayjs(range[1])}
                        disabledDate={(date) =>
                            date.isBefore(dayjs(range[0]), 'month') ||
                            date.isAfter(dayjs(months.at(-1)!.key), 'month')
                        }
                        onChange={(date) => {
                            if (date) {
                                onRangeChange([
                                    range[0],
                                    date.format('YYYY-MM'),
                                ]);
                            }
                        }}
                        classNames={{
                            popup: { root: styles.periodCalendar },
                        }}
                        className={`${styles.periodPicker} w-full min-w-0 border-(--neutral) bg-(--tertiary)`}
                    />
                </div>
            )}
        </div>
    );
}
