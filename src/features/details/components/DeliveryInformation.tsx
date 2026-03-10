import React from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import { navigateOutline } from 'ionicons/icons';

interface DeliveryInformationProps {
    scheduledDate: string;
    driver: string;
    address: string;
    handleNavigate: () => void;
}

const DeliveryInformation: React.FC<DeliveryInformationProps> = ({
    scheduledDate,
    driver,
    address,
    handleNavigate
}) => {
    return (
        <div className="summary-section">
            <div className="summary-item">
                <span className="summary-label">Geplante Abfahrt</span>
                <span className="summary-value">{scheduledDate}</span>
            </div>
            <div className="summary-item">
                <span className="summary-label">Fahrer</span>
                <span className="summary-value">{driver}</span>
            </div>
            <div className="summary-item address-summary">
                <span className="summary-label">Adresse</span>
                <span className="summary-value">{address}</span>
            </div>
            <div className="summary-actions">
                <IonButton size="small" className="btn-navigate" onClick={handleNavigate}>
                    <IonIcon icon={navigateOutline} slot="start" />
                    Navigieren
                </IonButton>
            </div>
        </div>
    );
};

export default DeliveryInformation;
