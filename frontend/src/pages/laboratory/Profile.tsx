import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  User, Mail, Phone, MapPin, Building2, Save, Loader2, Camera, Sparkles,
  Upload, Trash2, CheckCircle, Heart, Star, Smile, Zap, Shield, Globe,
  Sun, Moon, Leaf, Music, Coffee, Book, Flame, Award, Activity,
  Microscope, Stethoscope,
} from 'lucide-react';
import axiosInstance from '@/lib/axios';

// ─── Avatar types ─────────────────────────────────────────────────────────────

interface AvatarConfig {
  bgColor: string;
  textColor: string;
  type: 'initials' | 'icon' | 'emoji';
  icon?: string;
  emoji?: string;
  shape: 'circle' | 'square';
}

const DEFAULT_AVATAR: AvatarConfig = {
  bgColor: '#7c3aed',
  textColor: '#ffffff',
  type: 'initials',
  shape: 'circle',
};

const BG_COLORS = [
  '#7c3aed', '#2563eb', '#0891b2', '#059669',
  '#d97706', '#dc2626', '#db2777', '#6d28d9',
  '#1d4ed8', '#0f766e', '#15803d', '#b45309',
  '#9f1239', '#4f46e5', '#0e7490', '#334155',
];

const TEXT_COLORS = ['#ffffff', '#1e293b', '#fef9c3', '#fce7f3'];

const ICON_OPTIONS: { name: string; component: React.ElementType }[] = [
  { name: 'User', component: User },
  { name: 'Heart', component: Heart },
  { name: 'Star', component: Star },
  { name: 'Smile', component: Smile },
  { name: 'Zap', component: Zap },
  { name: 'Shield', component: Shield },
  { name: 'Globe', component: Globe },
  { name: 'Sun', component: Sun },
  { name: 'Moon', component: Moon },
  { name: 'Leaf', component: Leaf },
  { name: 'Music', component: Music },
  { name: 'Coffee', component: Coffee },
  { name: 'Book', component: Book },
  { name: 'Flame', component: Flame },
  { name: 'Award', component: Award },
  { name: 'Activity', component: Activity },
  { name: 'Microscope', component: Microscope },
  { name: 'Stethoscope', component: Stethoscope },
];

const EMOJI_OPTIONS = [
  '😊','😎','🧑‍⚕️','👨‍🔬','👩‍🔬','🩺','💊','🏆','⭐','🌟',
  '🎓','🔬','🧬','🫀','🧠','💉','🩻','🌍','🚀','🎯',
  '💪','🤝','🌱','✨','🔥','🦁','🦋','🐬','🌈','🎵',
];

