import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { DeclarationForm } from '@/components/forms/DeclarationForm';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { createPriseEnCharge } from '@/lib/api/prisesEnCharge';
import { toast } from 'sonner';

export default function Declare() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const eventId = searchParams.get('eventId');

  const handleSubmit = async (data: any) => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) {
      toast.error('Error: Laboratory not identified');
      return;
    }

    if (!eventId) {
      toast.error('Error: No event selected');
      return;
    }

    setIsLoading(true);
    try {
      await createPriseEnCharge({
        ...data,
        laboratoireId: labId,
        eventId: eventId,
      });
      toast.success('Declaration created successfully');
      navigate(`/sponsorships?eventId=${eventId}`);
    } catch (error: any) {
      console.error('Error creating declaration:', error);
      toast.error(error.response?.data?.error || 'Error creating declaration');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveAndContinue = async (data: any) => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) {
      toast.error('Error: Laboratory not identified');
      return;
    }

    if (!eventId) {
      toast.error('Error: No event selected');
      return;
    }

    setIsLoading(true);
    try {
      await createPriseEnCharge({
        ...data,
        laboratoireId: labId,
        eventId: eventId,
      });
      toast.success('Declaration saved');
    } catch (error: any) {
      console.error('Error saving declaration:', error);
      toast.error(error.response?.data?.error || 'Error saving');
    } finally {
      setIsLoading(false);
    }
  };

  // If no eventId, redirect to events page
  if (!eventId) {
    return (
      <AppLayout 
        title="Declare Sponsorship"
        subtitle="Enter participant information"
      >
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              Please select an event first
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
    >
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Retour
        </Button>

        <DeclarationForm 
          onSubmit={handleSubmit}
          onSaveAndContinue={handleSaveAndContinue}
          isLoading={isLoading}
        />
      </div>
    </AppLayout>
  );
}
