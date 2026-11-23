import { CheckOutlined } from '@ant-design/icons';
import type { InertiaFormProps } from '@inertiajs/react';
import { Alert, DatePicker, Form, Input } from 'antd';
import dayjs from 'dayjs';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import type { PurchaseFormData } from '@/pages/supplies/types';
import { supplyFieldLimits } from '@/pages/supplies/validation';

export default function PurchaseConfirmation({
    form,
    selectedCount,
}: {
    form: InertiaFormProps<PurchaseFormData>;
    selectedCount: number;
}) {
    return (
        <SectionCard>
            <div className="flex flex-col gap-4">
                <h3 className="text-xl leading-tight font-semibold text-foreground sm:text-2xl">
                    Zatwierdź zakupy
                </h3>
                <p className="text-sm text-(--button-text) sm:text-base">
                    Kupione ilości zostaną dodane do zapasów. Brakująca część
                    pozostanie na liście, a rozliczone zakupy trafią do
                    historii.
                </p>
                {form.errors.quantities && (
                    <Alert
                        type="error"
                        showIcon
                        title={form.errors.quantities}
                    />
                )}
                <Form.Item
                    label="Data zakupów"
                    required
                    validateStatus={form.errors.purchasedAt ? 'error' : ''}
                    help={form.errors.purchasedAt}
                    className="mb-0! w-full sm:max-w-md"
                >
                    <DatePicker
                        size="large"
                        format="DD.MM.YYYY"
                        value={
                            form.data.purchasedAt
                                ? dayjs(form.data.purchasedAt)
                                : null
                        }
                        disabledDate={(date) =>
                            date.startOf('day').isAfter(dayjs().startOf('day'))
                        }
                        onChange={(date) => {
                            form.setData(
                                'purchasedAt',
                                date?.format('YYYY-MM-DD') ?? '',
                            );
                            form.clearErrors('purchasedAt');
                        }}
                        className="w-full! bg-tertiary!"
                    />
                </Form.Item>
                <Form.Item
                    label="Sklep (opcjonalnie)"
                    validateStatus={form.errors.store ? 'error' : ''}
                    help={form.errors.store}
                    className="mb-0! w-full sm:max-w-md [&_.ant-form-item-label]:pb-4!"
                >
                    <Input
                        size="large"
                        maxLength={supplyFieldLimits.store}
                        value={form.data.store}
                        onChange={(event) => {
                            form.setData('store', event.target.value);
                            form.clearErrors('store');
                        }}
                        placeholder="np. Biedronka, Lidl"
                        className="bg-tertiary!"
                    />
                </Form.Item>
                <p className="text-xs leading-relaxed text-(--button-text)">
                    Zatwierdzasz wszystkie zaznaczone pozycje, również na innych
                    stronach listy i poza wynikami wyszukiwania. Nowe produkty
                    trafią do kategorii „Inne”.
                </p>
                <Button
                    type="primary"
                    size="small"
                    htmlType="submit"
                    icon={<CheckOutlined />}
                    disabled={!selectedCount}
                    loading={form.processing}
                    className="self-end"
                >
                    Zatwierdź zakupy ({selectedCount})
                </Button>
            </div>
        </SectionCard>
    );
}
