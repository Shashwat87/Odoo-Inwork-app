import {
    IonContent,
    IonHeader,
    IonPage,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonList,
    IonItem,
    IonLabel,
    IonSpinner,
    IonNote,
    IonRadioGroup,
    IonRadio,
    IonTextarea,
    IonButton,
    IonIcon,
    IonThumbnail,
    IonGrid,
    IonRow,
    IonCol,
    IonActionSheet
} from '@ionic/react';
import { cameraOutline, imageOutline, trashOutline, checkmarkCircle, closeCircle, brushOutline, documentTextOutline, navigateOutline, checkmarkCircleOutline, alertCircleOutline } from 'ionicons/icons';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { OdooService, OdooConfig } from '../services/odooService';
import './Details.css';

interface TimeEntry {
    start: string;
    end: string;
    duration: string;
    description: string;
    startKm: string;
    endKm: string;
}

interface AdditionalActivity {
    description: string;
    duration: string;
}

interface DeliveryLine {
    id: number;
    name: string;
    qty: number;
    status: 'ok' | 'damaged' | null;
    locationName: string;
    deliveryStatus: 'in_car' | 'unloaded';
    images: { name: string, data: string }[];
}

const Details: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const history = useHistory();
    const [lines, setLines] = useState<DeliveryLine[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deliveryName, setDeliveryName] = useState<string>('');
    const [scheduledDate, setScheduledDate] = useState<string>('');
    const [driver, setDriver] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [address, setAddress] = useState<string>('');
    const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
    const [additionalActivities, setAdditionalActivities] = useState<AdditionalActivity[]>([]);
    const [checklist, setChecklist] = useState<boolean[]>([false, false, false, false, false]);
    const [complaintText, setComplaintText] = useState<string>('');
    const [isTracking, setIsTracking] = useState(false);
    const [startTime, setStartTime] = useState<Date | null>(null);
    const [currentDescription, setCurrentDescription] = useState<string>('');
    const [currentStartKm, setCurrentStartKm] = useState<string>('');
    const [currentEndKm, setCurrentEndKm] = useState<string>('');

    const odoo = useMemo(() => new OdooService(), []);

    // Signature State
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawing = useRef(false);

    useEffect(() => {
        const config = OdooService.getConfig();
        if (!config) {
            window.location.href = '/login';
            return;
        }

        const fetchDetails = async () => {
            try {
                setLoading(true);
                const pickingId = parseInt(id);
                const picking = await odoo.fetchPickingById(pickingId);

                if (picking) {
                    setDeliveryName(picking.name);
                    setScheduledDate(picking.scheduled_date ? new Date(picking.scheduled_date).toLocaleString() : 'N/A');
                    setDriver(picking.user_id ? (Array.isArray(picking.user_id) ? picking.user_id[1] : picking.user_id.name) : 'No Driver');

                    if (picking.partner_id) {
                        const partnerId = Array.isArray(picking.partner_id) ? picking.partner_id[0] : picking.partner_id.id;
                        const partner = await odoo.getPartnerDetails(partnerId);
                        setAddress(partner.contact_address_complete || 'No Address');
                    }
                    const moveIds = picking.move_ids_without_package;
                    if (moveIds && moveIds.length > 0) {
                        const moves = await odoo.fetchMoveDetails(moveIds);
                        setLines(moves.map((m: any) => ({
                            id: m.id,
                            name: Array.isArray(m.product_id) ? m.product_id[1] : (m.product_id?.name || 'Unknown Product'),
                            qty: m.quantity_done || 0,
                            status: 'ok',
                            locationName: Array.isArray(m.location_id) ? m.location_id[1] : (m.location_id?.name || 'Unknown Location'),
                            deliveryStatus: 'in_car',
                            images: []
                        })));
                    }
                }
            } catch (e: any) {
                setError(e.message || 'Failed to fetch details');
                if (e.message?.includes('configuration not found')) {
                    window.location.href = '/login';
                }
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [id, history, odoo]);

    // Drawing logic
    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        isDrawing.current = true;
        draw(e);
    };

    const endDrawing = () => {
        isDrawing.current = false;
        const ctx = canvasRef.current?.getContext('2d');
        ctx?.beginPath();
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing.current || !canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        const rect = canvasRef.current.getBoundingClientRect();
        let x, y;

        if ('touches' in e) {
            x = e.touches[0].clientX - rect.left;
            y = e.touches[0].clientY - rect.top;
        } else {
            x = e.clientX - rect.left;
            y = e.clientY - rect.top;
        }

        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#333';

        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const clearSignature = () => {
        if (!canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    };

    const handleImageUpload = (lineId: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result as string;
                const base64Data = base64.split(',')[1];
                setLines(prev => prev.map(l =>
                    l.id === lineId ? { ...l, images: [...l.images, { name: file.name, data: base64Data }] } : l
                ));
            };
            reader.readAsDataURL(file);
        }
    };

    const removeLineImage = (lineId: number, imageIndex: number) => {
        setLines(prev => prev.map(l =>
            l.id === lineId ? { ...l, images: l.images.filter((_, i) => i !== imageIndex) } : l
        ));
    };

    const handleStatusChange = (lineId: number, status: 'ok' | 'damaged') => {
        setLines(prev => prev.map(l => l.id === lineId ? { ...l, status } : l));
    };

    const handleDeliveryStatusChange = (lineId: number, deliveryStatus: 'in_car' | 'unloaded') => {
        setLines(prev => prev.map(l => l.id === lineId ? { ...l, deliveryStatus } : l));
    };

    const handleSaveItemImages = async (lineId: number) => {
        const line = lines.find(l => l.id === lineId);
        if (!line || line.images.length === 0) return;

        try {
            setLoading(true);
            for (const img of line.images) {
                await odoo.uploadAttachment('stock.picking', parseInt(id), `${line.name}_${img.name}`, img.data);
            }
            alert(`Bilder für ${line.name} wurden erfolgreich in Odoo gespeichert!`);
            // Optionally clear images after upload
            // setLines(prev => prev.map(l => l.id === lineId ? { ...l, images: [] } : l));
        } catch (e: any) {
            setError(e.message || 'Failed to upload images');
        } finally {
            setLoading(false);
        }
    };

    const handleNavigate = () => {
        if (address && address !== 'No Address') {
            window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
        } else {
            alert('Keine Adresse für Navigation verfügbar.');
        }
    };

    const handleConfirmPicking = async () => {
        try {
            setLoading(true);
            setError(null);

            // 1. Validate the picking in Odoo
            const result = await odoo.validatePicking(parseInt(id));
            console.log('Validation result:', result);

            alert('Kommissionierung erfolgreich abgeschlossen!');
            // Optionally navigate back to home
            // history.push('/home');
        } catch (e: any) {
            setError(`Fehler bei der Validierung: ${e.message}`);
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleProcessDelivery = async () => {
        try {
            setLoading(true);
            alert('Delivery signed successfully!');
        } catch (e: any) {
            setError(e.message || 'Failed to process delivery');
        } finally {
            setLoading(false);
        }
    };

    const handleStartTimeTracking = () => {
        setStartTime(new Date());
        setIsTracking(true);
    };

    const handleEndTimeTracking = () => {
        if (!startTime) return;
        const endTime = new Date();
        const durationMs = endTime.getTime() - startTime.getTime();
        const minutes = Math.floor(durationMs / 60000);
        const seconds = Math.floor((durationMs % 60000) / 1000);
        const duration = `${minutes}m ${seconds}s`;

        const newEntry: TimeEntry = {
            start: startTime.toLocaleTimeString(),
            end: endTime.toLocaleTimeString(),
            duration,
            description: currentDescription,
            startKm: currentStartKm,
            endKm: currentEndKm
        };

        setTimeEntries(prev => [...prev, newEntry]);
        setIsTracking(false);
        setStartTime(null);
        setCurrentDescription('');
        setCurrentStartKm('');
        setCurrentEndKm('');
    };

    const handleUpdateTimeEntry = (index: number, field: keyof TimeEntry, value: string) => {
        setTimeEntries(prev => prev.map((entry, i) => {
            if (i === index) {
                const updatedEntry = { ...entry, [field]: value };
                // Try to recalculate duration if it's a valid time format
                try {
                    const parseTime = (timeStr: string) => {
                        const [h, m, s] = timeStr.split(':').map(Number);
                        const d = new Date();
                        d.setHours(h, m, s || 0);
                        return d;
                    };
                    const start = parseTime(updatedEntry.start);
                    const end = parseTime(updatedEntry.end);
                    const diffMs = end.getTime() - start.getTime();
                    if (diffMs >= 0) {
                        const mins = Math.floor(diffMs / 60000);
                        const secs = Math.floor((diffMs % 60000) / 1000);
                        updatedEntry.duration = `${mins}m ${secs}s`;
                    }
                } catch (e) {
                    // Ignore if format is invalid while typing
                }
                return updatedEntry;
            }
            return entry;
        }));
    };

    const handleDeleteTimeEntry = (index: number) => {
        setTimeEntries(prev => prev.filter((_, i) => i !== index));
    };

    const handleAddAdditionalActivity = () => {
        setAdditionalActivities(prev => [...prev, { description: '', duration: '' }]);
    };

    const handleUpdateAdditionalActivity = (index: number, field: keyof AdditionalActivity, value: string) => {
        setAdditionalActivities(prev => prev.map((act, i) => i === index ? { ...act, [field]: value } : act));
    };

    const handleDeleteAdditionalActivity = (index: number) => {
        setAdditionalActivities(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <IonPage>
            <IonHeader className="ion-no-border">
                <IonToolbar className="delivery-toolbar">
                    <IonButtons slot="start">
                        <IonBackButton defaultHref="/home" />
                    </IonButtons>
                    <IonTitle>{deliveryName || 'Delivery Details'}</IonTitle>
                </IonToolbar>
            </IonHeader>

            <IonContent className="delivery-content">
                {!loading && !error && (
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
                )}

                <div className="list-container">
                    {!loading && !error && (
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
                        </>
                    )}

                    {!loading && !error && (
                        <>
                            <div className="section-title">Auszuführende Tätigkeiten</div>
                            <div className="instructions-box">
                                Gestellung eines Außenaufzuges incl.<br />
                                Bedienpersonal<br />
                                Montage von Ware gem. Lieferschein zu<br />
                                o.g. Auftrag !!Ware vor Ort!!
                            </div>
                        </>
                    )}

                    {!loading && !error && (
                        <>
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
                    )}

                    {!loading && !error && lines.length > 0 && <div className="section-title">Produkte</div>}
                    <IonList className="details-list">

                        {loading ? (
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

                    {!loading && !error && (
                        <>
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
                                <div className="checklist-item" onClick={() => setChecklist(prev => prev.map((c, i) => i === 0 ? !c : c))}>
                                    <div className={`custom-checkbox ${checklist[0] ? 'checked' : ''}`}>
                                        {checklist[0] && <IonIcon icon={checkmarkCircleOutline} />}
                                    </div>
                                    <span className="checklist-text">Alle von unserem Personal ausgeführten Arbeiten wurden ohne Beanstandungen ausgeführt und vorbehaltlos abgenommen</span>
                                </div>
                                <div className="checklist-item" onClick={() => setChecklist(prev => prev.map((c, i) => i === 1 ? !c : c))}>
                                    <div className={`custom-checkbox ${checklist[1] ? 'checked' : ''}`}>
                                        {checklist[1] && <IonIcon icon={checkmarkCircleOutline} />}
                                    </div>
                                    <span className="checklist-text">Durch unser Personal wurden keinerlei Schäden an vorhandenen Einrichtungsgegenständen und/oder Gebäudeteilen verursacht.</span>
                                </div>
                                <div className="checklist-item" onClick={() => setChecklist(prev => prev.map((c, i) => i === 2 ? !c : c))}>
                                    <div className={`custom-checkbox ${checklist[2] ? 'checked' : ''}`}>
                                        {checklist[2] && <IonIcon icon={checkmarkCircleOutline} />}
                                    </div>
                                    <span className="checklist-text">Alle zu oben genanntem Auftrag gelieferten Waren werden vollständig und vorbehaltlos.</span>
                                </div>
                                <div className="checklist-item" onClick={() => setChecklist(prev => prev.map((c, i) => i === 3 ? !c : c))}>
                                    <div className={`custom-checkbox ${checklist[3] ? 'checked' : ''}`}>
                                        {checklist[3] && <IonIcon icon={checkmarkCircleOutline} />}
                                    </div>
                                    <span className="checklist-text">Es bestehen ausschließlich die Lieferabweichungen/Beanstandungen, welche bereits im Lieferschein zu oben genanntem Auftrag erfasst worden</span>
                                </div>
                                <div className="checklist-item" onClick={() => setChecklist(prev => prev.map((c, i) => i === 4 ? !c : c))}>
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

                            <div className="section-title">Customer Signature</div>
                            <div className="signature-container">
                                <div className="canvas-wrapper">
                                    <canvas
                                        ref={canvasRef}
                                        width={400}
                                        height={200}
                                        onMouseDown={startDrawing}
                                        onMouseUp={endDrawing}
                                        onMouseOut={endDrawing}
                                        onMouseMove={draw}
                                        onTouchStart={startDrawing}
                                        onTouchEnd={endDrawing}
                                        onTouchMove={draw}
                                    />
                                    <div className="clear-sig" onClick={clearSignature}>
                                        <IonIcon icon={trashOutline} />
                                    </div>
                                </div>
                                <p className="sig-hint">Sign above with finger or mouse</p>
                            </div>

                            <IonButton
                                expand="block"
                                className="btn-download-pdf"
                                onClick={handleProcessDelivery}
                                disabled={loading}
                            >
                                <IonIcon icon={documentTextOutline} slot="start" />
                                Download Signed PDF
                            </IonButton>

                            <IonButton
                                expand="block"
                                className="btn-confirm-picking"
                                onClick={handleConfirmPicking}
                                disabled={loading}
                            >
                                {loading ? <IonSpinner name="dots" /> : <IonIcon icon={checkmarkCircleOutline} slot="start" />}
                                Kommissionierung abschließen
                            </IonButton>
                        </>
                    )}
                </div>
            </IonContent>
        </IonPage>
    );
};

export default Details;
