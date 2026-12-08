import Button from '../Button';

export default function CarModalActions({
    formId,
    label,
    onClose,
}: {
    formId: string;
    label: string;
    onClose: () => void;
}) {
    return (
        <div className="flex justify-end gap-2">
            <Button type="secondary" size="small" onClick={onClose}>
                Anuluj
            </Button>
            <Button type="primary" size="small" htmlType="submit" form={formId}>
                {label}
            </Button>
        </div>
    );
}
