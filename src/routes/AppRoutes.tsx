import React from 'react';
import { Route, Redirect, Switch } from 'react-router-dom';
import Login from '../pages/Login';
import Home from '../pages/Home';
import Details from '../pages/Details';
import ProtectedRoute from '../components/ProtectedRoute';
import { OdooService } from '../services/odooService';
import { appPageRoute } from '../constants/appPageRoute';

const AppRoutes: React.FC = () => {
    const isAuthenticated = !!OdooService.getConfig();

    return (
        <Switch>
            <Route exact path={appPageRoute.login} component={Login} />
            <ProtectedRoute exact path={appPageRoute.home} component={Home} />
            <ProtectedRoute exact path={appPageRoute.detailsPath} component={Details} />
            <Route exact path="/">
                {isAuthenticated ? <Redirect to={appPageRoute.home} /> : <Redirect to={appPageRoute.login} />}
            </Route>
            {/* Fallback */}
            <Route render={() => <Redirect to="/" />} />
        </Switch>
    );
};

export default AppRoutes;
