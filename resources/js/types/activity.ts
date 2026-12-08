export enum ActivityType {
    Active = 'active',
    Added = 'added',
    Moved = 'moved',
    Created = 'created',
    Updated = 'updated',
    Deleted = 'deleted',
    Completed = 'completed',
    Skipped = 'skipped',
    Paused = 'paused',
    Resumed = 'resumed',
    Archived = 'archived',
    Restored = 'restored',
}

export type ActivityEventType = Exclude<ActivityType, ActivityType.Active>;

export type ActivityEntry = {
    id: string;
    title: string;
    description: string | null;
    date: string;
    dateLabel?: string;
    author?: string | null;
    type: ActivityEventType;
};
