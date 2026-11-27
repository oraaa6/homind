import {
    ArrowRightOutlined,
    DeleteOutlined,
    DownloadOutlined,
    EditOutlined,
    ExportOutlined,
} from '@ant-design/icons';
import { Head, router, usePage } from '@inertiajs/react';
import { Popconfirm, Tag, message } from 'antd';
import Button from '@/components/Button';
import Heading from '@/components/heading';
import InfoTile from '@/components/info-tile';
import SectionCard from '@/components/section-card';
import SurfaceBox from '@/components/surface-box';
import { documents } from '@/routes';
import { destroy, edit } from '@/routes/documents';
import type { Household } from '@/types/household';
import { setSelectedDocumentHouseholdId } from './selected-household';
import type { DocumentAttachment as Attachment, DocumentRecord } from './types';
import { formatDocumentDate, getDocumentCategoryLabel } from './utils';

type AttachmentProps = { attachment: Attachment };

function DocumentAttachment({ attachment }: AttachmentProps) {
    return (
        <SurfaceBox className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
                <h4 className="text-sm font-semibold break-all text-foreground">
                    {attachment.name}
                </h4>
                <a
                    href={attachment.openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 text-sm text-primary hover:underline"
                    aria-label={`Otwórz plik ${attachment.name} w nowej karcie`}
                >
                    Otwórz w nowej karcie
                    <ExportOutlined aria-hidden="true" />
                </a>
            </div>
            <Button
                type="secondary"
                size="small"
                icon={<DownloadOutlined />}
                href={attachment.downloadUrl}
                aria-label={`Pobierz plik ${attachment.name}`}
            >
                Pobierz
            </Button>
        </SurfaceBox>
    );
}

type DocumentProps = { document: DocumentRecord };
export default function ShowDocument({ document }: DocumentProps) {
    const { auth, households = [] } = usePage<{
        households: Household[];
    }>().props;

    const household = households.find(
        (item) => item.id === document?.householdId,
    );

    const returnUrl = documents().url;
    const targets = document.targets;

    const details = [
        { label: 'Rodzaj', value: getDocumentCategoryLabel(document.category) },
        {
            label: 'Przypisano do',
            value: targets.length
                ? targets
                      .map(
                          (target) =>
                              `${target.kind === 'car' ? 'Samochód' : target.device ? 'Urządzenie' : 'Rzecz'}: ${target.name}`,
                      )
                      .join(' · ')
                : undefined,
        },
        {
            label: 'Dom',
            value: households.length > 1 ? household?.name : undefined,
        },
        {
            label: 'Data dokumentu',
            value: document.issuedAt
                ? formatDocumentDate(document.issuedAt)
                : undefined,
        },
        {
            label: 'Ważny do',
            value: document.expiresAt
                ? formatDocumentDate(document.expiresAt)
                : undefined,
        },
        {
            label: 'Liczba załączników',
            value: document.attachments.length
                ? String(document.attachments.length)
                : undefined,
        },
    ].filter((detail) => detail.value);
    
    const remove = () => {
        setSelectedDocumentHouseholdId(auth.user.id, document.householdId);
        router.delete(destroy(document.id).url, {
            onSuccess: () => message.success('Dokument usunięty.'),
        });
    };

    return (
        <>
            <Head title={document.name} />
            <Heading
                title={document.name}
                description={getDocumentCategoryLabel(document.category)}
                backLink={{
                    href: returnUrl,
                    onClick: () =>
                        setSelectedDocumentHouseholdId(
                            auth.user.id,
                            document.householdId,
                        ),
                }}
                actions={
                    <>
                        <Button
                            type="secondary"
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() => router.visit(edit(document.id).url)}
                        >
                            Edytuj dokument
                        </Button>
                        <Popconfirm
                            title="Usunąć dokument na stałe?"
                            description="Dokument i wszystkie jego załączniki zostaną trwale usunięte."
                            okText="Usuń na stałe"
                            cancelText="Anuluj"
                            onConfirm={remove}
                        >
                            <Button
                                type="primary"
                                size="small"
                                icon={<DeleteOutlined />}
                            >
                                Usuń dokument
                            </Button>
                        </Popconfirm>
                    </>
                }
            />
            <div className="flex flex-col gap-5 sm:gap-7">
                <SectionCard title="Informacje o dokumencie">
                    <Tag className="mb-4! rounded-md! bg-surface-muted! px-2! py-0.5! text-xs! font-semibold! text-(--button-text)!">
                        {getDocumentCategoryLabel(document.category)}
                    </Tag>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {details.map((detail) => (
                            <InfoTile
                                key={detail.label}
                                label={detail.label}
                                value={detail.value}
                                valueClassName="mt-2 text-sm font-semibold break-all text-foreground sm:text-base"
                            />
                        ))}
                    </div>
                    {document.notes && (
                        <InfoTile
                            label="Notatka"
                            value={document.notes}
                            variant="note"
                            className="mt-4"
                        />
                    )}
                </SectionCard>
                {document.maintenanceVisit && (
                    <SectionCard
                        title="Powiązany przegląd"
                        extra={
                            document.maintenanceVisit.url && (
                                <Button
                                    type="link"
                                    size="small"
                                    icon={<ArrowRightOutlined />}
                                    iconPlacement="end"
                                    onClick={() =>
                                        document.maintenanceVisit?.url &&
                                        router.visit(
                                            document.maintenanceVisit.url,
                                        )
                                    }
                                >
                                    Zobacz przegląd
                                </Button>
                            )
                        }
                    >
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            <InfoTile
                                label="Przegląd"
                                value={document.maintenanceVisit.serviceName}
                            />
                            <InfoTile
                                label="Urządzenie"
                                value={document.maintenanceVisit.deviceName}
                            />
                            <InfoTile
                                label="Data wykonania"
                                value={formatDocumentDate(
                                    document.maintenanceVisit.completedAt,
                                )}
                            />
                        </div>
                        <p className="mt-4 text-sm text-(--button-text)">
                            {document.maintenanceVisit.url
                                ? 'Usunięcie serwisu nie usuwa dokumentu ani jego załączników.'
                                : 'Przegląd został usunięty. Jego dane pozostają przy dokumencie.'}
                        </p>
                    </SectionCard>
                )}
                <SectionCard title="Załączniki">
                    {document.attachments.length > 0 ? (
                        <div className="space-y-5">
                            {document.attachments.map((attachment) => (
                                <DocumentAttachment
                                    key={attachment.id}
                                    attachment={attachment}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-(--button-text)">
                            Brak załączników.
                        </p>
                    )}
                </SectionCard>
            </div>
        </>
    );
}

ShowDocument.layout = {
    breadcrumbs: [{ title: 'Dokumenty', href: documents() }],
};
