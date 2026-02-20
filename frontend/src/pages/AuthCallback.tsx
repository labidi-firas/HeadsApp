import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    const handleCallback = async () => {
      // Get token from URL query params
      const token = searchParams.get('token');
      const errorParam = searchParams.get('error');

      if (errorParam) {
        setError(decodeURIComponent(errorParam));
        setTimeout(() => {
          navigate('/login');
        }, 3000);
        return;
      }

      if (!token) {
        setError('Token missing from URL');
        setTimeout(() => {
          navigate('/login');
        }, 3000);
        return;
      }

      try {
        // Decode the token to get user info
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        
        const payload = JSON.parse(jsonPayload);

        // Save token and user to localStorage
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify({
          id: payload.id,
          email: payload.email,
          name: `${payload.prenom} ${payload.nom}`,
          role: payload.role.toLowerCase(),
          laboratoryName: payload.nomLaboratoire
        }));

        // Update auth context
        setUser({
          id: payload.id,
          email: payload.email,
          nom: payload.nom,
          prenom: payload.prenom,
          role: payload.role.toUpperCase() as UserRole,
          statut: 'ACTIVE',
          isVerified: true,
        });

        // Redirect to dashboard
        navigate('/dashboard');
      } catch (err) {
        console.error('Error processing OAuth callback:', err);
        setError('Error during OAuth authentication');
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    };

    handleCallback();
  }, [searchParams, navigate, setUser]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 mb-4 shadow-lg">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">HeadsApp</h1>
          </div>

          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Authentication Error</strong>
              <p className="mt-2 text-sm">{error}</p>
              <p className="mt-2 text-sm">Redirecting to login page...</p>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 mb-4 shadow-lg">
          <Shield className="w-8 h-8 text-white" />
        </div>
        <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
        <p className="text-gray-600 text-lg">Authentication in progress...</p>
        <p className="text-gray-500 text-sm">Please wait</p>
      </div>
    </div>
  );
}
