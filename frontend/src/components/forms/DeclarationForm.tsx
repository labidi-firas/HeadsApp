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
  prenom: z.string().min(2, 'Le prénom doit contenir au moins 2 caractères'),
  nom: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  dateNaissance: z.string().optional(),
  carteIdentite: z.string().optional(),
  email: z.string().email('Adresse email invalide').optional().or(z.literal('')),
  specialite: z.string().optional(),
});

type DeclarationFormData = z.infer<typeof declarationSchema>;

const specialties = [
  'Cardiologie',
  'Dermatologie',
  'Endocrinologie',
  'Gastro-entérologie',
  'Médecine générale',
  'Neurologie',
  'Oncologie',
  'Pédiatrie',
  'Psychiatrie',
  'Rhumatologie',
  'Chirurgie',
  'Anesthésie',
  'Radiologie',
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
      toast.success('Déclaration de prise en charge enregistrée avec succès');
      form.reset();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement de la déclaration');
    }
  };

  const handleSaveAndContinue = async () => {
    const isValid = await form.trigger();
    if (!isValid) return;

    const data = form.getValues();
    try {
      if (onSaveAndContinue) {
        await onSaveAndContinue(data);
        toast.success('Déclaration enregistrée. Vous pouvez continuer.');
        form.reset();
      }
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement de la déclaration');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="w-5 h-5" />
          Nouvelle Déclaration de Prise en Charge
        </CardTitle>
        <CardDescription>
          Remplissez les informations du participant à déclarer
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
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input placeholder="Dupont" {...field} />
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
                    <FormLabel>Prénom</FormLabel>
                    <FormControl>
                      <Input placeholder="Jean" {...field} />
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
                    <FormLabel>Date de Naissance</FormLabel>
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
                    <FormLabel>Numéro de Carte d'Identité</FormLabel>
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
                      <Input type="email" placeholder="jean.dupont@email.com" {...field} />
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
                    <FormLabel>Spécialité Médicale</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Entrez votre spécialité médicale" 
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
                  Enregistrer et Continuer
                </Button>
              )}
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Enregistrer
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
