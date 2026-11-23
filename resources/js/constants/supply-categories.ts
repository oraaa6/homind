export enum SupplyCategory {
    Food = 'food',
    Cleaning = 'cleaning',
    Hygiene = 'hygiene',
    Health = 'health',
    Pets = 'pets',
    Household = 'household',
    Children = 'children',
    Garden = 'garden',
    Other = 'other',
}

export const supplyCategoryOptions = [
    { value: SupplyCategory.Food, label: 'Żywność' },
    { value: SupplyCategory.Cleaning, label: 'Środki czystości' },
    { value: SupplyCategory.Hygiene, label: 'Higiena i kosmetyki' },
    { value: SupplyCategory.Health, label: 'Zdrowie i apteczka' },
    { value: SupplyCategory.Pets, label: 'Dla zwierząt' },
    { value: SupplyCategory.Household, label: 'Artykuły domowe' },
    { value: SupplyCategory.Children, label: 'Dzieci' },
    { value: SupplyCategory.Garden, label: 'Ogród i rośliny' },
    { value: SupplyCategory.Other, label: 'Inne' },
];

export function getSupplyCategoryLabel(category: SupplyCategory): string {
    return (
        supplyCategoryOptions.find((option) => option.value === category)
            ?.label ?? category
    );
}
