import { Carousel, ConfigProvider, Input, Select } from 'antd';
import clsx from 'clsx';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import Button from '@/components/Button';
import type { SortOption, SortValue } from '@/hooks/use-list-controls';

type FilterOption = {
    value: string;
    label: string;
    count?: number;
};

type FiltersProps = {
    options: FilterOption[];
    value: string;
    onChange: (value: string) => void;
    search: string;
    onSearchChange: (value: string) => void;
    onSearch: (value: string) => void;
    searchPlaceholder?: string;
    sortOptions: SortOption[];
    sort: SortValue;
    onSortChange: (value: SortValue) => void;
    variant?: 'default' | 'muted';
    extra?: ReactNode;
};

export default function Filters({
    options,
    value,
    onChange,
    search,
    onSearchChange,
    onSearch,
    searchPlaceholder = 'Szukaj...',
    sortOptions,
    sort,
    onSortChange,
    variant = 'default',
    extra,
}: FiltersProps) {
    const dragged = useRef(false);
    const isMuted = variant === 'muted';

    return (
        <ConfigProvider
            theme={{
                components: {
                    Input: { controlHeight: 40, controlHeightLG: 40 },
                    InputNumber: { controlHeight: 40, controlHeightLG: 40 },
                    DatePicker: { controlHeight: 40, controlHeightLG: 40 },
                    Select: { controlHeight: 40, controlHeightLG: 40 },
                },
            }}
        >
            <div
                className={clsx(
                    'grid min-w-0 grid-cols-1 items-center gap-3 rounded-2xl p-3 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:rounded-[1.25rem] sm:p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] xl:gap-4',
                    isMuted ? 'bg-tertiary' : 'bg-(--white)',
                )}
            >
                <Input.Search
                    aria-label={searchPlaceholder}
                    size="large"
                    value={search}
                    allowClear
                    onChange={(event) => onSearchChange(event.target.value)}
                    onSearch={onSearch}
                    placeholder={searchPlaceholder}
                    className={clsx(
                        'min-w-0',
                        isMuted &&
                            '[&_.ant-input]:bg-transparent! [&_.ant-input-affix-wrapper]:bg-surface-muted!',
                    )}
                />

                <div
                    role="group"
                    aria-label="Filtry"
                    className="order-3 min-w-0 sm:col-span-2 xl:order-2 xl:col-span-1"
                    onPointerDownCapture={() => {
                        dragged.current = false;
                    }}
                    onClickCapture={(event) => {
                        if (dragged.current) {
                            dragged.current = false;
                            event.preventDefault();
                            event.stopPropagation();
                        }
                    }}
                >
                    <Carousel
                        draggable
                        swipeToSlide
                        variableWidth
                        infinite={false}
                        dots={false}
                        arrows={false}
                        swipeEvent={() => {
                            dragged.current = true;
                        }}
                        className="[&_.slick-list]:cursor-grab [&_.slick-list]:py-1 [&_.slick-list:active]:cursor-grabbing [&_.slick-slide]:pointer-events-auto! [&_.slick-slide]:w-auto! [&_.slick-track]:flex! [&_.slick-track]:w-max!"
                    >
                        {options.map((option) => (
                            <div key={option.value} className="w-max! px-1">
                                <Button
                                    htmlType="button"
                                    type={
                                        value === option.value
                                            ? 'primary'
                                            : 'secondary'
                                    }
                                    size="small"
                                    aria-pressed={value === option.value}
                                    onClick={() => onChange(option.value)}
                                    className={clsx(
                                        'font-semibold!',
                                        isMuted &&
                                            value !== option.value &&
                                            'border-surface-muted! bg-surface-muted! hover:bg-surface-muted!',
                                    )}
                                >
                                    <span>
                                        {option.label}
                                        {option.count !== undefined && (
                                            <span className="ml-1 font-normal opacity-70">
                                                ({option.count})
                                            </span>
                                        )}
                                    </span>
                                </Button>
                            </div>
                        ))}
                    </Carousel>
                </div>

                <div
                    className={clsx(
                        'order-2 flex h-12 items-center gap-2 rounded-xl px-3 text-xs text-(--button-text) focus-within:ring-2 focus-within:ring-primary/40 sm:px-4 sm:text-sm xl:order-3',
                        isMuted ? 'bg-surface-muted' : 'bg-background',
                    )}
                >
                    <span>Sortuj:</span>
                    <Select
                        aria-label="Sortuj pozycje"
                        value={sort}
                        onChange={onSortChange}
                        options={sortOptions}
                        variant="borderless"
                        className="min-w-36 flex-1 [&_.ant-select-selection-item]:font-semibold! [&_.ant-select-selection-item]:text-primary!"
                    />
                </div>
                {extra && (
                    <div className="order-4 col-span-full border-t border-neutral/20 pt-3 sm:pt-4">
                        {extra}
                    </div>
                )}
            </div>
        </ConfigProvider>
    );
}
