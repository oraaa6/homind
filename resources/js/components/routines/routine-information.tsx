import { usePage } from '@inertiajs/react';
import InfoTile from '@/components/info-tile';
import RoutineMissedTerms from '@/components/routines/routine-missed-terms';
import RoutineStatusTag from '@/components/routines/routine-status-tag';
import SectionCard from '@/components/section-card';
import { routineCategoryLabels } from '@/constants/routine-categories';
import type { Routine } from '@/pages/routines/types';
import { RoutineState } from '@/pages/routines/types';
import {
    formatRoutineDate,
    getLastRoutineCompletion,
    getRoutineMissedTermsCount,
    getRoutineScheduleLabel,
} from '@/pages/routines/utils';
import type { Household } from '@/types/household';

export default function RoutineInformation({ routine }: { routine: Routine }) {
    const { households = [] } = usePage<{ households: Household[] }>().props;
    const household = households.find(
        (item) => item.id === routine.householdId,
    );
    const details = [
        { label: 'Kategoria', value: routineCategoryLabels[routine.category] },
        { label: 'Częstotliwość', value: getRoutineScheduleLabel(routine) },
        {
            label: 'Pierwszy termin wykonania',
            value: formatRoutineDate(routine.startsAt),
        },
        {
            label: 'Ostatnio wykonano',
            value: formatRoutineDate(
                getLastRoutineCompletion(routine)?.actionAt,
            ),
        },
        {
            label: 'Kolejny termin',
            value:
                routine.state === RoutineState.Active ? (
                    <>
                        {formatRoutineDate(routine.nextDueAt)}
                        <RoutineMissedTerms
                            count={getRoutineMissedTermsCount(routine)}
                        />
                    </>
                ) : routine.state === RoutineState.Paused ? (
                    'Wyznaczymy po wznowieniu'
                ) : (
                    'Wyznaczymy po przywróceniu'
                ),
        },
    ];

    return (
        <SectionCard
            title="Informacje o rutynie"
            description={
                households.length > 1 && household
                    ? `Dom: ${household.name}`
                    : undefined
            }
            extra={<RoutineStatusTag routine={routine} />}
        >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
                {details.map((detail) => (
                    <InfoTile
                        key={detail.label}
                        label={detail.label}
                        value={detail.value}
                    />
                ))}
            </div>
            {routine.notes && (
                <InfoTile
                    label="Notatki"
                    value={routine.notes}
                    variant="note"
                    className="mt-4"
                />
            )}
        </SectionCard>
    );
}
