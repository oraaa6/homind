import { PrinterOutlined } from '@ant-design/icons';
import Button from '@/components/Button';
import InfoTile from '@/components/info-tile';
import LabelPreview from '@/components/places/label-preview';
import { usePrintPlaceLabel } from '@/hooks/use-print-place-label';
import type { Thing, ThingDetails } from '@/pages/things/types';

export default function StorageCard({
    item,
    details,
}: {
    item: Thing;
    details: ThingDetails;
}) {
    const printLabel = usePrintPlaceLabel(
        details.locationCode,
        details.place || details.room,
    );

    return (
        <div className="min-w-0">
            {details.locationHasQr && (
                <div className="space-y-3">
                    <LabelPreview
                        identifier={details.locationCode}
                        name={details.place || details.room}
                        room={details.room}
                        kind={item.placeKind}
                        value={details.locationUrl}
                    />
                    <Button
                        type="text"
                        size="small"
                        icon={<PrinterOutlined />}
                        onClick={printLabel}
                    >
                        Drukuj etykietę
                    </Button>
                </div>
            )}
            <InfoTile
                label="Identyfikator przedmiotu"
                value={`#${item.id}`}
                className={details.locationHasQr ? 'mt-4' : undefined}
                labelClassName="text-sm text-(--button-text)"
                valueClassName="text-xl font-semibold text-primary"
            />
        </div>
    );
}
