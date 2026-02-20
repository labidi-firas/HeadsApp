import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export default function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, user } = useAuth();
    const location = useLocation();

    if (isAuthenticated) {
        // Check for returnUrl in query params
        const searchParams = new URLSearchParams(location.search);
        const returnUrl = searchParams.get('returnUrl') || sessionStorage.getItem('returnUrl');

        if (returnUrl) {
            // Clear sessionStorage returnUrl just in case
            sessionStorage.removeItem('returnUrl');
            return <Navigate to={returnUrl} replace />;
        }

        // Role-based redirect default
        const roleRoutes: Record<string, string> = {
            laboratory: '/dashboard',
            participant: '/participant/events',
            admin: '/admin/dashboard',
        };

        const target = user ? (roleRoutes[user.role] || '/dashboard') : '/dashboard';

        return <Navigate to={target} replace />;
    }

    return <>{children}</>;
}
