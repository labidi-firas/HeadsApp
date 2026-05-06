import { useState, useEffect } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  User, Mail, Phone, MapPin, Building2, Save, Pencil, Briefcase, FileText,
  Users, Camera, Heart, Star, Smile, Zap, Shield, Globe, Sun, Moon, Leaf,
  Music, Coffee, Book, Flame, Award, Activity, Microscope, Stethoscope,
  CheckCircle, Upload, Trash2, Loader2, Sparkles, X,
} from 'lucide-react';
import axiosInstance from '@/lib/axios';

// ─── Avatar types ─────────────────────────────────────────────────────────────

interface AvatarConfig {
  bgColor: string;
  textColor: string;
  /** 'initials' = show user initials, 'icon' = show a Lucide icon, 'emoji' = show emoji char */
  type: 'initials' | 'icon' | 'emoji';
  icon?: string;   // name of a Lucide icon
  emoji?: string;  // emoji character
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
  { name: 'User',        component: User },
  { name: 'Heart',       component: Heart },
  { name: 'Star',        component: Star },
  { name: 'Smile',       component: Smile },
  { name: 'Zap',         component: Zap },
  { name: 'Shield',      component: Shield },
  { name: 'Globe',       component: Globe },
  { name: 'Sun',         component: Sun },
  { name: 'Moon',        component: Moon },
  { name: 'Leaf',        component: Leaf },
  { name: 'Music',       component: Music },
  { name: 'Coffee',      component: Coffee },
  { name: 'Book',        component: Book },
  { name: 'Flame',       component: Flame },
  { name: 'Award',       component: Award },
  { name: 'Activity',    component: Activity },
  { name: 'Microscope',  component: Microscope },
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

async function createImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', reject);
    image.src = src;
  });
}

async function getCroppedFile(
  imageSrc: string,
  pixelCrop: Area,
  fileName: string,
  mimeType: string,
): Promise<File> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Could not prepare the cropped image.');
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  context.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Could not crop the image.'));
    }, mimeType || 'image/jpeg', 0.95);
  });

  const baseName = fileName.replace(/\.[^.]+$/, '') || 'profile-photo';
  const extension = (mimeType || 'image/jpeg').split('/')[1] || 'jpg';
  return new File([blob], `${baseName}-cropped.${extension}`, { type: mimeType || 'image/jpeg' });
}

// ─── Avatar renderer ──────────────────────────────────────────────────────────

const CLOUDINARY_CLOUD = 'dtyhd43m1';
const CLOUDINARY_PRESET = 'headsapp'; // must match exactly (case-sensitive) in Cloudinary dashboard

