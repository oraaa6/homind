import { PlusOutlined } from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import { Empty } from 'antd';
import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import LinkedDocumentsSection from '@/components/documents/linked-documents-section';
import Heading from '@/components/heading';
import MaintenanceCompletionModal from '@/components/maintenance/maintenance-completion-modal';
import MaintenanceServiceCard from '@/components/maintenance/maintenance-service-card';
import SectionCard from '@/components/section-card';
import { DocumentTargetType  } from '@/pages/documents/types';
import type {DocumentOption} from '@/pages/documents/types';
import { maintenance } from '@/routes';
import { add as addMaintenance } from '@/routes/maintenance';
import type { MaintenanceDevice, MaintenanceService } from './types';

export default function MaintenanceShow({
    device,
    services,
    documents,
}: {
    device: MaintenanceDevice;
    services: MaintenanceService[];
    documents: DocumentOption[];
}) {
    const [completionService, setCompletionService] =
        useState<MaintenanceService | null>(null);

    useEffect(() => {
        if (!window.location.hash.startsWith('#maintenance-visit-')) {
            return;
        }

        const frame = requestAnimationFrame(() =>
            document
                .getElementById(window.location.hash.slice(1))
                ?.scrollIntoView(),
        );

        return () => cancelAnimationFrame(frame);
    }, []);

    const formUrl = addMaintenance({
        query: { thing_id: device.id },
    }).url;

    const openCompletion = (service: MaintenanceService) => {
        setCompletionService(service);
    };

    const closeCompletion = () => {
        setCompletionService(null);
    };

    return (
        <>
            <Head title={`Utrzymanie · ${device.name}`} />
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title={device.name}
                    description={device.category}
                    backLink={{
                        href: maintenance().url
                    }}
                    primaryButtonProps={{
                        href: formUrl,
                        icon: <PlusOutlined />,
                        children: 'Dodaj plan serwisu',
                    }}
                />

                <LinkedDocumentsSection
                    kind={DocumentTargetType.Thing}
                    id={String(device.id)}
                    documents={documents}
                    editableTarget={{
                        kind: DocumentTargetType.Thing,
                        id: String(device.id),
                        householdId: device.householdId,
                        name: device.name,
                        device: true,
                    }}
                />

                {services.length ? (
                    services.map((service) => (
                        <MaintenanceServiceCard
                            key={service.id}
                            service={service}
                            onComplete={openCompletion}
                        />
                    ))
                ) : (
                    <SectionCard title="Plany serwisowe">
                        <div className="flex flex-col items-center gap-4 py-4">
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="Nie dodano jeszcze planu serwisu dla tego urządzenia."
                            />
                            <Button
                                href={formUrl}
                                type="primary"
                                size="small"
                                icon={<PlusOutlined />}
                            >
                                Dodaj plan serwisu
                            </Button>
                        </div>
                    </SectionCard>
                )}
            </div>

            {completionService && (
                <MaintenanceCompletionModal
                    key={completionService.id}
                    service={completionService}
                    onClose={closeCompletion}
                />
            )}
        </>
    );
}

MaintenanceShow.layout = {
    breadcrumbs: [{ title: 'Utrzymanie', href: maintenance() }],
};
