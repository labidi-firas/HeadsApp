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
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

const declarationSchema = z.object({
  prenom: z.string().min(2, 'First name must contain at least 2 characters'),
  nom: z.string().min(2, 'Last name must contain at least 2 characters'),
  dateNaissance: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Format: DD/MM/YYYY'),
  carteIdentite: z.string().min(5, 'Invalid identity card number'),
  email: z.string().email('Invalid email address'),
  specialite: z.string().min(1, 'Please select a specialty'),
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
];

interface DeclarationFormProps {
  onSubmit: (data: DeclarationFormData) => void;
  onSaveAndContinue?: (data: DeclarationFormData) => void;
}

export function DeclarationForm({ onSubmit, onSaveAndContinue }: DeclarationFormProps) {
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

  const handleSubmit = (data: DeclarationFormData) => {
    onSubmit(data);
    toast.success('Sponsorship declaration saved successfully');
    form.reset();
  };

  const handleSaveAndContinue = () => {
    form.handleSubmit((data) => {
      if (onSaveAndContinue) {
        onSaveAndContinue(data);
        toast.success('Declaration saved. You can continue.');
        form.reset();
      }
    })();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="w-5 h-5" />
          New Sponsorship Declaration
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
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Smith" {...field} />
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
                    <FormLabel>First Name</FormLabel>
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
                    <FormLabel>Date of Birth</FormLabel>
                    <FormControl>
                      <Input placeholder="15/06/1980" {...field} />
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
                    <FormLabel>Identity Card Number</FormLabel>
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
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john.smith@email.com" {...field} />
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
                    <FormLabel>Medical Specialty</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a specialty" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {specialties.map((specialty) => (
                          <SelectItem key={specialty} value={specialty}>
                            {specialty}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              {onSaveAndContinue && (
                <Button type="button" variant="outline" onClick={handleSaveAndContinue}>
                  Save and Continue
                </Button>
              )}
              <Button type="submit">
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
