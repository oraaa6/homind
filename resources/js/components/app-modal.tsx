import type { ModalProps } from 'antd';
import { Modal } from 'antd';
import type { ReactNode } from 'react';

type AppModalProps = Omit<ModalProps, 'title'> & {
    title?: string;
    subtitle?: ReactNode;
};

export default function AppModal({
    title,
    subtitle,
    centered = true,
    ...props
}: AppModalProps) {
    return (
        <Modal
            {...props}
            centered={centered}
            title={
                title ? (
                    <div className="pb-4">
                        <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                            {title}
                        </h2>
                        {subtitle && (
                            <p className="mt-2 text-sm font-normal text-(--button-text) sm:text-base">
                                {subtitle}
                            </p>
                        )}
                    </div>
                ) : null
            }
        />
    );
}
