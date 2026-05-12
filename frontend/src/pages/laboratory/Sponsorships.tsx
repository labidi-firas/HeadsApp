import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { SponsorshipTable } from '@/components/sponsorship/SponsorshipTable';
import { MatchComparison } from '@/components/sponsorship/MatchComparison';
import { Sponsorship, Event } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Upload, ArrowLeft, CheckCircle, XCircle, Edit, Loader2, Trash2, Save, Download, FileText, Brain, Search, Badge } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { getPrisesEnChargeByLab, deletePriseEnCharge, updatePriseEnCharge, bulkDeletePrisesEnCharge, runAIMatching, bulkRunAIMatching, sendAIFeedback, getAIModelStatus, sendBadge, type AIMatchResult, type ModelStatus } from '@/lib/api/prisesEnCharge';
import { getEventById, getAllEvents } from '@/lib/api/events';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const CLOUDINARY_CLOUD = 'dtyhd43m1';
const CLOUDINARY_PRESET = 'headsapp';
const PDF_LOGO_CACHE_KEY = 'headsapp_pdf_logo_url';
const PDF_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2v2"></path><path d="M5 2v2"></path><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"></path><path d="M8 15a6 6 0 0 0 12 0v-3"></path><circle cx="20" cy="10" r="2"></circle></svg>`;

const toBase64Unicode = (value: string) => {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return window.btoa(binary);
};

const uploadPdfLogoToCloudinary = async (): Promise<string | null> => {
  const cached = localStorage.getItem(PDF_LOGO_CACHE_KEY);
  if (cached) {
    return cached;
  }

  try {
    const svgBase64 = toBase64Unicode(PDF_LOGO_SVG);
    const form = new FormData();
    form.append('file', `data:image/svg+xml;base64,${svgBase64}`);
    form.append('upload_preset', CLOUDINARY_PRESET);
    form.append('folder', 'headsapp');
    form.append('public_id', 'stethoscope_pdf_logo');
    form.append('overwrite', 'true');

    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, {
      method: 'POST',
      body: form,
    });

    if (!response.ok) {
      throw new Error(`Cloudinary upload failed (${response.status})`);
    }

    const json = await response.json();
    const secureUrl = json?.secure_url as string | undefined;
    if (!secureUrl) {
      throw new Error('Cloudinary response missing secure_url');
    }

    localStorage.setItem(PDF_LOGO_CACHE_KEY, secureUrl);
    return secureUrl;
  } catch (error) {
    console.error('Error uploading PDF logo to Cloudinary:', error);
    return null;
  }
};

const imageUrlToPngDataUrl = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Cannot create canvas context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Unable to load logo image'));
    img.src = url;
  });
};

const svgToPngDataUrl = (svg: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Cannot create canvas context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to render SVG logo'));
    };
    img.src = objectUrl;
  });
};

const editSchema = z.object({
  prenom: z.string().min(2, 'Le prénom doit contenir au moins 2 caractères'),
  nom: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  dateNaissance: z.string().optional(),
  carteIdentite: z.string().optional(),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  specialite: z.string().optional(),
});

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
    defaultValues: {
      prenom: '',
      nom: '',
      dateNaissance: '',
      carteIdentite: '',
      email: '',
      specialite: '',
    },
  });

  // Load all events for selection
  useEffect(() => {
    const loadAllEvents = async () => {
      setIsLoadingEvents(true);
      try {
        const response = await getAllEvents({ limit: 100 });
        setAllEvents(response.events);
      } catch (error) {
        console.error('Error loading events:', error);
        toast.error('Erreur lors du chargement des événements');
      } finally {
        setIsLoadingEvents(false);
      }
    };

    loadAllEvents();
  }, []);

  // Load event data
  useEffect(() => {
    const loadEvent = async () => {
      if (!eventId) {
        setEvent(null);
        return;
      }

      try {
        const eventData = await getEventById(eventId);
        setEvent(eventData);
      } catch (error) {
        console.error('Error loading event:', error);
        toast.error('Erreur lors du chargement de l\'événement');
      }
    };

    loadEvent();
  }, [eventId]);

  // Load sponsorships from API
  useEffect(() => {
    const loadSponsorships = async () => {
      const labId = user?.laboratoireId || user?.laboratoire?.id;
      if (!labId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const prisesEnCharge = await getPrisesEnChargeByLab(
          labId,
          { eventId: eventId || undefined }
        );

        // Map PriseEnCharge to Sponsorship format
        const mappedSponsorships: Sponsorship[] = prisesEnCharge.map(pec => {
          // Use best correspondance if available
          const bestCorr = pec.correspondances && pec.correspondances.length > 0
            ? [...pec.correspondances].sort((a: any, b: any) => (b.score || 0) - (a.score || 0))[0]
            : null;
          const reg = bestCorr?.eventRegistration;

          return {
            id: pec.id,
            eventId: pec.eventId,
            laboratoryId: pec.laboratoireId,
            participant: {
              id: pec.id,
              prenom: pec.prenom,
              nom: pec.nom,
              dateOfBirth: pec.dateNaissance || '',
              identityCard: pec.carteIdentite || '',
              email: pec.email || '',
              specialty: pec.specialite || '',
              telephone: pec.telephone || '',
              ville: pec.ville || '',
              codePostal: pec.codePostal || '',
              adresse: pec.adresse || '',
              institution: pec.institution || '',
              fonction: pec.fonction || '',
              notes: pec.notes || '',
            },
            matchedParticipant: reg ? {
              id: reg.id,
              prenom: reg.prenom,
              nom: reg.nom,
              dateOfBirth: reg.dateNaissance ? new Date(reg.dateNaissance).toLocaleDateString('fr-FR') : '',
              identityCard: reg.carteIdentite || '',
              email: reg.email || '',
              specialty: reg.specialty || '',
            } : undefined,
            status: (pec.statut === 'VALIDE' || pec.statut === 'valide') ? 'validated' :
                    (pec.statut === 'REJETE' || pec.statut === 'rejete') ? 'rejected' : 'pending',
            similarityScore: pec.scoreSimilarite || 0,
            matchDetails: bestCorr ? {
              nameScore: Math.round((bestCorr.scoreNom || 0) * 100),
              dateOfBirthScore: Math.round((bestCorr.scoreDateNaissance || 0) * 100),
              identityCardScore: Math.round((bestCorr.scoreCIN || 0) * 100),
              overallScore: Math.round((bestCorr.score || 0) * 100),
              explanation: bestCorr.score >= 0.85
                ? 'High confidence match — identity confirmed'
                : bestCorr.score >= 0.6
                ? 'Partial match — manual verification recommended'
                : 'Low match — insufficient data',
            } : {
              nameScore: 0,
              dateOfBirthScore: 0,
              identityCardScore: 0,
              overallScore: 0,
              explanation: 'No AI analysis yet. Click "Run AI Analysis" to compare.',
            },
            createdAt: pec.dateCreation,
          };
        });

        setSponsorships(mappedSponsorships);

        // Load AI model status in background
        getAIModelStatus().then(setModelStatus).catch(() => {});
      } catch (error) {
        console.error('Error loading sponsorships:', error);
        toast.error('Erreur lors du chargement des déclarations');
      } finally {
        setIsLoading(false);
        
        // Clean up refresh parameter from URL after loading
        if (refreshParam) {
          const newSearchParams = new URLSearchParams(searchParams);
          newSearchParams.delete('refresh');
          setSearchParams(newSearchParams, { replace: true });
        }
      }
    };

    loadSponsorships();
  }, [user?.laboratoireId, user?.laboratoire?.id, eventId, refreshParam]);

  const handleViewDetails = (sponsorship: Sponsorship) => {
    setSelectedSponsorship(sponsorship);
    setAiResult(null);
    setIsDetailOpen(true);
  };

  const handleRunAI = async () => {
    if (!selectedSponsorship) return;
    setIsRunningAI(true);
    try {
      const result = await runAIMatching(selectedSponsorship.id);
      setAiResult(result);

      // Update local sponsorship state with new scores
      const best = result.bestMatch;
      const updatedDetails = best ? {
        nameScore: best.scoreNom,
        dateOfBirthScore: best.scoreDateNaissance,
        identityCardScore: best.scoreCIN,
        overallScore: best.overall,
        explanation: best.overall >= 85
          ? 'High confidence match — identity confirmed'
          : best.overall >= 60
          ? 'Partial match — manual verification recommended'
          : 'Low match — insufficient data',
      } : {
        nameScore: 0, dateOfBirthScore: 0, identityCardScore: 0, overallScore: 0,
        explanation: 'No match found in the official participant list.',
      };

      const updatedMatched = best ? {
        id: best.eventRegistration.id,
        prenom: best.eventRegistration.prenom,
        nom: best.eventRegistration.nom,
        dateOfBirth: best.eventRegistration.dateNaissance
          ? new Date(best.eventRegistration.dateNaissance).toLocaleDateString('fr-FR') : '',
        identityCard: best.eventRegistration.carteIdentite || '',
        email: best.eventRegistration.email || '',
        specialty: best.eventRegistration.specialty || '',
      } : undefined;

      const newStatus = selectedSponsorship.status; // AI never changes status
      const updated: Sponsorship = {
        ...selectedSponsorship,
        similarityScore: result.bestScore,
        matchDetails: updatedDetails,
        matchedParticipant: updatedMatched,
        status: newStatus,
      };
      setSelectedSponsorship(updated);
      setSponsorships(prev => prev.map(s => s.id === updated.id ? { ...s, similarityScore: result.bestScore, matchDetails: updatedDetails, matchedParticipant: updatedMatched, status: newStatus } : s));

      if (result.totalCandidates === 0) {
        toast.info('No sponsorship requests found for this lab and event');
      } else if (!best || result.bestScore < 30) {
        toast.warning(`No satisfactory match found (${result.totalCandidates} candidates analyzed)`);
      } else {
        const rec = result.bestScore >= 85 ? 'High confidence' : result.bestScore >= 60 ? 'Partial match' : 'Low match';
        toast.success(`AI recommendation: ${rec} — ${result.bestScore}% similarity. You have been notified. Please review and decide.`);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Erreur lors de l\'analyse IA');
    } finally {
      setIsRunningAI(false);
    }
  };

  const handleValidate = async () => {
    if (!selectedSponsorship) return;
    try {
      await updatePriseEnCharge(selectedSponsorship.id, { statut: 'valide' });
      const updatedSponsorship = { ...selectedSponsorship, status: 'validated' as const };
      setSponsorships(prev => prev.map(s =>
        s.id === selectedSponsorship.id ? updatedSponsorship : s
      ));
      setSelectedSponsorship(updatedSponsorship);
      // Send positive feedback to AI (best-effort, don't block UI)
      sendAIFeedback(selectedSponsorship.id, 1)
        .then(() => getAIModelStatus().then(setModelStatus).catch(() => {}))
        .catch(() => {});
      toast.success('Declaration validated — send the badge to the participant below');
    } catch {
      toast.error('Erreur lors de la validation');
    }
  };

  const handleReject = async () => {
    if (!selectedSponsorship) return;
    try {
      await updatePriseEnCharge(selectedSponsorship.id, { statut: 'rejete' });
      setSponsorships(prev => prev.map(s =>
        s.id === selectedSponsorship.id ? { ...s, status: 'rejected' } : s
      ));
      // Send negative feedback to AI (best-effort, don't block UI)
      sendAIFeedback(selectedSponsorship.id, 0)
        .then(() => getAIModelStatus().then(setModelStatus).catch(() => {}))
        .catch(() => {});
      toast.error('Declaration rejected — AI is learning from this decision');
      setIsDetailOpen(false);
      setSelectedSponsorship(null);
    } catch {
      toast.error('Erreur lors du rejet');
    }
  };

  const handleSendBadge = async (sponsorship: Sponsorship) => {
    setIsSendingBadge(true);
    try {
      await sendBadge(sponsorship.id);
      setBadgeSentIds(prev => new Set(prev).add(sponsorship.id));
      toast.success(`Badge sent to ${sponsorship.participant.email || 'participant'}`);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to send badge');
    } finally {
      setIsSendingBadge(false);
    }
  };

  const handleBulkAI = async () => {
    if (!user?.laboratoireId) return;
    setIsBulkRunningAI(true);
    try {
      const eventId = searchParams.get('eventId') || undefined;
      const result = await bulkRunAIMatching(user.laboratoireId, eventId);
      // Reload sponsorships to reflect updated statuses
      const pecs = await getPrisesEnChargeByLab(user.laboratoireId, eventId ? { eventId } : undefined);
      const mapped = pecs.map((pec: any) => {
        const bestCorr = pec.correspondances?.[0];
        const reg = bestCorr?.eventRegistration;
        return {
          id: pec.id,
          participant: {
            id: pec.id, prenom: pec.prenom, nom: pec.nom,
            dateOfBirth: pec.dateNaissance ? new Date(pec.dateNaissance).toLocaleDateString('fr-FR') : '',
            identityCard: pec.carteIdentite || '', email: pec.email || '', specialty: pec.specialite || '',
          },
          matchedParticipant: reg ? {
            id: reg.id, prenom: reg.prenom, nom: reg.nom,
            dateOfBirth: reg.dateNaissance ? new Date(reg.dateNaissance).toLocaleDateString('fr-FR') : '',
            identityCard: reg.carteIdentite || '', email: reg.email || '', specialty: reg.specialty || '',
          } : undefined,
          status: (pec.statut === 'VALIDE' || pec.statut === 'valide') ? 'validated' :
                  (pec.statut === 'REJETE' || pec.statut === 'rejete') ? 'rejected' : 'pending',
          similarityScore: pec.scoreSimilarite || 0,
          matchDetails: bestCorr ? {
            nameScore: Math.round((bestCorr.scoreNom || 0) * 100),
            dateOfBirthScore: Math.round((bestCorr.scoreDateNaissance || 0) * 100),
            identityCardScore: Math.round((bestCorr.scoreCIN || 0) * 100),
            overallScore: Math.round((bestCorr.score || 0) * 100),
            explanation: bestCorr.score >= 0.85 ? 'High confidence match — identity confirmed'
              : bestCorr.score >= 0.60 ? 'Partial match — manual verification recommended'
              : 'Low match — insufficient data',
          } : undefined,
          event: pec.event,
          laboratoire: pec.laboratoire,
          requestedAmount: pec.requestedAmount,
        } as any;
      });
      setSponsorships(mapped);
      toast.success(`Analysis complete: ${result.processed}/${result.total} analyzed. Check your notifications to review matches.`);
    } catch {
      toast.error('Bulk AI analysis failed');
    } finally {
      setIsBulkRunningAI(false);
    }
  };

  const handleEdit = (sponsorship: Sponsorship) => {
    setSelectedSponsorship(sponsorship);
    editForm.reset({
      prenom: sponsorship.participant.prenom,
      nom: sponsorship.participant.nom,
      dateNaissance: sponsorship.participant.dateOfBirth || '',
      carteIdentite: sponsorship.participant.identityCard || '',
      email: sponsorship.participant.email || '',
      specialite: sponsorship.participant.specialty || '',
    });
    setIsEditOpen(true);
  };

  const handleDelete = (sponsorship: Sponsorship) => {
    setDeletingSponsorship(sponsorship);
    setIsDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingSponsorship) return;

    setIsDeleting(true);
    try {
      await deletePriseEnCharge(deletingSponsorship.id);
      toast.success('Déclaration supprimée avec succès');
      
      // Refresh the list
      setSponsorships(prev => prev.filter(s => s.id !== deletingSponsorship.id));
      setIsDeleteOpen(false);
      setDeletingSponsorship(null);
    } catch (error: any) {
      console.error('Error deleting sponsorship:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = (ids: string[]) => {
    setBulkDeleteIds(ids);
    setIsBulkDeleteOpen(true);
  };

  const confirmBulkDelete = async () => {
    if (bulkDeleteIds.length === 0) return;

    setIsDeleting(true);
    try {
      const result = await bulkDeletePrisesEnCharge(bulkDeleteIds);
      toast.success(`${result.deletedCount} declaration(s) deleted successfully`);
      
      // Refresh the list
      setSponsorships(prev => prev.filter(s => !bulkDeleteIds.includes(s.id)));
      setIsBulkDeleteOpen(false);
      setBulkDeleteIds([]);
    } catch (error: any) {
      console.error('Error bulk deleting sponsorships:', error);
      toast.error(error.response?.data?.message || 'Error during bulk deletion');
    } finally {
      setIsDeleting(false);
    }
  };

  const onEditSubmit = async (values: z.infer<typeof editSchema>) => {
    if (!selectedSponsorship) return;

    setIsSaving(true);
    try {
      await updatePriseEnCharge(selectedSponsorship.id, {
        prenom: values.prenom,
        nom: values.nom,
        dateNaissance: values.dateNaissance || undefined,
        carteIdentite: values.carteIdentite || undefined,
        email: values.email || undefined,
        specialite: values.specialite || undefined,
      });

      toast.success('Déclaration mise à jour avec succès');
      
      // Update the local state
      setSponsorships(prev => prev.map(s => 
        s.id === selectedSponsorship.id 
          ? {
              ...s,
              participant: {
                ...s.participant,
                prenom: values.prenom,
                nom: values.nom,
                dateOfBirth: values.dateNaissance || '',
                identityCard: values.carteIdentite || '',
                email: values.email || '',
                specialty: values.specialite || '',
              }
            }
          : s
      ));
      
      setIsEditOpen(false);
      setSelectedSponsorship(null);
    } catch (error: any) {
      console.error('Error updating sponsorship:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la mise à jour');
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusLabel = (status: Sponsorship['status']) => {
    if (status === 'validated') return 'Approved';
    if (status === 'rejected') return 'Refused';
    return 'Pending';
  };

  const getExportRows = () => {
    return sponsorships.map((sponsorship) => ({
      Event: event?.nom || '',
      Status: getStatusLabel(sponsorship.status),
      Prenom: sponsorship.participant.prenom || '',
      Nom: sponsorship.participant.nom || '',
      Email: sponsorship.participant.email || '',
      Telephone: sponsorship.participant.telephone || '',
      DateNaissance: sponsorship.participant.dateOfBirth || '',
      CarteIdentite: sponsorship.participant.identityCard || '',
      Specialite: sponsorship.participant.specialty || '',
      Fonction: sponsorship.participant.fonction || '',
      Institution: sponsorship.participant.institution || '',
      Ville: sponsorship.participant.ville || '',
      CodePostal: sponsorship.participant.codePostal || '',
      Adresse: sponsorship.participant.adresse || '',
      Notes: sponsorship.participant.notes || '',
      AIScore: sponsorship.similarityScore,
      CreatedAt: new Date(sponsorship.createdAt).toLocaleString('fr-FR'),
    }));
  };

  const handleExportExcel = () => {
    if (!sponsorships.length) {
      toast.error('No declarations to export');
      return;
    }

    const rows = getExportRows();
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sponsorships');

    const safeEventName = (event?.nom || 'event')
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .slice(0, 40);
    const dateSuffix = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `sponsorships_${safeEventName}_${dateSuffix}.xlsx`);
    toast.success('Excel exported successfully');
  };

  const handleExportPdf = async () => {
    if (!sponsorships.length) {
      toast.error('No declarations to export');
      return;
    }

    const rows = getExportRows();
    const approved = sponsorships.filter((s) => s.status === 'validated').length;
    const pending = sponsorships.filter((s) => s.status === 'pending').length;
    const refused = sponsorships.filter((s) => s.status === 'rejected').length;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const generatedAt = new Date().toLocaleString('fr-FR');

    let logoDataUrl: string | null = null;
    try {
      const cloudinaryLogoUrl = await uploadPdfLogoToCloudinary();
      if (cloudinaryLogoUrl) {
        logoDataUrl = await imageUrlToPngDataUrl(cloudinaryLogoUrl);
      } else {
        logoDataUrl = await svgToPngDataUrl(PDF_LOGO_SVG);
      }
    } catch (error) {
      console.error('Logo preparation failed:', error);
    }

    doc.setFillColor(15, 118, 110);
    doc.rect(0, 0, 297, 34, 'F');

    if (logoDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(10, 6, 20, 20, 3, 3, 'F');
      doc.addImage(logoDataUrl, 'PNG', 13.5, 9.5, 13, 13);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('HeadsApp Sponsorship Report', 35, 14);
    doc.setFontSize(10);
    doc.text(`Event: ${event?.nom || ''}`, 35, 21);
    doc.text(`Generated: ${generatedAt}`, 35, 27);

    doc.setTextColor(17, 24, 39);
    doc.setFillColor(240, 249, 255);
    doc.roundedRect(10, 40, 68, 12, 2, 2, 'F');
    doc.roundedRect(82, 40, 68, 12, 2, 2, 'F');
    doc.roundedRect(154, 40, 68, 12, 2, 2, 'F');
    doc.roundedRect(226, 40, 61, 12, 2, 2, 'F');

    doc.setFontSize(10);
    doc.text(`Total: ${sponsorships.length}`, 14, 47.5);
    doc.text(`Approved: ${approved}`, 86, 47.5);
    doc.text(`Pending: ${pending}`, 158, 47.5);
    doc.text(`Refused: ${refused}`, 230, 47.5);

    autoTable(doc, {
      startY: 58,
      head: [[
        'Status',
        'Prenom',
        'Nom',
        'Email',
        'Telephone',
        'Specialite',
        'Fonction',
        'Institution',
        'AI Score',
      ]],
      body: rows.map((row) => [
        row.Status,
        row.Prenom,
        row.Nom,
        row.Email,
        row.Telephone,
        row.Specialite,
        row.Fonction,
        row.Institution,
        String(row.AIScore),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 118, 110] },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 10, right: 10 },
      tableWidth: 'auto',
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          const value = String(data.cell.raw || '');
          if (value === 'Approved') {
            data.cell.styles.textColor = [22, 163, 74];
            data.cell.styles.fontStyle = 'bold';
          } else if (value === 'Pending') {
            data.cell.styles.textColor = [217, 119, 6];
            data.cell.styles.fontStyle = 'bold';
          } else if (value === 'Refused') {
            data.cell.styles.textColor = [220, 38, 38];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    const safeEventName = (event?.nom || 'event')
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .slice(0, 40);
    const dateSuffix = new Date().toISOString().split('T')[0];
    doc.save(`sponsorships_${safeEventName}_${dateSuffix}.pdf`);
    toast.success('PDF exported successfully');
  };

  const handleEventSelect = (selectedEventId: string) => {
    setSearchParams({ eventId: selectedEventId });
  };

  const getEventLocationLabel = (evt: Event) => {
    if (!evt.location) return '';
    if (typeof evt.location === 'string') return evt.location;
    if (typeof evt.location === 'object') {
      return evt.location.name || evt.location.city || evt.location.address || '';
    }
    return '';
  };

  const publishedEvents = allEvents.filter((evt) => evt.status === 'PUBLISHED');
  const normalizedSearch = eventSearch.trim().toLowerCase();
  const filteredEvents = normalizedSearch
    ? publishedEvents.filter((evt) => {
        const eventName = evt.nom?.toLowerCase() || '';
        const eventLocation = getEventLocationLabel(evt).toLowerCase();
        return eventName.includes(normalizedSearch) || eventLocation.includes(normalizedSearch);
      })
    : publishedEvents;

  if (!eventId) {
    return (
      <AppLayout
        title="Sponsorship Declarations"
        subtitle="Select an event to manage your declarations"
        layoutVariant="laboratory-dashboard"
      >
        <div className="max-w-3xl mx-auto py-8 animate-fade-in-up">
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl p-8 border border-primary/20 shadow-lg">
            <div className="space-y-6">
              {/* Header with icon */}
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    className="w-8 h-8 text-primary" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" 
                    />
                  </svg>
                </div>
                <h3 className="text-2xl font-semibold text-foreground">
                  Choose an Event
                </h3>
                <p className="text-muted-foreground">
                  Select the event for which you want to manage declarations
                </p>
              </div>

              {/* Event Selector */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    className="w-4 h-4 text-primary" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" 
                    />
                  </svg>
                  Event
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-700" />
                  <Input
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="Search an event by name or location..."
                    className="h-12 pl-10 border-2 hover:border-primary/50 focus-visible:ring-cyan-500/20"
                    style={{ background: 'white', color: '#0f172a', borderColor: 'rgba(8,145,178,0.3)' }}
                  />
                </div>

                <div className="max-h-[300px] overflow-y-auto rounded-xl border p-2" style={{ background: 'white', borderColor: 'rgba(8,145,178,0.2)' }}>
                  {isLoadingEvents ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="space-y-2 text-center">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                        <p className="text-sm text-muted-foreground">Loading events...</p>
                      </div>
                    </div>
                  ) : publishedEvents.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No events available</p>
                  ) : filteredEvents.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No event matches your search</p>
                  ) : (
                    <div className="space-y-2">
                      {filteredEvents.map((evt) => (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => handleEventSelect(evt.id)}
                          className="w-full text-left rounded-lg border px-3 py-2 transition-colors hover:bg-cyan-50 hover:border-cyan-300"
                          style={{ borderColor: 'rgba(8,145,178,0.25)' }}
                        >
                          <div className="font-medium text-slate-900">{evt.nom}</div>
                          <div className="text-xs text-slate-500">
                            {new Date(evt.dateDebut).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })}
                            {getEventLocationLabel(evt) ? ` • ${getEventLocationLabel(evt)}` : ''}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Sponsorship Declarations"
      subtitle={event?.nom || 'Loading...'}
      layoutVariant="laboratory-dashboard"
    >
      <div className="space-y-6 animate-fade-in-up">
        {/* Header with actions */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate('/laboratory/events')} className="border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>
          
          <div className="flex gap-3">
            {user?.labRole !== 'SUPERVISEUR' && (
              <>
                <Button variant="outline" onClick={handleExportExcel} className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                  <Download className="w-4 h-4 mr-2" />
                  Export Excel
                </Button>
                <Button variant="outline" onClick={handleExportPdf} className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                  <FileText className="w-4 h-4 mr-2" />
                  Export PDF
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => navigate(`/import?eventId=${eventId}`)} className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
            {modelStatus && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-emerald-200 bg-emerald-50/80 text-xs font-medium text-emerald-800 shadow-sm">
                <Brain className="w-3.5 h-3.5 text-emerald-600" />
                {modelStatus.trained ? (
                  <span className="text-emerald-800">
                    AI Learned · {modelStatus.samples} decisions
                    {modelStatus.accuracy != null ? ` · ${modelStatus.accuracy}% acc` : ''}
                  </span>
                ) : (
                  <span className="text-emerald-700">
                    AI Learning · {modelStatus.samples}/{modelStatus.minSamples} decisions
                  </span>
                )}
              </div>
            )}
            <Button
              variant="outline"
              onClick={handleBulkAI}
              disabled={isBulkRunningAI}
              className="gap-2 border-teal-200 bg-white text-teal-700 hover:bg-teal-50 hover:text-teal-900"
            >
              {isBulkRunningAI ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Analyzing…</>
              ) : (
                <><Brain className="w-4 h-4" />AI Analysis (all)</>
              )}
            </Button>
            <Button onClick={() => navigate(`/declare?eventId=${eventId}`)} className="bg-teal-600 text-white hover:bg-teal-700">
              <Plus className="w-4 h-4 mr-2" />
              New Declaration
            </Button>
          </div>
        </div>

        {/* Sponsorship Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : sponsorships.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              No declarations found
            </p>
            <Button onClick={() => navigate(`/declare?eventId=${eventId}`)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Declaration
            </Button>
          </div>
        ) : (
          <SponsorshipTable 
            sponsorships={sponsorships} 
            onViewDetails={handleViewDetails}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onBulkDelete={handleBulkDelete}
          />
        )}

        {/* Detail Dialog */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="lab-light max-w-4xl max-h-[90vh] overflow-y-auto" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px', color: '#0f172a' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#0e7490' }}>
                Declaration Details
              </DialogTitle>
            </DialogHeader>

            {selectedSponsorship && (
              <div className="space-y-6">
                {/* AI Matching button */}
                <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-200 bg-emerald-50/70 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-medium">AI Analysis</span>
                    {aiResult && (
                      <span className="text-xs text-emerald-700">
                        — {aiResult.totalCandidates} candidate(s) analyzed
                      </span>
                    )}
                    {selectedSponsorship.similarityScore >= 85 && selectedSponsorship.status === 'pending' && (
                      <span className="text-xs bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">
                        AI: High match — your decision
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    onClick={handleRunAI}
                    disabled={isRunningAI}
                    className="gap-2 border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 hover:text-emerald-900"
                  >
                    {isRunningAI ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" />Analyzing…</>
                    ) : (
                      <><Brain className="w-3.5 h-3.5" />Run AI Analysis</>
                    )}
                  </Button>
                </div>

                <MatchComparison
                  declared={selectedSponsorship.participant}
                  matched={selectedSponsorship.matchedParticipant}
                  matchDetails={selectedSponsorship.matchDetails}
                />

                {/* Actions */}
                {selectedSponsorship.status === 'pending' && (
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button variant="outline" onClick={() => { setIsDetailOpen(false); handleEdit(selectedSponsorship); }}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button variant="destructive" onClick={handleReject}>
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                    <Button onClick={handleValidate}>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Validate
                    </Button>
                  </div>
                )}

                {selectedSponsorship.status === 'validated' && (
                  <div className="pt-4 border-t space-y-3">
                    {/* Validated status banner */}
                    <div className="flex items-center gap-2 px-4 py-2 rounded-lg" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}>
                      <CheckCircle className="w-4 h-4 shrink-0" style={{ color: '#16a34a' }} />
                      <span className="text-sm font-medium" style={{ color: '#15803d' }}>This declaration has been validated</span>
                    </div>

                    {/* Badge send card */}
                    <div className="rounded-xl overflow-hidden" style={{ border: '1.5px solid rgba(8,145,178,0.3)', boxShadow: '0 2px 12px rgba(8,145,178,0.08)' }}>
                      <div className="px-5 py-4 flex items-center gap-4" style={{ background: 'linear-gradient(135deg, #0e7490 0%, #0891b2 60%, #0284c7 100%)' }}>
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)' }}>
                          <Badge className="w-6 h-6" style={{ color: 'white' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold" style={{ color: '#ffffff' }}>Send Access Badge</p>
                          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.8)' }}>
                            A PDF badge with QR code will be emailed to{' '}
                            <span style={{ color: '#bae6fd' }}>{selectedSponsorship.participant.email || 'participant'}</span>
                          </p>
                        </div>
                        <Button
                          onClick={() => handleSendBadge(selectedSponsorship)}
                          disabled={isSendingBadge || badgeSentIds.has(selectedSponsorship.id)}
                          style={{
                            background: badgeSentIds.has(selectedSponsorship.id)
                              ? 'linear-gradient(135deg, #16a34a, #15803d)'
                              : 'linear-gradient(135deg, #0891b2, #0284c7)',
                            color: '#fff',
                            border: 'none',
                            minWidth: '140px',
                          }}
                        >
                          {isSendingBadge ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending…</>
                          ) : badgeSentIds.has(selectedSponsorship.id) ? (
                            <><CheckCircle className="w-4 h-4 mr-2" />Badge Sent ✓</>
                          ) : (
                            <><Badge className="w-4 h-4 mr-2" />Send Badge</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="lab-light max-w-2xl max-h-[90vh] overflow-y-auto" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px', color: '#0f172a' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#0e7490' }}>Modifier la Déclaration</DialogTitle>
              <DialogDescription style={{ color: '#475569' }}>
                Modifiez les informations du participant
              </DialogDescription>
            </DialogHeader>

            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={editForm.control}
                    name="prenom"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Prénom *</FormLabel>
                        <FormControl>
                          <Input placeholder="Prénom" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="nom"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nom *</FormLabel>
                        <FormControl>
                          <Input placeholder="Nom" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="dateNaissance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date de Naissance</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="carteIdentite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Carte d'Identité</FormLabel>
                        <FormControl>
                          <Input placeholder="Numéro de carte d'identité" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="email@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="specialite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Spécialité Médicale</FormLabel>
                        <FormControl>
                          <Input placeholder="Entrez votre spécialité médicale" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditOpen(false)}
                    disabled={isSaving}
                  >
                    Annuler
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enregistrement...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Enregistrer
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px' }}>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
              <AlertDialogDescription>
                Êtes-vous sûr de vouloir supprimer la déclaration de{' '}
                <strong>
                  {deletingSponsorship?.participant.prenom} {deletingSponsorship?.participant.nom}
                </strong>
                ? Cette action est irréversible.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Supprimer
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Bulk Delete Confirmation Dialog */}
        <AlertDialog open={isBulkDeleteOpen} onOpenChange={setIsBulkDeleteOpen}>
          <AlertDialogContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px' }}>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Bulk Deletion</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete <strong>{bulkDeleteIds.length} declaration(s)</strong>?
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmBulkDelete}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete All
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
