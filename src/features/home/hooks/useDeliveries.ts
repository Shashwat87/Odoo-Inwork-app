import { useState, useCallback, useMemo } from 'react';
import { useHistory } from 'react-router-dom';
import { OdooService } from '../../../services/odooService';
import { Delivery, DeliveryStatus } from '../types';

export const useDeliveries = () => {
    const history = useHistory();
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<DeliveryStatus>('All');
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const odoo = useMemo(() => new OdooService(), []);

    const loadDeliveries = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const pickings = await odoo.fetchPickings();

            // Enrich pickings in parallel for atomic state updates
            const enrichedDeliveries: Delivery[] = await Promise.all(pickings.map(async (p: any) => {
                let status: Delivery['status'] = 'Pending';
                if (p.state === 'done') status = 'Delivered';
                else if (p.state === 'assigned') status = 'Pending';
                else if (p.state === 'waiting' || p.state === 'confirmed') status = 'Pending';
                else if (p.state === 'cancel') status = 'Failed';
                else status = 'In Transit';

                const delivery: Delivery = {
                    id: p.id.toString(),
                    companyName: Array.isArray(p.partner_id) ? p.partner_id[1] : 'No Company',
                    status,
                    priority: p.priority === '1' ? 'Urgent' : p.priority === '2' ? 'High Priority' : 'Normal',
                    address: 'No Address',
                    reference: p.name,
                    items: p.move_ids_without_package?.length || 0,
                    weight: p.weight ? `${p.weight} kg` : 'N/A',
                    timeRange: p.scheduled_date ? new Date(p.scheduled_date).toLocaleString() : 'N/A',
                    notes: p.origin ? `Origin: ${p.origin}` : '',
                    phone: 'No Phone',
                    scheduledDate: p.scheduled_date || '',
                    driver: p.user_id ? (Array.isArray(p.user_id) ? p.user_id[1] : p.user_id.name) : 'No Driver',
                    lines: []
                };

                try {
                    // Parallel enrichment: Partner info and Move details
                    const [partner, moves] = await Promise.all([
                        Array.isArray(p.partner_id) ? odoo.getPartnerDetails(p.partner_id[0]) : Promise.resolve(null),
                        (p.move_ids_without_package?.length > 0) ? odoo.fetchMoveDetails(p.move_ids_without_package) : Promise.resolve([])
                    ]);

                    if (partner) {
                        delivery.address = partner.contact_address_complete || 'No Address';
                        delivery.phone = partner.phone || 'No Phone';
                    }

                    if (moves) {
                        delivery.lines = moves.map((m: any) => ({
                            id: m.id,
                            name: Array.isArray(m.product_id) ? m.product_id[1] : (m.product_id?.name || 'Unknown Product'),
                            qty: m.quantity_done || 0
                        }));
                    }
                } catch (e) {
                    console.error(`Error enriching delivery ${p.id}:`, e);
                }

                return delivery;
            }));

            setDeliveries(enrichedDeliveries);

        } catch (e: any) {
            setError(e.message || 'Failed to connect to Odoo');
        } finally {
            setLoading(false);
        }
    }, [odoo]);

    const handleLogout = useCallback(async () => {
        try {
            await odoo.graphqlLogout();
            history.push('/login');
        } catch (e) {
            console.warn("Logout error", e);
            history.push('/login');
        }
    }, [odoo, history]);

    const handleUpdateLineQty = useCallback((pickingId: string, lineId: number, newQty: number) => {
        setDeliveries(prev => prev.map(d => {
            if (d.id === pickingId && d.lines) {
                return {
                    ...d,
                    lines: d.lines.map(l => l.id === lineId ? { ...l, qty: newQty } : l)
                };
            }
            return d;
        }));
    }, []);

    const handleValidateDelivery = useCallback(async (delivery: Delivery) => {
        try {
            setLoading(true);
            setError(null);
            if (delivery.lines?.length) {
                const updates = delivery.lines.map(l => ({ id: l.id, qty: l.qty }));
                await odoo.updateMoveQuantities(updates);
            }
            await odoo.validatePicking(parseInt(delivery.id));
            await loadDeliveries();
            setError('Delivery validated successfully!');
        } catch (e: any) {
            setError(`Failed: ${e.message}`);
        } finally {
            setLoading(false);
        }
    }, [odoo, loadDeliveries]);

    const filteredDeliveries = useMemo(() =>
        filter === 'All' ? deliveries : deliveries.filter(d => d.status === filter),
        [deliveries, filter]);

    const getStatusCount = useCallback((status: string) => {
        if (status === 'All') return deliveries.length;
        return deliveries.filter(d => d.status === status).length;
    }, [deliveries]);

    return {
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
    };
};
