import React from 'react';
import { Delivery } from '../types';
import DeliveryCard from './DeliveryCard';

interface DeliveryListProps {
    deliveries: Delivery[];
    expandedId: string | null;
    loading: boolean;
    setExpandedId: (id: string | null) => void;
    handleUpdateLineQty: (pickingId: string, lineId: number, newQty: number) => void;
    handleValidateDelivery: (delivery: Delivery) => void;
    onCardClick: (id: string) => void;
}

const DeliveryList: React.FC<DeliveryListProps> = ({
    deliveries,
    expandedId,
    loading,
    setExpandedId,
    handleUpdateLineQty,
    handleValidateDelivery,
    onCardClick
}) => {
    const groupDeliveriesByDate = (deliveriesList: Delivery[]) => {
        const groups: { [key: string]: Delivery[] } = {};
        deliveriesList.forEach(d => {
            const dateKey = d.scheduledDate ? d.scheduledDate.split(' ')[0] : 'No Date';
            if (!groups[dateKey]) groups[dateKey] = [];
            groups[dateKey].push(d);
        });
        return groups;
    };

    const formatDateHeader = (dateStr: string) => {
        if (dateStr === 'No Date') return 'No Scheduled Date';
        const date = new Date(dateStr);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const compareDate = new Date(date);
        compareDate.setHours(0, 0, 0, 0);

        if (compareDate.getTime() === today.getTime()) return 'Today';
        if (compareDate.getTime() === tomorrow.getTime()) return 'Tomorrow';

        return date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };

    const getDemoLabel = (dateStr: string) => {
        if (dateStr === 'No Date') return '';
        const todayStr = new Date().toISOString().split('T')[0];
        if (dateStr === todayStr) return '(07:30 Tour 0003)';
        return '(07:30 Tour 0001)';
    };

    const groupedDeliveries = groupDeliveriesByDate(deliveries);
    const sortedDates = Object.keys(groupedDeliveries).sort((a, b) => {
        if (a === 'No Date') return 1;
        if (b === 'No Date') return -1;
        return new Date(b).getTime() - new Date(a).getTime();
    });

    if (deliveries.length === 0 && !loading) {
        return (
            <div className="center-container">
                <p>No deliveries found for this status.</p>
            </div>
        );
    }

    return (
        <div className="list-container">
            {sortedDates.map(date => (
                <div key={date} className="date-group">
                    <div className="date-header">
                        <h3>
                            {formatDateHeader(date)}
                            <span className="demo-label">{getDemoLabel(date)}</span>
                        </h3>
                        <span className="date-count">{groupedDeliveries[date].length} Deliveries</span>
                    </div>
                    {groupedDeliveries[date].map(delivery => (
                        <DeliveryCard
                            key={delivery.id}
                            delivery={delivery}
                            expandedId={expandedId}
                            loading={loading}
                            setExpandedId={setExpandedId}
                            handleUpdateLineQty={handleUpdateLineQty}
                            handleValidateDelivery={handleValidateDelivery}
                            onCardClick={() => onCardClick(delivery.id)}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};

export default DeliveryList;
