import React from 'react';
import { IonSegment, IonSegmentButton, IonLabel } from '@ionic/react';
import { DeliveryStatus } from '../types';

interface DeliveryFilterProps {
    filter: DeliveryStatus;
    setFilter: (val: DeliveryStatus) => void;
    getStatusCount: (status: string) => number;
}

const DeliveryFilter: React.FC<DeliveryFilterProps> = ({
    filter,
    setFilter,
    getStatusCount
}) => {
    return (
        <IonSegment
            value={filter}
            onIonChange={e => setFilter(e.detail.value as any)}
            scrollable
            className="custom-segment"
        >
            {['All', 'Pending', 'In Transit', 'Delivered', 'Failed'].map(s => (
                <IonSegmentButton key={s} value={s}>
                    <IonLabel>
                        {s} <span className="count-badge">{getStatusCount(s)}</span>
                    </IonLabel>
                </IonSegmentButton>
            ))}
        </IonSegment>
    );
};

export default DeliveryFilter;
