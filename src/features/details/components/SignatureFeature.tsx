import React from 'react';
import { IonIcon } from '@ionic/react';
import { trashOutline } from 'ionicons/icons';

interface SignatureFeatureProps {
    canvasRef: React.RefObject<HTMLCanvasElement>;
    startDrawing: (e: React.MouseEvent | React.TouchEvent) => void;
    endDrawing: () => void;
    draw: (e: React.MouseEvent | React.TouchEvent) => void;
    clearSignature: () => void;
}

const SignatureFeature: React.FC<SignatureFeatureProps> = ({
    canvasRef,
    startDrawing,
    endDrawing,
    draw,
    clearSignature
}) => {
    return (
        <>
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
        </>
    );
};

export default SignatureFeature;
