import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { getTeamMembers, createTeamMember, deleteTeamMember, type TeamMember } from '@/lib/api/users';
import { Plus, Loader2, Trash2, UsersRound, Mail, ShieldCheck, Clock, AlertTriangle } from 'lucide-react';

export default function Team() {
  const { user } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingMember, setDeletingMember] = useState<TeamMember | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [form, setForm] = useState({ nom: '', prenom: '', email: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const domain = user?.laboratoire?.domain || '';
  // Treat undefined labRole as DELEGUE — only explicitly tagged SUPERVISEUR accounts are restricted
  const isDelegue = user?.labRole !== 'SUPERVISEUR';

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setIsLoading(true);
    try {
      const data = await getTeamMembers();
      setMembers(data);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to load team members');
    } finally {
      setIsLoading(false);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.prenom.trim()) e.prenom = 'First name is required';
    if (!form.nom.trim()) e.nom = 'Last name is required';
    if (!form.email.trim()) {
      e.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Invalid email format';
    } else if (domain && !form.email.toLowerCase().endsWith(domain.toLowerCase())) {
      e.email = `Email must end with ${domain}`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      await createTeamMember({ nom: form.nom.trim(), prenom: form.prenom.trim(), email: form.email.trim().toLowerCase() });
      toast.success('Account created — credentials sent by email');
      setIsCreateOpen(false);
      setForm({ nom: '', prenom: '', email: '' });
      setErrors({});
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to create team member');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingMember) return;
    setIsDeleting(true);
    try {
      await deleteTeamMember(deletingMember.id);
      toast.success('Team member removed');
      setMembers(prev => prev.filter(m => m.id !== deletingMember.id));
      setIsDeleteOpen(false);
      setDeletingMember(null);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to remove team member');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isDelegue) {
    return (
      <AppLayout title="My Team" layoutVariant="laboratory-dashboard">
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.1)' }}>
            <AlertTriangle className="w-8 h-8" style={{ color: '#ef4444' }} />
          </div>
          <p className="text-lg font-semibold text-slate-700">Access Restricted</p>
          <p className="text-sm text-slate-500">Only the laboratory delegué can manage team members.</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="My Team"
      subtitle={`${user?.laboratoire?.nomLaboratoire || 'Laboratory'} — Supervisor Accounts`}
      layoutVariant="laboratory-dashboard"
    >
      <div className="space-y-6 animate-fade-in-up max-w-4xl mx-auto">

        {/* Header card */}
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(8,145,178,0.2)', boxShadow: '0 2px 16px rgba(8,145,178,0.06)' }}>
          <div className="px-6 py-5 flex items-center justify-between" style={{ background: 'linear-gradient(135deg,#0e7490 0%,#0891b2 55%,#0284c7 100%)' }}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)' }}>
                <UsersRound className="w-6 h-6" style={{ color: 'white' }} />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Team Management</p>
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  {members.length} supervisor{members.length !== 1 ? 's' : ''}
                  {domain && <> · Domain restricted to <span style={{ color: '#bae6fd' }}>{domain}</span></>}
                </p>
              </div>
            </div>
            <Button
              onClick={() => setIsCreateOpen(true)}
              style={{ background: 'white', color: '#0e7490', border: 'none', fontWeight: 700 }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Supervisor
            </Button>
          </div>

          {/* Domain notice */}
          {domain && (
            <div className="px-6 py-3 flex items-center gap-2 text-sm" style={{ background: 'rgba(8,145,178,0.06)', borderTop: '1px solid rgba(8,145,178,0.12)' }}>
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: '#0891b2' }} />
              <span style={{ color: '#475569' }}>
                All supervisor accounts must use the <strong style={{ color: '#0891b2' }}>{domain}</strong> domain. Passwords are auto-generated and sent by email.
              </span>
            </div>
          )}
        </div>

        {/* Members list */}
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#0891b2' }} />
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 rounded-2xl" style={{ background: '#f8fbff', border: '1px dashed rgba(8,145,178,0.25)' }}>
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(8,145,178,0.08)' }}>
              <UsersRound className="w-8 h-8" style={{ color: '#0891b2' }} />
            </div>
            <p className="text-base font-semibold text-slate-700">No team members yet</p>
            <p className="text-sm text-slate-500 text-center max-w-xs">
              Add supervisors to give them access to the laboratory dashboard with restricted permissions.
            </p>
            <Button onClick={() => setIsCreateOpen(true)} style={{ background: 'linear-gradient(135deg,#0891b2,#0284c7)', color: '#fff', border: 'none' }}>
              <Plus className="w-4 h-4 mr-2" /> Add First Supervisor
            </Button>
          </div>
        ) : (
          <div className="grid gap-3">
            {members.map(m => (
              <div key={m.id} className="rounded-xl p-4 flex items-center gap-4" style={{ background: '#fff', border: '1px solid rgba(8,145,178,0.15)', boxShadow: '0 1px 6px rgba(8,145,178,0.06)' }}>
                {/* Avatar */}
                <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 font-bold text-sm" style={{ background: 'linear-gradient(135deg,#0891b2,#0284c7)', color: '#fff' }}>
                  {m.prenom[0]}{m.nom[0]}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900">{m.prenom} {m.nom}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Mail className="w-3.5 h-3.5" style={{ color: '#64748b' }} />
                    <span className="text-sm text-slate-500 truncate">{m.email}</span>
                  </div>
                </div>

                {/* Role badge */}
                <span className="shrink-0 text-xs font-semibold px-3 py-1 rounded-full" style={{ background: 'rgba(8,145,178,0.1)', color: '#0369a1' }}>
                  Supervisor
                </span>

                {/* Status */}
                <span className="shrink-0 text-xs font-medium px-2.5 py-1 rounded-full" style={{
                  background: m.statut === 'ACTIVE' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                  color: m.statut === 'ACTIVE' ? '#16a34a' : '#dc2626',
                }}>
                  {m.statut === 'ACTIVE' ? 'Active' : 'Inactive'}
                </span>

                {/* Last login */}
                {m.lastLogin && (
                  <div className="shrink-0 hidden sm:flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(m.lastLogin).toLocaleDateString('fr-FR')}
                  </div>
                )}

                {/* Delete */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                  onClick={() => { setDeletingMember(m); setIsDeleteOpen(true); }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px', color: '#0f172a', maxWidth: '440px' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#0e7490' }}>Add Supervisor</DialogTitle>
            <DialogDescription style={{ color: '#475569' }}>
              Enter the supervisor's name and their {domain ? <><strong>{domain}</strong> email</> : 'email'}. A password will be auto-generated and sent to them.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First Name *</Label>
                <Input
                  value={form.prenom}
                  onChange={e => setForm(f => ({ ...f, prenom: e.target.value }))}
                  placeholder="Amina"
                  className={errors.prenom ? 'border-red-400' : ''}
                />
                {errors.prenom && <p className="text-xs text-red-500">{errors.prenom}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Last Name *</Label>
                <Input
                  value={form.nom}
                  onChange={e => setForm(f => ({ ...f, nom: e.target.value }))}
                  placeholder="Benali"
                  className={errors.nom ? 'border-red-400' : ''}
                />
                {errors.nom && <p className="text-xs text-red-500">{errors.nom}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Email *</Label>
              {domain ? (
                <div className="flex items-center border rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-cyan-400/30">
                  <Input
                    className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 flex-1"
                    value={form.email.replace(domain, '')}
                    onChange={e => {
                      const local = e.target.value.replace(domain, '').replace('@', '');
                      setForm(f => ({ ...f, email: local ? `${local}${domain}` : '' }));
                    }}
                    placeholder="supervisor.name"
                  />
                  <span className="px-3 py-2 bg-slate-50 border-l text-sm text-slate-500 shrink-0">{domain}</span>
                </div>
              ) : (
                <Input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="supervisor@company.com"
                  className={errors.email ? 'border-red-400' : ''}
                />
              )}
              {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
            </div>

            <div className="rounded-lg p-3 flex items-start gap-2.5" style={{ background: 'rgba(8,145,178,0.06)', border: '1px solid rgba(8,145,178,0.15)' }}>
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" style={{ color: '#0891b2' }} />
              <p className="text-xs" style={{ color: '#475569' }}>
                The supervisor account will have <strong>restricted access</strong>: they can view and manage declarations but <strong>cannot export data</strong>.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsCreateOpen(false); setErrors({}); setForm({ nom: '', prenom: '', email: '' }); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} style={{ background: 'linear-gradient(135deg,#0891b2,#0284c7)', color: '#fff', border: 'none' }}>
                {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating…</> : <><Plus className="w-4 h-4 mr-2" />Create Account</>}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent style={{ background: 'white', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '16px' }}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deletingMember?.prenom} {deletingMember?.nom}</strong>'s account ({deletingMember?.email}). They will lose all access immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Removing…</> : <><Trash2 className="w-4 h-4 mr-2" />Remove</>}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
