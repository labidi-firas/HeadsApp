import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Save, UserPlus, Loader2, User, Calendar, CreditCard, Mail, Stethoscope, Phone, Building2, Briefcase, MapPin } from 'lucide-react';
import { toast } from 'sonner';

const NAME_REGEX = /^[a-zA-ZÀ-ÿ\s\-']+$/;
const SPECIALITY_REGEX = /^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/;
const ID_REGEX = /^[A-Z0-9\-\/]+$/;
const PHONE_ALLOWED_REGEX = /^\+?[0-9\s().-]{8,20}$/;
const CITY_REGEX = /^[a-zA-ZÀ-ÿ\s\-']+$/;
const INSTITUTION_REGEX = /^[a-zA-ZÀ-ÿ0-9\s\-&,.'/()]+$/;
const POSITION_REGEX = /^[a-zA-ZÀ-ÿ0-9\s\-&,.'/()]+$/;

const normalizeSpaces = (value: string): string => value.trim().replace(/\s+/g, ' ');

const toOptionalNormalizedString = (value?: string): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const normalized = normalizeSpaces(value);
  return normalized.length ? normalized : undefined;
};

const isValidBirthDate = (value: string): boolean => {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;
  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const year = Number.parseInt(match[3], 10);
  const parsed = new Date(year, month - 1, day);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) return false;
  const now = new Date();
  if (parsed > now) return false;
  const minDate = new Date(now.getFullYear() - 120, now.getMonth(), now.getDate());
  return parsed >= minDate;
};

const declarationSchema = z.object({
  prenom: z.string()
    .min(2, 'First name must contain at least 2 characters')
    .max(50, 'First name cannot exceed 50 characters')
    .regex(NAME_REGEX, 'First name can only contain letters, spaces, hyphens or apostrophes')
    .transform(normalizeSpaces),
  nom: z.string()
    .min(2, 'Last name must contain at least 2 characters')
    .max(50, 'Last name cannot exceed 50 characters')
    .regex(NAME_REGEX, 'Last name can only contain letters, spaces, hyphens or apostrophes')
    .transform(normalizeSpaces),
  dateNaissance: z.string()
    .min(1, 'Date of birth is required')
    .regex(/^(0[1-9]|[12][0-9]|3[01])[\/.-](0[1-9]|1[012])[\/.-](19|20)\d{2}$/, 'Invalid date format (DD/MM/YYYY)')
    .transform((value) => normalizeSpaces(value).replace(/[-.]/g, '/'))
    .refine(isValidBirthDate, 'Date of birth must be a valid past date'),
  carteIdentite: z.string()
    .min(5, 'ID card number must contain at least 5 characters')
    .max(20, 'ID card number cannot exceed 20 characters')
    .regex(ID_REGEX, 'ID card number can only contain letters, numbers, -, /')
    .transform((value) => normalizeSpaces(value).toUpperCase()),
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .max(100, 'Email cannot exceed 100 characters')
    .transform((value) => normalizeSpaces(value).toLowerCase()),
  specialite: z.string()
    .min(3, 'Medical specialty must contain at least 3 characters')
    .max(100, 'Medical specialty cannot exceed 100 characters')
    .regex(SPECIALITY_REGEX, 'Medical specialty contains invalid characters')
    .transform(normalizeSpaces),
  telephone: z.preprocess(
    toOptionalNormalizedString,
    z.string()
      .regex(PHONE_ALLOWED_REGEX, 'Invalid phone format')
      .refine((value) => {
        const digits = value.replace(/\D/g, '');
        return digits.length >= 8 && digits.length <= 15;
      }, 'Phone number must contain between 8 and 15 digits')
      .optional()
  ),
  institution: z.preprocess(
    toOptionalNormalizedString,
    z.string()
      .max(120, 'Institution cannot exceed 120 characters')
      .regex(INSTITUTION_REGEX, 'Institution contains invalid characters')
      .optional()
  ),
  fonction: z.preprocess(
    toOptionalNormalizedString,
    z.string()
      .max(100, 'Function cannot exceed 100 characters')
      .regex(POSITION_REGEX, 'Function contains invalid characters')
      .optional()
  ),
  ville: z.preprocess(
    toOptionalNormalizedString,
    z.string()
      .max(80, 'City cannot exceed 80 characters')
      .regex(CITY_REGEX, 'City can only contain letters, spaces, hyphens or apostrophes')
      .optional()
  ),
});

export type DeclarationFormData = z.infer<typeof declarationSchema>;

interface DeclarationFormProps {
  onSubmit: (data: DeclarationFormData) => Promise<void>;
  onSaveAndContinue?: (data: DeclarationFormData) => Promise<void>;
  isLoading?: boolean;
}

const baseInputClass = 'h-10 rounded-xl border-slate-300/90 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:ring-cyan-500/25 focus-visible:border-cyan-500';

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/80">
      <div className="h-8 w-8 rounded-lg bg-cyan-100 text-cyan-700 flex items-center justify-center">
        <UserPlus className="h-4 w-4" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
    </div>
  );
}

