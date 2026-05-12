import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { SponsorshipTable } from '@/components/sponsorship/SponsorshipTable';
import { MatchComparison } from '@/components/sponsorship/MatchComparison';
import { Sponsorship, Event } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Plus, Upload, ArrowLeft, CheckCircle, XCircle, Edit, Loader2, Trash2,
  Save, Download, FileText, Brain, Search, Badge, Sparkles, Activity,
  Users, Calendar, MapPin, ChevronRight, Zap, Shield, Clock, TrendingUp,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  getPrisesEnChargeByLab, deletePriseEnCharge, updatePriseEnCharge,
  bulkDeletePrisesEnCharge, runAIMatching, bulkRunAIMatching,
  sendAIFeedback, getAIModelStatus, sendBadge,
  type AIMatchResult, type ModelStatus,
} from '@/lib/api/prisesEnCharge';
import { getEventById, getAllEvents } from '@/lib/api/events';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/* ─── unchanged Cloudinary / logo helpers ──────────────────────────────── */
const CLOUDINARY_CLOUD = 'dtyhd43m1';
const CLOUDINARY_PRESET = 'headsapp';
const PDF_LOGO_CACHE_KEY = 'headsapp_pdf_logo_url';
const PDF_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/></svg>`;
const toB64 = (v: string) => { const b = new TextEncoder().encode(v); let s = ''; b.forEach((x) => (s += String.fromCharCode(x))); return window.btoa(s); };
const uploadPdfLogo = async (): Promise<string | null> => { const c = localStorage.getItem(PDF_LOGO_CACHE_KEY); if (c) return c; try { const f = new FormData(); f.append('file', `data:image/svg+xml;base64,${toB64(PDF_LOGO_SVG)}`); f.append('upload_preset', CLOUDINARY_PRESET); f.append('folder', 'headsapp'); f.append('public_id', 'stethoscope_pdf_logo'); f.append('overwrite', 'true'); const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, { method: 'POST', body: f }); if (!r.ok) throw 0; const j = await r.json(); if (!j?.secure_url) throw 0; localStorage.setItem(PDF_LOGO_CACHE_KEY, j.secure_url); return j.secure_url; } catch { return null; } };
const imgToDataUrl = (url: string): Promise<string> => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); res(c.toDataURL('image/png')); }; i.onerror = rej; i.src = url; });
const svgToDataUrl = (svg: string): Promise<string> => new Promise((res, rej) => { const bl = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }); const o = URL.createObjectURL(bl); const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); URL.revokeObjectURL(o); res(c.toDataURL('image/png')); }; i.onerror = () => { URL.revokeObjectURL(o); rej(new Error()); }; i.src = o; });

const editSchema = z.object({
  prenom: z.string().min(2, 'Min 2 chars'),
  nom: z.string().min(2, 'Min 2 chars'),
  dateNaissance: z.string().optional(),
  carteIdentite: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  specialite: z.string().optional(),
});

/* ─── Design tokens ─────────────────────────────────────────────────────── */
const T = {
  teal:         '#0891b2',
  tealDark:     '#0e7490',
  tealLight:    '#ecfeff',
  tealBorder:   '#a5f3fc',
  tealText:     '#164e63',
  green:        '#059669',
  greenLight:   '#ecfdf5',
  greenBorder:  '#6ee7b7',
  greenText:    '#064e3b',
  amber:        '#d97706',
  amberLight:   '#fffbeb',
  amberBorder:  '#fcd34d',
  amberText:    '#78350f',
  red:          '#dc2626',
  redLight:     '#fef2f2',
  redBorder:    '#fca5a5',
  redText:      '#7f1d1d',
  violet:       '#7c3aed',
  violetLight:  '#f5f3ff',
  violetBorder: '#c4b5fd',
  violetText:   '#4c1d95',
  slate:        '#334155',
  muted:        '#64748b',
  border:       '#e2e8f0',
  borderLight:  '#f1f5f9',
  bg:           '#f8fafc',
  white:        '#ffffff',
  ink:          '#0f172a',
};

/* ─── Shared style strings (injected via <style>) ───────────────────────── */
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
*{box-sizing:border-box;}
body,button,input{font-family:'DM Sans',sans-serif;}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);}}
.fu {animation:fadeUp .38s ease both;}
.fu1{animation-delay:.07s;} .fu2{animation-delay:.14s;} .fu3{animation-delay:.21s;}
@keyframes spin{to{transform:rotate(360deg);}} .spin{animation:spin 1s linear infinite;}
@keyframes aiPulse{0%,100%{box-shadow:0 0 0 0 rgba(124,58,237,.2);}50%{box-shadow:0 0 0 6px rgba(124,58,237,0);}}
.ai-pulse{animation:aiPulse 2.4s ease-in-out infinite;}
.sp-input{background:#f8fafc;border:1.5px solid #e2e8f0;color:#0f172a;border-radius:10px;padding:10px 13px;font-size:14px;width:100%;outline:none;transition:border-color .2s;font-family:'DM Sans',sans-serif;}
.sp-input:focus{border-color:#0891b2;background:#fff;}
.sp-label{font-size:11px;font-weight:700;color:#64748b;letter-spacing:.07em;text-transform:uppercase;margin-bottom:5px;display:block;}
.evt-row:hover{background:#f0fdff!important;border-left:3px solid #0891b2!important;}
.evt-row{border-left:3px solid transparent;transition:background .15s,border-color .15s;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-track{background:#f1f5f9;}
::-webkit-scrollbar-thumb{background:#a5f3fc;border-radius:4px;}
`;