function AvatarDisplay({
  config, initials, size = 80, className = '', photoUrl,
}: {
  config: AvatarConfig; initials: string; size?: number; className?: string; photoUrl?: string | null;
}) {
  const radius = config.shape === 'circle' ? '50%' : '18%';
  const iconSize = size * 0.45;

  // Real photo takes priority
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
      return (
        <span style={{ fontSize: size * 0.42, lineHeight: 1 }}>{config.emoji}</span>
      );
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
        width: size,
        height: size,
        borderRadius: radius,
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
      <DialogContent className="max-w-md" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px', color: '#0f172a' }}>
        <DialogHeader>
          <DialogTitle style={{ color: '#0e7490' }}>Customize Your Avatar</DialogTitle>
        </DialogHeader>

        {/* Live preview */}
        <div className="flex justify-center py-4">
          <AvatarDisplay config={cfg} initials={initials} size={96} />
        </div>

        {/* Type tabs */}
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

        {/* Icon picker */}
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

        {/* Emoji picker */}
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

        {/* Background color */}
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

        {/* Text / icon color */}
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

        {/* Shape */}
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

        {/* Actions */}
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

function PhotoCropDialog({
  open,
  imageSrc,
  fileName,
  mimeType,
  crop,
  zoom,
  onCropChange,
  onZoomChange,
  onCropComplete,
  onClose,
  onSave,
  saving,
}: {
  open: boolean;
  imageSrc: string | null;
  fileName: string;
  mimeType: string;
  crop: { x: number; y: number };
  zoom: number;
  onCropChange: (value: { x: number; y: number }) => void;
  onZoomChange: (value: number) => void;
  onCropComplete: (_croppedArea: Area, croppedAreaPixels: Area) => void;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) onClose(); }}>
      <DialogContent className="max-w-2xl" style={{ background: 'white', border: '1px solid rgba(148,163,184,0.22)', borderRadius: '18px', color: '#0f172a' }}>
        <DialogHeader>
          <DialogTitle style={{ color: '#0f172a' }}>Crop your profile photo</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative w-full h-[360px] overflow-hidden rounded-2xl bg-slate-100 border border-slate-200">
            {imageSrc && (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={onCropChange}
                onZoomChange={onZoomChange}
                onCropComplete={onCropComplete}
              />
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Zoom</span>
              <span>{Math.round(zoom * 100)}%</span>
            </div>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => onZoomChange(Number(event.target.value))}
              className="w-full"
            />
          </div>

          <div className="text-xs text-slate-500 flex items-center justify-between gap-3">
            <span>{fileName}</span>
            <span>{mimeType}</span>
          </div>

          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button onClick={onSave} disabled={saving || !imageSrc} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Save cropped photo
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Profile Page ────────────────────────────────────────────────────────

export default function ParticipantProfile() {
  const { user, setUser, refreshUser } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPreviewOpen, setAiPreviewOpen] = useState(false);
  const [aiPreviewBase64, setAiPreviewBase64] = useState<string | null>(null);
  const [aiPreviewMime, setAiPreviewMime] = useState<string>('image/png');
  const [aiApplying, setAiApplying] = useState(false);
  const [avatarBuilderOpen, setAvatarBuilderOpen] = useState(false);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState('profile-photo.jpg');
  const [cropMimeType, setCropMimeType] = useState('image/jpeg');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    phone: '',
    country: '',
    address: '',
    biographie: '',
    specialite: '',
    fonction: '',
    association: '',
  });

  // Load user data on mount
  useEffect(() => {
    if (user) {
      setFormData({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        phone: user.phone || '',
        country: user.country || '',
        address: user.address || '',
        biographie: user.biographie || '',
        specialite: user.specialite || '',
        fonction: user.fonction || '',
        association: user.association || '',
      });
      setAvatarConfig(loadAvatarConfig(user.id));
      setPhotoUrl(user.image || null);
    }
  }, [user]);

  const initials = `${formData.prenom?.[0] || ''}${formData.nom?.[0] || ''}`.toUpperCase() || 'U';

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAvatarSave = (cfg: AvatarConfig) => {
    if (!user) return;
    saveAvatarConfig(user.id, cfg);
    setAvatarConfig(cfg);
    toast({ title: 'Avatar updated!', description: 'Your new avatar has been saved.' });
  };

  /** Upload file to Cloudinary then save URL to backend */
  const uploadPhotoFile = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please select an image file.', variant: 'destructive' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Image must be under 5 MB.', variant: 'destructive' });
      return;
    }

    setIsUploading(true);
    try {
      // 1. Upload to Cloudinary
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

      // 2. Save URL to backend
      await axiosInstance.put('/auth/profile', { image: url });

      // 3. Sync latest user from backend (includes image)
      await refreshUser();
      setPhotoUrl(url);
      toast({ title: '✅ Photo uploaded!', description: 'Your profile photo has been updated.' });
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message || 'Could not upload photo.', variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  const handlePhotoUpload = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please select an image file.', variant: 'destructive' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Image must be under 5 MB.', variant: 'destructive' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setCropImageSrc(reader.result as string);
      setCropFileName(file.name || 'profile-photo.jpg');
      setCropMimeType(file.type || 'image/jpeg');
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setCropDialogOpen(true);
    };
    reader.onerror = () => {
      toast({ title: 'Error', description: 'Could not read the selected image.', variant: 'destructive' });
    };
    reader.readAsDataURL(file);
  };

  const handleCropSave = async () => {
    if (!cropImageSrc || !croppedAreaPixels) {
      toast({ title: 'Crop not ready', description: 'Please adjust the crop and try again.', variant: 'destructive' });
      return;
    }

    setIsCropping(true);
    try {
      const croppedFile = await getCroppedFile(cropImageSrc, croppedAreaPixels, cropFileName, cropMimeType);
      await uploadPhotoFile(croppedFile);
      setCropDialogOpen(false);
      setCropImageSrc(null);
    } catch (err: any) {
      toast({ title: 'Crop failed', description: err.message || 'Could not crop photo.', variant: 'destructive' });
    } finally {
      setIsCropping(false);
    }
  };

  /** Remove photo */
  const handleRemovePhoto = async () => {
    try {
      await axiosInstance.put('/auth/profile', { image: null });
      await refreshUser();
      setPhotoUrl(null);
      toast({ title: 'Photo removed', description: 'Your profile photo has been removed.' });
    } catch {
      toast({ title: 'Error', description: 'Could not remove photo.', variant: 'destructive' });
    }
  };

  /** Generate AI cartoon avatar from a photo using Gemini */
  const handleAiAvatarUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please select an image.', variant: 'destructive' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Image must be under 10 MB.', variant: 'destructive' });
      return;
    }
    setAiGenerating(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => { resolve((reader.result as string).split(',')[1]); };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await axiosInstance.post('/auth/generate-avatar', { imageBase64: base64, mimeType: file.type });
      if (!res.data.success) throw new Error(res.data.message || 'Generation failed');
      setAiPreviewBase64(res.data.imageBase64);
      setAiPreviewMime(res.data.mimeType || 'image/png');
      setAiPreviewOpen(true);
    } catch (err: any) {
      toast({
        title: 'AI Avatar failed',
        description: err?.response?.data?.message || err.message || 'Could not generate avatar.',
        variant: 'destructive',
      });
    } finally {
      setAiGenerating(false);
    }
  };

  /** Apply AI avatar: upload to Cloudinary and save to backend */
  const handleAiAvatarApply = async () => {
    if (!aiPreviewBase64) return;
    setAiApplying(true);
    try {
      const byteChars = atob(aiPreviewBase64);
      const byteArr = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteArr[i] = byteChars.charCodeAt(i);
      const blob = new Blob([byteArr], { type: aiPreviewMime });
      const ext = aiPreviewMime.split('/')[1] || 'png';
      const imgFile = new File([blob], `ai-avatar.${ext}`, { type: aiPreviewMime });

      const fd = new FormData();
      fd.append('file', imgFile);
      fd.append('upload_preset', CLOUDINARY_PRESET);
      const cldRes = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, { method: 'POST', body: fd });
      const cldJson = await cldRes.json();
      if (!cldRes.ok || !cldJson.secure_url) throw new Error(cldJson.error?.message || 'Cloudinary upload failed');

      await axiosInstance.put('/auth/profile', { image: cldJson.secure_url });
      await refreshUser();
      setPhotoUrl(cldJson.secure_url);
      setAiPreviewOpen(false);
      setAiPreviewBase64(null);
      toast({ title: '✨ AI Avatar applied!', description: 'Your new cartoon avatar has been saved.' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Could not apply avatar.', variant: 'destructive' });
    } finally {
      setAiApplying(false);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const response = await axiosInstance.put('/auth/profile', formData);
      
      if (response.data.success) {
        await refreshUser();
        setIsEditing(false);
        toast({
          title: 'Profile Updated',
          description: 'Your information has been saved successfully.',
        });
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update profile',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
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
        biographie: user.biographie || '',
        specialite: user.specialite || '',
        fonction: user.fonction || '',
        association: user.association || '',
      });
    }
    setIsEditing(false);
  };

  return (
    <AppLayout title="My Profile" subtitle="View and edit your personal information" layoutVariant="participant-dashboard">
      <style>{`
        .participant-profile-pro .profile-card {
          background: white;
          border: 1px solid rgba(8,145,178,0.15);
          border-radius: 16px;
          box-shadow: 0 2px 12px rgba(8,145,178,0.08);
        }
        .participant-profile-pro input,
        .participant-profile-pro textarea {
          background: white !important;
          border-color: rgba(8,145,178,0.3) !important;
          color: #0f172a !important;
        }
        .participant-profile-pro input::placeholder,
        .participant-profile-pro textarea::placeholder {
          color: #94a3b8 !important;
        }
        .participant-profile-pro input:disabled,
        .participant-profile-pro textarea:disabled {
          background: rgba(8,145,178,0.04) !important;
          color: #64748b !important;
        }
        .participant-profile-pro label {
          color: #0e7490;
        }
      `}</style>

      <div className="participant-profile-pro max-w-3xl mx-auto space-y-6 animate-fade-in">

        {/* Hidden file input for photo upload */}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          id="avatar-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handlePhotoUpload(file);
            e.target.value = '';
          }}
        />
        {/* Hidden file input for AI avatar generation */}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          id="ai-avatar-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleAiAvatarUpload(file);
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
                {/* Hover overlay - click to upload */}
                {!isUploading && (
                  <label
                    htmlFor="avatar-file-input"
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
                <p className="text-xs mt-0.5 capitalize" style={{ color: '#64748b' }}>{user?.role?.toLowerCase() || 'Participant'}</p>
                {/* Action links */}
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <label
                    htmlFor="avatar-file-input"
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
                  <span style={{ color: '#94a3b8' }}>|</span>
                  <label
                    htmlFor="ai-avatar-file-input"
                    className="text-xs text-purple-600 hover:text-purple-800 hover:underline flex items-center gap-1 cursor-pointer"
                    title="Upload your photo — AI will generate a cartoon avatar"
                  >
                    {aiGenerating
                      ? <><Loader2 className="w-3 h-3 animate-spin" />Generating...</>
                      : <><Sparkles className="w-3 h-3" />AI Avatar</>}
                  </label>
                  {photoUrl && (
                    <>
                      <span style={{ color: '#94a3b8' }}>|</span>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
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
                disabled={isLoading}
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
        <PhotoCropDialog
          open={cropDialogOpen}
          imageSrc={cropImageSrc}
          fileName={cropFileName}
          mimeType={cropMimeType}
          crop={crop}
          zoom={zoom}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, croppedPixels) => setCroppedAreaPixels(croppedPixels)}
          onClose={() => {
            if (!isCropping) {
              setCropDialogOpen(false);
              setCropImageSrc(null);
            }
          }}
          onSave={handleCropSave}
          saving={isCropping || isUploading}
        />

        {/* Avatar Builder Dialog */}
        <AvatarBuilderDialog
          open={avatarBuilderOpen}
          onClose={() => setAvatarBuilderOpen(false)}
          initials={initials}
          initial={avatarConfig}
          onSave={handleAvatarSave}
        />

        {/* AI Avatar Preview Dialog */}
        <Dialog open={aiPreviewOpen} onOpenChange={(v) => { if (!v) { setAiPreviewOpen(false); setAiPreviewBase64(null); } }}>
          <DialogContent className="max-w-sm" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px', color: '#0f172a' }}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2" style={{ color: '#0e7490' }}>
                <Sparkles className="w-5 h-5 text-purple-500" />
                Your AI-Generated Avatar
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              {aiPreviewBase64 && (
                <img
                  src={`data:${aiPreviewMime};base64,${aiPreviewBase64}`}
                  alt="AI Avatar preview"
                  className="w-48 h-48 rounded-full object-cover border-4 border-purple-200 shadow-lg"
                />
              )}
              <p className="text-sm text-center text-muted-foreground">
                This cartoon avatar was generated from your photo. Apply it as your profile picture?
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setAiPreviewOpen(false); setAiPreviewBase64(null); }}
                disabled={aiApplying}
              >
                <X className="w-4 h-4 mr-1" /> Discard
              </Button>
              <Button
                className="flex-1 bg-purple-600 hover:bg-purple-700"
                onClick={handleAiAvatarApply}
                disabled={aiApplying}
              >
                {aiApplying
                  ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />Saving...</>
                  : <><Sparkles className="w-4 h-4 mr-1" />Apply Avatar</>}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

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
                  onChange={(e) => handleChange('prenom', e.target.value)}
                  disabled={!isEditing}
                  placeholder="First name"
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
                  onChange={(e) => handleChange('nom', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Last name"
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
                  onChange={(e) => handleChange('email', e.target.value)}
                  disabled={true}
                  placeholder="email@example.com"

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
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  disabled={!isEditing}
                  placeholder="+216 XX XXX XXX"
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
                  onChange={(e) => handleChange('country', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Tunisia"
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
                  onChange={(e) => handleChange('address', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Tunis, Tunisia"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card className="profile-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2" style={{ color: '#0e7490' }}>
              <Building2 className="w-5 h-5" style={{ color: '#0891b2' }} />
              Professional Information
            </CardTitle>
            <CardDescription style={{ color: '#64748b' }}>Your specialty and work details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="specialite" className="flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
                  Specialty
                </Label>
                <Input
                  id="specialite"
                  value={formData.specialite}
                  onChange={(e) => handleChange('specialite', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Cardiology"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fonction" className="flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
                  Function/Position
                </Label>
                <Input
                  id="fonction"
                  value={formData.fonction}
                  onChange={(e) => handleChange('fonction', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Doctor"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="association" className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-muted-foreground" />
                  Organization/Association
                </Label>
                <Input
                  id="association"
                  value={formData.association}
                  onChange={(e) => handleChange('association', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Medical Association Name"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Biography */}
        <Card className="profile-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2" style={{ color: '#0e7490' }}>
              <FileText className="w-5 h-5" style={{ color: '#0891b2' }} />
              Biography
            </CardTitle>
            <CardDescription style={{ color: '#64748b' }}>Tell us about yourself</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              id="biographie"
              value={formData.biographie}
              onChange={(e) => handleChange('biographie', e.target.value)}
              disabled={!isEditing}
              placeholder="Write a short biography about yourself..."
              rows={4}
              className="resize-none"
            />
          </CardContent>
        </Card>

        {isEditing && (
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleCancel} disabled={isLoading}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="gap-2" disabled={isLoading}>
              <Save className="w-4 h-4" />
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
