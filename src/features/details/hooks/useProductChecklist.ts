import { useState, useCallback, useMemo } from 'react';
import { DeliveryLine } from '../types';
import { OdooService } from '../../../services/odooService';

export const useProductChecklist = (initialLines: DeliveryLine[], pickingId: number) => {
    const [lines, setLines] = useState<DeliveryLine[]>(initialLines);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const odoo = useMemo(() => new OdooService(), []);

    const handleImageUpload = useCallback((lineId: number, e: React.ChangeEvent<HTMLInputElement>) => {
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
    }, []);

    const removeLineImage = useCallback((lineId: number, imageIndex: number) => {
        setLines(prev => prev.map(l =>
            l.id === lineId ? { ...l, images: l.images.filter((_, i) => i !== imageIndex) } : l
        ));
    }, []);

    const handleStatusChange = useCallback((lineId: number, status: 'ok' | 'damaged') => {
        setLines(prev => prev.map(l => l.id === lineId ? { ...l, status } : l));
    }, []);

    const handleDeliveryStatusChange = useCallback((lineId: number, deliveryStatus: 'in_car' | 'unloaded') => {
        setLines(prev => prev.map(l => l.id === lineId ? { ...l, deliveryStatus } : l));
    }, []);

    const handleSaveItemImages = useCallback(async (lineId: number) => {
        const line = lines.find(l => l.id === lineId);
        if (!line || line.images.length === 0) return;

        try {
            setLoading(true);
            for (const img of line.images) {
                await odoo.uploadAttachment('stock.picking', pickingId, `${line.name}_${img.name}`, img.data);
            }
            alert(`Bilder für ${line.name} wurden erfolgreich in Odoo gespeichert!`);
        } catch (e: any) {
            setError(e.message || 'Failed to upload images');
        } finally {
            setLoading(false);
        }
    }, [lines, pickingId, odoo]);

    return {
        lines,
        setLines,
        loading,
        error,
        handleImageUpload,
        removeLineImage,
        handleStatusChange,
        handleDeliveryStatusChange,
        handleSaveItemImages
    };
};
