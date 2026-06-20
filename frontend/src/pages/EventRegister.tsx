import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, MapPin, Users, ArrowLeft, CheckCircle, User, Mail, Phone, Building2, Stethoscope, Loader2, Shield, XCircle, AlertCircle, BadgeDollarSign, Moon, UtensilsCrossed, ListChecks, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { getEventById, type Event } from '@/lib/api/events';
import { getPublicLaboratories } from '@/lib/api/users';
import axiosInstance from '@/lib/axios';

interface FieldErrors {
  prenom?: string;
  nom?: string;
  email?: string;
  phone?: string;
  dateNaissance?: string;
  carteIdentite?: string;
  specialty?: string;
  fonction?: string;
  institution?: string;
  motivation?: string;
  requestedLaboratoryId?: string;
  customLaboratoryName?: string;
  customLaboratoryPhone?: string;
}

interface ProgrammeSession {
  raw: string;
  day: string;
  timeRange: string;
  title: string;
  speaker: string;
  room: string;
  notes: string;
}

function parseProgrammeSessions(programmeText?: string): ProgrammeSession[] {
  if (!programmeText || !programmeText.trim()) return [];

  return programmeText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((raw) => {
      const session: ProgrammeSession = {
        raw,
        day: '',
        timeRange: '',
        title: raw,
        speaker: '',
        room: '',
        notes: '',
      };

      const [leftPart, ...rightParts] = raw.split(' - ');
      const hasStructuredContent = rightParts.length > 0;

      if (!hasStructuredContent) {
        return session;
      }

      const rightJoined = rightParts.join(' - ');
      const timeMatch = leftPart.match(/\b\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\b/);

      if (timeMatch) {
        session.timeRange = timeMatch[0];
        session.day = leftPart.replace(timeMatch[0], '').trim();
      } else {
        session.day = leftPart.trim();
      }

      const rightSegments = rightJoined.split('|').map((s) => s.trim()).filter(Boolean);
      if (rightSegments.length > 0) {
        session.title = rightSegments[0];
      }

      rightSegments.slice(1).forEach((segment) => {
        if (segment.toLowerCase().startsWith('speaker:')) {
          session.speaker = segment.replace(/^speaker:\s*/i, '').trim();
        } else if (segment.toLowerCase().startsWith('room:')) {
          session.room = segment.replace(/^room:\s*/i, '').trim();
        } else if (segment.toLowerCase().startsWith('notes:')) {
          session.notes = segment.replace(/^notes:\s*/i, '').trim();
        }
      });

      return session;
    });
}

