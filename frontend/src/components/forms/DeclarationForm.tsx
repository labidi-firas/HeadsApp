import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save, UserPlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

const declarationSchema = z.object({
  prenom: z.string()
    .min(2, 'First name must contain at least 2 characters')
    .max(50, 'First name cannot exceed 50 characters')
    .regex(/^[a-zA-ZÀ-ÿ\s\-']+$/, 'First name can only contain letters, spaces, hyphens or apostrophes'),
  nom: z.string()
    .min(2, 'Last name must contain at least 2 characters')
    .max(50, 'Last name cannot exceed 50 characters')
    .regex(/^[a-zA-ZÀ-ÿ\s\-']+$/, 'Last name can only contain letters, spaces, hyphens or apostrophes'),
  dateNaissance: z.string()
    .min(1, 'Date of birth is required')
    .regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/(19|20)\d{2}$/, 'Invalid date format (DD/MM/YYYY)'),
  carteIdentite: z.string()
    .min(5, 'ID card number must contain at least 5 characters')
    .max(20, 'ID card number cannot exceed 20 characters'),
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .max(100, 'Email cannot exceed 100 characters'),
  specialite: z.string()
    .min(3, 'Medical specialty must contain at least 3 characters')
    .max(100, 'Medical specialty cannot exceed 100 characters')
    .regex(/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/, 'Medical specialty contains invalid characters'),
});

type DeclarationFormData = z.infer<typeof declarationSchema>;

const specialties = [
  'Cardiology',
  'Dermatology',
  'Endocrinology',
  'Gastroenterology',
  'General Medicine',
  'Neurology',
  'Oncology',
  'Pediatrics',
  'Psychiatry',
  'Rheumatology',
  'Surgery',
  'Anesthesia',
  'Radiology',
  'Internal Medicine',
  'Emergency Medicine',
];

interface DeclarationFormProps {
  onSubmit: (data: DeclarationFormData) => Promise<void>;
  onSaveAndContinue?: (data: DeclarationFormData) => Promise<void>;
  isLoading?: boolean;
}

export function DeclarationForm({ onSubmit, onSaveAndContinue, isLoading = false }: DeclarationFormProps) {
  const form = useForm<DeclarationFormData>({
    resolver: zodResolver(declarationSchema),
    defaultValues: {
      prenom: '',
      nom: '',
      dateNaissance: '',
      carteIdentite: '',
      email: '',
      specialite: '',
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="w-5 h-5" />
          New Participant Declaration
        </CardTitle>
        <CardDescription>
          Fill in the participant information to declare
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="nom"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="prenom"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="John" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dateNaissance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date of Birth *</FormLabel>
                    <FormControl>
                      <Input placeholder="DD/MM/YYYY (e.g., 15/06/1980)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="carteIdentite"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ID Card Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="AB123456" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john.doe@email.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="specialite"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medical Specialty *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter your medical specialty" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              {onSaveAndContinue && (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleSaveAndContinue}
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Save and Continue
                </Button>
              )}
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
