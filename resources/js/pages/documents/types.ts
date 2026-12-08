export enum DocumentCategory {
    Warranty = 'warranty',
    Policy = 'policy',
    Invoice = 'invoice',
    Receipt = 'receipt',
    InspectionReport = 'inspection_report',
    Agreement = 'agreement',
    Manual = 'manual',
    Other = 'other',
}

export type DocumentMaintenanceVisit = {
    id: string | null;
    householdId: number;
    serviceName: string;
    deviceName: string;
    completedAt: string;
    url: string | null;
};

export type DocumentAttachment = {
    id: number;
    name: string;
    size: number;
    openUrl: string;
    downloadUrl: string;
};

export enum DocumentTargetType {
    Car = 'car',
    Thing = 'thing'
}

export type DocumentTarget = {
    kind: DocumentTargetType;
    id: string;
    name: string;
    householdId: number | null;
    device?: boolean;
};

export type DocumentOption = {
    id: number;
    householdId: number;
    name: string;
    category: DocumentCategory;
    expiresAt: string;
    targets: DocumentTarget[];
};

export type DocumentFormData = {
    householdId: number;
    name: string;
    category: DocumentCategory | null;
    maintenanceVisitId: string | null;
    keepVisitSnapshot: boolean;
    retainedAttachmentIds: number[];
    files: File[];
    issuedAt: string;
    expiresAt: string;
    notes: string;
    targets: string[];
};

export type DocumentRecord = {
    id: number;
    householdId: number;
    name: string;
    category: DocumentCategory;
    maintenanceVisit: DocumentMaintenanceVisit | null;
    attachments: DocumentAttachment[];
    issuedAt: string;
    expiresAt: string;
    notes: string;
    createdAt: string;
    targets: DocumentTarget[];
};