export default function EventRegister() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [accountOption, setAccountOption] = useState<'auto' | 'manual' | 'existing' | 'skip' | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [event, setEvent] = useState<Event | null>(null);
  const [isLoadingEvent, setIsLoadingEvent] = useState(true);
  const fromRegistration = location.state?.fromRegistration as boolean | undefined;

  console.log('📝 EventRegister loaded for eventId:', eventId);

  useEffect(() => {
    console.log('🛡️ Event registration page loaded - blocking redirects');
    const currentPath = window.location.pathname;
    if (!currentPath.startsWith('/event/register')) {
      console.warn('⚠️ Not on event registration path:', currentPath);
    }
    return () => {
      console.log('🛡️ Event registration page unmounting');
    };
  }, []);

  const [formData, setFormData] = useState({
    prenom: '',
    nom: '',
    email: '',
    phone: '',
    dateNaissance: '',
    carteIdentite: '',
    specialty: '',
    fonction: '',
    institution: '',
    motivation: '',
    requestedLaboratoryId: '',
    customLaboratoryName: '',
    customLaboratoryPhone: '',
  });

  const [selectedProgramme, setSelectedProgramme] = useState<string[]>([]);
  const [requestedAmount, setRequestedAmount] = useState<string>('');
  const [laboratories, setLaboratories] = useState<Array<{ id: string, name: string }>>([]);
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);
  const [laboratorySearch, setLaboratorySearch] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId) return;
      try {
        setIsLoadingEvent(true);
        console.log('📅 Fetching event:', eventId);
        const eventData = await getEventById(eventId);
        console.log('✅ Event loaded:', eventData.nom);
        setEvent(eventData);
      } catch (error) {
        console.error('❌ Error fetching event:', error);
        toast({ title: 'Error', description: 'Could not load event details', variant: 'destructive' });
      } finally {
        setIsLoadingEvent(false);
      }
    };
    fetchEvent();
  }, [eventId, toast]);

  useEffect(() => {
    const fetchLaboratories = async () => {
      try {
        setIsLoadingLabs(true);
        console.log('🔬 Fetching laboratories from /api/laboratories/public...');
        const labs = await getPublicLaboratories();
        console.log('✅ Laboratories loaded:', labs.length, labs);
        setLaboratories(labs);
      } catch (error) {
        console.error('❌ Error fetching laboratories:', error);
        toast({ title: 'Warning', description: 'Could not load laboratories. You can skip this field.', variant: 'default' });
        setLaboratories([]);
      } finally {
        setIsLoadingLabs(false);
      }
    };
    fetchLaboratories();
  }, [toast]);

  useEffect(() => {
    if (isAuthenticated) {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          setFormData(prev => ({
            ...prev,
            prenom: user.prenom || '',
            nom: user.nom || '',
            dateNaissance: '',
            carteIdentite: '',
            email: user.email || '',
            specialty: user.specialite || '',
            fonction: user.fonction || '',
          }));
          if (fromRegistration) {
            toast({
              title: '✅ Account created successfully!',
              description: 'Your information has been pre-filled. Please complete the event registration.',
              duration: 5000,
            });
          }
        } catch (error) {
          console.error('Error parsing user data:', error);
        }
      }
    }
  }, [isAuthenticated, fromRegistration, toast]);

  if (isLoadingEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(140deg, #e2ebf5 0%, #cddbeb 55%, #bacde0 100%)' }}>
        <div className="text-center py-16 bg-white rounded-2xl shadow-2xl p-8 max-w-md">
          <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Calendar className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-xl font-bold mb-2">Loading Event...</h2>
          <p className="text-gray-600">Please wait while we load the event details.</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(140deg, #e2ebf5 0%, #cddbeb 55%, #bacde0 100%)' }}>
        <div className="text-center py-16 bg-white rounded-2xl shadow-2xl p-8 max-w-md">
          <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-xl font-bold mb-2">Event Not Found</h2>
          <p className="text-gray-600 mb-6">This event does not exist or has been removed.</p>
          <Button onClick={() => navigate('/laboratory/events')} className="bg-gradient-to-r from-cyan-700 via-blue-700 to-indigo-700 hover:from-cyan-800 hover:via-blue-800 hover:to-indigo-800">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>
        </div>
      </div>
    );
  }

  const programmeSessions = parseProgrammeSessions(event.programme);
  const normalizedLabSearch = laboratorySearch.trim().toLowerCase();
  const filteredLaboratories = normalizedLabSearch
    ? laboratories.filter((lab) => lab.name.toLowerCase().includes(normalizedLabSearch))
    : laboratories;
  const selectedLaboratory = laboratories.find((lab) => lab.id === formData.requestedLaboratoryId);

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
      case 'phone':
        if (!value.trim()) return 'Phone number is required';
        const cleanPhone = value.replace(/[\s\-\(\)\.]/g, '');
        if (!/^\+?[0-9]{8,15}$/.test(cleanPhone)) return 'Invalid phone format (8-15 digits, optional + prefix)';
        break;
      case 'specialty':
        if (!value.trim()) return 'Specialty is required';
        if (value.trim().length < 3) return 'Specialty must contain at least 3 characters';
        if (value.trim().length > 100) return 'Specialty cannot exceed 100 characters';
        if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(value)) return 'Specialty contains invalid characters';
        break;
      case 'fonction':
        if (!value.trim()) return 'Function/Position is required';
        if (value.trim().length < 2) return 'Function must contain at least 2 characters';
        if (value.trim().length > 100) return 'Function cannot exceed 100 characters';
        if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(value)) return 'Function contains invalid characters';
        break;
      case 'institution':
        if (!value.trim()) return 'Institution is required';
        if (value.trim().length < 2) return 'Institution must contain at least 2 characters';
        if (value.trim().length > 150) return 'Institution cannot exceed 150 characters';
        if (!/^[a-zA-ZÀ-ÿ0-9\s\-,.'/()&]+$/.test(value)) return 'Institution contains invalid characters';
        break;
      case 'dateNaissance': {
        if (value) {
          const dob = new Date(value);
          const today = new Date();
          if (isNaN(dob.getTime())) return 'Invalid date format';
          if (dob > today) return 'Date of birth cannot be in the future';
          const age = today.getFullYear() - dob.getFullYear() - (today < new Date(today.getFullYear(), dob.getMonth(), dob.getDate()) ? 1 : 0);
          if (age < 15) return 'Age must be at least 15 years';
          if (age > 100) return 'Please enter a valid date of birth';
        }
        break;
      }
      case 'carteIdentite': {
        if (value.trim()) {
          const cinClean = value.trim().replace(/\s/g, '');
          if (!/^\d{8}$/.test(cinClean)) return 'CIN must contain exactly 8 digits';
        }
        break;
      }
      case 'motivation':
        if (value.trim()) {
          if (value.trim().length > 500) return 'Motivation cannot exceed 500 characters';
        }
        break;
      case 'requestedLaboratoryId':
        if (!value || !value.trim()) return 'Please select a laboratory for sponsorship';
        break;
      case 'customLaboratoryName':
        if (formData.requestedLaboratoryId === 'other_laboratory') {
          if (!value.trim()) return 'Laboratory name is required';
          if (value.trim().length < 2) return 'Laboratory name must be at least 2 characters';
        }
        break;
      case 'customLaboratoryPhone':
        if (formData.requestedLaboratoryId === 'other_laboratory') {
          if (!value.trim()) return 'Laboratory phone is required';
          const cleanCustomLabPhone = value.replace(/[\s\-\(\)\.]/g, '');
          if (!/^\+?[0-9]{8,15}$/.test(cleanCustomLabPhone)) return 'Invalid laboratory phone format';
        }
        break;
    }
    return undefined;
  };

  const handleAccountOptionChange = (option: 'auto' | 'manual' | 'existing') => {
    if (option === 'manual') {
      console.log('🚀 Navigating to /register with eventId:', eventId, 'returnUrl:', `/event/register/${eventId}`);
      navigate('/register', { state: { eventId, returnUrl: `/event/register/${eventId}` } });
    } else if (option === 'existing') {
      console.log('🚀 Navigating to /login with returnUrl:', `/event/register/${eventId}`);
      sessionStorage.setItem('returnUrl', `/event/register/${eventId}`);
      navigate(`/login?returnUrl=/event/register/${eventId}`, { state: { returnUrl: `/event/register/${eventId}` } });
    } else {
      setAccountOption(option);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const fieldError = validateField(field, value);
      setFieldErrors(prev => ({ ...prev, [field]: fieldError }));
    }
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const fieldError = validateField(field, formData[field as keyof typeof formData]);
    setFieldErrors(prev => ({ ...prev, [field]: fieldError }));
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    let isValid = true;
    const requiredFields = ['prenom', 'nom', 'email', 'phone', 'specialty', 'fonction', 'institution', 'requestedLaboratoryId'];
    requiredFields.forEach((field) => {
      const error = validateField(field, formData[field as keyof typeof formData]);
      if (error) { errors[field as keyof FieldErrors] = error; isValid = false; }
    });
    setFieldErrors(errors);
    const allTouched: Record<string, boolean> = {};
    requiredFields.forEach(field => { allTouched[field] = true; });
    if (formData.requestedLaboratoryId === 'other_laboratory') {
      const customLabFields = ['customLaboratoryName', 'customLaboratoryPhone'];
      customLabFields.forEach((field) => {
        const error = validateField(field, formData[field as keyof typeof formData]);
        if (error) { errors[field as keyof FieldErrors] = error; isValid = false; }
        allTouched[field] = true;
      });
    }
    setTouched(allTouched);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast({ title: 'Required fields', description: 'Please fill in all required fields correctly.', variant: 'destructive' });
      return;
    }
    if (!isAuthenticated && !fromRegistration && !accountOption) {
      toast({ title: 'Account option required', description: 'Please choose how you want to continue (auto account, create your own, or existing).', variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);
    // authenticated users skip account creation; fromRegistration flow defaults to 'skip'; otherwise use chosen option
    const finalAccountOption = isAuthenticated ? 'skip' : (accountOption ?? (fromRegistration ? 'skip' : 'manual'));
    try {
      const response = await axiosInstance.post(`/events/${eventId}/register`, {
          prenom: formData.prenom,
          nom: formData.nom,
          email: formData.email,
          phone: formData.phone,
          dateNaissance: formData.dateNaissance || undefined,
          carteIdentite: formData.carteIdentite || undefined,
          specialty: formData.specialty,
          fonction: formData.fonction,
          institution: formData.institution,
          motivation: formData.motivation,
          accountOption: finalAccountOption,
          requestedLaboratoryId: formData.requestedLaboratoryId || undefined,
          requestedAmount: formData.requestedLaboratoryId && requestedAmount ? parseFloat(requestedAmount) : undefined,
          selectedProgramme,
          customLaboratoryName: formData.requestedLaboratoryId === 'other_laboratory' ? formData.customLaboratoryName : undefined,
          customLaboratoryPhone: formData.requestedLaboratoryId === 'other_laboratory' ? formData.customLaboratoryPhone : undefined,
      });
      const data = response.data;
      if (!data.success) throw new Error(data.message || 'Registration failed');
      setIsSubmitting(false);
      setIsSubmitted(true);
      toast({
        title: 'Registration submitted!',
        description: data.data.message || (finalAccountOption === 'auto'
          ? 'Your account credentials will be sent to your email.'
          : 'Your registration request has been sent successfully.')
      });
    } catch (error: any) {
      setIsSubmitting(false);
      toast({ title: 'Error', description: error.message || 'Something went wrong. Please try again.', variant: 'destructive' });
    }
  };

  const eventStatusPill = event.status === 'PUBLISHED'
    ? 'Registration open'
    : event.status === 'COMPLETED'
      ? 'Event completed'
      : event.status === 'CANCELLED'
        ? 'Cancelled'
        : 'Draft';

  const isEventPassed = new Date(event.dateFin) < new Date();
  const isRegistrationDisabled = event.status === 'COMPLETED' || event.status === 'CANCELLED' || isEventPassed;

  const remainingSeats = event.capacity != null ? Math.max(0, event.capacity - (event.participantCount || 0)) : null;
  const locationStr = typeof event.location === 'string'
    ? event.location
    : event.location?.address || event.location?.city || 'Location TBD';
  const formattedEventDates = `${new Date(event.dateDebut).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} → ${new Date(event.dateFin).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  if (isSubmitted) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.16),_transparent_32%),linear-gradient(140deg,#e7eef7_0%,#d6e3f1_52%,#bfd3e6_100%)] px-4 py-10">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 left-0 h-80 w-80 rounded-full bg-cyan-200/40 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-indigo-200/30 blur-3xl" />
        </div>
        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] max-w-2xl items-center justify-center">
          <div className="w-full rounded-[32px] border border-white/60 bg-white/90 p-8 shadow-[0_30px_120px_rgba(15,23,42,0.16)] backdrop-blur-xl sm:p-10">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-green-100">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <div className="space-y-3 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <Shield className="h-3.5 w-3.5" />
                Registration confirmed
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">You are registered</h2>
              <p className="mx-auto max-w-md text-sm leading-6 text-slate-600">
                Your registration for <span className="font-semibold text-slate-900">{event.nom}</span> has been received.
                Check your inbox for the next steps and login instructions.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Button variant="outline" onClick={() => navigate('/')} className="h-11 rounded-xl border-slate-300 bg-white">
                Browse events
              </Button>
              {isAuthenticated ? (
                <Button onClick={() => navigate('/participant/events')} className="h-11 rounded-xl bg-gradient-to-r from-cyan-700 via-blue-700 to-indigo-700 hover:from-cyan-800 hover:via-blue-800 hover:to-indigo-800">
                  View my registrations
                </Button>
              ) : (
                <Button onClick={() => navigate('/login')} className="h-11 rounded-xl bg-gradient-to-r from-cyan-700 via-blue-700 to-indigo-700 hover:from-cyan-800 hover:via-blue-800 hover:to-indigo-800">
                  Sign in
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.16),_transparent_30%),linear-gradient(140deg,#e7eef7_0%,#d6e3f1_52%,#bfd3e6_100%)] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <style>{`
        @keyframes floatOrb {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-25px) scale(1.06); }
        }
        @keyframes floatOrb2 {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          33% { transform: translateY(-18px) translateX(10px); }
          66% { transform: translateY(8px) translateX(-8px); }
        }
      `}</style>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 h-[24rem] w-[24rem] rounded-full bg-cyan-200/30 blur-3xl" style={{ animation: 'floatOrb 8s ease-in-out infinite' }} />
        <div className="absolute bottom-0 -right-16 h-[30rem] w-[30rem] rounded-full bg-indigo-200/25 blur-3xl" style={{ animation: 'floatOrb 10s ease-in-out infinite reverse' }} />
        <div className="absolute top-1/3 right-[4%] h-64 w-64 rounded-full bg-slate-200/20 blur-3xl" style={{ animation: 'floatOrb2 12s ease-in-out infinite' }} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/70 bg-white/80 shadow-lg backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white"
            >
              <ArrowLeft className="h-5 w-5 text-slate-700" />
            </button>
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-700">
                Event registration
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Complete your registration</h1>
              <p className="mt-1 text-sm text-slate-600">A streamlined registration experience with a clear event summary and guided form sections.</p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3 rounded-full border border-white/70 bg-white/80 px-4 py-2 shadow-lg backdrop-blur-md">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-sm font-semibold text-slate-700">{eventStatusPill}</span>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <div className="overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_30px_100px_rgba(15,23,42,0.14)] backdrop-blur-xl">
              <div className="relative h-64 bg-gradient-to-br from-cyan-700 via-blue-700 to-indigo-800">
                {event.image ? (
                  <img src={event.image} alt={event.nom} className="h-full w-full object-cover opacity-75" />
                ) : (
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),_transparent_35%),linear-gradient(135deg,rgba(8,145,178,0.95),rgba(37,99,235,0.95),rgba(79,70,229,0.95))]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur-md">
                    {eventStatusPill}
                  </div>
                  <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{event.nom}</h2>
                  <div className="mt-4 space-y-2 text-sm text-white/85">
                    <div className="flex items-center gap-2"><Calendar className="h-4 w-4" />{formattedEventDates}</div>
                    <div className="flex items-center gap-2"><MapPin className="h-4 w-4" />{locationStr}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-4 sm:divide-y-0">
                {event.prix != null && (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-5 text-center">
                    <BadgeDollarSign className="h-5 w-5 text-cyan-700" />
                    <div className="text-lg font-bold text-slate-900">{event.prix.toLocaleString('fr-DZ')}</div>
                    <div className="text-xs text-slate-500">DA / person</div>
                  </div>
                )}
                {event.capacity != null && (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-5 text-center">
                    <Users className="h-5 w-5 text-blue-700" />
                    <div className="text-lg font-bold text-slate-900">
                      {remainingSeats}
                      <span className="text-sm font-medium text-slate-400"> / {event.capacity}</span>
                    </div>
                    <div className="text-xs text-slate-500">seats left</div>
                  </div>
                )}
                {event.nbrNuites != null && (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-5 text-center">
                    <Moon className="h-5 w-5 text-indigo-700" />
                    <div className="text-lg font-bold text-slate-900">{event.nbrNuites}</div>
                    <div className="text-xs text-slate-500">night{event.nbrNuites > 1 ? 's' : ''}</div>
                  </div>
                )}
                {event.nbrDiners != null && (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-5 text-center">
                    <UtensilsCrossed className="h-5 w-5 text-amber-700" />
                    <div className="text-lg font-bold text-slate-900">{event.nbrDiners}</div>
                    <div className="text-xs text-slate-500">dinner{event.nbrDiners > 1 ? 's' : ''}</div>
                  </div>
                )}
              </div>

              {(event.description || event.contactEmail || event.contactPhoneNumber) && (
                <div className="border-t border-slate-100 p-6">
                  <div className="rounded-2xl bg-slate-50 p-5">
                    <div className="mb-2 text-sm font-semibold text-slate-900">Quick details</div>
                    <p className="text-sm leading-6 text-slate-600">
                      {event.description?.slice(0, 220) || 'A modern event registration form designed to make the sign-up process clear, quick, and professional.'}
                      {event.description && event.description.length > 220 ? '…' : ''}
                    </p>
                    <div className="mt-4 grid gap-2 text-xs text-slate-600">
                      {event.contactEmail && <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-cyan-700" />{event.contactEmail}</div>}
                      {event.contactPhoneNumber && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-cyan-700" />{event.contactPhoneNumber}</div>}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-[24px] border border-white/70 bg-white/85 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                  <ListChecks className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">Why this layout works</h3>
              </div>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-cyan-600" />Event summary stays visible while filling the form.</li>
                <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-blue-600" />Sections reduce cognitive load and improve readability.</li>
                <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-indigo-600" />The submit action is isolated at the bottom for clarity.</li>
              </ul>
            </div>
          </aside>

          <main className="space-y-6">
            {!isAuthenticated && !fromRegistration && (
              <div className="rounded-[28px] border border-white/70 bg-white/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Choose how you want to continue</h3>
                    <p className="text-sm text-slate-500">Pick the registration path that matches your situation.</p>
                  </div>
                </div>
                <div className="grid gap-3 lg:grid-cols-3">
                  <button
                    type="button"
                    className={`rounded-2xl border p-4 text-left transition-all ${accountOption === 'auto' ? 'border-cyan-500 bg-cyan-50 shadow-sm' : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-sm'}`}
                    onClick={() => handleAccountOptionChange('auto')}
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div className="font-semibold text-slate-900">Auto account</div>
                    <p className="mt-1 text-sm text-slate-600">We create the account and email the access details.</p>
                  </button>
                  <button
                    type="button"
                    className={`rounded-2xl border p-4 text-left transition-all ${accountOption === 'manual' ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm'}`}
                    onClick={() => handleAccountOptionChange('manual')}
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="font-semibold text-slate-900">Create my own account</div>
                    <p className="mt-1 text-sm text-slate-600">Go through the regular registration flow with your own password.</p>
                  </button>
                  <button
                    type="button"
                    className={`rounded-2xl border p-4 text-left transition-all ${accountOption === 'existing' ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm'}`}
                    onClick={() => handleAccountOptionChange('existing')}
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <CheckCircle className="h-5 w-5" />
                    </div>
                    <div className="font-semibold text-slate-900">I already have an account</div>
                    <p className="mt-1 text-sm text-slate-600">Sign in first and we'll pre-fill your information.</p>
                  </button>
                </div>
              </div>
            )}

            {isAuthenticated && (
              <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 px-5 py-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">You are signed in</p>
                    <p className="text-sm text-emerald-800/80">Your profile is pre-filled. Complete the missing details below.</p>
                  </div>
                </div>
              </div>
            )}

            {isEventPassed && (
              <div className="rounded-[24px] border border-red-200 bg-red-50 px-5 py-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white">
                    <XCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-red-900">Event registration has ended</p>
                    <p className="text-sm text-red-800/80">This event ended on {new Date(event.dateFin).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. Registration is no longer available.</p>
                  </div>
                </div>
              </div>
            )}

            {!isAuthenticated && fromRegistration && (
              <div className="rounded-[24px] border border-blue-200 bg-blue-50 px-5 py-4 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white">
                      <Shield className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-blue-900">Account created successfully</p>
                      <p className="text-sm text-blue-800/80">Sign in now so we can pre-fill your details.</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => navigate(`/login?returnUrl=/event/register/${eventId}`, { state: { returnUrl: `/event/register/${eventId}` } })}
                    className="rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Sign in
                  </Button>
                </div>
              </div>
            )}

            {(accountOption || isAuthenticated || fromRegistration) && !isRegistrationDisabled && (
              <div className="overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_30px_100px_rgba(15,23,42,0.14)] backdrop-blur-xl">
                <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-cyan-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-700">
                        Registration form
                      </div>
                      <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Registration details</h2>
                      <p className="mt-1 text-sm text-slate-500">Fields marked with * are required.</p>
                    </div>
                    <div className="hidden rounded-2xl bg-slate-50 px-4 py-3 text-right sm:block">
                      <div className="text-xs uppercase tracking-[0.16em] text-slate-400">Event</div>
                      <div className="mt-1 max-w-[260px] truncate text-sm font-semibold text-slate-900">{event.nom}</div>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-7 px-6 py-6 sm:px-8">
                  <FieldSection icon={<User className="h-4 w-4 text-cyan-700" />} title="Personal information">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <FormField label="Last Name *" id="nom" placeholder="Doe" value={formData.nom} onChange={v => handleChange('nom', v)} onBlur={() => handleBlur('nom')} error={fieldErrors.nom} touched={touched.nom} />
                      <FormField label="First Name *" id="prenom" placeholder="John" value={formData.prenom} onChange={v => handleChange('prenom', v)} onBlur={() => handleBlur('prenom')} error={fieldErrors.prenom} touched={touched.prenom} />
                    </div>
                  </FieldSection>

                  <FieldSection icon={<Mail className="h-4 w-4 text-cyan-700" />} title="Contact details">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <FormField label="Email *" id="email" type="email" placeholder="john.doe@example.com" value={formData.email} onChange={v => handleChange('email', v)} onBlur={() => handleBlur('email')} error={fieldErrors.email} touched={touched.email} />
                      <FormField label="Phone *" id="phone" type="tel" placeholder="+216 XX XXX XXX" value={formData.phone} onChange={v => handleChange('phone', v)} onBlur={() => handleBlur('phone')} error={fieldErrors.phone} touched={touched.phone} />
                      <FormField label="Date of birth" id="dateNaissance" type="date" value={formData.dateNaissance} onChange={v => handleChange('dateNaissance', v)} onBlur={() => handleBlur('dateNaissance')} error={fieldErrors.dateNaissance} touched={touched.dateNaissance} />
                      <FormField label="Identity card (CIN)" id="carteIdentite" placeholder="e.g., 12345678" value={formData.carteIdentite} onChange={v => handleChange('carteIdentite', v)} onBlur={() => handleBlur('carteIdentite')} error={fieldErrors.carteIdentite} touched={touched.carteIdentite} />
                    </div>
                  </FieldSection>

                  <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-sky-700" />
                      <p className="text-sm leading-6 text-sky-900/85">
                        <strong>Professional information:</strong> please provide your specialty and role clearly. This helps laboratories and organizers review your request faster.
                      </p>
                    </div>
                  </div>

                  <FieldSection icon={<Stethoscope className="h-4 w-4 text-cyan-700" />} title="Professional background">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <FormField label="Specialty *" id="specialty" placeholder="e.g., Cardiology, Pediatrics" value={formData.specialty} onChange={v => handleChange('specialty', v)} onBlur={() => handleBlur('specialty')} error={fieldErrors.specialty} touched={touched.specialty} />
                      <FormField label="Function / position *" id="fonction" placeholder="e.g., Consultant, Resident" value={formData.fonction} onChange={v => handleChange('fonction', v)} onBlur={() => handleBlur('fonction')} error={fieldErrors.fonction} touched={touched.fonction} />
                    </div>
                    <FormField label="Institution *" id="institution" placeholder="e.g., University Hospital, Private Clinic" value={formData.institution} onChange={v => handleChange('institution', v)} onBlur={() => handleBlur('institution')} error={fieldErrors.institution} touched={touched.institution} />
                  </FieldSection>

                  {programmeSessions.length > 0 && (
                    <FieldSection icon={<ListChecks className="h-4 w-4 text-cyan-700" />} title="Programme">
                      <p className="mb-3 text-sm text-slate-500">Select the sessions you plan to attend.</p>
                      <div className="space-y-3">
                        {programmeSessions.map((session, i) => {
                          const checked = selectedProgramme.includes(session.raw);
                          return (
                            <label key={`${session.raw}-${i}`} className={`block cursor-pointer rounded-2xl border p-4 transition-all ${checked ? 'border-cyan-500 bg-cyan-50 shadow-sm' : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-sm'}`}>
                              <div className="flex items-start gap-3">
                                <input type="checkbox" checked={checked} onChange={() => setSelectedProgramme(prev => checked ? prev.filter(x => x !== session.raw) : [...prev, session.raw])} className="mt-1 h-4 w-4 rounded border-slate-300 text-cyan-700" />
                                <div className="flex-1 space-y-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {session.day && <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">{session.day}</span>}
                                    {session.timeRange && <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-700">{session.timeRange}</span>}
                                  </div>
                                  <p className="text-sm font-semibold leading-snug text-slate-900">{session.title}</p>
                                  {(session.speaker || session.room) && (
                                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                                      {session.speaker && <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" />{session.speaker}</span>}
                                      {session.room && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{session.room}</span>}
                                    </div>
                                  )}
                                  {session.notes && <p className="text-xs text-slate-500">{session.notes}</p>}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </FieldSection>
                  )}

                  <FieldSection icon={<Building2 className="h-4 w-4 text-cyan-700" />} title="Sponsorship request *">
                    <div className="space-y-3">
                      <Label className="text-xs font-medium text-slate-700">Select a laboratory for your sponsorship *</Label>
                      <div className="space-y-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <Input
                            value={laboratorySearch}
                            onChange={(e) => {
                              const value = e.target.value;
                              setLaboratorySearch(value);
                              setTouched((prev) => ({ ...prev, requestedLaboratoryId: true }));

                              const exactLab = laboratories.find(
                                (lab) => lab.name.toLowerCase() === value.trim().toLowerCase()
                              );

                              if (exactLab) {
                                handleChange('requestedLaboratoryId', exactLab.id);
                              } else if (formData.requestedLaboratoryId !== 'other_laboratory') {
                                handleChange('requestedLaboratoryId', '');
                              }
                            }}
                            onBlur={() => {
                              if (!laboratorySearch.trim() && formData.requestedLaboratoryId !== 'other_laboratory') {
                                handleChange('requestedLaboratoryId', '');
                              }
                            }}
                            placeholder={isLoadingLabs ? 'Loading laboratories...' : 'Search laboratory by name...'}
                            className={`h-11 rounded-xl bg-white pl-9 text-slate-900 ${fieldErrors.requestedLaboratoryId && touched.requestedLaboratoryId ? 'border-red-500' : 'border-slate-300'}`}
                            disabled={isLoadingLabs}
                          />
                        </div>

                        {!isLoadingLabs && formData.requestedLaboratoryId !== 'other_laboratory' && laboratorySearch.trim() && (
                          <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                            {filteredLaboratories.length > 0 ? (
                              filteredLaboratories.slice(0, 8).map((lab) => (
                                <button
                                  key={lab.id}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setLaboratorySearch(lab.name);
                                    handleChange('requestedLaboratoryId', lab.id);
                                    setTouched((prev) => ({ ...prev, requestedLaboratoryId: true }));
                                  }}
                                  className="block w-full px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                                >
                                  {lab.name}
                                </button>
                              ))
                            ) : (
                              <p className="px-3 py-2 text-xs text-slate-500">No laboratory found for this search.</p>
                            )}
                          </div>
                        )}

                        {selectedLaboratory && formData.requestedLaboratoryId !== 'other_laboratory' && (
                          <p className="text-xs font-medium text-emerald-700">Selected laboratory: {selectedLaboratory.name}</p>
                        )}

                        {formData.requestedLaboratoryId !== 'other_laboratory' && (
                          <Button
                            type="button"
                            variant="outline"
                            className="h-10 rounded-xl border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                            onClick={() => {
                              handleChange('requestedLaboratoryId', 'other_laboratory');
                              setTouched((prev) => ({ ...prev, requestedLaboratoryId: true }));
                              setFormData((prev) => ({
                                ...prev,
                                customLaboratoryName: laboratorySearch.trim() || prev.customLaboratoryName,
                              }));
                            }}
                          >
                            I cannot find my laboratory (enter manually)
                          </Button>
                        )}

                        {formData.requestedLaboratoryId === 'other_laboratory' && (
                          <Button
                            type="button"
                            variant="ghost"
                            className="h-9 px-0 text-xs text-cyan-700 hover:bg-transparent hover:text-cyan-800"
                            onClick={() => {
                              handleChange('requestedLaboratoryId', '');
                              setFormData((prev) => ({ ...prev, customLaboratoryName: '', customLaboratoryPhone: '' }));
                            }}
                          >
                            Back to laboratory search
                          </Button>
                        )}
                      </div>
                      {fieldErrors.requestedLaboratoryId && touched.requestedLaboratoryId && (
                        <p className="text-[10px] text-red-500">{fieldErrors.requestedLaboratoryId}</p>
                      )}
                      <p className="text-xs text-slate-500">The selected laboratory will receive your request.</p>

                      {formData.requestedLaboratoryId === 'other_laboratory' && (
                        <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                          <p className="text-xs font-medium text-amber-900">This laboratory is not listed. Enter its details and the admin will be notified.</p>
                          <div className="space-y-1">
                            <Label className="text-xs font-medium text-slate-700">Laboratory name *</Label>
                            <Input value={formData.customLaboratoryName} onChange={e => handleChange('customLaboratoryName', e.target.value)} onBlur={() => handleBlur('customLaboratoryName')} placeholder="e.g., Bio Pharma Lab" className={`h-11 rounded-xl bg-white text-slate-900 ${fieldErrors.customLaboratoryName && touched.customLaboratoryName ? 'border-red-500' : 'border-slate-300'}`} />
                            {fieldErrors.customLaboratoryName && touched.customLaboratoryName && <p className="text-[10px] text-red-500">{fieldErrors.customLaboratoryName}</p>}
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs font-medium text-slate-700">Laboratory phone *</Label>
                            <Input value={formData.customLaboratoryPhone} onChange={e => handleChange('customLaboratoryPhone', e.target.value)} onBlur={() => handleBlur('customLaboratoryPhone')} placeholder="+213..." className={`h-11 rounded-xl bg-white text-slate-900 ${fieldErrors.customLaboratoryPhone && touched.customLaboratoryPhone ? 'border-red-500' : 'border-slate-300'}`} />
                            {fieldErrors.customLaboratoryPhone && touched.customLaboratoryPhone && <p className="text-[10px] text-red-500">{fieldErrors.customLaboratoryPhone}</p>}
                          </div>
                        </div>
                      )}

                      {formData.requestedLaboratoryId && (
                        <div className="space-y-1.5 pt-2">
                          <Label className="text-xs font-medium text-slate-700">Requested amount (optional)</Label>
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              step="100"
                              placeholder={event.prix != null ? `Max: ${event.prix.toLocaleString('fr-DZ')} DA` : 'Enter amount in DA'}
                              value={requestedAmount}
                              onChange={e => setRequestedAmount(e.target.value)}
                              className="h-11 rounded-xl pr-12 bg-white text-slate-900 border-slate-300"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">DA</span>
                          </div>
                          {event.prix != null && requestedAmount && (
                            <p className="text-xs font-medium text-purple-600">= {Math.round((parseFloat(requestedAmount) / event.prix) * 100)}% of event price</p>
                          )}
                          <p className="text-xs text-slate-500">Leave empty to let the laboratory decide the amount.</p>
                        </div>
                      )}
                    </div>
                  </FieldSection>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="motivation" className="text-xs font-medium text-slate-700">Motivation (optional)</Label>
                      <span className={`text-[10px] ${formData.motivation.length > 500 ? 'text-red-500' : 'text-slate-400'}`}>{formData.motivation.length}/500</span>
                    </div>
                    <Textarea
                      id="motivation"
                      placeholder="Why would you like to attend this event?"
                      value={formData.motivation}
                      onChange={e => handleChange('motivation', e.target.value)}
                      onBlur={() => handleBlur('motivation')}
                      rows={4}
                      className={`resize-none rounded-2xl bg-white text-slate-900 border-slate-300 focus-visible:ring-cyan-500/25 ${fieldErrors.motivation && touched.motivation ? 'border-red-500' : ''}`}
                      maxLength={550}
                    />
                    {fieldErrors.motivation && touched.motivation && (
                      <div className="flex items-center gap-1 text-[10px] text-red-500">
                        <XCircle className="h-3 w-3" />
                        <span>{fieldErrors.motivation}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                    <Button type="button" variant="outline" onClick={() => navigate('/')} className="h-11 rounded-xl border-slate-300 bg-white sm:w-44">
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button type="submit" disabled={isSubmitting || isRegistrationDisabled} className="h-11 flex-1 rounded-xl bg-gradient-to-r from-cyan-700 via-blue-700 to-indigo-700 shadow-lg shadow-cyan-700/20 hover:from-cyan-800 hover:via-blue-800 hover:to-indigo-800">
                      {isSubmitting ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Submitting…</>
                      ) : isRegistrationDisabled ? 'Registration closed' : 'Confirm registration'}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

function FieldSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
        <div className="w-8 h-8 rounded-lg bg-cyan-100 flex items-center justify-center">{icon}</div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function FormField({
  label, id, placeholder, value, onChange, onBlur, error, touched, type = 'text'
}: {
  label: string; id: string; placeholder?: string; value: string;
  onChange: (v: string) => void; onBlur: () => void;
  error?: string; touched?: boolean; type?: string;
}) {
  const isValid = touched && !error && value.trim().length > 0;
  const hasError = error && touched;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-gray-700">{label}</Label>
      <div className="relative">
        <Input
          id={id} type={type} placeholder={placeholder ?? ''} value={value}
          onChange={e => onChange(e.target.value)} onBlur={onBlur}
          className={`h-10 pr-9 bg-white text-slate-900 border-slate-300 placeholder:text-slate-400 focus-visible:ring-cyan-500/25 focus-visible:border-cyan-500 ${hasError ? 'border-red-500 focus:ring-red-500' : ''} ${isValid ? 'border-green-500 focus:ring-green-500' : ''}`}
          required={label.includes('*')}
        />
        {isValid && <CheckCircle className="w-4 h-4 text-green-500 absolute right-2.5 top-1/2 -translate-y-1/2" />}
        {hasError && <XCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />}
      </div>
      {hasError && <div className="flex items-center gap-1 text-red-500 text-[10px] mt-1"><span>{error}</span></div>}
    </div>
  );
}
