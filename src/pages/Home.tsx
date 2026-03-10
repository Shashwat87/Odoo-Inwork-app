import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonButton,
  IonText,
  IonBadge,
  IonIcon,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonFab,
  IonFabButton,
  IonModal,
  IonList,
  IonItem,
  IonInput,
  IonButtons,
  IonSpinner,
  IonToast,
  IonRefresher,
  IonRefresherContent
} from '@ionic/react';
import {
  locationOutline,
  cubeOutline,
  timeOutline,
  callOutline,
  navigateOutline,
  checkmarkCircleOutline,
  add,
  chevronDownOutline,
  chevronUpOutline,
  alertCircleOutline,
  refreshOutline,
  personOutline,
  logOutOutline
} from 'ionicons/icons';
import React, { useState, useEffect, useMemo } from 'react';
import { useHistory } from 'react-router-dom';
import { OdooService, OdooConfig } from '../services/odooService';
import './Home.css';

interface Delivery {
  id: string;
  companyName: string;
  status: 'Pending' | 'In Transit' | 'Delivered' | 'Failed';
  priority?: 'Urgent' | 'High Priority' | 'Normal';
  address: string;
  reference: string;
  items: number;
  weight: string;
  timeRange: string;
  notes?: string;
  phone: string;
  scheduledDate: string;
  driver: string;
  lines?: { id: number, name: string, qty: number }[];
}

