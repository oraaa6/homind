export type CarDeadline = {
    id: string;
    name: string;
    dueDate: string;
    dueMileage: number | null;
};

export type CarEntry = {
    id: string;
    name: string;
    date: string;
    sourceDeadlineId?: string;
    mileage: number | null;
    cost: number | null;
    notes: string;
};

export type Car = {
    id: string;
    householdId: number | null;
    name: string;
    brand: string;
    model: string;
    year: number | null;
    registration: string;
    vin: string;
    mileage: number | null;
    mileageUpdatedAt: string;
    deadlines: CarDeadline[];
    history: CarEntry[];
};

export enum CarValues {
    Name = 'name',
    Brand = 'brand',
    Model = 'model',
    Year = 'year',
    Registration = 'registration',
    Vin = 'vin',
    Mileage = 'mileage',
}

export type CarFormValues = Pick<Car, CarValues>;

export type CarDeadlineNotice = {
    deadlineId: string;
    carId: string;
    carName: string;
    deadlineName: string;
    detail: string;
    overdue: boolean;
};

export enum CarModal {
    Mileage = 'mileage',
    Deadline = 'deadline',
    History = 'history',
}
