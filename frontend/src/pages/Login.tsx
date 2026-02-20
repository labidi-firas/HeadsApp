import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Loader2, Eye, EyeOff, AlertCircle, Check, XCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface FieldErrors {
  email?: string;
  password?: string;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const validateField = (name: string, value: string): string | undefined => {
    switch (name) {
      case 'email':
        if (!value.trim()) return 'L\'email est requis';
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) return 'Format d\'email invalide';
        break;

      case 'password':
        if (!value) return 'Le mot de passe est requis';
        if (value.length < 6) return 'Le mot de passe doit contenir au moins 6 caractères';
        break;
    }
    return undefined;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    setError('');

    if (touched.email) {
      const fieldError = validateField('email', value);
      setFieldErrors(prev => ({
        ...prev,
        email: fieldError
      }));
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPassword(value);
    setError('');

    if (touched.password) {
      const fieldError = validateField('password', value);
      setFieldErrors(prev => ({
        ...prev,
        password: fieldError
      }));
    }
  };

  const handleBlur = (fieldName: string, value: string) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));

    const fieldError = validateField(fieldName, value);
    setFieldErrors(prev => ({
      ...prev,
      [fieldName]: fieldError
    }));
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    let isValid = true;

    const emailError = validateField('email', email);
    if (emailError) {
      errors.email = emailError;
      isValid = false;
    }

    const passwordError = validateField('password', password);
    if (passwordError) {
      errors.password = passwordError;
      isValid = false;
    }

    setFieldErrors(errors);
    setTouched({ email: true, password: true });

    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      await login(email, password);

      // Check if there's a returnUrl in query params, location state, or sessionStorage
      const searchParams = new URLSearchParams(location.search);
      const returnUrl = searchParams.get('returnUrl') || location.state?.returnUrl || sessionStorage.getItem('returnUrl');

      if (returnUrl) {
        // Clear sessionStorage returnUrl
        sessionStorage.removeItem('returnUrl');
        // If there's a returnUrl, redirect to it
        navigate(returnUrl, { replace: true });
      } else {
        // Otherwise, use role-based redirection
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const user = JSON.parse(storedUser);

          // Role-based redirection
          switch (user.role) {
            case 'PARTICIPANT':
              navigate('/participant/events');
              break;
            case 'LABORATORY':
              navigate('/dashboard');
              break;
            case 'ADMIN':
              navigate('/admin/dashboard');
              break;
            default:
              navigate('/dashboard');
          }
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to sign in';

      // Handle specific error messages
      if (errorMessage === 'EMAIL_NOT_VERIFIED' || errorMessage.includes('Email not verified')) {
        setError('Please verify your email before logging in. Check your inbox for the verification code.');
      } else if (errorMessage === 'ACCOUNT_LOCKED' || errorMessage.includes('Account temporarily locked')) {
        setError(errorMessage.replace('ACCOUNT_LOCKED', 'Your account has been temporarily locked due to multiple failed login attempts. Please try again later or reset your password.'));
      } else if (errorMessage.includes('INVALID_PASSWORD') && errorMessage.includes('ATTEMPTS_LEFT')) {
        // Extract attempts left from message like "INVALID_PASSWORD_2_ATTEMPTS_LEFT"
        const attemptsMatch = errorMessage.match(/(\d+)_ATTEMPTS_LEFT/);
        const attemptsLeft = attemptsMatch ? attemptsMatch[1] : '0';
        setError(`Invalid password. You have ${attemptsLeft} attempt${attemptsLeft !== '1' ? 's' : ''} left before your account is locked. A security alert has been sent to your email.`);
      } else if (errorMessage === 'INVALID_PASSWORD') {
        setError('Invalid password. Please try again or use "Forgot password" to reset it.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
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

      {/* Centered Card Container */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex relative z-10">
        {/* Left Panel - Blue Gradient */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#4A90E2] via-[#357ABD] to-[#2563EB] relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute top-20 right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>

          <div className="relative z-10 flex flex-col justify-between p-8 w-full">
            {/* Logo Section */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-[#4A90E2]" />
              </div>
              <span className="text-white text-xl font-bold">VeriLab</span>
            </div>

            {/* Main Content */}
            <div className="space-y-6">
              <div>
                <p className="text-blue-100 text-xs font-medium tracking-wider uppercase mb-2">HEALTHCARE PLATFORM</p>
                <h1 className="text-white text-3xl font-bold leading-tight mb-3">
                  Secure Medical<br />Records
                </h1>
              </div>

              {/* Screenshot Preview */}
              <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                <div className="bg-white rounded-lg p-3 shadow-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Shield className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-xs font-semibold text-gray-700">VeriLab Dashboard</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-1.5 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-1.5 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-1.5 bg-blue-500 rounded w-2/3"></div>
                  </div>
                </div>
              </div>

              {/* Feature Description */}
              <div className="space-y-3">
                <p className="text-blue-50 text-sm leading-relaxed">
                  Access your medical declarations and reports with enterprise-grade security
                </p>

                <div className="flex items-center gap-2 text-blue-50">
                  <div className="w-5 h-5 bg-green-400 rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-xs">All systems operational</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="text-blue-100 text-xs">
              2025 HeadsApp - All rights reserved
            </div>
          </div>
        </div>

        {/* Right Panel - White */}
        <div className="flex-1 lg:w-1/2 flex items-center justify-center p-8 bg-white">
          <div className="w-full max-w-sm">
            {/* Mobile Logo */}
            <div className="lg:hidden flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <span className="text-gray-900 text-xl font-bold">VeriLab</span>
            </div>

            {/* Welcome Header */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Welcome</h2>
              <p className="text-gray-500 text-sm">Access your account securely</p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive" className="animate-in fade-in duration-300">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                  Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={handleEmailChange}
                  onBlur={() => handleBlur('email', email)}
                  required
                  disabled={isLoading}
                  className={`h-10 px-3 border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${fieldErrors.email && touched.email ? 'border-red-500 focus:ring-red-500' : ''}`}
                />
                {fieldErrors.email && touched.email && (
                  <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                    <XCircle className="w-3 h-3" />
                    <span>{fieldErrors.email}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={handlePasswordChange}
                    onBlur={() => handleBlur('password', password)}
                    required
                    disabled={isLoading}
                    className={`h-10 px-3 pr-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${fieldErrors.password && touched.password ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && touched.password && (
                  <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                    <XCircle className="w-3 h-3" />
                    <span>{fieldErrors.password}</span>
                  </div>
                )}
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="remember"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 border-gray-300 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="remember" className="text-sm text-gray-600 cursor-pointer">
                    Remember me
                  </Label>
                </div>
                <Link
                  to="/forgot-password"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Sign In Button */}
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-10 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </Button>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              {/* Google Sign In Button */}
              <button
                type="button"
                onClick={() => {
                  // Preserve returnUrl through OAuth flow
                  const searchParams = new URLSearchParams(location.search);
                  const returnUrl = searchParams.get('returnUrl') || location.state?.returnUrl || sessionStorage.getItem('returnUrl');
                  if (returnUrl) {
                    sessionStorage.setItem('returnUrl', returnUrl);
                  }
                  window.location.href = 'http://localhost:5001/api/oauth/google';
                }}
                className="w-full h-10 flex items-center justify-center gap-3 bg-white border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-700 font-medium rounded-lg shadow-sm hover:shadow transition-all duration-200"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Sign in with Google
              </button>

              {/* Sign Up Link */}
              <div className="text-center pt-2">
                <span className="text-sm text-gray-600">Don't have an account? </span>
                <Link
                  to="/register"
                  className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
                >
                  Create one
                </Link>
              </div>
            </form>

            {/* Made in Bolt Badge */}
            <div className="mt-6 flex items-center justify-end gap-2 text-xs text-gray-400">
              <span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}