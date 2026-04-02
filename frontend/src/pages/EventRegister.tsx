import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, MapPin, Users, ArrowLeft, CheckCircle, User, Mail, Phone, Building2, Stethoscope, Loader2, Shield, XCircle, AlertCircle, BadgeDollarSign, Moon, UtensilsCrossed, ListChecks } from 'lucide-react';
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
  specialty?: string;
  fonction?: string;
  institution?: string;
  motivation?: string;
  requestedLaboratoryId?: string;
  customLaboratoryName?: string;
  customLaboratoryEmail?: string;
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
  
  // Block any redirects while on this page
  useEffect(() => {
    console.log('🛡️ Event registration page loaded - blocking redirects');
    
    // Prevent axios from redirecting by ensuring we're on a public page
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
    specialty: '',
    fonction: '',
    institution: '',
    motivation: '',
    requestedLaboratoryId: '',
    customLaboratoryName: '',
    customLaboratoryEmail: '',
    customLaboratoryPhone: '',
  });

  const [selectedProgramme, setSelectedProgramme] = useState<string[]>([]);
  const [requestedAmount, setRequestedAmount] = useState<string>('');
  const [laboratories, setLaboratories] = useState<Array<{ id: string, name: string }>>([]);
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);

  // Fetch event data from API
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
        toast({
          title: 'Error',
          description: 'Could not load event details',
          variant: 'destructive',
        });
      } finally {
        setIsLoadingEvent(false);
      }
    };

    fetchEvent();
  }, [eventId, toast]);

  // Fetch laboratories for sponsorship selection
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
        toast({
          title: 'Warning',
          description: 'Could not load laboratories. You can skip this field.',
          variant: 'default',
        });
        setLaboratories([]);
      } finally {
        setIsLoadingLabs(false);
      }
    };

    fetchLaboratories();
  }, [toast]);

  // Auto-fill form if user just completed registration or logged in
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

  // Show loading state while fetching event
  if (isLoadingEvent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100 flex items-center justify-center p-4">
        <div className="text-center py-16 bg-white rounded-2xl shadow-xl p-8 max-w-md">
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
      <div className="min-h-screen bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100 flex items-center justify-center p-4">
        <div className="text-center py-16 bg-white rounded-2xl shadow-xl p-8 max-w-md">
          <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-xl font-bold mb-2">Event Not Found</h2>
          <p className="text-gray-600 mb-6">This event does not exist or has been removed.</p>
          <Button onClick={() => navigate('/laboratory/events')} className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>
        </div>
      </div>
    );
  }

  const programmeSessions = parseProgrammeSessions(event.programme);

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
        // Remove spaces, dashes, parentheses for validation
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

      case 'motivation':
        if (value.trim()) {
          if (value.trim().length > 500) return 'Motivation cannot exceed 500 characters';
        }
        break;
      
      case 'requestedLaboratoryId':
        // Optional field - no validation needed
        break;

      case 'customLaboratoryName':
        if (formData.requestedLaboratoryId === 'other_laboratory') {
          if (!value.trim()) return 'Laboratory name is required';
          if (value.trim().length < 2) return 'Laboratory name must be at least 2 characters';
        }
        break;

      case 'customLaboratoryEmail':
        if (formData.requestedLaboratoryId === 'other_laboratory') {
          if (!value.trim()) return 'Laboratory email is required';
          const customLabEmailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
          if (!customLabEmailRegex.test(value)) return 'Invalid laboratory email format';
        }
        break;

      case 'customLaboratoryPhone':
        if (formData.requestedLaboratoryId === 'other_laboratory') {
          if (!value.trim()) return 'Laboratory phone is required';
          const cleanCustomLabPhone = value.replace(/[\s\-\(\)\.]/g, '');
          if (!/^\+?[0-9]{8,15}$/.test(cleanCustomLabPhone)) {
            return 'Invalid laboratory phone format';
          }
        }
        break;
    }
    return undefined;
  };

  const handleAccountOptionChange = (option: 'auto' | 'manual' | 'existing') => {
    if (option === 'manual') {
      // Redirect to register page to create new account
      console.log('🚀 Navigating to /register with eventId:', eventId, 'returnUrl:', `/event/register/${eventId}`);
      navigate('/register', { state: { eventId, returnUrl: `/event/register/${eventId}` } });
    } else if (option === 'existing') {
      // Redirect to login page for existing users
      console.log('🚀 Navigating to /login with returnUrl:', `/event/register/${eventId}`);
      sessionStorage.setItem('returnUrl', `/event/register/${eventId}`);
      navigate(`/login?returnUrl=/event/register/${eventId}`, { state: { returnUrl: `/event/register/${eventId}` } });
    } else {
      setAccountOption(option);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Validate field if it has been touched
    if (touched[field]) {
      const fieldError = validateField(field, value);
      setFieldErrors(prev => ({
        ...prev,
        [field]: fieldError
      }));
    }
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const fieldError = validateField(field, formData[field as keyof typeof formData]);
    setFieldErrors(prev => ({
      ...prev,
      [field]: fieldError
    }));
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    let isValid = true;

    // Validate required fields
    const requiredFields = ['prenom', 'nom', 'email', 'phone', 'specialty', 'fonction', 'institution'];
    requiredFields.forEach((field) => {
      const error = validateField(field, formData[field as keyof typeof formData]);
      if (error) {
        errors[field as keyof FieldErrors] = error;
        isValid = false;
      }
    });

    setFieldErrors(errors);

    // Mark all fields as touched
    const allTouched: Record<string, boolean> = {};
    requiredFields.forEach(field => {
      allTouched[field] = true;
    });

    if (formData.requestedLaboratoryId === 'other_laboratory') {
      const customLabFields = ['customLaboratoryName', 'customLaboratoryEmail', 'customLaboratoryPhone'];
      customLabFields.forEach((field) => {
        const error = validateField(field, formData[field as keyof typeof formData]);
        if (error) {
          errors[field as keyof FieldErrors] = error;
          isValid = false;
        }
        allTouched[field] = true;
      });
    }

    setTouched(allTouched);

    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Note: Manual account option redirects immediately when selected,
    // so this code will only run for 'auto' or 'skip' options

    if (!validateForm()) {
      toast({
        title: 'Required fields',
        description: 'Please fill in all required fields correctly.',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);

    // If user is authenticated and accountOption is null, set it to 'skip'
    const finalAccountOption = isAuthenticated && !accountOption ? 'skip' : accountOption;

    try {
      // Call API to register for event
      const response = await fetch(`http://localhost:5001/api/events/${eventId}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Send cookies (authentication token)
        body: JSON.stringify({
          prenom: formData.prenom,
          nom: formData.nom,
          email: formData.email,
          phone: formData.phone,
          specialty: formData.specialty,
          fonction: formData.fonction,
          institution: formData.institution,
          motivation: formData.motivation,
          accountOption: finalAccountOption,
          requestedLaboratoryId: formData.requestedLaboratoryId || undefined,
          requestedAmount: formData.requestedLaboratoryId && requestedAmount ? parseFloat(requestedAmount) : undefined,
          selectedProgramme,
          customLaboratoryName: formData.requestedLaboratoryId === 'other_laboratory' ? formData.customLaboratoryName : undefined,
          customLaboratoryEmail: formData.requestedLaboratoryId === 'other_laboratory' ? formData.customLaboratoryEmail : undefined,
          customLaboratoryPhone: formData.requestedLaboratoryId === 'other_laboratory' ? formData.customLaboratoryPhone : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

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
      toast({
        title: 'Error',
        description: error.message || 'Something went wrong. Please try again.',
        variant: 'destructive'
      });
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100 flex items-center justify-center p-4">
        <div className="max-w-md mx-auto text-center py-12 bg-white rounded-2xl shadow-xl p-8 animate-fade-in">
          <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold mb-3 text-gray-900">Registration Confirmed!</h2>
          <p className="text-gray-600 mb-2 text-sm">
            Your registration for <strong className="text-gray-900">{event.nom}</strong> has been received.
          </p>
          <p className="text-gray-600 mb-6 text-sm">
            📧 Check your email for your account credentials and login instructions.
          </p>
          <div className="flex gap-3 justify-center flex-col sm:flex-row">
            <Button
              variant="outline"
              onClick={() => navigate('/')}
              className="border-gray-300"
            >
              Browse Events
            </Button>
            {isAuthenticated ? (
              <Button
                onClick={() => navigate('/participant/events')}
                className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700"
              >
                View My Registrations
              </Button>
            ) : (
              <Button
                onClick={() => navigate('/login')}
                className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700"
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100 py-8 px-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-blue-400/20 to-cyan-400/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-3xl mx-auto space-y-6 relative z-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-xl bg-white shadow-md flex items-center justify-center hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Event Registration</h1>
            <p className="text-sm text-gray-600">Complete the form below to register</p>
          </div>
        </div>

        {/* Event summary */}
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-lg">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 border-b border-gray-200 px-6 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 text-base">{event.nom}</h3>
              <div className="flex flex-wrap gap-4 mt-1 text-xs text-gray-600">
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(event.dateDebut).toLocaleDateString()} → {new Date(event.dateFin).toLocaleDateString()}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{typeof event.location === 'string' ? event.location : (event.location?.address || 'Online')}</span>
              </div>
            </div>
          </div>

          {/* Key info grid */}
          {(event.prix != null || event.capacity != null || event.nbrNuites != null || event.nbrDiners != null) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-gray-100">
              {event.prix != null && (
                <div className="flex flex-col items-center justify-center gap-1 px-4 py-4">
                  <BadgeDollarSign className="w-5 h-5 text-purple-500" />
                  <span className="text-lg font-bold text-gray-900">{event.prix.toLocaleString('fr-DZ')}</span>
                  <span className="text-xs text-gray-500">DA / personne</span>
                </div>
              )}
              {event.capacity != null && (
                <div className="flex flex-col items-center justify-center gap-1 px-4 py-4">
                  <Users className="w-5 h-5 text-blue-500" />
                  <span className="text-lg font-bold text-gray-900">
                    {Math.max(0, event.capacity - (event.participantCount || 0))}
                    <span className="text-sm font-normal text-gray-400"> / {event.capacity}</span>
                  </span>
                  <span className="text-xs text-gray-500">places disponibles</span>
                </div>
              )}
              {event.nbrNuites != null && (
                <div className="flex flex-col items-center justify-center gap-1 px-4 py-4">
                  <Moon className="w-5 h-5 text-indigo-500" />
                  <span className="text-lg font-bold text-gray-900">{event.nbrNuites}</span>
                  <span className="text-xs text-gray-500">nuit{event.nbrNuites > 1 ? 's' : ''}</span>
                </div>
              )}
              {event.nbrDiners != null && (
                <div className="flex flex-col items-center justify-center gap-1 px-4 py-4">
                  <UtensilsCrossed className="w-5 h-5 text-orange-500" />
                  <span className="text-lg font-bold text-gray-900">{event.nbrDiners}</span>
                  <span className="text-xs text-gray-500">dîner{event.nbrDiners > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Account Creation Option - hidden when authenticated or returning from registration */}
        {!isAuthenticated && !fromRegistration && (
        <div className="rounded-2xl border border-gray-200 bg-white shadow-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-600" />
            Account Options
          </h3>

          <div className="space-y-3">
            {/* Option 1: Auto-create account */}
            <div
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${accountOption === 'auto'
                ? 'border-purple-600 bg-purple-50'
                : 'border-gray-200 bg-white hover:border-purple-300'
                }`}
              onClick={() => handleAccountOptionChange('auto')}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  id="autoAccount"
                  checked={accountOption === 'auto'}
                  onChange={() => handleAccountOptionChange('auto')}
                  className="mt-1 w-4 h-4 text-purple-600 border-gray-300 focus:ring-purple-500"
                />
                <div className="flex-1">
                  <label htmlFor="autoAccount" className="font-semibold text-gray-900 cursor-pointer block">
                    Create an account for me automatically
                  </label>
                  <p className="text-sm text-gray-600 mt-1">
                    We'll create a verified account and send your login credentials via email.
                    You can login immediately after registration.
                  </p>
                </div>
              </div>
            </div>

            {/* Option 2: Manual account creation */}
            <div
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${accountOption === 'manual'
                ? 'border-blue-600 bg-blue-50'
                : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
              onClick={() => handleAccountOptionChange('manual')}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  id="manualAccount"
                  checked={accountOption === 'manual'}
                  onChange={() => handleAccountOptionChange('manual')}
                  className="mt-1 w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                />
                <div className="flex-1">
                  <label htmlFor="manualAccount" className="font-semibold text-gray-900 cursor-pointer block">
                    I'll create my own account
                  </label>
                  <p className="text-sm text-gray-600 mt-1">
                    Complete the standard registration process and set your own password.
                    You'll need to verify your email.
                  </p>
                </div>
              </div>
            </div>

            {/* Option 3: Existing account */}
            <div
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${accountOption === 'existing'
                ? 'border-green-600 bg-green-50'
                : 'border-gray-200 bg-white hover:border-green-300'
                }`}
              onClick={() => handleAccountOptionChange('existing')}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  id="existingAccount"
                  checked={accountOption === 'existing'}
                  onChange={() => handleAccountOptionChange('existing')}
                  className="mt-1 w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
                />
                <div className="flex-1">
                  <label htmlFor="existingAccount" className="font-semibold text-gray-900 cursor-pointer block">
                    I already have an account
                  </label>
                  <p className="text-sm text-gray-600 mt-1">
                    Sign in to your existing account and we'll pre-fill your information to complete the event registration.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Authenticated banner */}
        {isAuthenticated && (
          <div className="rounded-2xl border border-green-200 bg-green-50 shadow-lg p-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-green-800 text-sm">You are signed in</p>
              <p className="text-xs text-green-700">Your information has been pre-filled below. Complete the form to register.</p>
            </div>
          </div>
        )}

        {/* Returning from manual registration but not yet logged in */}
        {!isAuthenticated && fromRegistration && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 shadow-lg p-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-semibold text-blue-800 text-sm">Account created!</p>
                <p className="text-xs text-blue-700">Please sign in so we can pre-fill your information and complete the registration.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/login?returnUrl=/event/register/${eventId}`, { state: { returnUrl: `/event/register/${eventId}` } })}
              className="shrink-0 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              Sign In
            </button>
          </div>
        )}

        {/* Form - Only show if account option selected OR user is authenticated */}
        {(accountOption || isAuthenticated || fromRegistration) && (
        <div className="rounded-2xl border border-gray-200 bg-white shadow-lg">
          <div className="px-6 sm:px-8 py-5 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Registration Details</h2>
            <p className="text-xs text-gray-600 mt-1">Fields marked with * are required</p>
          </div>

          <form onSubmit={handleSubmit} className="px-6 sm:px-8 py-6 space-y-6">
            {/* Personal */}
            <FieldSection icon={<User className="w-4 h-4 text-purple-600" />} title="Personal Information">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="Last Name *"
                  id="nom"
                  placeholder="Doe"
                  value={formData.nom}
                  onChange={v => handleChange('nom', v)}
                  onBlur={() => handleBlur('nom')}
                  error={fieldErrors.nom}
                  touched={touched.nom}
                />
                <FormField
                  label="First Name *"
                  id="prenom"
                  placeholder="John"
                  value={formData.prenom}
                  onChange={v => handleChange('prenom', v)}
                  onBlur={() => handleBlur('prenom')}
                  error={fieldErrors.prenom}
                  touched={touched.prenom}
                />
              </div>
            </FieldSection>

            {/* Contact */}
            <FieldSection icon={<Mail className="w-4 h-4 text-purple-600" />} title="Contact Details">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="Email *"
                  id="email"
                  type="email"
                  placeholder="john.doe@example.com"
                  value={formData.email}
                  onChange={v => handleChange('email', v)}
                  onBlur={() => handleBlur('email')}
                  error={fieldErrors.email}
                  touched={touched.email}
                />
                <FormField
                  label="Phone *"
                  id="phone"
                  type="tel"
                  placeholder="+216 XX XXX XXX"
                  value={formData.phone}
                  onChange={v => handleChange('phone', v)}
                  onBlur={() => handleBlur('phone')}
                  error={fieldErrors.phone}
                  touched={touched.phone}
                />
              </div>
            </FieldSection>

            {/* Professional Background Note */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-blue-800">
                <strong>Professional Information:</strong> Please provide your full medical specialty (e.g., Cardiology, General Surgery) and professional position. Generic terms like "doctor" are not sufficient.
              </p>
            </div>

            {/* Professional */}
            <FieldSection icon={<Stethoscope className="w-4 h-4 text-purple-600" />} title="Professional Background">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="Specialty *"
                  id="specialty"
                  placeholder="e.g., Cardiology, General Surgery, Pediatrics"
                  value={formData.specialty}
                  onChange={v => handleChange('specialty', v)}
                  onBlur={() => handleBlur('specialty')}
                  error={fieldErrors.specialty}
                  touched={touched.specialty}
                />
                <FormField
                  label="Function/Position *"
                  id="fonction"
                  placeholder="e.g., Consultant, Resident, Surgeon"
                  value={formData.fonction}
                  onChange={v => handleChange('fonction', v)}
                  onBlur={() => handleBlur('fonction')}
                  error={fieldErrors.fonction}
                  touched={touched.fonction}
                />
              </div>
              <FormField
                label="Institution *"
                id="institution"
                placeholder="e.g., University Hospital, Private Clinic"
                value={formData.institution}
                onChange={v => handleChange('institution', v)}
                onBlur={() => handleBlur('institution')}
                error={fieldErrors.institution}
                touched={touched.institution}
              />
            </FieldSection>

            {/* Programme */}
            {programmeSessions.length > 0 && (
              <FieldSection icon={<ListChecks className="w-4 h-4 text-purple-600" />} title="Programme">
                <p className="text-xs text-gray-500 mb-3">Select the sessions you plan to attend:</p>
                <div className="space-y-3">
                  {programmeSessions.map((session, i) => {
                    const checked = selectedProgramme.includes(session.raw);
                    return (
                      <label key={`${session.raw}-${i}`} className={`block cursor-pointer rounded-xl border p-3 transition-all ${checked ? 'border-purple-500 bg-purple-50 shadow-sm' : 'border-gray-200 bg-white hover:border-purple-300 hover:shadow-sm'}`}>
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedProgramme((prev) =>
                                checked ? prev.filter((x) => x !== session.raw) : [...prev, session.raw]
                              )
                            }
                            className="mt-1 w-4 h-4 text-purple-600 rounded"
                          />
                          <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {session.day && <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-indigo-100 text-indigo-700">{session.day}</span>}
                              {session.timeRange && <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-blue-100 text-blue-700">{session.timeRange}</span>}
                            </div>
                            <p className="text-sm font-semibold text-gray-900 leading-snug">{session.title}</p>
                            {(session.speaker || session.room) && (
                              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                                {session.speaker && (
                                  <span className="inline-flex items-center gap-1">
                                    <User className="w-3.5 h-3.5" />
                                    {session.speaker}
                                  </span>
                                )}
                                {session.room && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5" />
                                    {session.room}
                                  </span>
                                )}
                              </div>
                            )}
                            {session.notes && <p className="text-xs text-gray-500">{session.notes}</p>}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </FieldSection>
            )}

            {/* Sponsorship Request */}
            <FieldSection
              icon={<Building2 className="w-4 h-4 text-purple-600" />}
              title="Sponsorship Request (Optional)"
            >
              <div className="space-y-2">
                <Label className="text-xs font-medium text-gray-700">
                  Request Sponsorship from Laboratory (Optional)
                </Label>
                <Select
                  value={formData.requestedLaboratoryId}
                  onValueChange={v => {
                    handleChange('requestedLaboratoryId', v);
                    setTouched(prev => ({ ...prev, requestedLaboratoryId: true }));

                    if (v !== 'other_laboratory') {
                      setFormData((prev) => ({
                        ...prev,
                        customLaboratoryName: '',
                        customLaboratoryEmail: '',
                        customLaboratoryPhone: '',
                      }));
                    }
                  }}
                  disabled={isLoadingLabs || laboratories.length === 0}
                >
                  <SelectTrigger className={`h-10 ${fieldErrors.requestedLaboratoryId && touched.requestedLaboratoryId ? 'border-red-500' : ''}`}>
                    <SelectValue placeholder={
                      isLoadingLabs 
                        ? "Loading laboratories..." 
                        : laboratories.length === 0
                        ? "No laboratories available"
                        : "Select a laboratory"
                    } />
                  </SelectTrigger>
                  <SelectContent>
                    {laboratories.length > 0 ? (
                      <>
                        {laboratories.map(lab => (
                          <SelectItem key={lab.id} value={lab.id}>{lab.name}</SelectItem>
                        ))}
                        <SelectItem value="other_laboratory">Other laboratory (not listed)</SelectItem>
                      </>
                    ) : (
                      <div className="p-2 text-xs text-gray-500 text-center">
                        No laboratories found
                      </div>
                    )}
                  </SelectContent>
                </Select>
                {fieldErrors.requestedLaboratoryId && touched.requestedLaboratoryId && (
                  <div className="flex items-center gap-1 text-red-500 text-[10px] mt-1">
                    <span>{fieldErrors.requestedLaboratoryId}</span>
                  </div>
                )}
                <p className="text-xs text-gray-500">
                  💡 The selected laboratory will receive your sponsorship request and can approve or reject it.
                </p>

                {formData.requestedLaboratoryId === 'other_laboratory' && (
                  <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs font-medium text-amber-900">
                      This laboratory is not in our platform yet. Share its details and we will notify the admin to create an account.
                    </p>

                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-gray-700">Laboratory Name *</Label>
                      <Input
                        value={formData.customLaboratoryName}
                        onChange={(e) => handleChange('customLaboratoryName', e.target.value)}
                        onBlur={() => handleBlur('customLaboratoryName')}
                        placeholder="e.g., Bio Pharma Lab"
                        className={fieldErrors.customLaboratoryName && touched.customLaboratoryName ? 'border-red-500' : ''}
                      />
                      {fieldErrors.customLaboratoryName && touched.customLaboratoryName && (
                        <p className="text-[10px] text-red-500">{fieldErrors.customLaboratoryName}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-gray-700">Laboratory Email *</Label>
                      <Input
                        type="email"
                        value={formData.customLaboratoryEmail}
                        onChange={(e) => handleChange('customLaboratoryEmail', e.target.value)}
                        onBlur={() => handleBlur('customLaboratoryEmail')}
                        placeholder="lab@example.com"
                        className={fieldErrors.customLaboratoryEmail && touched.customLaboratoryEmail ? 'border-red-500' : ''}
                      />
                      {fieldErrors.customLaboratoryEmail && touched.customLaboratoryEmail && (
                        <p className="text-[10px] text-red-500">{fieldErrors.customLaboratoryEmail}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-gray-700">Laboratory Phone *</Label>
                      <Input
                        value={formData.customLaboratoryPhone}
                        onChange={(e) => handleChange('customLaboratoryPhone', e.target.value)}
                        onBlur={() => handleBlur('customLaboratoryPhone')}
                        placeholder="+213..."
                        className={fieldErrors.customLaboratoryPhone && touched.customLaboratoryPhone ? 'border-red-500' : ''}
                      />
                      {fieldErrors.customLaboratoryPhone && touched.customLaboratoryPhone && (
                        <p className="text-[10px] text-red-500">{fieldErrors.customLaboratoryPhone}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Requested Amount — only shown when a lab is selected */}
                {formData.requestedLaboratoryId && (
                  <div className="space-y-1.5 pt-2">
                    <Label className="text-xs font-medium text-gray-700">
                      Requested Amount (Optional)
                    </Label>
                    <div className="relative">
                      <Input
                        type="number"
                        min="0"
                        step="100"
                        placeholder={event.prix != null ? `Max: ${event.prix.toLocaleString('fr-DZ')} DA` : 'Enter amount in DA'}
                        value={requestedAmount}
                        onChange={e => setRequestedAmount(e.target.value)}
                        className="pr-12"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">DA</span>
                    </div>
                    {event.prix != null && requestedAmount && (
                      <p className="text-xs text-purple-600 font-medium">
                        = {Math.round((parseFloat(requestedAmount) / event.prix) * 100)}% of event price
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      Leave empty to let the laboratory decide the amount.
                    </p>
                  </div>
                )}
              </div>
            </FieldSection>

            {/* Motivation */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <Label htmlFor="motivation" className="text-xs font-medium text-gray-700">Motivation (optional)</Label>
                <span className={`text-[10px] ${formData.motivation.length > 500 ? 'text-red-500' : 'text-gray-400'}`}>
                  {formData.motivation.length}/500
                </span>
              </div>
              <Textarea
                id="motivation"
                placeholder="Why would you like to attend this event?"
                value={formData.motivation}
                onChange={e => handleChange('motivation', e.target.value)}
                onBlur={() => handleBlur('motivation')}
                rows={3}
                className={`resize-none ${fieldErrors.motivation && touched.motivation ? 'border-red-500' : ''}`}
                maxLength={550}
              />
              {fieldErrors.motivation && touched.motivation && (
                <div className="flex items-center gap-1 text-red-500 text-[10px] mt-1">
                  <XCircle className="w-3 h-3" />
                  <span>{fieldErrors.motivation}</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/')}
                className="h-10 border-gray-300"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 h-10 rounded-xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting…
                  </>
                ) : (
                  'Confirm Registration'
                )}
              </Button>
            </div>
          </form>
        </div>
        )}
      </div>
    </div>
  );
}

function FieldSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 pb-2 border-b border-gray-200">
        <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">{icon}</div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function FormField({
  label,
  id,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  touched,
  type = 'text'
}: {
  label: string;
  id: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  error?: string;
  touched?: boolean;
  type?: string;
}) {
  const isValid = touched && !error && value.trim().length > 0;
  const hasError = error && touched;
  
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-gray-700">{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onBlur={onBlur}
          className={`h-10 pr-9 ${hasError ? 'border-red-500 focus:ring-red-500' : ''} ${isValid ? 'border-green-500 focus:ring-green-500' : ''}`}
          required={label.includes('*')}
        />
        {isValid && (
          <CheckCircle className="w-4 h-4 text-green-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
        )}
        {hasError && (
          <XCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
        )}
      </div>
      {hasError && (
        <div className="flex items-center gap-1 text-red-500 text-[10px] mt-1">
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
