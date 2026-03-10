import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonButton,
  IonIcon,
  IonFab,
  IonFabButton,
  IonButtons,
  IonSpinner,
  IonToast,
  IonRefresher,
  IonRefresherContent
} from '@ionic/react';
import {
  add,
  refreshOutline,
  logOutOutline
} from 'ionicons/icons';
import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import '../css/Home.css';

// Hooks
import { useDeliveries } from '../features/home/hooks/useDeliveries';

// Components
import DeliveryFilter from '../features/home/components/DeliveryFilter';
import DeliveryList from '../features/home/components/DeliveryList';
import AddDeliveryModal from '../features/home/components/AddDeliveryModal';
import { Delivery } from '../features/home/types';
import { appPageRoute } from '../constants/appPageRoute';

export default function Home() {
  const history = useHistory();
  const [showModal, setShowModal] = useState(false);

  const {
    deliveries,
    filteredDeliveries,
    loading,
    error,
    filter,
    expandedId,
    setFilter,
    setExpandedId,
    setError,
    setDeliveries,
    loadDeliveries,
    handleLogout,
    handleUpdateLineQty,
    handleValidateDelivery,
    getStatusCount
  } = useDeliveries();

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const handleRefresh = (event: CustomEvent) => {
    loadDeliveries().then(() => event.detail.complete());
  };

  const handleAddDelivery = (newDelivery: Partial<Delivery>) => {
    const deliveryToAdd: Delivery = {
      ...newDelivery as Delivery,
      id: Date.now().toString(),
      reference: `LOCAL-${Math.floor(100 + Math.random() * 900)}`,
      lines: []
    };
    setDeliveries([deliveryToAdd, ...deliveries]);
    setShowModal(false);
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

          <DeliveryFilter
            filter={filter}
            setFilter={setFilter}
            getStatusCount={getStatusCount}
          />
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

        <DeliveryList
          deliveries={filteredDeliveries}
          expandedId={expandedId}
          loading={loading}
          setExpandedId={setExpandedId}
          handleUpdateLineQty={handleUpdateLineQty}
          handleValidateDelivery={handleValidateDelivery}
          onCardClick={(id) => history.push(appPageRoute.details(id))}
        />

        <IonFab vertical="bottom" horizontal="end" slot="fixed">
          <IonFabButton onClick={() => setShowModal(true)} className="add-button">
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <AddDeliveryModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onAdd={handleAddDelivery}
        />

        <IonToast
          isOpen={!!error}
          message={error || ''}
          duration={3000}
          color={error?.includes('successfully') ? 'success' : 'danger'}
          onDidDismiss={() => setError(null)}
        />
      </IonContent>
    </IonPage>
  );
}
