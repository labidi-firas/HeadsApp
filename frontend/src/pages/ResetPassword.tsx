import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Loader2, AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const API_URL = 'http://localhost:5001/api/auth';

export default function ResetPassword() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [isValidatingToken, setIsValidatingToken] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tokenError, setTokenError] = useState('');

  // Validate token on mount
  useEffect(() => {
    const validateToken = async () => {
      try {
        const response = await fetch(`${API_URL}/verify-reset-token/${token}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        if (data.valid) {
          setIsTokenValid(true);
        } else {
          setTokenError(data.message || 'This reset link is invalid or has expired');
        }
      } catch (err) {
        setTokenError('Unable to verify reset link');
      }
      
      setIsValidatingToken(false);
    };

    if (token) {
      validateToken();
    } else {
      setTokenError('Invalid reset link');
      setIsValidatingToken(false);
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (motDePasse.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (motDePasse !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/reset-password/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ motDePasse }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        setError(data.message || 'Failed to reset password');
      }
    } catch (err) {
      setError('Unable to connect to server');
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left Side - Medical Team Illustration */}
      <div className="hidden lg:flex lg:w-1/2 relative" style={{ backgroundColor: '#c8f0e8' }}>
        {/* Logo at top-left */}
        <div className="absolute top-6 left-6 flex items-center gap-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-800">VerifLab</h1>
            <p className="text-xs text-gray-600">by HeadsApp</p>
          </div>
        </div>

        {/* Medical Team Image */}
        <div className="flex flex-col items-center justify-center w-full p-12 space-y-6">
          <img 
            src="/medical-team.jpg"
            alt="Medical Team" 
            className="max-w-[280px] w-full h-auto object-contain"
          />
          
          {/* Welcome Text */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Secure Password Reset</h2>
            <p className="text-sm text-gray-700">
              Create a strong password to protect your account.
            </p>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="absolute bottom-6 left-6 right-6">
          <p className="text-xs text-gray-500">© 2025 HeadsApp - All rights reserved</p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">VerifLab</h1>
                <p className="text-xs text-gray-600">by HeadsApp</p>
              </div>
            </div>
          </div>

          {isValidatingToken ? (
            <div className="text-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
              <p className="text-muted-foreground">Verifying reset link...</p>
            </div>
          ) : tokenError ? (
            <div className="space-y-6">
              <div className="mb-8">
                <h1 className="text-[1.65rem] font-bold text-foreground tracking-tight">Invalid reset link</h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  This link may have expired or already been used
                </p>
              </div>

              <Alert variant="destructive" className="py-4">
                <AlertCircle className="h-5 w-5" />
                <AlertDescription>{tokenError}</AlertDescription>
              </Alert>

              <div className="space-y-3">
                <Link to="/forgot-password">
                  <Button className="w-full h-11 font-medium text-sm">
                    Request new reset link
                  </Button>
                </Link>

                <Link to="/login">
                  <Button variant="outline" className="w-full h-11 font-medium text-sm">
                    Return to sign in
                  </Button>
                </Link>
              </div>
            </div>
          ) : success ? (
            <div className="space-y-6">
              <div className="mb-8">
                <h1 className="text-[1.65rem] font-bold text-foreground tracking-tight">Password reset</h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  Your password has been updated successfully
                </p>
              </div>

              <Alert className="py-4 bg-green-50 text-green-900 border-green-200">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <AlertDescription>
                  <strong className="block mb-1">Success!</strong>
                  <p className="text-sm text-green-800">
                    Your password has been changed. Redirecting to sign in...
                  </p>
                </AlertDescription>
              </Alert>

              <Link to="/login">
                <Button className="w-full h-11 font-medium text-sm">
                  Continue to sign in
                </Button>
              </Link>
            </div>
          ) : (
            <div>
              <div className="mb-8">
                <h1 className="text-[1.65rem] font-bold text-foreground tracking-tight">Create new password</h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  Enter a strong password for your account
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <Alert variant="destructive" className="py-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-sm">{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="motDePasse" className="text-xs font-medium text-muted-foreground">
                    New password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-muted-foreground/60" />
                    <Input
                      id="motDePasse"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min. 8 characters"
                      value={motDePasse}
                      onChange={(e) => setMotDePasse(e.target.value)}
                      required
                      autoComplete="new-password"
                      className="h-11 pl-10 pr-11 bg-background border-border"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-[15px] h-[15px]" /> : <Eye className="w-[15px] h-[15px]" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground pt-1">
                    Must be at least 8 characters long
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-xs font-medium text-muted-foreground">
                    Confirm password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-muted-foreground/60" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className="h-11 pl-10 pr-11 bg-background border-border"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-[15px] h-[15px]" /> : <Eye className="w-[15px] h-[15px]" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 font-medium text-sm"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Resetting password…
                    </>
                  ) : (
                    'Reset password'
                  )}
                </Button>

                <div className="text-center pt-4">
                  <Link
                    to="/login"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Return to sign in
                  </Link>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
