import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  cin?: string;
  motDePasse?: string;
  confirmPassword?: string;
}

export default function Register() {
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    motDePasse: '',
    confirmPassword: '',
    cin: '',
    role: 'LABORATOIRE'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  const validateField = (name: string, value: string): string | undefined => {
    switch (name) {
      case 'nom':
        if (!value.trim()) return 'Le nom est requis';
        if (value.trim().length < 2) return 'Le nom doit contenir au moins 2 caractères';
        if (!/^[a-zA-ZÀ-ÿ\s-]+$/.test(value)) return 'Le nom ne peut contenir que des lettres';
        break;
      
      case 'prenom':
        if (!value.trim()) return 'Le prénom est requis';
        if (value.trim().length < 2) return 'Le prénom doit contenir au moins 2 caractères';
        if (!/^[a-zA-ZÀ-ÿ\s-]+$/.test(value)) return 'Le prénom ne peut contenir que des lettres';
        break;
      
      case 'email':
        if (!value.trim()) return 'L\'email est requis';
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) return 'Format d\'email invalide (ex: nom@domaine.com)';
        break;
      
      case 'cin':
        if (!value.trim()) return 'Le CIN est requis';
        if (value.trim().length < 6) return 'Le CIN doit contenir au moins 6 caractères';
        if (!/^[A-Z0-9]+$/i.test(value)) return 'Le CIN ne peut contenir que des lettres et chiffres';
        break;
      
      case 'motDePasse':
        if (!value) return 'Le mot de passe est requis';
        if (value.length < 6) return 'Minimum 6 caractères requis';
        if (!/[a-z]/.test(value)) return 'Doit contenir au moins une minuscule';
        if (!/[A-Z]/.test(value)) return 'Doit contenir au moins une majuscule';
        if (!/\d/.test(value)) return 'Doit contenir au moins un chiffre';
        break;
      
      case 'confirmPassword':
        if (!value) return 'Veuillez confirmer le mot de passe';
        if (value !== formData.motDePasse) return 'Les mots de passe ne correspondent pas';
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
      console.log('Sending registration data:', dataToSend);
      const response = await axios.post('http://localhost:5001/api/auth/register', dataToSend);
      console.log('Registration response:', response.data);

      if (response.data.success) {
        console.log('Registration successful, navigating to verify-email with email:', formData.email);
        // Redirect immediately to email verification page with email as state
        navigate('/verify-email', { state: { email: formData.email } });
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.response?.data?.message || 'Erreur lors de l inscription');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#1e3a5f]">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex">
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
                  <Label htmlFor="nom" className="text-[10px] font-medium text-gray-700">Nom</Label>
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
                  <Label htmlFor="prenom" className="text-[10px] font-medium text-gray-700">Prénom</Label>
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

              <div className="space-y-0.5">
                <Label htmlFor="cin" className="text-[10px] font-medium text-gray-700">CIN</Label>
                <Input 
                  id="cin" 
                  name="cin" 
                  type="text" 
                  value={formData.cin} 
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required 
                  disabled={isLoading} 
                  className={`h-8 px-2 text-xs ${fieldErrors.cin && touched.cin ? 'border-red-500 focus:ring-red-500' : ''}`}
                />
                {fieldErrors.cin && touched.cin && (
                  <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                    <XCircle className="w-2.5 h-2.5" />
                    <span>{fieldErrors.cin}</span>
                  </div>
                )}
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="role" className="text-[10px] font-medium text-gray-700">Type d utilisateur</Label>
                <select id="role" name="role" value={formData.role} onChange={handleChange} required disabled={isLoading} className="w-full h-8 px-2 text-xs rounded-md border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="LABORATOIRE">Laboratoire</option>
                  <option value="PARTICIPANT">Participant</option>
                  <option value="ADMINISTRATEUR">Admin</option>
                </select>
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="motDePasse" className="text-[10px] font-medium text-gray-700">Mot de passe</Label>
                <div className="relative">
                  <Input 
                    id="motDePasse" 
                    name="motDePasse" 
                    type={showPassword ? 'text' : 'password'} 
                    placeholder="Ex: Password123" 
                    value={formData.motDePasse} 
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required 
                    disabled={isLoading} 
                    className={`h-8 px-2 pr-8 text-xs ${fieldErrors.motDePasse && touched.motDePasse ? 'border-red-500 focus:ring-red-500' : ''}`}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldErrors.motDePasse && touched.motDePasse ? (
                  <div className="flex items-center gap-1 text-red-500 text-[9px] mt-0.5">
                    <XCircle className="w-2.5 h-2.5" />
                    <span>{fieldErrors.motDePasse}</span>
                  </div>
                ) : (
                  <p className="text-[9px] text-gray-500">Doit contenir: 1 minuscule, 1 majuscule, 1 chiffre (min. 6 caractères)</p>
                )}
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="confirmPassword" className="text-[10px] font-medium text-gray-700">Confirmer le mot de passe</Label>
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