import React from 'react';
import {
    IonButton,
    IonIcon,
    IonItem,
    IonLabel,
    IonTextarea,
    IonGrid,
    IonRow,
    IonCol
} from '@ionic/react';
import { checkmarkCircleOutline, alertCircleOutline, trashOutline } from 'ionicons/icons';
import { TimeEntry, AdditionalActivity } from '../types';

interface TimeTrackingFeatureProps {
    isTracking: boolean;
    currentDescription: string;
    currentStartKm: string;
    currentEndKm: string;
    timeEntries: TimeEntry[];
    additionalActivities: AdditionalActivity[];
    setCurrentDescription: (val: string) => void;
    setCurrentStartKm: (val: string) => void;
    setCurrentEndKm: (val: string) => void;
    handleStartTimeTracking: () => void;
    handleEndTimeTracking: () => void;
    handleUpdateTimeEntry: (index: number, field: keyof TimeEntry, value: string) => void;
    handleDeleteTimeEntry: (index: number) => void;
    handleAddAdditionalActivity: () => void;
    handleUpdateAdditionalActivity: (index: number, field: keyof AdditionalActivity, value: string) => void;
    handleDeleteAdditionalActivity: (index: number) => void;
}

const TimeTrackingFeature: React.FC<TimeTrackingFeatureProps> = ({
    isTracking,
    currentDescription,
    currentStartKm,
    currentEndKm,
    timeEntries,
    additionalActivities,
    setCurrentDescription,
    setCurrentStartKm,
    setCurrentEndKm,
    handleStartTimeTracking,
    handleEndTimeTracking,
    handleUpdateTimeEntry,
    handleDeleteTimeEntry,
    handleAddAdditionalActivity,
    handleUpdateAdditionalActivity,
    handleDeleteAdditionalActivity
}) => {
    return (
        <>
            <div className="section-title">Zeiterfassung</div>
            <div className="time-tracking-container">
                {isTracking && (
                    <div className="current-tracking-note">
                        <IonItem className="note-input-item">
                            <IonLabel position="stacked">Was tust du gerade?</IonLabel>
                            <IonTextarea
                                placeholder="Beschreibung der Tätigkeit..."
                                value={currentDescription}
                                onIonChange={e => setCurrentDescription(e.detail.value!)}
                                rows={2}
                                autoGrow={true}
                            />
                        </IonItem>
                        <IonGrid className="km-grid">
                            <IonRow>
                                <IonCol size="6">
                                    <IonItem className="note-input-item">
                                        <IonLabel position="stacked">Start km</IonLabel>
                                        <input
                                            type="text"
                                            placeholder="0"
                                            value={currentStartKm}
                                            onChange={e => setCurrentStartKm(e.target.value)}
                                            className="km-simple-input"
                                        />
                                    </IonItem>
                                </IonCol>
                                <IonCol size="6">
                                    <IonItem className="note-input-item">
                                        <IonLabel position="stacked">Ende km</IonLabel>
                                        <input
                                            type="text"
                                            placeholder="0"
                                            value={currentEndKm}
                                            onChange={e => setCurrentEndKm(e.target.value)}
                                            className="km-simple-input"
                                        />
                                    </IonItem>
                                </IonCol>
                            </IonRow>
                        </IonGrid>
                    </div>
                )}
                <div className="time-tracking-actions">
                    {!isTracking ? (
                        <IonButton onClick={handleStartTimeTracking} color="success" expand="block" mode="ios">
                            <IonIcon icon={checkmarkCircleOutline} slot="start" />
                            Zeit starten
                        </IonButton>
                    ) : (
                        <IonButton onClick={handleEndTimeTracking} color="danger" expand="block" mode="ios">
                            <IonIcon icon={alertCircleOutline} slot="start" />
                            Zeit beenden
                        </IonButton>
                    )}
                </div>
                {timeEntries.length > 0 && (
                    <div className="time-table-wrapper">
                        <table className="time-table">
                            <thead>
                                <tr>
                                    <th>Start</th>
                                    <th>Ende</th>
                                    <th>Start km</th>
                                    <th>Ende km</th>
                                    <th>Bezeichnung / Notiz</th>
                                    <th className="dur-col">Dauer</th>
                                    <th className="action-col"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {timeEntries.map((entry, index) => (
                                    <tr key={index}>
                                        <td>
                                            <input
                                                type="text"
                                                value={entry.start}
                                                onChange={e => handleUpdateTimeEntry(index, 'start', e.target.value)}
                                                className="table-input"
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                value={entry.end}
                                                onChange={e => handleUpdateTimeEntry(index, 'end', e.target.value)}
                                                className="table-input"
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                value={entry.startKm}
                                                placeholder="0"
                                                onChange={e => handleUpdateTimeEntry(index, 'startKm', e.target.value)}
                                                className="table-input"
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                value={entry.endKm}
                                                placeholder="0"
                                                onChange={e => handleUpdateTimeEntry(index, 'endKm', e.target.value)}
                                                className="table-input"
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                value={entry.description}
                                                placeholder="Keine Notiz..."
                                                onChange={e => handleUpdateTimeEntry(index, 'description', e.target.value)}
                                                className="table-input"
                                            />
                                        </td>
                                        <td className="dur-col">{entry.duration}</td>
                                        <td className="action-col">
                                            <button
                                                className="delete-log-btn"
                                                onClick={() => handleDeleteTimeEntry(index)}
                                            >
                                                <IonIcon icon={trashOutline} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="section-title">Auszuführende Tätigkeiten</div>
            <div className="instructions-box">
                Gestellung eines Außenaufzuges incl.<br />
                Bedienpersonal<br />
                Montage von Ware gem. Lieferschein zu<br />
                o.g. Auftrag !!Ware vor Ort!!
            </div>

            <div className="section-title">Zusätzliche Tätigkeiten</div>
            <div className="additional-activities-card">
                {additionalActivities.length > 0 && (
                    <div className="additional-table-wrapper">
                        <table className="additional-table">
                            <thead>
                                <tr>
                                    <th>Beschreibung</th>
                                    <th className="dur-col-small">Zeit</th>
                                    <th className="action-col-small"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {additionalActivities.map((act, index) => (
                                    <tr key={index}>
                                        <td>
                                            <input
                                                type="text"
                                                value={act.description}
                                                placeholder="Was hast du gemacht?"
                                                onChange={e => handleUpdateAdditionalActivity(index, 'description', e.target.value)}
                                                className="table-input"
                                            />
                                        </td>
                                        <td className="dur-col-small">
                                            <input
                                                type="text"
                                                value={act.duration}
                                                placeholder="00:00"
                                                onChange={e => handleUpdateAdditionalActivity(index, 'duration', e.target.value)}
                                                className="table-input centered"
                                            />
                                        </td>
                                        <td className="action-col-small">
                                            <button
                                                className="delete-log-btn"
                                                onClick={() => handleDeleteAdditionalActivity(index)}
                                            >
                                                <IonIcon icon={trashOutline} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="add-activity-btn-container">
                    <IonButton
                        fill="clear"
                        size="small"
                        onClick={handleAddAdditionalActivity}
                        className="btn-add-activity"
                    >
                        <IonIcon icon={checkmarkCircleOutline} slot="start" />
                        Aktivität hinzufügen
                    </IonButton>
                </div>
            </div>
        </>
    );
};

export default TimeTrackingFeature;