/* ─── Atom: KPI card ────────────────────────────────────────────────────── */
const KpiCard = ({ icon: Icon, label, value, color, bg, border }: any) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '14px 18px', borderRadius: 14, background: bg, border: `1.5px solid ${border}`, boxShadow: `0 2px 10px ${color}15`, flex: 1, minWidth: 120 }}>
    <div style={{ width: 42, height: 42, borderRadius: 11, background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={19} style={{ color }} />
    </div>
    <div>
      <div style={{ fontSize: 10, fontWeight: 700, color: T.muted, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: T.ink, lineHeight: 1, fontFamily: "'Syne',sans-serif" }}>{value}</div>
    </div>
  </div>
);

/* ─── Atom: Pill tag ─────────────────────────────────────────────────────── */
const Pill = ({ children, color, bg, border }: any) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, color, background: bg, border: `1px solid ${border}` }}>
    {children}
  </span>
);

/* ─── Atom: Styled button ────────────────────────────────────────────────── */
const Btn = ({ children, onClick, disabled, variant = 'primary', size = 'md', style: ex = {} }: any) => {
  const V: Record<string, any> = {
    primary: { bg: `linear-gradient(135deg,${T.tealDark},${T.teal})`, color: '#fff', border: 'none', shadow: `0 4px 14px ${T.teal}38` },
    teal:    { bg: `linear-gradient(135deg,${T.tealDark},${T.teal})`, color: '#fff', border: 'none', shadow: `0 4px 14px ${T.teal}38` },
    green:   { bg: `linear-gradient(135deg,#065f46,${T.green})`,      color: '#fff', border: 'none', shadow: `0 4px 14px ${T.green}30` },
    ghost:   { bg: T.white, color: T.slate, border: `1.5px solid ${T.border}`, shadow: '0 1px 4px rgba(0,0,0,0.05)' },
    danger:  { bg: `linear-gradient(135deg,#991b1b,${T.red})`,        color: '#fff', border: 'none', shadow: `0 4px 14px ${T.red}28` },
    ai:      { bg: `linear-gradient(135deg,#5b21b6,${T.violet})`,     color: '#fff', border: 'none', shadow: `0 4px 14px ${T.violet}35` },
    outline: { bg: 'transparent', color: T.tealDark, border: `1.5px solid ${T.tealBorder}`, shadow: 'none' },
  };
  const p = V[variant] || V.primary;
  const pad = size === 'sm' ? '7px 14px' : size === 'lg' ? '13px 28px' : '9px 18px';
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display: 'inline-flex', alignItems: 'center', gap: 7,
      padding: pad, borderRadius: 10, fontSize: size === 'sm' ? 12 : 13,
      fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.55 : 1, background: p.bg, color: p.color,
      border: p.border || 'none', boxShadow: p.shadow,
      transition: 'all .18s ease', whiteSpace: 'nowrap', ...ex,
    }}>
      {children}
    </button>
  );
};

