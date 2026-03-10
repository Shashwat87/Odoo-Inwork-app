import React, { useState } from 'react';
import {
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonInput
} from '@ionic/react';
import { Delivery } from '../types';

interface AddDeliveryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (delivery: Partial<Delivery>) => void;
}

const AddDeliveryModal: React.FC<AddDeliveryModalProps> = ({
    isOpen,
    onClose,
    onAdd
}) => {
    const [newDelivery, setNewDelivery] = useState<Partial<Delivery>>({
        status: 'Pending',
        items: 1,
        companyName: '',
        address: ''
    });

    const handleAdd = () => {
        onAdd(newDelivery);
        setNewDelivery({ status: 'Pending', items: 1, companyName: '', address: '' });
    };

    return (
        <IonModal isOpen={isOpen} onDidDismiss={onClose}>
            <IonHeader>
                <IonToolbar>
                    <IonTitle>New Delivery</IonTitle>
                    <IonButtons slot="end">
                        <IonButton onClick={onClose}>Cancel</IonButton>
                    </IonButtons>
                </IonToolbar>
            </IonHeader>
            <IonContent className="ion-padding">
                <p>Note: Creating records locally. Odoo creation requires server-side write permissions.</p>
                <IonList>
                    <IonItem>
                        <IonLabel position="stacked">Company Name</IonLabel>
                        <IonInput
                            placeholder="Enter company name"
                            value={newDelivery.companyName}
                            onIonInput={e => setNewDelivery({ ...newDelivery, companyName: e.detail.value! })}
                        />
                    </IonItem>
                    <IonItem>
                        <IonLabel position="stacked">Address</IonLabel>
                        <IonInput
                            placeholder="Enter address"
                            value={newDelivery.address}
                            onIonInput={e => setNewDelivery({ ...newDelivery, address: e.detail.value! })}
                        />
                    </IonItem>
                </IonList>
                <IonButton expand="block" className="ion-margin-top" onClick={handleAdd}>
                    Create Local Delivery
                </IonButton>
            </IonContent>
        </IonModal>
    );
};

export default AddDeliveryModal;
