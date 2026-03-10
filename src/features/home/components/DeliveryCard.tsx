import React from 'react';
import {
    IonBadge,
    IonIcon,
    IonButton,
    IonSpinner,
    IonList,
    IonItem,
    IonLabel,
    IonInput
} from '@ionic/react';
import {
    locationOutline,
    callOutline,
    cubeOutline,
    timeOutline,
    personOutline,
    chevronUpOutline,
    chevronDownOutline,
    navigateOutline,
    checkmarkCircleOutline
} from 'ionicons/icons';
import { Delivery } from '../types';

interface DeliveryCardProps {
    delivery: Delivery;
    expandedId: string | null;
    loading: boolean;
    setExpandedId: (id: string | null) => void;
    handleUpdateLineQty: (pickingId: string, lineId: number, newQty: number) => void;
    handleValidateDelivery: (delivery: Delivery) => void;
    onCardClick: () => void;
}

const DeliveryCard: React.FC<DeliveryCardProps> = ({
    delivery,
    expandedId,
    loading,
    setExpandedId,
    handleUpdateLineQty,
    handleValidateDelivery,
    onCardClick
}) => {
    const formatLineSummary = (lines?: { id: number, name: string, qty: number }[]) => {
        if (!lines || lines.length === 0) return null;
        return lines.map(l => `${l.qty}x ${l.name}`).join(', ');
    };

    return (
        <div className="delivery-card clickable" onClick={onCardClick}>
            <div className="card-header">
                <div className="title-section">
                    <h2>{delivery.companyName}</h2>
                    <div className="badges">
                        <IonBadge className={`status-badge ${delivery.status.toLowerCase().replace(' ', '-')}`}>
                            {delivery.status}
                        </IonBadge>
                        {delivery.priority && delivery.priority !== 'Normal' && (
                            <IonBadge className={`priority-badge ${delivery.priority.toLowerCase().replace(' ', '-')}`}>
                                {delivery.priority}
                            </IonBadge>
                        )}
                    </div>
                </div>
                <div className="ref-section">
                    <span className="ref-text">{delivery.reference}</span>
                </div>
            </div>

            <div className="card-body">
                <div className="info-row">
                    <IonIcon icon={locationOutline} />
                    <span className="address-text">{delivery.address}</span>
                    <div className="phone-tag">
                        <IonIcon icon={callOutline} />
                        <span>{delivery.phone}</span>
                    </div>
                </div>
                <div className="info-row details">
                    <div className="detail-item">
                        <IonIcon icon={cubeOutline} />
                        <span>{delivery.items} items • {delivery.weight}</span>
                    </div>
                    <div className="detail-item">
                        <IonIcon icon={timeOutline} />
                        <span>{delivery.timeRange}</span>
                    </div>
                    <div className="detail-item driver">
                        <IonIcon icon={personOutline} />
                        <span>{delivery.driver}</span>
                    </div>
                    {delivery.lines && delivery.lines.length > 0 && (
                        <div className="detail-item product-summary" style={{ width: '100%', marginTop: '4px', borderLeft: '3px solid #ff8c00', paddingLeft: '8px' }}>
                            <span style={{ fontSize: '0.85rem', color: '#666' }}>
                                {formatLineSummary(delivery.lines)}
                            </span>
                        </div>
                    )}

                    <div className="delivery-instructions">
                        Gestellung eines Außenaufzuges incl.<br />
                        Bedienpersonal<br />
                        Montage von Ware gem. Lieferschein zu<br />
                        o.g. Auftrag !!Ware vor Ort!!
                    </div>
                    {delivery.notes && (
                        <div className="detail-item notes">
                            <span className="notes-icon">📦</span>
                            <span>{delivery.notes}</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="card-footer">
                <IonButton
                    fill="clear"
                    className="expander"
                    onClick={(e) => {
                        e.stopPropagation();
                        setExpandedId(expandedId === delivery.id ? null : delivery.id);
                    }}
                >
                    <IonIcon icon={expandedId === delivery.id ? chevronUpOutline : chevronDownOutline} slot="start" />
                    Positions ({delivery.items})
                </IonButton>

                <div className="action-buttons">
                    <IonButton className="btn-navigate" shape="round">
                        <IonIcon icon={navigateOutline} slot="start" />
                        Navigate
                    </IonButton>
                    {delivery.status !== 'Delivered' && (
                        <IonButton
                            className="btn-delivered"
                            shape="round"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleValidateDelivery(delivery);
                            }}
                            disabled={loading}
                        >
                            {loading ? <IonSpinner name="dots" /> : <IonIcon icon={checkmarkCircleOutline} slot="start" />}
                            Process
                        </IonButton>
                    )}
                </div>
            </div>

            {expandedId === delivery.id && (
                <div className="expanded-content">
                    <IonList lines="full">
                        {delivery.lines && delivery.lines.length > 0 ? (
                            delivery.lines.map((line, i) => (
                                <IonItem key={i}>
                                    <IonLabel slot="start">
                                        <h3 style={{ fontWeight: 600, fontSize: '0.9rem' }}>{line.name}</h3>
                                    </IonLabel>
                                    <div slot="end" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '0.8rem', color: '#666' }}>Qty:</span>
                                        <IonInput
                                            type="number"
                                            value={line.qty}
                                            className="qty-input"
                                            onIonChange={e => handleUpdateLineQty(delivery.id, line.id, parseInt(e.detail.value!))}
                                            style={{
                                                width: '60px',
                                                border: '1px solid #ddd',
                                                borderRadius: '8px',
                                                textAlign: 'center',
                                                '--padding-start': '4px',
                                                '--padding-end': '4px',
                                                fontSize: '0.9rem',
                                                color: '#ff8c00'
                                            }}
                                        />
                                    </div>
                                </IonItem>
                            ))
                        ) : delivery.items > 0 ? (
                            <IonItem lines="none">
                                <IonLabel color="medium">
                                    <IonSpinner name="dots" slot="start" />
                                    <span style={{ marginLeft: '10px' }}>Loading positions...</span>
                                </IonLabel>
                            </IonItem>
                        ) : (
                            <IonItem lines="none">
                                <IonLabel color="medium" className="ion-text-center">
                                    No positions found for this delivery.
                                </IonLabel>
                            </IonItem>
                        )}
                    </IonList>
                </div>
            )}
        </div>
    );
};

export default DeliveryCard;
