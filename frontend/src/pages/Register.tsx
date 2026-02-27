import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Loader2, Eye, EyeOff, Check, AlertCircle, XCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import axios from 'axios';

interface FieldErrors {
  nom?: string;
  prenom?: string;
  email?: string;
  fonction?: string;
  specialite?: string;
  password?: string;
  confirmPassword?: string;
}

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const eventId = location.state?.eventId;
  const returnUrl = location.state?.returnUrl;

  console.log('📄 Register page loaded - eventId:', eventId, 'returnUrl:', returnUrl);

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
    confirmPassword: '',
    fonction: '',
    specialite: '',
    role: 'PARTICIPANT'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateField = (name: string, value: string): string | undefined => {
    switch (name) {
      case 'nom':
        if (!value.trim()) return 'Last name is required';
        if (value.trim().length < 2) return 'Last name must contain at least 2 characters';
        if (value.trim().length > 50) return 'Last name cannot exceed 50 characters';
        if (!/^[a-zA-ZÀ-ÿ\s-']+$/.test(value)) return 'Last name can only contain letters, spaces, hyphens or apostrophes';
        if (/^\s|\s$/.test(value)) return 'Last name cannot start or end with spaces';
        break;

      case 'prenom':
        if (!value.trim()) return 'First name is required';
        if (value.trim().length < 2) return 'First name must contain at least 2 characters';
        if (value.trim().length > 50) return 'First name cannot exceed 50 characters';
        if (!/^[a-zA-ZÀ-ÿ\s-']+$/.test(value)) return 'First name can only contain letters, spaces, hyphens or apostrophes';
        if (/^\s|\s$/.test(value)) return 'First name cannot start or end with spaces';
        break;

      case 'email':
        if (!value.trim()) return 'Email is required';
        if (value.length > 100) return 'Email cannot exceed 100 characters';
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(value)) return 'Invalid email format (ex: name@domain.com)';
        if (/\s/.test(value)) return 'Email cannot contain spaces';
        break;

      case 'fonction':
        if (!value.trim()) return 'Function/Position is required';
        if (value.trim().length < 2) return 'Function must contain at least 2 characters';
        if (value.trim().length > 100) return 'Function cannot exceed 100 characters';
        if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(value)) return 'Function contains invalid characters';
        break;

      case 'specialite':
        if (!value.trim()) return 'Specialty is required';
        if (value.trim().length < 2) return 'Specialty must contain at least 2 characters';
        if (value.trim().length > 100) return 'Specialty cannot exceed 100 characters';
        if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(value)) return 'Specialty contains invalid characters';
        break;

      case 'password':
        if (!value) return 'Password is required';
        if (value.length < 8) return 'Minimum 8 characters required';
        if (value.length > 50) return 'Password cannot exceed 50 characters';
        if (!/[a-z]/.test(value)) return 'Must contain at least one lowercase letter';
        if (!/[A-Z]/.test(value)) return 'Must contain at least one uppercase letter';
        if (!/\d/.test(value)) return 'Must contain at least one digit';
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) return 'Must contain at least one special character (!@#$%...)';
        if (/\s/.test(value)) return 'Password cannot contain spaces';
        break;

      case 'confirmPassword':
        if (!value) return 'Please confirm your password';
        if (value !== formData.password) return 'Passwords do not match';
        break;
    }
    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });

    // Clear global error
    setError('');

    // Validate field if it has been touched
    if (touched[name]) {
      const fieldError = validateField(name, value);
      setFieldErrors(prev => ({
        ...prev,
        [name]: fieldError
      }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));

    const fieldError = validateField(name, value);
    setFieldErrors(prev => ({
      ...prev,
      [name]: fieldError
    }));
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    let isValid = true;

    // Validate all fields
    Object.keys(formData).forEach((key) => {
      if (key !== 'role') {
        const error = validateField(key, formData[key as keyof typeof formData] as string);
        if (error) {
          errors[key as keyof FieldErrors] = error;
          isValid = false;
        }
      }
    });

    setFieldErrors(errors);

    // Mark all fields as touched
    const allTouched: Record<string, boolean> = {};
    Object.keys(formData).forEach(key => {
      allTouched[key] = true;
    });
    setTouched(allTouched);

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
      const { confirmPassword, ...dataToSend } = formData;
      const response = await axios.post('http://localhost:5001/api/auth/register', dataToSend);;

      if (response.data.success) {
        // Redirect immediately to email verification page with email as state
        navigate('/verify-email', {
          state: {
            email: formData.email,
            eventId,
            returnUrl
          }
        });
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.response?.data?.message || 'Error during registration');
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

      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex relative z-10">
        {/* Left Panel - Blue Gradient */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#4A90E2] via-[#357ABD] to-[#2563EB] relative overflow-hidden">
          <div className="absolute top-20 right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>

          <div className="relative z-10 flex flex-col justify-between p-8 w-full">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-[#4A90E2]" />
              </div>
              <span className="text-white text-xl font-bold">VeriLab</span>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-blue-100 text-xs font-medium tracking-wider uppercase mb-2">HEALTHCARE PLATFORM</p>
                <h1 className="text-white text-3xl font-bold leading-tight mb-3">
                  Join Our<br />Platform
                </h1>
              </div>

              <div className="space-y-3">
                <p className="text-blue-50 text-sm leading-relaxed">
                  Create your account and start managing your medical declarations securely
                </p>

                <div className="flex items-center gap-2 text-blue-50">
                  <div className="w-5 h-5 bg-green-400 rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-xs">Secure & Encrypted</span>
                </div>
              </div>
            </div>

            <div className="text-blue-100 text-xs">
              2025 HeadsApp - All rights reserved
            </div>
          </div>
        </div>

        {/* Right Panel - Registration Form */}
        <div className="flex-1 lg:w-1/2 flex items-center justify-center p-4 bg-white overflow-y-auto max-h-screen">
          <div className="w-full max-w-md py-2">
            <div className="lg:hidden flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-gray-900 text-lg font-bold">VeriLab</span>
            </div>

            <div className="mb-3">
              <h2 className="text-xl font-bold text-gray-900 mb-0.5">Create Account</h2>
              <p className="text-gray-500 text-xs">Fill in your information to get started</p>
              {eventId && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-blue-700">
                    📌 After registration, you'll be redirected back to complete your event registration.
                  </p>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-2">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-0.5">
                  <Label htmlFor="nom" className="text-[10px] font-medium text-gray-700">Last Name</Label>
                  <Input
                    id="nom"
                    name="nom"
                    type="text"
                    value={formData.nom}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    disabled={isLoading}
                    className={`h-8 px-2 text-xs ${fieldErrors.nom && touched.nom ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  {fieldErrors.nom && touched.nom && (
                    <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                      <XCircle className="w-2.5 h-2.5" />
                      <span>{fieldErrors.nom}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-0.5">
                  <Label htmlFor="prenom" className="text-[10px] font-medium text-gray-700">First Name</Label>
                  <Input
                    id="prenom"
                    name="prenom"
                    type="text"
                    value={formData.prenom}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    disabled={isLoading}
                    className={`h-8 px-2 text-xs ${fieldErrors.prenom && touched.prenom ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  {fieldErrors.prenom && touched.prenom && (
                    <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                      <XCircle className="w-2.5 h-2.5" />
                      <span>{fieldErrors.prenom}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="email" className="text-[10px] font-medium text-gray-700">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  disabled={isLoading}
                  className={`h-8 px-2 text-xs ${fieldErrors.email && touched.email ? 'border-red-500 focus:ring-red-500' : ''}`}
                />
                {fieldErrors.email && touched.email && (
                  <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                    <XCircle className="w-2.5 h-2.5" />
                    <span>{fieldErrors.email}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-0.5">
                  <Label htmlFor="fonction" className="text-[10px] font-medium text-gray-700">Function/Position</Label>
                  <Input
                    id="fonction"
                    name="fonction"
                    type="text"
                    placeholder="e.g., Doctor, Nurse"
                    value={formData.fonction}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    disabled={isLoading}
                    className={`h-8 px-2 text-xs ${fieldErrors.fonction && touched.fonction ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  {fieldErrors.fonction && touched.fonction && (
                    <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                      <XCircle className="w-2.5 h-2.5" />
                      <span>{fieldErrors.fonction}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-0.5">
                  <Label htmlFor="specialite" className="text-[10px] font-medium text-gray-700">Specialty</Label>
                  <Input
                    id="specialite"
                    name="specialite"
                    type="text"
                    placeholder="e.g., Cardiology"
                    value={formData.specialite}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    disabled={isLoading}
                    className={`h-8 px-2 text-xs ${fieldErrors.specialite && touched.specialite ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  {fieldErrors.specialite && touched.specialite && (
                    <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                      <XCircle className="w-2.5 h-2.5" />
                      <span>{fieldErrors.specialite}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="password" className="text-[10px] font-medium text-gray-700">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ex: Password123!"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    disabled={isLoading}
                    className={`h-8 px-2 pr-8 text-xs ${fieldErrors.password && touched.password ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldErrors.password && touched.password ? (
                  <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                    <XCircle className="w-2.5 h-2.5" />
                    <span>{fieldErrors.password}</span>
                  </div>
                ) : (
                  <p className="text-[9px] text-gray-500">Min. 8 characters: 1 lowercase, 1 uppercase, 1 digit, 1 special character (!@#$%...)</p>
                )}
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="confirmPassword" className="text-[10px] font-medium text-gray-700">Confirm Password</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    disabled={isLoading}
                    className={`h-8 px-2 pr-8 text-xs ${fieldErrors.confirmPassword && touched.confirmPassword ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && touched.confirmPassword && (
                  <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                    <XCircle className="w-2.5 h-2.5" />
                    <span>{fieldErrors.confirmPassword}</span>
                  </div>
                )}
              </div>

              <Button type="submit" disabled={isLoading} className="w-full h-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold text-xs rounded-lg shadow-md hover:shadow-lg transition-all mt-3">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create Account
                    <svg className="ml-1.5 w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </Button>

              {/* Divider */}
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-2 bg-white text-gray-500">Or sign up with</span>
                </div>
              </div>

              {/* Google Sign Up Button */}
              <button
                type="button"
                onClick={() => {
                  // Preserve returnUrl through OAuth flow
                  console.log('🔍 Register page - returnUrl from state:', returnUrl);
                  if (returnUrl) {
                    console.log('✅ Saving returnUrl to sessionStorage:', returnUrl);
                    sessionStorage.setItem('returnUrl', returnUrl);
                  } else {
                    console.log('⚠️ No returnUrl to save - user may go to dashboard after OAuth');
                  }
                  window.location.href = 'http://localhost:5001/api/oauth/google';
                }}
                className="w-full h-8 flex items-center justify-center gap-2 bg-white border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-700 font-medium text-xs rounded-lg shadow-sm hover:shadow transition-all duration-200"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Sign up with Google
              </button>
            </form>

            <div className="mt-3 text-center">
              <span className="text-xs text-gray-600">Already have an account? </span>
              <Link to="/login" className="text-xs text-blue-600 hover:text-blue-700 font-semibold">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}