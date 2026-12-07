export type Month = {
    key: string;
    total: number;
    categories: Record<string, number>;
    completed: number;
    skipped: number;
};

// export type Period = 3 | 6 | 12 | 'custom';

export enum Period {
    Quarter = 3,
    HalfYear = 6,
    Year = 12,
    Custom = 'custom'
}
export type MonthRange = [string, string];

export type Deadline = { name: string; source: string; date: string };
export type CountGroup = { total: number; categories: Record<string, number> };
