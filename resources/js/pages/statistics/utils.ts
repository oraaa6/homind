import dayjs from 'dayjs';
import type { Month, MonthRange } from './types';
import { Period } from './types';

export function getMonthsForPeriod(
    months: Month[],
    period: Period,
    range: MonthRange,
): Month[] {
    return period === Period.Custom
        ? months.filter(
              (month) => month.key >= range[0] && month.key <= range[1],
          )
        : months.slice(-period);
}

export function formatMonthLabel(key: string, full = false): string {
    return dayjs(key + '-01')
        .toDate()
        .toLocaleDateString('pl-PL', {
            month: full ? 'long' : 'short',
            year: full ? 'numeric' : '2-digit',
        });
}