/* ─── Atom: Section header row ───────────────────────────────────────────── */
const SectionHead = ({ title, subtitle, icon: Icon, color = T.teal }: any) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 0 }}>
    <div style={{ width: 38, height: 38, borderRadius: 10, background: `linear-gradient(135deg,${color}cc,${color})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={17} style={{ color: '#fff' }} />
    </div>
    <div>
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 15, fontWeight: 700, color: T.ink, lineHeight: 1.2 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: T.muted, marginTop: 1 }}>{subtitle}</div>}
    </div>
  </div>
);

/* ════════════════════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════════════════════ */
export default function Sponsorships() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [sponsorships, setSponsorships] = useState<Sponsorship[]>([]);
  const [event, setEvent] = useState<Event | null>(null);
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [eventSearch, setEventSearch] = useState('');
  const eventId = searchParams.get('eventId');
  const refreshParam = searchParams.get('refresh');

  const [selectedSponsorship, setSelectedSponsorship] = useState<Sponsorship | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingSponsorship, setDeletingSponsorship] = useState<Sponsorship | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[]>([]);
  const [isRunningAI, setIsRunningAI] = useState(false);
  const [isBulkRunningAI, setIsBulkRunningAI] = useState(false);
  const [aiResult, setAiResult] = useState<AIMatchResult | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);
  const [isSendingBadge, setIsSendingBadge] = useState(false);
  const [badgeSentIds, setBadgeSentIds] = useState<Set<string>>(new Set());

  const editForm = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    defaultValues: { prenom: '', nom: '', dateNaissance: '', carteIdentite: '', email: '', specialite: '' },
  });

  /* ── data loaders (unchanged logic) ── */
  useEffect(() => {
    (async () => {
      setIsLoadingEvents(true);
      try { const r = await getAllEvents({ limit: 100 }); setAllEvents(r.events); }
      catch { toast.error('Error loading events'); }
      finally { setIsLoadingEvents(false); }
    })();
  }, []);

  useEffect(() => {
    if (!eventId) { setEvent(null); return; }
    getEventById(eventId).then(setEvent).catch(() => toast.error('Error loading event'));
  }, [eventId]);

  useEffect(() => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) { setIsLoading(false); return; }
    setIsLoading(true);
    getPrisesEnChargeByLab(labId, { eventId: eventId || undefined })
      .then((pecs: any[]) => {
        setSponsorships(pecs.map(pec => {
          const best = pec.correspondances?.length
            ? [...pec.correspondances].sort((a: any, b: any) => (b.score || 0) - (a.score || 0))[0] : null;
          const reg = best?.eventRegistration;
          return {
            id: pec.id, eventId: pec.eventId, laboratoryId: pec.laboratoireId,
            participant: { id: pec.id, prenom: pec.prenom, nom: pec.nom, dateOfBirth: pec.dateNaissance || '', identityCard: pec.carteIdentite || '', email: pec.email || '', specialty: pec.specialite || '', telephone: pec.telephone || '', ville: pec.ville || '', codePostal: pec.codePostal || '', adresse: pec.adresse || '', institution: pec.institution || '', fonction: pec.fonction || '', notes: pec.notes || '' },
            matchedParticipant: reg ? { id: reg.id, prenom: reg.prenom, nom: reg.nom, dateOfBirth: reg.dateNaissance ? new Date(reg.dateNaissance).toLocaleDateString('fr-FR') : '', identityCard: reg.carteIdentite || '', email: reg.email || '', specialty: reg.specialty || '' } : undefined,
            status: (pec.statut === 'VALIDE' || pec.statut === 'valide') ? 'validated' : (pec.statut === 'REJETE' || pec.statut === 'rejete') ? 'rejected' : 'pending',
            similarityScore: pec.scoreSimilarite || 0,
            matchDetails: best ? { nameScore: Math.round((best.scoreNom || 0) * 100), dateOfBirthScore: Math.round((best.scoreDateNaissance || 0) * 100), identityCardScore: Math.round((best.scoreCIN || 0) * 100), overallScore: Math.round((best.score || 0) * 100), explanation: best.score >= 0.85 ? 'High confidence match — identity confirmed' : best.score >= 0.6 ? 'Partial match — manual verification recommended' : 'Low match — insufficient data' } : { nameScore: 0, dateOfBirthScore: 0, identityCardScore: 0, overallScore: 0, explanation: 'No AI analysis yet.' },
            createdAt: pec.dateCreation,
          } as Sponsorship;
        }));
        getAIModelStatus().then(setModelStatus).catch(() => {});
      })
      .catch(() => toast.error('Error loading declarations'))
      .finally(() => {
        setIsLoading(false);
        if (refreshParam) { const p = new URLSearchParams(searchParams); p.delete('refresh'); setSearchParams(p, { replace: true }); }
      });
  }, [user?.laboratoireId, user?.laboratoire?.id, eventId, refreshParam]);

  /* ── actions ── */
  const handleViewDetails = (s: Sponsorship) => { setSelectedSponsorship(s); setAiResult(null); setIsDetailOpen(true); };

  const handleRunAI = async () => {
    if (!selectedSponsorship) return;
    setIsRunningAI(true);
    try {
      const result = await runAIMatching(selectedSponsorship.id);
      setAiResult(result);
      const b = result.bestMatch;
      const det = b
        ? { nameScore: b.scoreNom, dateOfBirthScore: b.scoreDateNaissance, identityCardScore: b.scoreCIN, overallScore: b.overall, explanation: b.overall >= 85 ? 'High confidence match — identity confirmed' : b.overall >= 60 ? 'Partial match — manual verification recommended' : 'Low match — insufficient data' }
        : { nameScore: 0, dateOfBirthScore: 0, identityCardScore: 0, overallScore: 0, explanation: 'No match found.' };
      const matched = b ? { id: b.eventRegistration.id, prenom: b.eventRegistration.prenom, nom: b.eventRegistration.nom, dateOfBirth: b.eventRegistration.dateNaissance ? new Date(b.eventRegistration.dateNaissance).toLocaleDateString('fr-FR') : '', identityCard: b.eventRegistration.carteIdentite || '', email: b.eventRegistration.email || '', specialty: b.eventRegistration.specialty || '' } : undefined;
      const upd = { ...selectedSponsorship, similarityScore: result.bestScore, matchDetails: det, matchedParticipant: matched };
      setSelectedSponsorship(upd); setSponsorships(prev => prev.map(s => s.id === upd.id ? { ...s, ...upd } : s));
      if (!b || result.bestScore < 30) toast.warning(`No match (${result.totalCandidates} candidates)`);
      else toast.success(`AI: ${result.bestScore >= 85 ? 'High confidence' : result.bestScore >= 60 ? 'Partial match' : 'Low match'} — ${result.bestScore}%`);
    } catch (e: any) { toast.error(e?.response?.data?.message || 'AI error'); }
    finally { setIsRunningAI(false); }
  };

  const handleValidate = async () => {
    if (!selectedSponsorship) return;
    try {
      await updatePriseEnCharge(selectedSponsorship.id, { statut: 'valide' });
      const upd = { ...selectedSponsorship, status: 'validated' as const };
      setSponsorships(prev => prev.map(s => s.id === selectedSponsorship.id ? upd : s)); setSelectedSponsorship(upd);
      sendAIFeedback(selectedSponsorship.id, 1).then(() => getAIModelStatus().then(setModelStatus).catch(() => {})).catch(() => {});
      toast.success('Declaration validated');
    } catch { toast.error('Validation error'); }
  };

  const handleReject = async () => {
    if (!selectedSponsorship) return;
    try {
      await updatePriseEnCharge(selectedSponsorship.id, { statut: 'rejete' });
      setSponsorships(prev => prev.map(s => s.id === selectedSponsorship.id ? { ...s, status: 'rejected' } : s));
      sendAIFeedback(selectedSponsorship.id, 0).then(() => getAIModelStatus().then(setModelStatus).catch(() => {})).catch(() => {});
      toast.error('Declaration rejected'); setIsDetailOpen(false); setSelectedSponsorship(null);
    } catch { toast.error('Rejection error'); }
  };

  const handleSendBadge = async (s: Sponsorship) => {
    setIsSendingBadge(true);
    try { await sendBadge(s.id); setBadgeSentIds(prev => new Set(prev).add(s.id)); toast.success(`Badge sent to ${s.participant.email || 'participant'}`); }
    catch (e: any) { toast.error(e?.response?.data?.message || 'Badge send failed'); }
    finally { setIsSendingBadge(false); }
  };

  const handleBulkAI = async () => {
    if (!user?.laboratoireId) return;
    setIsBulkRunningAI(true);
    try {
      const eid = searchParams.get('eventId') || undefined;
      const result = await bulkRunAIMatching(user.laboratoireId, eid);
      const pecs = await getPrisesEnChargeByLab(user.laboratoireId, eid ? { eventId: eid } : undefined);
      setSponsorships(pecs.map((pec: any) => ({ id: pec.id, participant: { id: pec.id, prenom: pec.prenom, nom: pec.nom, dateOfBirth: pec.dateNaissance ? new Date(pec.dateNaissance).toLocaleDateString('fr-FR') : '', identityCard: pec.carteIdentite || '', email: pec.email || '', specialty: pec.specialite || '' }, matchedParticipant: pec.correspondances?.[0]?.eventRegistration ? { ...pec.correspondances[0].eventRegistration } : undefined, status: (pec.statut === 'VALIDE' || pec.statut === 'valide') ? 'validated' : (pec.statut === 'REJETE' || pec.statut === 'rejete') ? 'rejected' : 'pending', similarityScore: pec.scoreSimilarite || 0 } as any)));
      toast.success(`Analysis complete: ${result.processed}/${result.total} analyzed`);
    } catch { toast.error('Bulk AI failed'); }
    finally { setIsBulkRunningAI(false); }
  };

  const handleEdit = (s: Sponsorship) => { setSelectedSponsorship(s); editForm.reset({ prenom: s.participant.prenom, nom: s.participant.nom, dateNaissance: s.participant.dateOfBirth || '', carteIdentite: s.participant.identityCard || '', email: s.participant.email || '', specialite: s.participant.specialty || '' }); setIsEditOpen(true); };
  const handleDelete = (s: Sponsorship) => { setDeletingSponsorship(s); setIsDeleteOpen(true); };
  const confirmDelete = async () => { if (!deletingSponsorship) return; setIsDeleting(true); try { await deletePriseEnCharge(deletingSponsorship.id); setSponsorships(prev => prev.filter(s => s.id !== deletingSponsorship.id)); toast.success('Deleted'); setIsDeleteOpen(false); setDeletingSponsorship(null); } catch (e: any) { toast.error(e.response?.data?.message || 'Error'); } finally { setIsDeleting(false); } };
  const handleBulkDelete = (ids: string[]) => { setBulkDeleteIds(ids); setIsBulkDeleteOpen(true); };
  const confirmBulkDelete = async () => { if (!bulkDeleteIds.length) return; setIsDeleting(true); try { const r = await bulkDeletePrisesEnCharge(bulkDeleteIds); setSponsorships(prev => prev.filter(s => !bulkDeleteIds.includes(s.id))); toast.success(`${r.deletedCount} deleted`); setIsBulkDeleteOpen(false); setBulkDeleteIds([]); } catch (e: any) { toast.error(e.response?.data?.message || 'Error'); } finally { setIsDeleting(false); } };
  const onEditSubmit = async (values: z.infer<typeof editSchema>) => { if (!selectedSponsorship) return; setIsSaving(true); try { await updatePriseEnCharge(selectedSponsorship.id, { prenom: values.prenom, nom: values.nom, dateNaissance: values.dateNaissance || undefined, carteIdentite: values.carteIdentite || undefined, email: values.email || undefined, specialite: values.specialite || undefined }); setSponsorships(prev => prev.map(s => s.id === selectedSponsorship.id ? { ...s, participant: { ...s.participant, prenom: values.prenom, nom: values.nom, dateOfBirth: values.dateNaissance || '', identityCard: values.carteIdentite || '', email: values.email || '', specialty: values.specialite || '' } } : s)); toast.success('Updated'); setIsEditOpen(false); setSelectedSponsorship(null); } catch (e: any) { toast.error(e.response?.data?.message || 'Error'); } finally { setIsSaving(false); } };

  const getStatusLabel = (s: Sponsorship['status']) => s === 'validated' ? 'Approved' : s === 'rejected' ? 'Refused' : 'Pending';
  const getExportRows = () => sponsorships.map(s => ({ Event: event?.nom || '', Status: getStatusLabel(s.status), Prenom: s.participant.prenom || '', Nom: s.participant.nom || '', Email: s.participant.email || '', Telephone: s.participant.telephone || '', DateNaissance: s.participant.dateOfBirth || '', CarteIdentite: s.participant.identityCard || '', Specialite: s.participant.specialty || '', Fonction: s.participant.fonction || '', Institution: s.participant.institution || '', Ville: s.participant.ville || '', CodePostal: s.participant.codePostal || '', Adresse: s.participant.adresse || '', Notes: s.participant.notes || '', AIScore: s.similarityScore, CreatedAt: new Date(s.createdAt).toLocaleString('fr-FR') }));
  const handleExportExcel = () => { if (!sponsorships.length) { toast.error('No data'); return; } const ws = XLSX.utils.json_to_sheet(getExportRows()); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Sponsorships'); XLSX.writeFile(wb, `sponsorships_${(event?.nom || 'event').replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 40)}_${new Date().toISOString().split('T')[0]}.xlsx`); toast.success('Excel exported'); };
  const handleExportPdf = async () => { if (!sponsorships.length) { toast.error('No data'); return; } const rows = getExportRows(); const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }); let logo: string | null = null; try { const u = await uploadPdfLogo(); logo = u ? await imgToDataUrl(u) : await svgToDataUrl(PDF_LOGO_SVG); } catch {} doc.setFillColor(15, 118, 110); doc.rect(0, 0, 297, 34, 'F'); if (logo) { doc.setFillColor(255, 255, 255); doc.roundedRect(10, 6, 20, 20, 3, 3, 'F'); doc.addImage(logo, 'PNG', 13.5, 9.5, 13, 13); } doc.setTextColor(255, 255, 255); doc.setFontSize(18); doc.text('HeadsApp Sponsorship Report', 35, 14); doc.setFontSize(10); doc.text(`Event: ${event?.nom || ''}`, 35, 21); doc.text(`Generated: ${new Date().toLocaleString('fr-FR')}`, 35, 27); autoTable(doc, { startY: 44, head: [['Status', 'Prenom', 'Nom', 'Email', 'Telephone', 'Specialite', 'Fonction', 'Institution', 'AI Score']], body: rows.map(r => [r.Status, r.Prenom, r.Nom, r.Email, r.Telephone, r.Specialite, r.Fonction, r.Institution, String(r.AIScore)]), styles: { fontSize: 8 }, headStyles: { fillColor: [15, 118, 110] }, alternateRowStyles: { fillColor: [245, 247, 250] }, margin: { left: 10, right: 10 } }); doc.save(`sponsorships_${(event?.nom || 'event').replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 40)}_${new Date().toISOString().split('T')[0]}.pdf`); toast.success('PDF exported'); };

  const handleEventSelect = (id: string) => setSearchParams({ eventId: id });
  const getLocLabel = (e: Event) => { if (!e.location) return ''; if (typeof e.location === 'string') return e.location; return (e.location as any).name || (e.location as any).city || (e.location as any).address || ''; };
  const published = allEvents.filter(e => e.status === 'PUBLISHED');
  const norm = eventSearch.trim().toLowerCase();
  const filtered = norm ? published.filter(e => (e.nom?.toLowerCase() || '').includes(norm) || getLocLabel(e).toLowerCase().includes(norm)) : published;

  const total = sponsorships.length;
  const approved = sponsorships.filter(s => s.status === 'validated').length;
  const pending = sponsorships.filter(s => s.status === 'pending').length;
  const rejected = sponsorships.filter(s => s.status === 'rejected').length;

  /* ════════════════════════════════════════════════
     EVENT SELECTION SCREEN
  ════════════════════════════════════════════════ */
  if (!eventId) {
    return (
      <AppLayout title="Sponsorship Declarations" subtitle="Select an event" layoutVariant="laboratory-dashboard">
        <style>{GLOBAL_CSS}</style>
        <div style={{ minHeight: '100vh', background: `linear-gradient(160deg,${T.bg} 0%,${T.tealLight} 55%,#faf5ff 100%)`, padding: '48px 24px' }}>

          {/* Page hero */}
          <div className="fu" style={{ maxWidth: 620, margin: '0 auto 36px', textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 14px', borderRadius: 100, background: T.tealLight, border: `1px solid ${T.tealBorder}`, marginBottom: 18 }}>
              <Sparkles size={12} style={{ color: T.teal }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: T.tealDark, letterSpacing: '.07em', textTransform: 'uppercase' }}>HeadsApp Enterprise</span>
            </div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 34, fontWeight: 800, color: T.ink, lineHeight: 1.15, marginBottom: 10, letterSpacing: '-.02em' }}>
              Sponsorship <span style={{ color: T.tealDark }}>Command Center</span>
            </h1>
            <p style={{ fontSize: 15, color: T.muted, lineHeight: 1.7, maxWidth: 460, margin: '0 auto' }}>
              Choose a published event to manage declarations, run AI identity matching, and distribute access badges.
            </p>
          </div>

          {/* Selection card */}
          <div className="fu fu1" style={{ maxWidth: 620, margin: '0 auto' }}>
            <div style={{ background: T.white, borderRadius: 22, border: `1.5px solid ${T.border}`, boxShadow: `0 8px 40px rgba(8,145,178,0.09), 0 2px 8px rgba(0,0,0,0.04)`, overflow: 'hidden' }}>

              {/* Top accent bar */}
              <div style={{ height: 4, background: `linear-gradient(90deg,${T.tealDark},${T.teal} 50%,#a78bfa)` }} />

              <div style={{ padding: '28px 28px 24px' }}>
                {/* Card header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `linear-gradient(135deg,${T.tealDark},${T.teal})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 14px ${T.teal}38` }}>
                    <Calendar size={20} style={{ color: '#fff' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 17, fontWeight: 700, color: T.ink }}>Choose an Event</div>
                    <div style={{ fontSize: 13, color: T.muted }}>All published events are listed below</div>
                  </div>
                  {published.length > 0 && (
                    <div style={{ padding: '4px 12px', borderRadius: 20, background: T.tealLight, border: `1px solid ${T.tealBorder}`, fontSize: 12, fontWeight: 700, color: T.tealDark }}>
                      {published.length} events
                    </div>
                  )}
                </div>

                {/* Search */}
                <div style={{ position: 'relative', marginBottom: 14 }}>
                  <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: T.teal }} />
                  <input value={eventSearch} onChange={e => setEventSearch(e.target.value)} placeholder="Search by name or location…" className="sp-input" style={{ paddingLeft: 40 }} />
                </div>

                {/* Events list */}
                <div style={{ maxHeight: 340, overflowY: 'auto', borderRadius: 12, border: `1.5px solid ${T.border}`, background: T.bg }}>
                  {isLoadingEvents ? (
                    <div style={{ padding: 48, textAlign: 'center' }}>
                      <Loader2 size={22} className="spin" style={{ color: T.teal, display: 'block', margin: '0 auto 10px' }} />
                      <span style={{ color: T.muted, fontSize: 14 }}>Loading events…</span>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div style={{ padding: 48, textAlign: 'center', color: T.muted, fontSize: 14 }}>
                      {published.length === 0 ? 'No published events available' : 'No events match your search'}
                    </div>
                  ) : filtered.map((evt, i) => (
                    <button key={evt.id} type="button" className="evt-row" onClick={() => handleEventSelect(evt.id)}
                      style={{ width: '100%', textAlign: 'left', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 13, background: 'transparent', border: 'none', borderBottom: i < filtered.length - 1 ? `1px solid ${T.border}` : 'none', cursor: 'pointer' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 9, background: T.tealLight, border: `1px solid ${T.tealBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Activity size={15} style={{ color: T.teal }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: T.ink, fontSize: 14, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{evt.nom}</div>
                        <div style={{ fontSize: 12, color: T.muted, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={11} style={{ color: T.teal }} />{new Date(evt.dateDebut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                          {getLocLabel(evt) && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={11} style={{ color: T.teal }} />{getLocLabel(evt)}</span>}
                        </div>
                      </div>
                      <ChevronRight size={15} style={{ color: '#cbd5e1', flexShrink: 0 }} />
                    </button>
                  ))}
                </div>

                {/* Footnote */}
                <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 13px', borderRadius: 9, background: T.bg, border: `1px solid ${T.border}` }}>
                  <Shield size={13} style={{ color: T.muted, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: T.muted }}>Only published events are shown. Contact an admin to publish a new event.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  /* ════════════════════════════════════════════════
     MAIN DASHBOARD
  ════════════════════════════════════════════════ */
  return (
    <AppLayout title="Sponsorship Declarations" subtitle={event?.nom || 'Loading…'} layoutVariant="laboratory-dashboard">
      <style>{GLOBAL_CSS}</style>

      <div style={{ minHeight: '100vh', background: `linear-gradient(160deg,${T.bg} 0%,${T.tealLight} 55%,#faf5ff 100%)`, padding: '24px 28px 56px' }}>

        {/* ── Breadcrumb ── */}
        <div className="fu" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <Btn variant="ghost" size="sm" onClick={() => navigate('/laboratory/events')}>
            <ArrowLeft size={13} /> Back to Events
          </Btn>
          <span style={{ color: T.border, fontSize: 16 }}>›</span>
          <span style={{ fontSize: 13, color: T.muted }}>Sponsorship Declarations</span>
          {event && (<><span style={{ color: T.border, fontSize: 16 }}>›</span><span style={{ fontSize: 13, color: T.tealDark, fontWeight: 600 }}>{event.nom}</span></>)}
        </div>

        {/* ── Header card ── */}
        <div className="fu fu1" style={{
          borderRadius: 20, overflow: 'hidden', marginBottom: 18, position: 'relative',
          background: 'linear-gradient(135deg, #0f172a 0%, #134e4a 50%, #0c1445 100%)',
          boxShadow: '0 8px 40px rgba(8,145,178,0.18), 0 2px 8px rgba(0,0,0,0.12)',
        }}>
          {/* dot grid overlay */}
          <div style={{ position: 'absolute', inset: 0, opacity: 0.25, backgroundImage: 'radial-gradient(rgba(20,184,166,0.25) 1px, transparent 1px)', backgroundSize: '22px 22px', pointerEvents: 'none' }} />
          {/* top teal accent line */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg,#0891b2,#14b8a6 50%,#818cf8)', opacity: 0.9 }} />

          <div style={{ position: 'relative', padding: '26px 30px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>

            {/* Left: event identity */}
            <div style={{ flex: 1, minWidth: 240 }}>
              {/* pill badge */}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12, background: 'rgba(20,184,166,0.15)', border: '1px solid rgba(20,184,166,0.3)', borderRadius: 999, padding: '4px 12px' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#14b8a6', display: 'inline-block' }} />
                <span style={{ fontSize: 10, fontWeight: 700, color: '#14b8a6', letterSpacing: '.12em', textTransform: 'uppercase' }}>Sponsorship Console</span>
              </div>
              {/* event name */}
              <h2 style={{ fontSize: 24, fontWeight: 800, color: '#ffffff', margin: '0 0 6px', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                {event?.nom || 'Loading…'}
              </h2>
              {/* date · location */}
              {event && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  {event.dateDebut && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, color: 'rgba(148,163,184,0.9)', fontWeight: 500 }}>
                      <Calendar size={12} style={{ color: '#14b8a6' }} />
                      {new Date(event.dateDebut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  )}
                  {getLocLabel(event) && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, color: 'rgba(148,163,184,0.9)', fontWeight: 500 }}>
                      <MapPin size={12} style={{ color: '#14b8a6' }} />
                      {getLocLabel(event)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right: KPI glass tiles */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { icon: Users,       label: 'Total',    value: total,    accent: '#22d3ee' },
                { icon: CheckCircle, label: 'Approved', value: approved, accent: '#34d399' },
                { icon: Clock,       label: 'Pending',  value: pending,  accent: '#fbbf24' },
                { icon: XCircle,     label: 'Refused',  value: rejected, accent: '#f87171' },
              ].map(({ icon: Icon, label, value, accent }) => (
                <div key={label} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  padding: '14px 20px', borderRadius: 14, minWidth: 90, textAlign: 'center',
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  backdropFilter: 'blur(8px)',
                  boxShadow: `0 2px 12px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.08)`,
                }}>
                  <Icon size={15} style={{ color: accent, marginBottom: 6 }} />
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#fff', lineHeight: 1, marginBottom: 4, fontFamily: "'Syne',sans-serif" }}>{value}</div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(148,163,184,0.8)', textTransform: 'uppercase', letterSpacing: '.08em' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Toolbar card ── */}
        <div className="fu fu2" style={{ background: T.white, borderRadius: 16, border: `1.5px solid ${T.border}`, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', marginBottom: 18, padding: '13px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>

          {/* AI status chip */}
          {modelStatus ? (
            <div className="ai-pulse" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 10, background: T.violetLight, border: `1.5px solid ${T.violetBorder}` }}>
              <Brain size={14} style={{ color: T.violet }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: T.violet }}>
                {modelStatus.trained
                  ? `AI Trained · ${modelStatus.samples} decisions${modelStatus.accuracy != null ? ` · ${modelStatus.accuracy}% acc` : ''}`
                  : `AI Learning · ${modelStatus.samples}/${modelStatus.minSamples}`}
              </span>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: modelStatus.trained ? T.green : T.amber, flexShrink: 0 }} />
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 14px', borderRadius: 10, background: T.bg, border: `1px solid ${T.border}` }}>
              <Brain size={14} style={{ color: T.muted }} />
              <span style={{ fontSize: 12, color: T.muted }}>AI Engine ready</span>
            </div>
          )}

          {/* Action group */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {user?.labRole !== 'SUPERVISEUR' && (<>
              <Btn variant="ghost" size="sm" onClick={handleExportExcel}><Download size={13} /> Excel</Btn>
              <Btn variant="ghost" size="sm" onClick={handleExportPdf}><FileText size={13} /> PDF</Btn>
            </>)}
            <Btn variant="ghost" size="sm" onClick={() => navigate(`/import?eventId=${eventId}`)}><Upload size={13} /> Import</Btn>
            <div style={{ width: 1, height: 24, background: T.border }} />
            <Btn variant="ai" size="sm" onClick={handleBulkAI} disabled={isBulkRunningAI}>
              {isBulkRunningAI ? <><Loader2 size={13} className="spin" /> Analyzing…</> : <><Zap size={13} /> AI Analysis (all)</>}
            </Btn>
            <Btn variant="teal" onClick={() => navigate(`/declare?eventId=${eventId}`)}>
              <Plus size={14} /> New Declaration
            </Btn>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="fu fu3">
          {isLoading ? (
            <div style={{ background: T.white, borderRadius: 16, border: `1.5px solid ${T.border}`, padding: '64px 0', textAlign: 'center' }}>
              <Loader2 size={28} className="spin" style={{ color: T.teal, display: 'block', margin: '0 auto 14px' }} />
              <span style={{ color: T.muted, fontSize: 14 }}>Loading declarations…</span>
            </div>
          ) : sponsorships.length === 0 ? (
            <div style={{ background: T.white, borderRadius: 16, border: `1.5px solid ${T.border}`, padding: '72px 0', textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
              <div style={{ width: 72, height: 72, borderRadius: 18, background: T.tealLight, border: `1.5px solid ${T.tealBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Users size={30} style={{ color: T.teal }} />
              </div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 700, color: T.ink, marginBottom: 8 }}>No declarations yet</div>
              <p style={{ color: T.muted, fontSize: 14, marginBottom: 22 }}>Start by creating the first declaration for this event.</p>
              <Btn variant="teal" onClick={() => navigate(`/declare?eventId=${eventId}`)}><Plus size={14} /> Create First Declaration</Btn>
            </div>
          ) : (
            <div style={{ borderRadius: 16, overflow: 'hidden', border: `1.5px solid ${T.border}`, boxShadow: '0 2px 16px rgba(0,0,0,0.06)', background: T.white }}>
              <SponsorshipTable
                sponsorships={sponsorships}
                onViewDetails={handleViewDetails}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onBulkDelete={handleBulkDelete}
              />
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════
          DETAIL DIALOG
      ══════════════════════════════ */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent style={{ background: T.white, border: `1.5px solid ${T.border}`, borderRadius: 22, color: T.ink, maxWidth: 900, maxHeight: '90vh', overflowY: 'auto', padding: 0 }}>
          <div style={{ height: 4, background: `linear-gradient(90deg,${T.tealDark},${T.teal},#818cf8)`, borderRadius: '22px 22px 0 0' }} />
          <div style={{ padding: '24px 28px 28px' }}>
            <DialogHeader style={{ marginBottom: 20 }}>
              <SectionHead title="Declaration Details" subtitle="AI-powered identity verification" icon={Shield} />
            </DialogHeader>

            {selectedSponsorship && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

                {/* AI bar */}
                <div style={{ padding: '12px 18px', borderRadius: 12, background: T.violetLight, border: `1.5px solid ${T.violetBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <Brain size={16} style={{ color: T.violet }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: T.violetText }}>AI Analysis Engine</span>
                    {aiResult && <Pill color={T.violet} bg={T.violetLight} border={T.violetBorder}>{aiResult.totalCandidates} candidates scanned</Pill>}
                    {selectedSponsorship.similarityScore >= 85 && selectedSponsorship.status === 'pending' && (
                      <Pill color={T.greenText} bg={T.greenLight} border={T.greenBorder}>⚡ High match detected</Pill>
                    )}
                  </div>
                  <Btn variant="ai" size="sm" onClick={handleRunAI} disabled={isRunningAI}>
                    {isRunningAI ? <><Loader2 size={13} className="spin" /> Analyzing…</> : <><Sparkles size={13} /> Run AI</>}
                  </Btn>
                </div>

                <MatchComparison declared={selectedSponsorship.participant} matched={selectedSponsorship.matchedParticipant} matchDetails={selectedSponsorship.matchDetails} />

                {/* Pending actions */}
                {selectedSponsorship.status === 'pending' && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 16, borderTop: `1px solid ${T.border}` }}>
                    <Btn variant="ghost" onClick={() => { setIsDetailOpen(false); handleEdit(selectedSponsorship); }}><Edit size={13} /> Edit</Btn>
                    <Btn variant="danger" onClick={handleReject}><XCircle size={13} /> Reject</Btn>
                    <Btn variant="green" onClick={handleValidate}><CheckCircle size={13} /> Validate</Btn>
                  </div>
                )}

                {/* Validated */}
                {selectedSponsorship.status === 'validated' && (
                  <div style={{ paddingTop: 16, borderTop: `1px solid ${T.border}`, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 16px', borderRadius: 10, background: T.greenLight, border: `1.5px solid ${T.greenBorder}` }}>
                      <CheckCircle size={16} style={{ color: T.green }} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: T.greenText }}>Declaration successfully validated</span>
                    </div>
                    {/* Badge card */}
                    <div style={{ borderRadius: 14, overflow: 'hidden', border: `1.5px solid ${T.tealBorder}`, boxShadow: `0 4px 18px ${T.teal}18` }}>
                      <div style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16, background: `linear-gradient(135deg,${T.tealDark},${T.teal} 60%,#0284c7)` }}>
                        <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Badge size={21} style={{ color: '#fff' }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', fontFamily: "'Syne',sans-serif" }}>Send Access Badge</div>
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 2 }}>PDF + QR code → <span style={{ color: '#bae6fd' }}>{selectedSponsorship.participant.email || 'participant'}</span></div>
                        </div>
                        <button onClick={() => handleSendBadge(selectedSponsorship)} disabled={isSendingBadge || badgeSentIds.has(selectedSponsorship.id)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: (isSendingBadge || badgeSentIds.has(selectedSponsorship.id)) ? 'not-allowed' : 'pointer', background: badgeSentIds.has(selectedSponsorship.id) ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.18)', color: badgeSentIds.has(selectedSponsorship.id) ? T.green : '#fff', border: '1px solid rgba(255,255,255,0.35)', backdropFilter: 'blur(6px)', whiteSpace: 'nowrap', opacity: isSendingBadge ? 0.7 : 1, transition: 'all .2s' }}>
                          {isSendingBadge ? <><Loader2 size={14} className="spin" /> Sending…</> : badgeSentIds.has(selectedSponsorship.id) ? <><CheckCircle size={14} /> Sent ✓</> : <><Badge size={14} /> Send Badge</>}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════
          EDIT DIALOG
      ══════════════════════════════ */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent style={{ background: T.white, border: `1.5px solid ${T.border}`, borderRadius: 22, color: T.ink, maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', padding: 0 }}>
          <div style={{ height: 4, background: `linear-gradient(90deg,${T.tealDark},${T.teal})`, borderRadius: '22px 22px 0 0' }} />
          <div style={{ padding: '24px 28px 28px' }}>
            <DialogHeader style={{ marginBottom: 22 }}>
              <SectionHead title="Edit Declaration" subtitle="Update participant information" icon={Edit} />
            </DialogHeader>
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
                  {([
                    { name: 'prenom' as const,       label: 'First Name',        ph: 'First name',             type: 'text' },
                    { name: 'nom' as const,           label: 'Last Name',         ph: 'Last name',              type: 'text' },
                    { name: 'dateNaissance' as const, label: 'Date of Birth',     ph: '',                       type: 'date' },
                    { name: 'carteIdentite' as const, label: 'Identity Card',     ph: 'ID number',              type: 'text' },
                    { name: 'email' as const,         label: 'Email',             ph: 'email@example.com',      type: 'email' },
                    { name: 'specialite' as const,    label: 'Medical Specialty', ph: 'Cardiology, Neurology…', type: 'text' },
                  ]).map(f => (
                    <FormField key={f.name} control={editForm.control} name={f.name} render={({ field }) => (
                      <FormItem>
                        <FormLabel><label className="sp-label">{f.label}</label></FormLabel>
                        <FormControl><input {...field} type={f.type} placeholder={f.ph} className="sp-input" /></FormControl>
                        <FormMessage style={{ fontSize: 11, color: T.red, marginTop: 3 }} />
                      </FormItem>
                    )} />
                  ))}
                </div>
                <div style={{ paddingTop: 16, borderTop: `1px solid ${T.border}`, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <Btn variant="ghost" onClick={() => setIsEditOpen(false)} disabled={isSaving}>Cancel</Btn>
                  <Btn variant="teal" onClick={editForm.handleSubmit(onEditSubmit)} disabled={isSaving}>
                    {isSaving ? <><Loader2 size={13} className="spin" /> Saving…</> : <><Save size={13} /> Save Changes</>}
                  </Btn>
                </div>
              </form>
            </Form>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════
          DELETE DIALOGS
      ══════════════════════════════ */}
      {[
        {
          open: isDeleteOpen, setOpen: setIsDeleteOpen,
          title: 'Confirm Deletion',
          desc: <>Delete declaration for <strong style={{ color: T.ink }}>{deletingSponsorship?.participant.prenom} {deletingSponsorship?.participant.nom}</strong>? This is irreversible.</>,
          onConfirm: confirmDelete,
          confirmLabel: isDeleting ? <><Loader2 size={13} className="spin" /> Deleting…</> : <><Trash2 size={13} /> Delete</>,
        },
        {
          open: isBulkDeleteOpen, setOpen: setIsBulkDeleteOpen,
          title: 'Confirm Bulk Deletion',
          desc: <>Delete <strong style={{ color: T.ink }}>{bulkDeleteIds.length} declaration(s)</strong>? This cannot be undone.</>,
          onConfirm: confirmBulkDelete,
          confirmLabel: isDeleting ? <><Loader2 size={13} className="spin" /> Deleting…</> : <><Trash2 size={13} /> Delete All</>,
        },
      ].map(({ open, setOpen, title, desc, onConfirm, confirmLabel }, i) => (
        <AlertDialog key={i} open={open} onOpenChange={setOpen}>
          <AlertDialogContent style={{ background: T.white, border: `1.5px solid ${T.redBorder}`, borderRadius: 18, color: T.ink, padding: 0 }}>
            <div style={{ height: 3, background: `linear-gradient(90deg,#991b1b,${T.red})`, borderRadius: '18px 18px 0 0' }} />
            <AlertDialogHeader style={{ padding: '20px 22px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: T.redLight, border: `1px solid ${T.redBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Trash2 size={16} style={{ color: T.red }} />
                </div>
                <AlertDialogTitle style={{ color: T.ink, fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700 }}>{title}</AlertDialogTitle>
              </div>
              <AlertDialogDescription style={{ color: T.muted, fontSize: 14, lineHeight: 1.6 }}>{desc}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter style={{ padding: '16px 22px 20px', gap: 10 }}>
              <AlertDialogCancel disabled={isDeleting} style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.slate, borderRadius: 10, cursor: 'pointer', padding: '8px 18px', fontSize: 13, fontWeight: 600 }}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onConfirm} disabled={isDeleting} style={{ background: `linear-gradient(135deg,#991b1b,${T.red})`, border: 'none', borderRadius: 10, color: '#fff', cursor: isDeleting ? 'not-allowed' : 'pointer', padding: '8px 18px', fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8 }}>{confirmLabel}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ))}
    </AppLayout>
  );
}