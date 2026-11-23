import { CalendarOutlined, UndoOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { Alert, Modal } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import Button from '@/components/Button';
import SurfaceBox from '@/components/surface-box';
import type { PurchaseHistoryGroup } from '@/pages/supplies/types';
import { undo as undoPurchase } from '@/routes/purchases';

export default function PurchaseUndoModal({
    group,
    onClose,
}: {
    group: PurchaseHistoryGroup;
    onClose: () => void;
}) {
    const [error, setError] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);
    const undo = () => {
        if (processing) {
            return;
        }

        const purchaseId = group.items[0]?.purchaseId;

        if (!purchaseId) {
            return;
        }

        setProcessing(true);
        router.patch(
            undoPurchase(purchaseId).url,
            {},
            {
                onSuccess: onClose,
                onError: (errors) =>
                    setError(errors.purchase ?? 'Nie udało się cofnąć zakupu.'),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <Modal
            open
            centered
            width={720}
            onCancel={onClose}
            destroyOnHidden
            closable={!processing}
            mask={{ closable: !processing }}
            keyboard={!processing}
            title={
                <div>
                    <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                        Cofnij ostatni zakup
                    </h2>
                    <p className="mt-2 text-sm font-normal text-(--button-text) sm:text-base">
                        {group.name}
                    </p>
                </div>
            }
            footer={
                <div className="flex flex-wrap justify-end gap-2">
                    <Button
                        type="secondary"
                        size="small"
                        onClick={onClose}
                        disabled={processing}
                    >
                        Anuluj
                    </Button>
                    <Button
                        type="primary"
                        size="small"
                        icon={<UndoOutlined />}
                        onClick={undo}
                        loading={processing}
                    >
                        Cofnij
                    </Button>
                </div>
            }
        >
            {error && (
                <Alert type="error" showIcon className="mt-5" title={error} />
            )}
            <SurfaceBox className="my-5 flex flex-wrap items-center gap-2 text-sm text-(--button-text) sm:text-base">
                <CalendarOutlined className="text-primary" aria-hidden="true" />
                <span>Data zakupów:</span>
                <strong className="text-foreground">
                    {dayjs(group.purchasedAt).format('DD.MM.YYYY')}
                </strong>
            </SurfaceBox>
            <ul className="mb-5 space-y-1 text-sm text-(--button-text)">
                {group.items.map((item) => (
                    <li key={item.id}>
                        {item.name} — {item.quantity.toLocaleString('pl-PL')}{' '}
                        {item.unit}
                    </li>
                ))}
            </ul>
            <p className="mb-5 text-sm text-(--button-text) sm:text-base">
                Kupione ilości zostaną odjęte od zapasów, a rozliczone pozycje
                wrócą na listę jako do kupienia. Wpis pozostanie w historii jako
                cofnięty. Cofnięcie jest możliwe tylko wtedy, gdy stan tych
                produktów nie zmienił się od zakupu. Następnie możesz poprawić
                dane i ponownie zatwierdzić zakupy.
            </p>
        </Modal>
    );
}
