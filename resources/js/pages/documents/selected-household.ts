import type { Household } from '@/types/household';

const selectedHouseholdsByUser = new Map<number, number>();

export function getSelectedDocumentHouseholdId(
    userId: number,
    households: Household[],
) {
    const selectedId = selectedHouseholdsByUser.get(userId);

    return (
        households.find((household) => household.id === selectedId)?.id ??
        households[0]?.id ??
        0
    );
}

export function setSelectedDocumentHouseholdId(
    userId: number,
    householdId: number,
) {
    selectedHouseholdsByUser.set(userId, householdId);
}
