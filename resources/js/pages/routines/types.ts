import type { RoutineCategory } from '@/constants/routine-categories';
import type {
    RoutineIntervalUnit,
    RoutineScheduleType,
    RoutineWeekday,
} from '@/constants/routine-schedule';
import type { ActivityEventType, ActivityType } from '@/types/activity';
import type { NamedEntity } from '@/types/common';

export type RoutineSchedule = {
    scheduleType: RoutineScheduleType;
    intervalCount: number;
    intervalUnit: RoutineIntervalUnit;
    weekdays: RoutineWeekday[];
};

export enum RoutineStatus {
    Overdue = 'Zaległa',
    Today = 'Na dziś',
    Scheduled = 'Zaplanowana',
    Paused = 'Wstrzymana',
    Archived = 'Zarchiwizowana',
}

export type RoutineState =
    ActivityType.Active | ActivityType.Paused | ActivityType.Archived;

export type RoutineTermAction = ActivityType.Completed | ActivityType.Skipped;

export type RoutineActor = NamedEntity<number>;

export type RoutineHistoryEntry = {
    id: string;
    type: ActivityEventType;
    scheduledFor: string;
    actionAt: string;
    recordedAt: string;
    author: RoutineActor;
    notes: string;
    previousNextDueAt?: string;
    cancelledAt?: string | null;
    cancelledBy?: RoutineActor | null;
};

export type RoutineActionInput = Pick<
    RoutineHistoryEntry,
    'scheduledFor' | 'actionAt' | 'notes'
> & { type: RoutineTermAction };

export type RoutineActionFormData = Pick<
    RoutineActionInput,
    'scheduledFor' | 'actionAt' | 'notes'
>;

export type Routine = RoutineSchedule & {
    id: number;
    version: number;
    state: RoutineState;
    householdId: number;
    name: string;
    category: RoutineCategory;
    startsAt: string;
    nextDueAt: string;
    notes: string;
    createdAt: string;
    history: RoutineHistoryEntry[];
};

export type RoutineListItem = Pick<
    Routine,
    | 'id'
    | 'householdId'
    | 'name'
    | 'category'
    | 'state'
    | 'nextDueAt'
    | 'createdAt'
    | keyof RoutineSchedule
> & {
    lastCompletedAt: string | null;
    missedTermsCount: number;
};

export type RoutineInput = Pick<
    Routine,
    'name' | 'householdId' | 'category' | 'startsAt' | 'nextDueAt' | 'notes'
> &
    RoutineSchedule;

export type RoutineFormData = Omit<RoutineInput, 'intervalCount'> & {
    version: number;
    intervalCount: number | null;
    lastCompletedAt: string;
};

export type RoutineScheduleChanges = Partial<
    Pick<
        RoutineFormData,
        keyof RoutineSchedule | 'startsAt' | 'lastCompletedAt'
    >
>;

export const routineStatusColors = {
    [RoutineStatus.Overdue]: 'red',
    [RoutineStatus.Today]: 'gold',
    [RoutineStatus.Scheduled]: 'green',
    [RoutineStatus.Paused]: 'blue',
    [RoutineStatus.Archived]: 'default',
};
