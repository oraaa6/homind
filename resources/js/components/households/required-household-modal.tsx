import { HomeOutlined } from '@ant-design/icons';
import { router, usePage } from '@inertiajs/react';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import { index as householdIndex } from '@/routes/households';

type SharedProps = {
    activeHouseholdId?: number | null;
};

export default function RequiredHouseholdModal() {
    const { activeHouseholdId } = usePage<SharedProps>().props;

    if (activeHouseholdId !== null) {
        return null;
    }

    return (
        <SectionCard
            title="Nie masz jeszcze domu"
            description="Utwórz dom, aby zacząć korzystać z aplikacji, albo przyjmij zaproszenie w ustawieniach domu."
            className="mb-6"
        >
            <Button
                type="primary"
                size="small"
                icon={<HomeOutlined />}
                onClick={() => router.visit(householdIndex().url)}
            >
                Stwórz dom
            </Button>
        </SectionCard>
    );
}
