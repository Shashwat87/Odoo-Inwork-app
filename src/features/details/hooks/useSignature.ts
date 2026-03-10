import { useRef, useCallback } from 'react';

export const useSignature = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawing = useRef(false);

    const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        isDrawing.current = true;
        draw(e);
    }, []);

    const endDrawing = useCallback(() => {
        isDrawing.current = false;
        const ctx = canvasRef.current?.getContext('2d');
        ctx?.beginPath();
    }, []);

    const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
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
    }, []);

    const clearSignature = useCallback(() => {
        if (!canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }, []);

    const getSignatureData = useCallback(() => {
        return canvasRef.current?.toDataURL();
    }, []);

    return {
        canvasRef,
        startDrawing,
        endDrawing,
        draw,
        clearSignature,
        getSignatureData
    };
};
