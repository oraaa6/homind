import { DeleteOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { Modal, message } from 'antd';
import { useState } from 'react';
import Button from '@/components/Button';
import type { Supply } from '@/pages/supplies/types';
import { destroy } from '@/routes/supplies';

export default function SupplyDeleteModal({
    supply,
    linkedShoppingItemsCount,
    onClose,
}: {
    supply: Supply;
    linkedShoppingItemsCount: number;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);
    const remove = () => {
        if (processing) {
            return;
        }

        setProcessing(true);
        router.delete(destroy(supply.id).url, {
            onError: () => message.error('Nie udało się usunąć produktu.'),
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <Modal
            open
            centered
            width={720}
            closable={!processing}
            mask={{ closable: !processing }}
            keyboard={!processing}
            title={
                <div>
                    <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                        Usuń produkt
                    </h2>
                    <p className="mt-2 text-sm font-normal text-(--button-text) sm:text-base">
                        Produkt: <strong>{supply.name}</strong>
                    </p>
                </div>
            }
            onCancel={onClose}
            footer={
                <div className="flex justify-end gap-2">
                    <Button
                        type="text"
                        size="small"
                        onClick={onClose}
                        disabled={processing}
                    >
                        Anuluj
                    </Button>
                    <Button
                        type="primary"
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={remove}
                        loading={processing}
                    >
                        Usuń produkt
                    </Button>
                </div>
            }
        >
            <p className="my-5 text-sm text-(--button-text) sm:text-base">
                Czy chcesz usunąć ten produkt z zapasów? Historia zakupów
                pozostanie zachowana.
            </p>
            {linkedShoppingItemsCount > 0 && (
                <p className="mb-5 text-sm text-(--button-text) sm:text-base">
                    {linkedShoppingItemsCount === 1
                        ? 'Powiązana pozycja pozostanie'
                        : `${linkedShoppingItemsCount} powiązane pozycje pozostaną`}{' '}
                    na liście zakupów. Po ich zatwierdzeniu produkt zostanie
                    ponownie dodany do zapasów. Jeśli w tym domu będzie już
                    produkt o tej samej nazwie i jednostce, zakup uzupełni jego
                    stan.
                </p>
            )}
        </Modal>
    );
}
