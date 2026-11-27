import dayjs from 'dayjs';
import type { Car, CarDeadline, CarDeadlineNotice } from './types';

export const formatDate = (date: string): string =>
    date ? dayjs(date).format('DD.MM.YYYY') : 'Nie podano';

export const formatMileage = (mileage: number | null): string =>
    mileage === null ? 'Nie podano' : `${mileage.toLocaleString('pl-PL')} km`;

export const getNextDeadline = (car: Car): CarDeadline | undefined =>
    [...car.deadlines].sort((a, b) => {
        const reached = (deadline: CarDeadline) =>
            deadline.dueMileage !== null &&
            car.mileage !== null &&
            car.mileage >= deadline.dueMileage;

        return (
            Number(reached(b)) - Number(reached(a)) ||
            a.dueDate.localeCompare(b.dueDate)
        );
    })[0];

export function getCarDeadlineNotices(car: Car): CarDeadlineNotice[] {
    return car.deadlines.flatMap((deadline) => {
        const daysLeft = dayjs(deadline.dueDate)
            .startOf('day')
            .diff(dayjs().startOf('day'), 'day');
        const mileageReached =
            deadline.dueMileage !== null &&
            car.mileage !== null &&
            car.mileage >= deadline.dueMileage;

        if (daysLeft >= 30 && !mileageReached) {
            return [];
        }

        const dateDetail =
            daysLeft < 0
                ? `${Math.abs(daysLeft)} dni po terminie`
                : daysLeft === 0
                  ? 'dzisiaj'
                  : `za ${daysLeft} dni`;
        const detail = [
            mileageReached
                ? `osiągnięto ${formatMileage(deadline.dueMileage)}`
                : null,
            daysLeft < 30 ? dateDetail : null,
        ]
            .filter(Boolean)
            .join(' · ');

        return [
            {
                deadlineId: deadline.id,
                carId: car.id,
                carName: car.name,
                deadlineName: deadline.name,
                detail,
                overdue: daysLeft < 0 || mileageReached,
            },
        ];
    });
}