function FieldLabel({
  icon: Icon,
  label,
  required,
  optional,
}: {
  icon: React.ElementType;
  label: string;
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
      <Icon className="h-3.5 w-3.5 text-cyan-600" />
      {label}
      {required && <span className="text-rose-500">*</span>}
      {optional && <span className="text-slate-400 font-medium">(optional)</span>}
    </label>
  );
}

export function DeclarationForm({ onSubmit, onSaveAndContinue, isLoading = false }: DeclarationFormProps) {
  const form = useForm<DeclarationFormData>({
    resolver: zodResolver(declarationSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      prenom: '', nom: '', dateNaissance: '', carteIdentite: '',
      email: '', specialite: '', telephone: '', institution: '', fonction: '', ville: '',
    },
  });

  const handleSubmit = async (data: DeclarationFormData) => {
    try {
      await onSubmit(data);
      toast.success('Declaration saved successfully');
      form.reset();
    } catch (error) {
      toast.error('Error saving declaration');
    }
  };

  const handleSaveAndContinue = async () => {
    const isValid = await form.trigger();
    if (!isValid) return;
    const data = form.getValues();
    try {
      if (onSaveAndContinue) {
        await onSaveAndContinue(data);
        toast.success('Declaration saved. You can continue.');
        form.reset();
      }
    } catch (error) {
      toast.error('Error saving declaration');
    }
  };

  return (
    <div className="rounded-2xl bg-white shadow-2xl border border-white/20 overflow-hidden">
      <div className="px-6 sm:px-8 py-5 border-b border-slate-100 bg-gradient-to-r from-cyan-50 via-blue-50 to-indigo-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-600 to-blue-600 text-white flex items-center justify-center shadow-md">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Declaration Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">Fields marked with * are required</p>
          </div>
        </div>
      </div>

      <div className="px-6 sm:px-8 py-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">

            <div className="space-y-4">
              <SectionHeader title="Identity Information" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="nom" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={User} label="Last Name" required />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="Doe"
                        maxLength={50}
                        autoComplete="family-name"
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="prenom" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={User} label="First Name" required />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="John"
                        maxLength={50}
                        autoComplete="given-name"
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="dateNaissance" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={Calendar} label="Date of Birth" required />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="DD/MM/YYYY (e.g., 15/06/1980)"
                        inputMode="numeric"
                        maxLength={10}
                        autoComplete="bday"
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="carteIdentite" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={CreditCard} label="ID Card Number" required />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="AB123456"
                        maxLength={20}
                        autoComplete="off"
                        className={`${baseInputClass} font-mono tracking-wide`}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />
              </div>
            </div>

            <div className="space-y-4">
              <SectionHeader title="Contact & Professional" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={Mail} label="Email" required />
                    <FormControl>
                      <input
                        {...field}
                        type="email"
                        placeholder="john.doe@email.com"
                        maxLength={100}
                        autoComplete="email"
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="specialite" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={Stethoscope} label="Medical Specialty" required />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="e.g., Cardiology, Pediatrics"
                        maxLength={100}
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="telephone" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={Phone} label="Phone" optional />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="+213 XX XXX XXXX"
                        maxLength={20}
                        autoComplete="tel"
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="institution" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={Building2} label="Institution" optional />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="e.g., CHU Mustapha, Clinique El Azhar"
                        maxLength={120}
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="fonction" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={Briefcase} label="Function / Position" optional />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="e.g., Consultant, Resident, Head of Department"
                        maxLength={100}
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />

                <FormField control={form.control} name="ville" render={({ field }) => (
                  <FormItem>
                    <FieldLabel icon={MapPin} label="City" optional />
                    <FormControl>
                      <input
                        {...field}
                        placeholder="e.g., Algiers, Oran, Constantine"
                        maxLength={80}
                        autoComplete="address-level2"
                        className={baseInputClass}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )} />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-slate-200">
              {onSaveAndContinue && (
                <Button
                  type="button"
                  onClick={handleSaveAndContinue}
                  variant="outline"
                  disabled={isLoading}
                  className="h-10 border-cyan-300 text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
                >
                  {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save & Continue
                </Button>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="h-10 min-w-[190px] bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-700 hover:via-blue-700 hover:to-indigo-700"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Declaration
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
