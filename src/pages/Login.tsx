import {
    IonContent,
    IonHeader,
    IonPage,
    IonTitle,
    IonToolbar,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonSpinner,
    IonToast,
    IonIcon,
    IonText
} from '@ionic/react';
import {
    linkOutline,
    businessOutline,
    personOutline,
    keyOutline,
    logInOutline
} from 'ionicons/icons';
import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { OdooService, OdooConfig } from '../services/odooService';
import { appPageRoute } from '../constants/appPageRoute';
import '../css/Login.css';

const Login: React.FC = () => {
    const history = useHistory();
    const [config, setConfig] = useState<OdooConfig>({
        url: '',
        db: '',
        username: '',
        apiKey: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleInputChange = (key: keyof OdooConfig, value: string) => {
        setConfig(prev => ({ ...prev, [key]: value }));
    };

    const handleLogin = async () => {
        if (!config.url || !config.db || !config.username || !config.apiKey) {
            setError('Please fill in all fields');
            return;
        }

        try {
            setLoading(true);
            setError(null);

            // Clear old session to ensure a clean slate for the new user
            OdooService.clearConfig();

            // Clean URL (remove trailing slash)
            const cleanUrl = config.url.endsWith('/') ? config.url.slice(0, -1) : config.url;
            const finalConfig = { ...config, url: cleanUrl };

            const service = new OdooService(finalConfig);
            const loginResult = await service.graphqlLogin();

            if (loginResult.success) {
                OdooService.setConfig({
                    ...finalConfig,
                    token: loginResult.token,
                    userId: loginResult.userId,
                    userName: loginResult.userName
                });
                history.push(appPageRoute.home);
            } else {
                setError(loginResult.error || 'Login failed. Please check your credentials.');
            }
        } catch (e: any) {
            setError(e.message || 'An error occurred during login');
        } finally {
            setLoading(false);
        }
    };

    return (
        <IonPage>
            <IonHeader className="ion-no-border">
                <IonToolbar className="login-toolbar">
                    <IonTitle>Odoo Live Login</IonTitle>
                </IonToolbar>
            </IonHeader>

            <IonContent className="login-content">
                <div className="login-container">
                    <div className="login-header">
                        <div className="logo-circle">
                            <span className="logo-text">OL</span>
                        </div>
                        <h1>Welcome Back</h1>
                        <p>Connect to your Odoo instance</p>
                    </div>

                    <IonList className="login-form" lines="none">
                        <div className="input-group">
                            <IonLabel position="stacked">Instance URL</IonLabel>
                            <IonItem className="custom-input-item">
                                <IonIcon icon={linkOutline} slot="start" />
                                <IonInput
                                    value={config.url}
                                    placeholder="https://your-instance.odoo.com"
                                    onIonChange={e => handleInputChange('url', e.detail.value!)}
                                    type="url"
                                />
                            </IonItem>
                        </div>

                        <div className="input-group">
                            <IonLabel position="stacked">Database Name</IonLabel>
                            <IonItem className="custom-input-item">
                                <IonIcon icon={businessOutline} slot="start" />
                                <IonInput
                                    value={config.db}
                                    placeholder="your-db-name"
                                    onIonChange={e => handleInputChange('db', e.detail.value!)}
                                />
                            </IonItem>
                        </div>

                        <div className="input-group">
                            <IonLabel position="stacked">Username / Email</IonLabel>
                            <IonItem className="custom-input-item">
                                <IonIcon icon={personOutline} slot="start" />
                                <IonInput
                                    value={config.username}
                                    placeholder="admin@example.com"
                                    onIonChange={e => handleInputChange('username', e.detail.value!)}
                                />
                            </IonItem>
                        </div>

                        <div className="input-group">
                            <IonLabel position="stacked">API Key / Password</IonLabel>
                            <IonItem className="custom-input-item">
                                <IonIcon icon={keyOutline} slot="start" />
                                <IonInput
                                    value={config.apiKey}
                                    placeholder="your-api-key"
                                    type="password"
                                    onIonChange={e => handleInputChange('apiKey', e.detail.value!)}
                                />
                            </IonItem>
                        </div>

                        <IonButton
                            expand="block"
                            className="login-button"
                            onClick={handleLogin}
                            disabled={loading}
                        >
                            {loading ? <IonSpinner name="crescent" /> : (
                                <>
                                    <IonIcon icon={logInOutline} slot="start" />
                                    Connect to Odoo
                                </>
                            )}
                        </IonButton>
                    </IonList>

                    <div className="login-footer">
                        <IonText color="medium">
                            <p>Secure connection via GraphQL</p>
                        </IonText>
                    </div>
                </div>

                <IonToast
                    isOpen={!!error}
                    message={error || ''}
                    duration={5000}
                    color="danger"
                    onDidDismiss={() => setError(null)}
                    position="bottom"
                    buttons={[
                        {
                            text: 'Info',
                            handler: () => {
                                alert('If you see "CORS" errors in the browser, please use a browser extension like "Allow CORS: Access-Control-Allow-Origin" for development.');
                            }
                        }
                    ]}
                />
            </IonContent>
        </IonPage>
    );
};

export default Login;
