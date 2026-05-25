import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import axiosInstance from '@/lib/axios';
import type { User } from '@/types';

export default function OAuthSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser, setToken } = useAuth();

  useEffect(() => {
    const isComplete = searchParams.get('complete') !== 'false';
    const role = searchParams.get('role');
    const userId = searchParams.get('userId');
    const email = searchParams.get('email');
    const prenom = searchParams.get('prenom');
    const nom = searchParams.get('nom');
    const provider = searchParams.get('provider');

    // 1. Stocker le token depuis l'URL (OAuth cross-domain)
    const urlToken = searchParams.get('token');
    if (urlToken) {
      localStorage.setItem('auth_token', urlToken);
      localStorage.setItem('hasSession', 'true');
    }

    // 2. Récupérer les données utilisateur
    const fetchUser = async () => {
      try {
        const response = await axiosInstance.get('/auth/me');
        const data = response.data;

        if (data.success && data.data?.user) {
          const user = data.data.user;
          localStorage.setItem('user', JSON.stringify(user));
          setUser(user);
          setToken('authenticated');

          // Check for pending returnUrl (e.g., from event registration flow)
          const pendingReturnUrl = sessionStorage.getItem('returnUrl');
          console.log('🔍 OAuthSuccess - pendingReturnUrl from sessionStorage:', pendingReturnUrl);

          if (!isComplete) {
            console.log('⚠️ Profile incomplete - redirecting to CompleteProfile');
            // Rediriger vers complete-profile avec les infos du profil
            const params = new URLSearchParams();
            if (userId) params.append('userId', userId);
            if (email) params.append('email', email);
            if (prenom) params.append('prenom', prenom);
            if (nom) params.append('nom', nom);
            if (provider) params.append('provider', provider);
            // Pass returnUrl so CompleteProfile can redirect back after completion
            if (pendingReturnUrl) params.append('returnUrl', pendingReturnUrl);

            navigate(`/complete-profile?${params.toString()}`, { replace: true });
          } else {
            console.log('✅ Profile complete');
            // If there's a pending returnUrl (e.g. event registration), go there
            if (pendingReturnUrl) {
              console.log('✅ Redirecting to returnUrl:', pendingReturnUrl);
              sessionStorage.removeItem('returnUrl');
              navigate(pendingReturnUrl, { state: { fromRegistration: true }, replace: true });
            } else {
              console.log('ℹ️ No returnUrl - redirecting to dashboard for role:', user.role);
              // Rediriger vers le dashboard approprié
              const roleRoutes: Record<string, string> = {
                LABORATORY: '/dashboard',
                PARTICIPANT: '/participant/events',
                ADMIN: '/admin/dashboard',
              };
              navigate(roleRoutes[user.role] || '/dashboard', { replace: true });
            }
          }
        } else {
          console.error('Failed to fetch user after OAuth success - no user in response');
          navigate('/login?error=oauth_failed', { replace: true });
        }
      } catch (error: any) {
        console.error('Error fetching user after OAuth:', error.response?.data || error.message);
        navigate('/login?error=oauth_failed', { replace: true });
      }
    };

    fetchUser();
  }, [searchParams, navigate, setUser]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="text-center bg-white rounded-3xl shadow-2xl p-12 max-w-md">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">Signing you in...</h2>
        <p className="text-gray-600">Please wait while we complete your authentication.</p>
      </div>
    </div>
  );
}
