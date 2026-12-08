import { DeleteOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { message } from 'antd';
import { useState } from 'react';
import AppModal from '@/components/app-modal';
import Button from '@/components/Button';
import type { Expense } from '@/pages/expenses/data';
import { formatAmount } from '@/pages/expenses/data';
import { destroy } from '@/routes/expenses';

type Props = {
    expense: Expense;
    onClose: () => void;
    onDeleted: () => void;
};

export default function ExpenseDeleteModal({
    expense,
    onClose,
    onDeleted,
}: Props) {
    const [processing, setProcessing] = useState(false);

    const remove = () => {
        if (processing) {
            return;
        }

        setProcessing(true);
        router.delete(destroy(expense.id).url, {
            onSuccess: () => {
                onDeleted();
                onClose();
                message.success('Usunięto wydatek.');
            },
            onError: () => message.error('Nie udało się usunąć wydatku.'),
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <AppModal
            open
            centered
            width={720}
            title="Usuń wydatek"
            subtitle={
                <>
                    Wydatek: <strong>{expense.name}</strong>
                </>
            }
            onCancel={onClose}
            closable={!processing}
            mask={{ closable: !processing }}
            keyboard={!processing}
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
                        Usuń wydatek
                    </Button>
                </div>
            }
            destroyOnHidden
        >
            <p className="my-5 text-sm text-(--button-text) sm:text-base">
                Czy chcesz usunąć wydatek na kwotę{' '}
                {formatAmount(expense.amount)}? Tej operacji nie można cofnąć.
            </p>
        </AppModal>
    );
}
