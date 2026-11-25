import dayjs from 'dayjs';
import { DocumentCategory } from './types';

export const documentCategoryOptions = [
    { value: DocumentCategory.Warranty, label: 'Gwarancja' },
    { value: DocumentCategory.Policy, label: 'Polisa' },
    { value: DocumentCategory.Invoice, label: 'Faktura' },
    { value: DocumentCategory.Receipt, label: 'Paragon' },
    { value: DocumentCategory.InspectionReport, label: 'Protokół' },
    { value: DocumentCategory.Agreement, label: 'Umowa' },
    { value: DocumentCategory.Manual, label: 'Instrukcja obsługi' },
    { value: DocumentCategory.Other, label: 'Inne' },
];

export const getDocumentCategoryLabel = (category: DocumentCategory) =>
    documentCategoryOptions.find((option) => option.value === category)
        ?.label ?? 'Inne';

export const formatDocumentDate = (date: string) =>
    dayjs(date).format('DD.MM.YYYY');

export function validateDocumentFiles(
    files: File[],
    retainedAttachmentCount = 0,
): string | undefined {
    if (!files.length && !retainedAttachmentCount) {
        return 'Wybierz co najmniej jeden plik dokumentu.';
    }

    if (files.length > 20) {
        return 'Możesz przesłać maksymalnie 20 plików przy jednym zapisie.';
    }

    const mimeTypes: Record<string, string> = {
        pdf: 'application/pdf',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
    };

    for (const file of files) {
        const extension = file.name
            .match(/\.(pdf|jpe?g|png)$/i)?.[1]
            .toLowerCase();
        const mimeType = extension ? mimeTypes[extension] : undefined;

        if (!mimeType || (file.type && file.type !== mimeType)) {
            return `Plik „${file.name}” ma niedozwolony format. Wybierz PDF, JPG lub PNG.`;
        }

        if (!file.size) {
            return `Plik „${file.name}” jest pusty.`;
        }

        if (file.size > 2 * 1024 * 1024) {
            return `Plik „${file.name}” przekracza limit 2 MB.`;
        }
    }

    if (files.reduce((total, file) => total + file.size, 0) > 6 * 1024 * 1024) {
        return 'Przesyłane pliki mogą mieć łącznie maksymalnie 6 MB.';
    }
}
