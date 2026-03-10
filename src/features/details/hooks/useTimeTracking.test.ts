import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useTimeTracking } from './useTimeTracking';

describe('useTimeTracking', () => {
    it('should start and end time tracking', () => {
        const { result } = renderHook(() => useTimeTracking());

        expect(result.current.isTracking).toBe(false);

        act(() => {
            result.current.handleStartTimeTracking();
        });

        expect(result.current.isTracking).toBe(true);

        act(() => {
            result.current.setCurrentDescription('Test Task');
        });

        act(() => {
            result.current.handleEndTimeTracking();
        });

        expect(result.current.isTracking).toBe(false);
        expect(result.current.timeEntries.length).toBe(1);
        expect(result.current.timeEntries[0].description).toBe('Test Task');
    });

    it('should add and delete additional activities', () => {
        const { result } = renderHook(() => useTimeTracking());

        act(() => {
            result.current.handleAddAdditionalActivity();
        });

        expect(result.current.additionalActivities.length).toBe(1);

        act(() => {
            result.current.handleUpdateAdditionalActivity(0, 'description', 'Added Activity');
        });

        expect(result.current.additionalActivities[0].description).toBe('Added Activity');

        act(() => {
            result.current.handleDeleteAdditionalActivity(0);
        });

        expect(result.current.additionalActivities.length).toBe(0);
    });
});
