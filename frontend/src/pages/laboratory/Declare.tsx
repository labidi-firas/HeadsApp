import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { DeclarationForm } from '@/components/forms/DeclarationForm';
import type { DeclarationFormData } from '@/components/forms/DeclarationForm';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { createPriseEnCharge } from '@/lib/api/prisesEnCharge';
import type { CreatePriseEnChargeData } from '@/lib/api/prisesEnCharge';
import { toast } from 'sonner';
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
import { Button } from '@/components/ui/button';

interface DuplicateInfo {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  statut: string;
  confidence: number;
  reasons: string[];
}

export default function Declare() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateInfo[]>([]);
  const [pendingData, setPendingData] = useState<DeclarationFormData | null>(null);
  const [pendingAction, setPendingAction] = useState<'submit' | 'saveAndContinue' | null>(null);

  const eventId = searchParams.get('eventId');
  const isValidEventId = !!eventId && /^[a-fA-F0-9]{24}$/.test(eventId);

  const submit = async (data: DeclarationFormData, force = false) => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) {
      toast.error('Error: Laboratory not identified');
      return;
    }
    if (!eventId || !isValidEventId) {
      toast.error('Error: No event selected');
      return;
    }

    setIsLoading(true);
    try {
      const payload: CreatePriseEnChargeData = {
        nom: data.nom!,
        prenom: data.prenom!,
        dateNaissance: data.dateNaissance,
        carteIdentite: data.carteIdentite,
        email: data.email,
        specialite: data.specialite,
        telephone: data.telephone,
        institution: data.institution,
        fonction: data.fonction,
        ville: data.ville,
        laboratoireId: labId,
        eventId,
        force,
      };
      await createPriseEnCharge(payload);
      toast.success('Declaration created successfully');
      navigate(`/sponsorships?eventId=${eventId}`);
    } catch (error: any) {
      if (error.response?.status === 409) {
        setDuplicates(error.response.data.duplicates || []);
        setPendingData(data);
        setPendingAction('submit');
      } else {
        toast.error(error.response?.data?.message || 'Error creating declaration');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const saveAndContinue = async (data: DeclarationFormData, force = false) => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) {
      toast.error('Error: Laboratory not identified');
      return;
    }
    if (!eventId || !isValidEventId) {
      toast.error('Error: No event selected');
      return;
    }

    setIsLoading(true);
    try {
      const payload: CreatePriseEnChargeData = {
        nom: data.nom!,
        prenom: data.prenom!,
        dateNaissance: data.dateNaissance,
        carteIdentite: data.carteIdentite,
        email: data.email,
        specialite: data.specialite,
        telephone: data.telephone,
        institution: data.institution,
        fonction: data.fonction,
        ville: data.ville,
        laboratoireId: labId,
        eventId,
        force,
      };
      await createPriseEnCharge(payload);
      toast.success('Declaration saved');
    } catch (error: any) {
      if (error.response?.status === 409) {
        setDuplicates(error.response.data.duplicates || []);
        setPendingData(data);
        setPendingAction('saveAndContinue');
      } else {
        toast.error(error.response?.data?.message || 'Error saving declaration');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmForce = async () => {
    if (!pendingData || !pendingAction) return;
    setDuplicates([]);
    if (pendingAction === 'submit') {
      await submit(pendingData, true);
    } else {
      await saveAndContinue(pendingData, true);
    }
    setPendingData(null);
    setPendingAction(null);
  };

  const handleCancelDuplicate = () => {
    setDuplicates([]);
    setPendingData(null);
    setPendingAction(null);
  };

  if (!eventId || !isValidEventId) {
    return (
      <AppLayout
        title="Declare Sponsorship"
        subtitle="Enter participant information"
        layoutVariant="laboratory-dashboard"
      >
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              Please select a valid event first
            </p>
            <Button onClick={() => navigate('/events')}>
              Select an Event
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Declare Sponsorship"
      subtitle="Enter participant information"
      layoutVariant="laboratory-dashboard"
    >
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 h-10 rounded-xl border-cyan-300 bg-white text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>

        <DeclarationForm
          onSubmit={(data) => submit(data)}
          onSaveAndContinue={(data) => saveAndContinue(data)}
          isLoading={isLoading}
        />
      </div>

      <AlertDialog open={duplicates.length > 0} onOpenChange={(open) => { if (!open) handleCancelDuplicate(); }}>
        <AlertDialogContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px' }}>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2" style={{ color: '#0e7490' }}>
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Potential Duplicate Detected
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3" style={{ color: '#475569' }}>
                <p>A similar declaration already exists for this event:</p>
                {duplicates.map((d) => (
                  <div key={d.id} style={{ borderRadius: '8px', border: '1px solid rgba(8,145,178,0.2)', padding: '12px', fontSize: '14px', background: 'rgba(8,145,178,0.03)', color: '#0f172a' }} className="space-y-1">
                    <p><span className="font-medium">Name:</span> {d.prenom} {d.nom}</p>
                    {d.email && <p><span className="font-medium">Email:</span> {d.email}</p>}
                    {d.telephone && <p><span className="font-medium">Phone:</span> {d.telephone}</p>}
                    <p><span className="font-medium">Status:</span> {d.statut}</p>
                    {d.reasons?.length > 0 && (
                      <p className="text-muted-foreground text-xs">Similarity: {d.reasons.join(', ')}</p>
                    )}
                  </div>
                ))}
                <p className="text-sm">Do you want to create the declaration anyway?</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelDuplicate}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmForce}>
              Create Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
