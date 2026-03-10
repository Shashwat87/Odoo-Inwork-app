import {
    IonContent,
    IonHeader,
    IonPage,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonSpinner,
    IonButton,
    IonIcon,
    IonToast
} from '@ionic/react';
import { documentTextOutline, checkmarkCircleOutline } from 'ionicons/icons';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import '../css/Details.css';

// Constants
import { appPageRoute } from '../constants/appPageRoute';

// Hooks
import { useDeliveryDetails } from '../features/details/hooks/useDeliveryDetails';
import { useTimeTracking } from '../features/details/hooks/useTimeTracking';
import { useProductChecklist } from '../features/details/hooks/useProductChecklist';
import { useSignature } from '../features/details/hooks/useSignature';

// Components
import DeliveryInformation from '../features/details/components/DeliveryInformation';
import TimeTrackingFeature from '../features/details/components/TimeTrackingFeature';
import ProductChecklist from '../features/details/components/ProductChecklist';
import SignatureFeature from '../features/details/components/SignatureFeature';

const Details: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // 1. Delivery Details Hook
    const {
        details,
        loading: detailsLoading,
        error: detailsError,
        fetchDetails,
        handleNavigate,
        handleConfirmPicking
    } = useDeliveryDetails(id);

    // 2. Time Tracking Hook
    const timeTracking = useTimeTracking();

    // 3. Product Checklist Hook
    const {
        lines,
        setLines,
        loading: checklistLoading,
        error: checklistError,
        ...checklistHandlers
    } = useProductChecklist([], parseInt(id));

    // 4. Signature Hook
    const signature = useSignature();

    // Local state for non-extracted UI bits (checklist, notes)
    const [notes, setNotes] = useState<string>('');
    const [checklist, setChecklist] = useState<boolean[]>([false, false, false, false, false]);
    const [complaintText, setComplaintText] = useState<string>('');

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    useEffect(() => {
        if (details?.lines) {
            setLines(details.lines);
        }
    }, [details, setLines]);

    const handleProcessDelivery = async () => {
        setToastMessage('Delivery signed successfully!');
    };

    const onConfirmPicking = async () => {
        try {
            await handleConfirmPicking();
        } catch (e) {
            // Error is handled by the hook
        }
    };

    const isLoading = detailsLoading || checklistLoading;
    const error = detailsError || checklistError;

    return (
        <IonPage>
            <IonHeader className="ion-no-border">
                <IonToolbar className="delivery-toolbar">
                    <IonButtons slot="start">
                        <IonBackButton defaultHref={appPageRoute.home} />
                    </IonButtons>
                    <IonTitle>{details?.name || 'Delivery Details'}</IonTitle>
                </IonToolbar>
            </IonHeader>

            <IonContent className="delivery-content">
                {isLoading && !details && (
                    <div className="center-container">
                        <IonSpinner name="crescent" color="primary" />
                    </div>
                )}

                {details && (
                    <>
                        <DeliveryInformation
                            scheduledDate={details.scheduledDate}
                            driver={details.driver}
                            address={details.address}
                            handleNavigate={handleNavigate}
                        />

                        <div className="list-container">
                            <TimeTrackingFeature {...timeTracking} />

                            <ProductChecklist
                                lines={lines}
                                loading={checklistLoading}
                                error={checklistError}
                                notes={notes}
                                checklist={checklist}
                                complaintText={complaintText}
                                setNotes={setNotes}
                                setChecklist={setChecklist}
                                setComplaintText={setComplaintText}
                                {...checklistHandlers}
                            />

                            <SignatureFeature
                                canvasRef={signature.canvasRef}
                                startDrawing={signature.startDrawing}
                                endDrawing={signature.endDrawing}
                                draw={signature.draw}
                                clearSignature={signature.clearSignature}
                            />

                            <IonButton
                                expand="block"
                                className="btn-download-pdf"
                                onClick={handleProcessDelivery}
                                disabled={isLoading}
                            >
                                <IonIcon icon={documentTextOutline} slot="start" />
                                Download Signed PDF
                            </IonButton>

                            <IonButton
                                expand="block"
                                className="btn-confirm-picking"
                                onClick={onConfirmPicking}
                                disabled={isLoading}
                            >
                                {isLoading ? <IonSpinner name="dots" /> : <IonIcon icon={checkmarkCircleOutline} slot="start" />}
                                Kommissionierung abschließen
                            </IonButton>
                        </div>
                    </>
                )}

                <IonToast
                    isOpen={!!error || !!toastMessage}
                    message={error || toastMessage || ''}
                    duration={3000}
                    color={error ? 'danger' : 'success'}
                    onDidDismiss={() => setToastMessage(null)}
                />
            </IonContent>
        </IonPage>
    );
};

export default Details;
