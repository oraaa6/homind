import type { ReactNode } from 'react';
import SurfaceBox from '@/components/surface-box';

export default function InfoTile({
    label,
    value,
    variant = 'default',
    className,
    labelClassName,
    valueClassName,
    children,
}: {
    label: ReactNode;
    value: ReactNode;
    variant?: 'default' | 'note';
    className?: string;
    labelClassName?: string;
    valueClassName?: string;
    children?: ReactNode;
}) {
    return (
        <SurfaceBox className={className}>
            <dl className="min-w-0">
                <dt
                    className={
                        labelClassName ??
                        (variant === 'note'
                            ? 'text-sm font-semibold text-foreground'
                            : 'text-xs text-(--button-text) sm:text-sm')
                    }
                >
                    {label}
                </dt>
                <dd
                    className={
                        valueClassName ??
                        (variant === 'note'
                            ? 'mt-2 text-sm wrap-break-word whitespace-pre-line text-(--button-text)'
                            : 'mt-2 text-sm font-semibold wrap-break-word text-foreground sm:text-base')
                    }
                >
                    {value}
                </dd>
            </dl>
            {children}
        </SurfaceBox>
    );
}