function loadAvatarConfig(userId: string): AvatarConfig {
  try {
    const raw = localStorage.getItem(`avatar_${userId}`);
    if (raw) return { ...DEFAULT_AVATAR, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { ...DEFAULT_AVATAR };
}

function saveAvatarConfig(userId: string, config: AvatarConfig) {
  localStorage.setItem(`avatar_${userId}`, JSON.stringify(config));
}

// ─── Cloudinary config ────────────────────────────────────────────────────────

const CLOUDINARY_CLOUD = 'dtyhd43m1';
const CLOUDINARY_PRESET = 'headsapp';

// ─── Avatar Display ───────────────────────────────────────────────────────────

function AvatarDisplay({
  config, initials, size = 80, className = '', photoUrl,
}: {
  config: AvatarConfig;
  initials: string;
  size?: number;
  className?: string;
  photoUrl?: string | null;
}) {
  const radius = config.shape === 'circle' ? '50%' : '18%';
  const iconSize = size * 0.45;

  if (photoUrl) {
    return (
      <div
        className={className}
        style={{
          width: size, height: size, borderRadius: radius,
          overflow: 'hidden', flexShrink: 0,
        }}
      >
        <img src={photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    );
  }

  const iconEl = (() => {
    if (config.type === 'icon' && config.icon) {
      const found = ICON_OPTIONS.find(i => i.name === config.icon);
      if (found) {
        const Ic = found.component;
        return <Ic size={iconSize} color={config.textColor} strokeWidth={1.8} />;
      }
    }
    if (config.type === 'emoji' && config.emoji) {
      return <span style={{ fontSize: size * 0.42, lineHeight: 1 }}>{config.emoji}</span>;
    }
    return (
      <span style={{
        fontSize: size * 0.36,
        fontWeight: 700,
        color: config.textColor,
        letterSpacing: '-0.02em',
        lineHeight: 1,
      }}>
        {initials}
      </span>
    );
  })();

  return (
    <div
      className={className}
      style={{
        width: size, height: size, borderRadius: radius,
        backgroundColor: config.bgColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {iconEl}
    </div>
  );
}

// ─── Avatar Builder Dialog ────────────────────────────────────────────────────

function AvatarBuilderDialog({
  open, onClose, initials, initial, onSave,
}: {
  open: boolean;
  onClose: () => void;
  initials: string;
  initial: AvatarConfig;
  onSave: (cfg: AvatarConfig) => void;
}) {
  const [cfg, setCfg] = useState<AvatarConfig>({ ...initial });
  const [tab, setTab] = useState<'initials' | 'icon' | 'emoji'>(initial.type);

  useEffect(() => {
    setCfg({ ...initial });
    setTab(initial.type);
  }, [initial, open]);

  const set = (patch: Partial<AvatarConfig>) => setCfg(prev => ({ ...prev, ...patch }));

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px' }}>
        <DialogHeader>
          <DialogTitle>Customize Your Avatar</DialogTitle>
        </DialogHeader>

        <div className="flex justify-center py-4">
          <AvatarDisplay config={cfg} initials={initials} size={96} />
        </div>

        <div className="flex gap-2 mb-4">
          {(['initials', 'icon', 'emoji'] as const).map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); set({ type: t }); }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-all capitalize
                ${tab === t ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'icon' && (
          <div className="grid grid-cols-6 gap-2 mb-4 max-h-40 overflow-y-auto pr-1">
            {ICON_OPTIONS.map(({ name, component: Ic }) => (
              <button
                key={name}
                onClick={() => set({ icon: name })}
                className={`p-2 rounded-lg border flex items-center justify-center transition-all
                  ${cfg.icon === name ? 'border-primary bg-primary/10' : 'border-gray-200 hover:bg-gray-50'}`}
              >
                <Ic size={18} />
              </button>
            ))}
          </div>
        )}

        {tab === 'emoji' && (
          <div className="grid grid-cols-8 gap-1.5 mb-4 max-h-40 overflow-y-auto pr-1">
            {EMOJI_OPTIONS.map(em => (
              <button
                key={em}
                onClick={() => set({ emoji: em })}
                className={`text-xl p-1.5 rounded-lg border flex items-center justify-center transition-all
                  ${cfg.emoji === em ? 'border-primary bg-primary/10' : 'border-gray-200 hover:bg-gray-50'}`}
              >
                {em}
              </button>
            ))}
          </div>
        )}

        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Background Color</p>
          <div className="grid grid-cols-8 gap-2">
            {BG_COLORS.map(color => (
              <button
                key={color}
                onClick={() => set({ bgColor: color })}
                style={{ backgroundColor: color }}
                className={`w-8 h-8 rounded-full border-2 transition-all
                  ${cfg.bgColor === color ? 'border-gray-900 scale-110' : 'border-transparent hover:scale-105'}`}
              />
            ))}
          </div>
        </div>

        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Text / Icon Color</p>
          <div className="flex gap-3">
            {TEXT_COLORS.map(color => (
              <button
                key={color}
                onClick={() => set({ textColor: color })}
                style={{ backgroundColor: color }}
                className={`w-8 h-8 rounded-full border-2 transition-all
                  ${cfg.textColor === color ? 'border-primary scale-110' : 'border-gray-300 hover:scale-105'}`}
              />
            ))}
          </div>
        </div>

        <div className="mb-5">
          <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Shape</p>
          <div className="flex gap-3">
            {(['circle', 'square'] as const).map(shape => (
              <button
                key={shape}
                onClick={() => set({ shape })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-all capitalize
                  ${cfg.shape === shape ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                {shape === 'circle' ? '⬤  Circle' : '⬛  Rounded Square'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 gap-2" onClick={() => { onSave(cfg); onClose(); }}>
            <CheckCircle className="w-4 h-4" />
            Save Avatar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Profile Component ───────────────────────────────────────────────────

export default function LaboratoryProfile() {
  const { user, refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [avatarBuilderOpen, setAvatarBuilderOpen] = useState(false);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  // User account data
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    phone: '',
    country: '',
    address: '',
  });

  // Laboratory data
  const [labData, setLabData] = useState({
    nomLaboratoire: '',
    contactEmail: '',
    telephone: '',
    adresse: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        phone: user.phone || '',
        country: user.country || '',
        address: user.address || '',
      });

      if (user.laboratoire) {
        setLabData({
          nomLaboratoire: user.laboratoire.nomLaboratoire || '',
          contactEmail: user.laboratoire.contactEmail || '',
          telephone: user.laboratoire.telephone || '',
          adresse: user.laboratoire.adresse || '',
        });
      }

      setAvatarConfig(loadAvatarConfig(user.id));
      setPhotoUrl(user.image || null);
    }
  }, [user]);

  const initials = `${formData.prenom?.[0] || ''}${formData.nom?.[0] || ''}`.toUpperCase() || 'L';

  const handleAvatarSave = (cfg: AvatarConfig) => {
    if (!user) return;
    saveAvatarConfig(user.id, cfg);
    setAvatarConfig(cfg);
    toast.success('Avatar updated successfully!');
  };

  const handlePhotoUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5 MB');
      return;
    }

    setIsUploading(true);
    try {
      const data = new FormData();
      data.append('file', file);
      data.append('upload_preset', CLOUDINARY_PRESET);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, {
        method: 'POST',
        body: data,
      });
      const json = await res.json();
      if (!res.ok || !json.secure_url) {
        const errMsg = json.error?.message || `Cloudinary error ${res.status}`;
        throw new Error(errMsg);
      }

      const url: string = json.secure_url;

      await axiosInstance.put('/auth/profile', { image: url });
      await refreshUser();
      setPhotoUrl(url);
      toast.success('Photo uploaded successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Could not upload photo');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeletePhoto = async () => {
    if (!photoUrl) return;
    try {
      await axiosInstance.put('/auth/profile', { image: null });
      await refreshUser();
      setPhotoUrl(null);
      toast.success('Photo removed successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not delete photo');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await axiosInstance.put('/auth/profile', formData);

      if (user?.laboratoireId) {
        await axiosInstance.put(`/laboratories/${user.laboratoireId}`, labData);
      }

      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <AppLayout title="Profile" subtitle="Manage your account" layoutVariant="laboratory-dashboard">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Profile" subtitle="Manage your laboratory account and information" layoutVariant="laboratory-dashboard">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
        {/* Avatar Section */}
        <Card style={{ background: 'white', border: '1px solid rgba(8,145,178,0.15)', borderRadius: '16px', boxShadow: '0 2px 16px rgba(8,145,178,0.08)' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#0e7490' }}>
              <Camera className="w-5 h-5" style={{ color: '#0891b2' }} />
              Profile Picture
            </CardTitle>
            <CardDescription>
              Customize your avatar or upload a photo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <AvatarDisplay
                config={avatarConfig}
                initials={initials}
                size={120}
                photoUrl={photoUrl}
                className="shadow-lg"
              />

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAvatarBuilderOpen(true)}
                    className="gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Customize Avatar
                  </Button>

                  <label>
                    <Button variant="outline" size="sm" className="gap-2 cursor-pointer" asChild>
                      <span>
                        <Upload className="w-4 h-4" />
                        {isUploading ? 'Uploading...' : 'Upload Photo'}
                      </span>
                    </Button>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handlePhotoUpload(file);
                      }}
                      disabled={isUploading}
                    />
                  </label>

                  {photoUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeletePhoto}
                      className="gap-2 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove Photo
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Max size: 5 MB. Recommended: Square image, at least 400x400px
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card style={{ background: 'white', border: '1px solid rgba(8,145,178,0.15)', borderRadius: '16px', boxShadow: '0 2px 16px rgba(8,145,178,0.08)' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#0e7490' }}>
              <User className="w-5 h-5" style={{ color: '#0891b2' }} />
              Account Information
            </CardTitle>
            <CardDescription>
              Your personal account details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prenom">First Name</Label>
                <Input
                  id="prenom"
                  value={formData.prenom}
                  onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  placeholder="John"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nom">Last Name</Label>
                <Input
                  id="nom"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  placeholder="Doe"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john.doe@example.com"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Phone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+33 1 23 45 67 89"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country" className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Country
                </Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="France"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="123 Main St, City, Country"
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        {/* Laboratory Information */}
        <Card style={{ background: 'white', border: '1px solid rgba(8,145,178,0.15)', borderRadius: '16px', boxShadow: '0 2px 16px rgba(8,145,178,0.08)' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#0e7490' }}>
              <Building2 className="w-5 h-5" style={{ color: '#0891b2' }} />
              Laboratory Information
            </CardTitle>
            <CardDescription>
              Your laboratory details and contact information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nomLaboratoire">Laboratory Name</Label>
              <Input
                id="nomLaboratoire"
                value={labData.nomLaboratoire}
                onChange={(e) => setLabData({ ...labData, nomLaboratoire: e.target.value })}
                placeholder="Pharmaceutical Company XYZ"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactEmail" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Contact Email
                </Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={labData.contactEmail}
                  onChange={(e) => setLabData({ ...labData, contactEmail: e.target.value })}
                  placeholder="contact@laboratory.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telephone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Laboratory Phone
                </Label>
                <Input
                  id="telephone"
                  type="tel"
                  value={labData.telephone}
                  onChange={(e) => setLabData({ ...labData, telephone: e.target.value })}
                  placeholder="+33 1 23 45 67 89"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adresse">Laboratory Address</Label>
              <Textarea
                id="adresse"
                value={labData.adresse}
                onChange={(e) => setLabData({ ...labData, adresse: e.target.value })}
                placeholder="456 Business Park, City, Country"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button 
            onClick={handleSave} 
            disabled={isSaving}
            size="lg"
            className="gap-2"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Avatar Builder Dialog */}
      <AvatarBuilderDialog
        open={avatarBuilderOpen}
        onClose={() => setAvatarBuilderOpen(false)}
        initials={initials}
        initial={avatarConfig}
        onSave={handleAvatarSave}
      />
    </AppLayout>
  );
}
