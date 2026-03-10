import React from 'react';
import {
    IonList,
    IonIcon,
    IonButton,
    IonSpinner,
    IonTextarea
} from '@ionic/react';
import {
    checkmarkCircle,
    closeCircle,
    trashOutline,
    cameraOutline,
    documentTextOutline,
    checkmarkCircleOutline
} from 'ionicons/icons';
import { DeliveryLine } from '../types';

interface ProductChecklistProps {
    lines: DeliveryLine[];
    loading: boolean;
    error: string | null;
    notes: string;
    checklist: boolean[];
    complaintText: string;
    setNotes: (val: string) => void;
    setChecklist: (val: boolean[]) => void;
    setComplaintText: (val: string) => void;
    handleStatusChange: (lineId: number, status: 'ok' | 'damaged') => void;
    handleDeliveryStatusChange: (lineId: number, deliveryStatus: 'in_car' | 'unloaded') => void;
    handleImageUpload: (lineId: number, e: React.ChangeEvent<HTMLInputElement>) => void;
    removeLineImage: (lineId: number, imageIndex: number) => void;
    handleSaveItemImages: (lineId: number) => void;
}

const ProductChecklist: React.FC<ProductChecklistProps> = ({
    lines,
    loading,
    error,
    notes,
    checklist,
    complaintText,
    setNotes,
    setChecklist,
    setComplaintText,
    handleStatusChange,
    handleDeliveryStatusChange,
    handleImageUpload,
    removeLineImage,
    handleSaveItemImages
}) => {
    return (
        <>
            {lines.length > 0 && <div className="section-title">Produkte</div>}
            <IonList className="details-list">
                {loading && lines.length === 0 ? (
                    <div className="center-container">
                        <IonSpinner name="crescent" color="primary" />
                        <p>Loading products...</p>
                    </div>
                ) : error ? (
                    <div className="error-card ion-margin">
                        <p>{error}</p>
                    </div>
                ) : (
                    lines.map((line) => (
                        <div key={line.id} className="item-card">
                            <div className="item-header">
                                <div className="item-info">
                                    <h3>{line.name}</h3>
                                    <p>Product ID: {line.id}</p>
                                    <p className="location-info">Pick From: <strong>{line.locationName}</strong></p>
                                </div>
                                <div className="quantity-tag">{line.qty} Units</div>
                            </div>
                            <div className="quality-check">
                                <div
                                    className={`status-btn ${line.status === 'ok' ? 'active ok' : ''}`}
                                    onClick={() => handleStatusChange(line.id, 'ok')}
                                >
                                    <IonIcon icon={checkmarkCircle} />
                                    <span>OK</span>
                                </div>
                                <div
                                    className={`status-btn ${line.status === 'damaged' ? 'active damaged' : ''}`}
                                    onClick={() => handleStatusChange(line.id, 'damaged')}
                                >
                                    <IonIcon icon={closeCircle} />
                                    <span>Damaged</span>
                                </div>
                            </div>

                            <div className="delivery-status-section">
                                <span className="item-sub-title">Lieferstatus</span>
                                <div className="delivery-status-toggle">
                                    <div
                                        className={`delivery-status-btn ${line.deliveryStatus === 'in_car' ? 'active' : ''}`}
                                        onClick={() => handleDeliveryStatusChange(line.id, 'in_car')}
                                    >
                                        <span>Im Auto</span>
                                    </div>
                                    <div
                                        className={`delivery-status-btn ${line.deliveryStatus === 'unloaded' ? 'active alert' : ''}`}
                                        onClick={() => handleDeliveryStatusChange(line.id, 'unloaded')}
                                    >
                                        <span>Abgeladen</span>
                                    </div>
                                </div>
                            </div>

                            <div className="item-images-section">
                                <span className="item-sub-title">Bilder (Product)</span>
                                <div className="image-grid compact">
                                    {line.images.map((img, i) => (
                                        <div key={i} className="image-preview tiny">
                                            <img src={`data:image/jpeg;base64,${img.data}`} alt="preview" />
                                            <div className="remove-image small" onClick={() => removeLineImage(line.id, i)}>
                                                <IonIcon icon={trashOutline} />
                                            </div>
                                        </div>
                                    ))}
                                    <div className="image-add tiny">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => handleImageUpload(line.id, e)}
                                            id={`image-input-${line.id}`}
                                            style={{ display: 'none' }}
                                        />
                                        <label htmlFor={`image-input-${line.id}`} className="add-btn tiny">
                                            <IonIcon icon={cameraOutline} />
                                            <span>Hinzufügen</span>
                                        </label>
                                    </div>
                                </div>
                                {line.images.length > 0 && (
                                    <IonButton
                                        size="small"
                                        fill="outline"
                                        className="btn-save-item-images"
                                        onClick={() => handleSaveItemImages(line.id)}
                                    >
                                        <IonIcon icon={checkmarkCircle} slot="start" />
                                        Speichern & Hochladen
                                    </IonButton>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </IonList>

            <div className="section-title">Dokumente</div>
            <div className="documents-card">
                <div className="document-item">
                    <IonIcon icon={documentTextOutline} className="pdf-icon" />
                    <span className="doc-name">Lieferschein.pdf</span>
                </div>
                <div className="document-item">
                    <IonIcon icon={documentTextOutline} className="pdf-icon" />
                    <span className="doc-name">Montageanleitung.pdf</span>
                </div>
            </div>

            <div className="section-title">Notes</div>
            <div className="notes-container">
                <IonTextarea
                    placeholder="Additional notes about the delivery..."
                    value={notes}
                    onIonChange={e => setNotes(e.detail.value!)}
                    rows={4}
                    className="custom-textarea"
                />
            </div>

            <div className="section-title">Abnahme-Checkliste</div>
            <div className="checklist-card">
                {[
                    "Alle von unserem Personal ausgeführten Arbeiten wurden ohne Beanstandungen ausgeführt und vorbehaltlos abgenommen",
                    "Durch unser Personal wurden keinerlei Schäden an vorhandenen Einrichtungsgegenständen und/oder Gebäudeteilen verursacht.",
                    "Alle zu oben genanntem Auftrag gelieferten Waren werden vollständig und vorbehaltlos.",
                    "Es bestehen ausschließlich die Lieferabweichungen/Beanstandungen, welche bereits im Lieferschein zu oben genanntem Auftrag erfasst worden"
                ].map((text, idx) => (
                    <div key={idx} className="checklist-item" onClick={() => setChecklist(checklist.map((c, i) => i === idx ? !c : c))}>
                        <div className={`custom-checkbox ${checklist[idx] ? 'checked' : ''}`}>
                            {checklist[idx] && <IonIcon icon={checkmarkCircleOutline} />}
                        </div>
                        <span className="checklist-text">{text}</span>
                    </div>
                ))}
                <div className="checklist-item" onClick={() => setChecklist(checklist.map((c, i) => i === 4 ? !c : c))}>
                    <div className={`custom-checkbox ${checklist[4] ? 'checked' : ''}`}>
                        {checklist[4] && <IonIcon icon={checkmarkCircleOutline} />}
                    </div>
                    <div className="checklist-text with-input">
                        <span>Es bestehen folgende Beanstandungen:</span>
                        <input
                            type="text"
                            className="inline-checklist-input"
                            value={complaintText}
                            onChange={(e) => {
                                e.stopPropagation();
                                setComplaintText(e.target.value);
                            }}
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            </div>
        </>
    );
};

export default ProductChecklist;
