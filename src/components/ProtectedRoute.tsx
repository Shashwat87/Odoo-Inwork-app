import React from 'react';
import { Route, Redirect, RouteProps } from 'react-router-dom';
import { OdooService } from '../services/odooService';
import { appPageRoute } from '../constants/appPageRoute';

interface ProtectedRouteProps extends RouteProps {
    component: React.ComponentType<any>;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ component: Component, ...rest }) => {
    const isAuthenticated = !!OdooService.getConfig();

    return (
        <Route
            {...rest}
            render={(props) =>
                isAuthenticated ? (
                    <Component {...props} />
                ) : (
                    <Redirect to={{ pathname: appPageRoute.login, state: { from: props.location } }} />
                )
            }
        />
    );
};

export default ProtectedRoute;
