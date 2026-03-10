export interface Delivery {
    id: string;
    companyName: string;
    status: 'Pending' | 'In Transit' | 'Delivered' | 'Failed';
    priority?: 'Urgent' | 'High Priority' | 'Normal';
    address: string;
    reference: string;
    items: number;
    weight: string;
    timeRange: string;
    notes?: string;
    phone: string;
    scheduledDate: string;
    driver: string;
    lines?: { id: number, name: string, qty: number }[];
}

export type DeliveryStatus = 'All' | 'Pending' | 'In Transit' | 'Delivered' | 'Failed';
