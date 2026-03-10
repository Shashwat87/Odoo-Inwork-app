export interface TimeEntry {
    start: string;
    end: string;
    duration: string;
    description: string;
    startKm: string;
    endKm: string;
}

export interface AdditionalActivity {
    description: string;
    duration: string;
}

export interface DeliveryLine {
    id: number;
    name: string;
    qty: number;
    status: 'ok' | 'damaged' | null;
    locationName: string;
    deliveryStatus: 'in_car' | 'unloaded';
    images: { name: string, data: string }[];
}

export interface PickingDetails {
    id: number;
    name: string;
    scheduledDate: string;
    driver: string;
    address: string;
    lines: DeliveryLine[];
}
