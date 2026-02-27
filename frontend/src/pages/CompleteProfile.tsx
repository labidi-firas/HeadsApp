import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2,
  User as UserIcon,
  Mail,
  Phone,
  Globe,
  MapPin,
  BookOpen,
  Building
} from 'lucide-react';
import axiosInstance from '@/lib/axios';
import type { User } from '@/types';

export default function CompleteProfile() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [userInfo, setUserInfo] = useState({
    prenom: '',
    nom: '',
    email: '',
  });
  const [formData, setFormData] = useState({
    fonction: '',
    specialite: '',
    phone: '',
    country: '',
    address: '',
    biographie: '',
    association: '',
  });

  // Extract user info from URL params (for OAuth users)
  useEffect(() => {
    const email = searchParams.get('email');
    const prenom = searchParams.get('firstName') || searchParams.get('prenom');
    const nom = searchParams.get('lastName') || searchParams.get('nom');
    const provider = searchParams.get('provider');
    const returnUrlParam = searchParams.get('returnUrl');
    
    console.log('📝 CompleteProfile loaded');
    console.log('  - returnUrl from URL params:', returnUrlParam);
    console.log('  - returnUrl from sessionStorage:', sessionStorage.getItem('returnUrl'));

    if (email && (prenom || nom)) {
      setUserInfo({
        prenom: decodeURIComponent(prenom || ''),
        nom: decodeURIComponent(nom || ''),
        email: decodeURIComponent(email),
      });
    } else if (user) {
      setUserInfo({
        prenom: user.prenom || '',
        nom: user.nom || '',
        email: user.email || '',
      });

      // Also pre-fill values if they exist
      setFormData(prev => ({
        ...prev,
        phone: user.phone || '',
        country: user.country || '',
        address: user.address || '',
        biographie: user.biographie || '',
        association: user.association || '',
        fonction: user.fonction || '',
        specialite: user.specialite || '',
      }));
    }
  }, [searchParams, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fonction.trim() || !formData.specialite.trim()) {
      toast({
        title: 'Error',
        description: 'Function and Specialty are required',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/auth/complete-profile', formData);

      if (response.data.success) {
        const backendUser = response.data.data.user;
        const updatedUser: User = { ...backendUser };

        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('hasSession', 'true');
        setUser(updatedUser);

        toast({
          title: 'Profile Completed!',
          description: 'Your profile has been completed successfully.',
        });

        // Check for returnUrl from event registration flow (URL param or sessionStorage)
        const returnUrl = searchParams.get('returnUrl') || sessionStorage.getItem('returnUrl');
        
        console.log('✅ Profile completed successfully');
        console.log('  - Checking returnUrl:', returnUrl);

        if (returnUrl) {
          console.log('✅ Redirecting to returnUrl:', returnUrl);
          sessionStorage.removeItem('returnUrl');
          navigate(returnUrl, { state: { fromRegistration: true }, replace: true });
        } else {
          console.log('ℹ️ No returnUrl - redirecting to dashboard for role:', updatedUser.role);
          const roleRoutes: Record<string, string> = {
            LABORATORY: '/dashboard',
            PARTICIPANT: '/participant/events',
            ADMIN: '/admin/dashboard',
          };
          navigate(roleRoutes[updatedUser.role] || '/participant/events', { replace: true });
        }
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to complete profile.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader className="text-center border-b mb-6">
          <CardTitle className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
            Complete Your Profile
          </CardTitle>
          <CardDescription>
            Help us personalize your experience by providing additional details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* User Summary Section */}
            {userInfo.email && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                    <UserIcon size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{userInfo.prenom} {userInfo.nom}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Mail size={12} /> {userInfo.email}
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100 uppercase tracking-wider">
                  {searchParams.get('provider') ? `${searchParams.get('provider')} Account` : 'Standard Account'}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Professional Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Professional Info</h3>

                <div className="space-y-2">
                  <Label htmlFor="fonction" className="flex items-center gap-2">
                    <UserIcon size={14} className="text-slate-400" />
                    Function / Position <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="fonction"
                    placeholder="e.g., Cardiologist, Professor"
                    value={formData.fonction}
                    onChange={(e) => setFormData({ ...formData, fonction: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specialite" className="flex items-center gap-2">
                    <BookOpen size={14} className="text-slate-400" />
                    Specialty <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="specialite"
                    placeholder="e.g., Cardiology, Neurology"
                    value={formData.specialite}
                    onChange={(e) => setFormData({ ...formData, specialite: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="association" className="flex items-center gap-2">
                    <Building size={14} className="text-slate-400" />
                    Association / Institution
                  </Label>
                  <Input
                    id="association"
                    placeholder="e.g., AHA, Medical Center"
                    value={formData.association}
                    onChange={(e) => setFormData({ ...formData, association: e.target.value })}
                  />
                </div>
              </div>

              {/* Contact & Bio Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Contact & Location</h3>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    placeholder="+216 -- --- ---"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="flex items-center gap-2">
                    <Globe size={14} className="text-slate-400" />
                    Country
                  </Label>
                  <Input
                    id="country"
                    placeholder="Tunisie, France, etc."
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="flex items-center gap-2">
                    <MapPin size={14} className="text-slate-400" />
                    Address
                  </Label>
                  <Input
                    id="address"
                    placeholder="City, Street..."
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Label htmlFor="biographie" className="flex items-center gap-2">
                <BookOpen size={14} className="text-slate-400" />
                Biography / Short Intro
              </Label>
              <textarea
                id="biographie"
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Tell us a bit about yourself..."
                value={formData.biographie}
                onChange={(e) => setFormData({ ...formData, biographie: e.target.value })}
              />
            </div>

            <div className="flex items-center gap-4 pt-4">
              <Button
                type="submit"
                className="flex-1 py-6 text-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Completing Profile...
                  </>
                ) : (
                  'Complete Profile'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
