import { useState, useCallback, useMemo } from 'react';
import { OdooService } from '../../../services/odooService';
import { PickingDetails, DeliveryLine } from '../types';

export const useDeliveryDetails = (id: string) => {
    const [details, setDetails] = useState<PickingDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const odoo = useMemo(() => new OdooService(), []);

    const fetchDetails = useCallback(async () => {
        try {
            setLoading(true);
            const pickingId = parseInt(id);
            const picking = await odoo.fetchPickingById(pickingId);

            if (picking) {
                let address = 'No Address';
                if (picking.partner_id) {
                    const partnerId = Array.isArray(picking.partner_id) ? picking.partner_id[0] : picking.partner_id.id;
                    const partner = await odoo.getPartnerDetails(partnerId);
                    address = partner.contact_address_complete || 'No Address';
                }

                let lines: DeliveryLine[] = [];
                const moveIds = picking.move_ids_without_package;
                if (moveIds && moveIds.length > 0) {
                    const moves = await odoo.fetchMoveDetails(moveIds);
                    lines = moves.map((m: any) => ({
                        id: m.id,
                        name: Array.isArray(m.product_id) ? m.product_id[1] : (m.product_id?.name || 'Unknown Product'),
                        qty: m.quantity_done || 0,
                        status: 'ok',
                        locationName: Array.isArray(m.location_id) ? m.location_id[1] : (m.location_id?.name || 'Unknown Location'),
                        deliveryStatus: 'in_car',
                        images: []
                    }));
                }

                setDetails({
                    id: pickingId,
                    name: picking.name,
                    scheduledDate: picking.scheduled_date ? new Date(picking.scheduled_date).toLocaleString() : 'N/A',
                    driver: picking.user_id ? (Array.isArray(picking.user_id) ? picking.user_id[1] : picking.user_id.name) : 'No Driver',
                    address,
                    lines
                });
            }
        } catch (e: any) {
            setError(e.message || 'Failed to fetch details');
        } finally {
            setLoading(false);
        }
    }, [id, odoo]);

    const handleNavigate = useCallback(() => {
        if (details?.address && details.address !== 'No Address') {
            window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(details.address)}`, '_blank');
        } else {
            alert('Keine Adresse für Navigation verfügbar.');
        }
    }, [details?.address]);

    const handleConfirmPicking = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const result = await odoo.validatePicking(parseInt(id));
            console.log('Validation result:', result);
            alert('Kommissionierung erfolgreich abgeschlossen!');
            return result;
        } catch (e: any) {
            setError(`Fehler bei der Validierung: ${e.message}`);
            console.error(e);
            throw e;
        } finally {
            setLoading(false);
        }
    }, [id, odoo]);

    return {
        details,
        loading,
        error,
        fetchDetails,
        handleNavigate,
        handleConfirmPicking,
        setDetails
    };
};
