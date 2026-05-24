import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Loader2, AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/auth`;

export default function ResetPassword() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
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

    if (!email) {
      setError('Email is required');
      return;
    }
    try {
      const response = await fetch(`${API_URL}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resetToken: token,
          newPassword: motDePasse,
          email,
        }),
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
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Gradient Orbs */}
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/4 right-0 w-[600px] h-[600px] bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-indigo-500/20 to-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px]"></div>
        
        {/* Floating Particles */}
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-blue-400/60 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
        <div className="absolute top-1/3 right-1/3 w-1.5 h-1.5 bg-purple-400/60 rounded-full animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }}></div>
        <div className="absolute bottom-1/4 left-1/3 w-2 h-2 bg-cyan-400/60 rounded-full animate-ping" style={{ animationDuration: '4s', animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 right-1/4 w-1 h-1 bg-pink-400/60 rounded-full animate-ping" style={{ animationDuration: '3.5s', animationDelay: '1.5s' }}></div>
        <div className="absolute bottom-1/3 right-1/2 w-1.5 h-1.5 bg-indigo-400/60 rounded-full animate-ping" style={{ animationDuration: '2.8s', animationDelay: '0.8s' }}></div>
        
        {/* Glowing Lines */}
        <div className="absolute top-0 left-1/2 w-px h-full bg-gradient-to-b from-transparent via-blue-500/20 to-transparent"></div>
        <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-purple-500/20 to-transparent"></div>
      </div>

      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex relative z-10">
        {/* Left Side - Blue Gradient */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#4A90E2] via-[#357ABD] to-[#2563EB] relative overflow-hidden">
          <div className="absolute top-20 right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
          
          <div className="relative z-10 flex flex-col justify-between p-8 w-full">
            {/* Logo at top-left */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-[#4A90E2]" />
              </div>
              <span className="text-white text-xl font-bold">VeriLab</span>
            </div>

            {/* Main Content */}
            <div className="space-y-6">
              <div>
                <p className="text-blue-100 text-xs font-medium tracking-wider uppercase mb-2">PASSWORD RESET</p>
                <h1 className="text-white text-3xl font-bold leading-tight mb-3">
                  Create New<br />Password
                </h1>
              </div>

              <div className="space-y-3">
                <p className="text-blue-50 text-sm leading-relaxed">
                  Create a strong password to protect your account
                </p>
              </div>
            </div>

            {/* Bottom Copyright */}
            <div className="text-blue-100 text-xs">
              © 2025 HeadsApp - All rights reserved
            </div>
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
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="h-11 bg-background border-border"
                  />
                </div>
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
    </div>
  );
}
