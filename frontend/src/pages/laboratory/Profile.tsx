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
  Microscope, Stethoscope, Pencil, X,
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
  bgColor: '#0d9488',
  textColor: '#ffffff',
  type: 'initials',
  shape: 'circle',
};

const BG_COLORS = [
  '#0d9488', '#0891b2', '#2563eb', '#7c3aed',
  '#059669', '#d97706', '#dc2626', '#db2777',
  '#1d4ed8', '#0f766e', '#15803d', '#b45309',
  '#9f1239', '#4f46e5', '#6d28d9', '#334155',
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
      <DialogContent className="max-w-md" style={{ background: 'white', border: '1px solid rgba(13,148,136,0.2)', borderRadius: '16px', color: '#0f172a' }}>
        <DialogHeader>
          <DialogTitle style={{ color: '#0d9488' }}>Customize Your Avatar</DialogTitle>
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
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [avatarBuilderOpen, setAvatarBuilderOpen] = useState(false);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    phone: '',
    country: '',
    address: '',
  });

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
        throw new Error(json.error?.message || `Cloudinary error ${res.status}`);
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
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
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
    }
    setIsEditing(false);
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
    <AppLayout title="My Profile" subtitle="View and edit your laboratory account information" layoutVariant="laboratory-dashboard">
      <style>{`
        .lab-profile-pro .profile-card {
          background: white;
          border: 1px solid rgba(13,148,136,0.15);
          border-radius: 16px;
          box-shadow: 0 2px 12px rgba(13,148,136,0.08);
        }
        .lab-profile-pro input,
        .lab-profile-pro textarea {
          background: white !important;
          border-color: rgba(13,148,136,0.3) !important;
          color: #0f172a !important;
        }
        .lab-profile-pro input::placeholder,
        .lab-profile-pro textarea::placeholder {
          color: #94a3b8 !important;
        }
        .lab-profile-pro input:disabled,
        .lab-profile-pro textarea:disabled {
          background: rgba(13,148,136,0.04) !important;
          color: #64748b !important;
        }
        .lab-profile-pro label {
          color: #0e7490;
        }
      `}</style>

      <div className="lab-profile-pro max-w-3xl mx-auto space-y-6 animate-fade-in">

        {/* Hidden file input for photo upload */}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          id="lab-avatar-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handlePhotoUpload(file);
            e.target.value = '';
          }}
        />

        {/* Profile Header Card */}
        <Card className="profile-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-6">
              {/* Avatar with hover overlay */}
              <div className="relative group shrink-0">
                {isUploading ? (
                  <div
                    className="flex items-center justify-center bg-gray-100"
                    style={{ width: 80, height: 80, borderRadius: avatarConfig.shape === 'square' ? '18%' : '50%' }}
                  >
                    <Loader2 className="w-7 h-7 animate-spin text-primary" />
                  </div>
                ) : (
                  <AvatarDisplay config={avatarConfig} initials={initials} size={80} photoUrl={photoUrl} />
                )}
                {!isUploading && (
                  <label
                    htmlFor="lab-avatar-file-input"
                    className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    style={{ borderRadius: avatarConfig.shape === 'square' ? '18%' : '50%' }}
                    title="Upload photo"
                  >
                    <Camera className="w-5 h-5 text-white" />
                  </label>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="text-2xl font-semibold" style={{ color: '#0f172a' }}>
                  {formData.prenom} {formData.nom}
                </h2>
                <p className="text-sm truncate" style={{ color: '#475569' }}>{formData.email}</p>
                <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>Laboratory</p>
                {/* Action links */}
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <label
                    htmlFor="lab-avatar-file-input"
                    className="text-xs text-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                    {isUploading ? 'Uploading...' : 'Upload photo'}
                  </label>
                  <span style={{ color: '#94a3b8' }}>|</span>
                  <button
                    type="button"
                    onClick={() => setAvatarBuilderOpen(true)}
                    className="text-xs hover:underline flex items-center gap-1"
                    style={{ color: '#64748b' }}
                  >
                    <Camera className="w-3 h-3" />
                    Customize avatar
                  </button>
                  {photoUrl && (
                    <>
                      <span style={{ color: '#94a3b8' }}>|</span>
                      <button
                        type="button"
                        onClick={handleDeletePhoto}
                        className="text-xs text-destructive hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove photo
                      </button>
                    </>
                  )}
                </div>
              </div>

              <Button
                variant={isEditing ? 'outline' : 'default'}
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                disabled={isSaving}
                className="gap-2 shrink-0"
              >
                {isEditing ? (
                  <>
                    <Save className="w-4 h-4" />
                    Save
                  </>
                ) : (
                  <>
                    <Pencil className="w-4 h-4" />
                    Edit
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Avatar Builder Dialog */}
        <AvatarBuilderDialog
          open={avatarBuilderOpen}
          onClose={() => setAvatarBuilderOpen(false)}
          initials={initials}
          initial={avatarConfig}
          onSave={handleAvatarSave}
        />

        {/* Personal Information */}
        <Card className="profile-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2" style={{ color: '#0e7490' }}>
              <User className="w-5 h-5" style={{ color: '#0891b2' }} />
              Personal Information
            </CardTitle>
            <CardDescription style={{ color: '#64748b' }}>Your identity and contact details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prenom" className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                  First Name
                </Label>
                <Input
                  id="prenom"
                  value={formData.prenom}
                  onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  disabled={!isEditing}
                  placeholder="John"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nom" className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                  Last Name
                </Label>
                <Input
                  id="nom"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  disabled={!isEditing}
                  placeholder="Doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={true}
                  placeholder="john.doe@example.com"
                />
                <p className="text-xs" style={{ color: '#94a3b8' }}>Email cannot be changed</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                  Phone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={!isEditing}
                  placeholder="+33 1 23 45 67 89"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country" className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                  Country
                </Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  disabled={!isEditing}
                  placeholder="France"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address" className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                  Address
                </Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  disabled={!isEditing}
                  placeholder="123 Main St, City, Country"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Laboratory Information */}
        <Card className="profile-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2" style={{ color: '#0e7490' }}>
              <Building2 className="w-5 h-5" style={{ color: '#0891b2' }} />
              Laboratory Information
            </CardTitle>
            <CardDescription style={{ color: '#64748b' }}>Your laboratory details and contact information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nomLaboratoire" className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                Laboratory Name
              </Label>
              <Input
                id="nomLaboratoire"
                value={labData.nomLaboratoire}
                onChange={(e) => setLabData({ ...labData, nomLaboratoire: e.target.value })}
                disabled={!isEditing}
                placeholder="Pharmaceutical Company XYZ"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactEmail" className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                  Contact Email
                </Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={labData.contactEmail}
                  onChange={(e) => setLabData({ ...labData, contactEmail: e.target.value })}
                  disabled={!isEditing}
                  placeholder="contact@laboratory.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telephone" className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                  Laboratory Phone
                </Label>
                <Input
                  id="telephone"
                  type="tel"
                  value={labData.telephone}
                  onChange={(e) => setLabData({ ...labData, telephone: e.target.value })}
                  disabled={!isEditing}
                  placeholder="+33 1 23 45 67 89"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adresse" className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                Laboratory Address
              </Label>
              <Textarea
                id="adresse"
                value={labData.adresse}
                onChange={(e) => setLabData({ ...labData, adresse: e.target.value })}
                disabled={!isEditing}
                placeholder="456 Business Park, City, Country"
                rows={3}
                className="resize-none"
              />
            </div>
          </CardContent>
        </Card>

        {isEditing && (
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>
            <Button onClick={handleSave} className="gap-2" disabled={isSaving}>
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