export default function Home() {
  const history = useHistory();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'In Transit' | 'Delivered' | 'Failed'>('All');
  const [showModal, setShowModal] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const odoo = useMemo(() => new OdooService(), []);

  const [newDelivery, setNewDelivery] = useState<Partial<Delivery>>({
    status: 'Pending',
    items: 1
  });

  const handleLogout = async () => {
    try {
      await odoo.graphqlLogout();
    } catch (e) {
      console.warn("Logout error", e);
    }
    // config is already cleared by graphqlLogout
    window.location.href = '/login';
  };

  const loadDeliveries = async () => {
    try {
      setLoading(true);
      setError(null);
      setDeliveries([]); // Clear old data to prevent ghosting during user switch

      // Token is automatically included in headers for GraphQL requests

      const pickings = await odoo.fetchPickings();

      const mappedDeliveries: Delivery[] = pickings.map((p: any) => {
        let status: any = 'Pending';
        if (p.state === 'done') status = 'Delivered';
        else if (p.state === 'assigned') status = 'Pending';
        else if (p.state === 'waiting' || p.state === 'confirmed') status = 'Pending';
        else if (p.state === 'cancel') status = 'Failed';
        else status = 'In Transit';

        return {
          id: p.id.toString(),
          companyName: Array.isArray(p.partner_id) ? p.partner_id[1] : 'No Company',
          status: status,
          priority: p.priority === '1' ? 'Urgent' : p.priority === '2' ? 'High Priority' : 'Normal',
          address: 'Fetching address...',
          reference: p.name,
          items: p.move_ids_without_package?.length || 0,
          weight: p.weight ? `${p.weight} kg` : 'N/A',
          timeRange: p.scheduled_date ? new Date(p.scheduled_date).toLocaleString() : 'N/A',
          notes: p.origin ? `Origin: ${p.origin}` : '',
          phone: 'N/A',
          scheduledDate: p.scheduled_date || '',
          driver: p.user_id ? (Array.isArray(p.user_id) ? p.user_id[1] : p.user_id.name) : 'No Driver',
          lines: []
        };
      });

      setDeliveries(mappedDeliveries);

      // Async fetch details
      console.log(pickings);
      pickings.forEach(async (p: any, index: number) => {
        try {
          if (Array.isArray(p.partner_id)) {
            const partner = await odoo.getPartnerDetails(p.partner_id[0]);
            setDeliveries(prev => {
              const updated = [...prev];
              if (updated[index]) {
                const updatedItem = { ...updated[index] };
                updatedItem.address = partner.contact_address_complete || 'No Address';
                updatedItem.phone = partner.phone || 'No Phone';
                updated[index] = updatedItem;
              }
              return updated;
            });
          }

          if (p.move_ids_without_package && p.move_ids_without_package.length > 0) {
            const moves = await odoo.fetchMoveDetails(p.move_ids_without_package);
            setDeliveries(prev => {
              const updated = [...prev];
              if (updated[index]) {
                const updatedItem = { ...updated[index] };
                updatedItem.lines = moves.map((m: any) => ({
                  id: m.id,
                  name: Array.isArray(m.product_id) ? m.product_id[1] : (m.product_id?.name || 'Unknown Product'),
                  qty: m.quantity_done || 0
                }));
                updated[index] = updatedItem;
              }
              return updated;
            });
          }
        } catch (e) {
          console.error('Error fetching details', e);
        }
      });

    } catch (e: any) {
      setError(e.message || 'Failed to connect to Odoo');
      console.error(e);
      if (e.message?.includes('configuration not found')) {
        window.location.href = '/login';
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const config = OdooService.getConfig();
    if (!config) {
      window.location.href = '/login';
    } else {
      loadDeliveries();
    }
  }, []);

  const handleRefresh = (event: CustomEvent) => {
    loadDeliveries().then(() => event.detail.complete());
  };

  const filteredDeliveries = filter === 'All'
    ? deliveries
    : deliveries.filter(d => d.status === filter);

  const getStatusCount = (status: string) => {
    if (status === 'All') return deliveries.length;
    return deliveries.filter(d => d.status === status).length;
  };

  const handleUpdateLineQty = (pickingId: string, lineId: number, newQty: number) => {
    setDeliveries(prev => {
      const pickingIndex = prev.findIndex(d => d.id === pickingId);
      if (pickingIndex === -1) return prev;

      const updated = [...prev];
      const picking = { ...updated[pickingIndex] };
      if (picking.lines) {
        const lineIndex = picking.lines.findIndex(l => l.id === lineId);
        if (lineIndex !== -1) {
          const lines = [...picking.lines];
          lines[lineIndex] = { ...lines[lineIndex], qty: newQty };
          picking.lines = lines;
          updated[pickingIndex] = picking;
        }
      }
      return updated;
    });
  };

  const handleValidateDelivery = async (delivery: Delivery) => {
    try {
      setLoading(true);
      setError(null);

      // 1. Update quantities in Odoo first (if any lines)
      if (delivery.lines && delivery.lines.length > 0) {
        const updates = delivery.lines.map(l => ({ id: l.id, qty: l.qty }));
        await odoo.updateMoveQuantities(updates);
      }

      // 2. Call Odoo to validate the picking
      const result = await odoo.validatePicking(parseInt(delivery.id));
      console.log('Validation result:', result);

      await loadDeliveries();
      setError('Delivery validated successfully!');
    } catch (e: any) {
      setError(`Failed: ${e.message}`);
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDelivery = () => {
    const deliveryToAdd: Delivery = {
      ...newDelivery as Delivery,
      id: Date.now().toString(),
      reference: `LOCAL-${Math.floor(100 + Math.random() * 900)}`,
      lines: []
    };
    setDeliveries([deliveryToAdd, ...deliveries]);
    setShowModal(false);
    setNewDelivery({ status: 'Pending', items: 1 });
  };

  const groupDeliveriesByDate = (deliveriesList: Delivery[]) => {
    const groups: { [key: string]: Delivery[] } = {};
    deliveriesList.forEach(d => {
      const dateKey = d.scheduledDate ? d.scheduledDate.split(' ')[0] : 'No Date';
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(d);
    });
    return groups;
  };

  const groupedDeliveries = groupDeliveriesByDate(filteredDeliveries);
  const sortedDates = Object.keys(groupedDeliveries).sort((a, b) => {
    if (a === 'No Date') return 1;
    if (b === 'No Date') return -1;
    return new Date(b).getTime() - new Date(a).getTime();
  });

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

  const formatLineSummary = (lines?: { id: number, name: string, qty: number }[]) => {
    if (!lines || lines.length === 0) return null;
    return lines.map(l => `${l.qty}x ${l.name}`).join(', ');
  };

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar className="delivery-toolbar">
          <IonButtons slot="start">
            <IonButton onClick={handleLogout} color="medium">
              <IonIcon icon={logOutOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle size="small" className="odoo-status">
            {loading ? <IonSpinner name="dots" /> : 'Odoo Live'}
          </IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => loadDeliveries()}>
              <IonIcon icon={refreshOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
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
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="delivery-content">
        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {loading && deliveries.length === 0 && (
          <div className="center-container">
            <IonSpinner name="crescent" color="primary" />
            <p>Syncing with Odoo...</p>
          </div>
        )}

        {error && (
          <div className="error-card ion-margin">
            <IonIcon icon={alertCircleOutline} color="danger" />
            <IonText color="danger">
              <p>{error}</p>
            </IonText>
            <IonButton fill="clear" onClick={() => loadDeliveries()}>Retry</IonButton>
          </div>
        )}

        <div className="list-container">
          {filteredDeliveries.length === 0 && !loading && (
            <div className="center-container">
              <p>No deliveries found for this status.</p>
            </div>
          )}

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
                <div
                  key={delivery.id}
                  className="delivery-card clickable"
                  onClick={() => history.push(`/details/${delivery.id}`)}
                >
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
              ))}
            </div>
          ))}
        </div>

        <IonFab vertical="bottom" horizontal="end" slot="fixed">
          <IonFabButton onClick={() => setShowModal(true)} className="add-button">
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonModal isOpen={showModal} onDidDismiss={() => setShowModal(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>New Delivery</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setShowModal(false)}>Cancel</IonButton>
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
            <IonButton expand="block" className="ion-margin-top" onClick={handleAddDelivery}>
              Create Local Delivery
            </IonButton>
          </IonContent>
        </IonModal>

        <IonToast
          isOpen={!!error}
          message={error || ''}
          duration={3000}
          color="danger"
          onDidDismiss={() => setError(null)}
        />
      </IonContent>
    </IonPage>
  );
}
