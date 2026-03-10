import { useState, useCallback } from 'react';
import { TimeEntry, AdditionalActivity } from '../types';

export const useTimeTracking = () => {
    const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
    const [isTracking, setIsTracking] = useState(false);
    const [startTime, setStartTime] = useState<Date | null>(null);
    const [currentDescription, setCurrentDescription] = useState<string>('');
    const [currentStartKm, setCurrentStartKm] = useState<string>('');
    const [currentEndKm, setCurrentEndKm] = useState<string>('');
    const [additionalActivities, setAdditionalActivities] = useState<AdditionalActivity[]>([]);

    const handleStartTimeTracking = useCallback(() => {
        setStartTime(new Date());
        setIsTracking(true);
    }, []);

    const handleEndTimeTracking = useCallback(() => {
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
    }, [startTime, currentDescription, currentStartKm, currentEndKm]);

    const handleUpdateTimeEntry = useCallback((index: number, field: keyof TimeEntry, value: string) => {
        setTimeEntries(prev => prev.map((entry, i) => {
            if (i === index) {
                const updatedEntry = { ...entry, [field]: value };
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
                    // Ignore invalid format
                }
                return updatedEntry;
            }
            return entry;
        }));
    }, []);

    const handleDeleteTimeEntry = useCallback((index: number) => {
        setTimeEntries(prev => prev.filter((_, i) => i !== index));
    }, []);

    const handleAddAdditionalActivity = useCallback(() => {
        setAdditionalActivities(prev => [...prev, { description: '', duration: '' }]);
    }, []);

    const handleUpdateAdditionalActivity = useCallback((index: number, field: keyof AdditionalActivity, value: string) => {
        setAdditionalActivities(prev => prev.map((act, i) => i === index ? { ...act, [field]: value } : act));
    }, []);

    const handleDeleteAdditionalActivity = useCallback((index: number) => {
        setAdditionalActivities(prev => prev.filter((_, i) => i !== index));
    }, []);

    return {
        timeEntries,
        isTracking,
        currentDescription,
        currentStartKm,
        currentEndKm,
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
    };
};
