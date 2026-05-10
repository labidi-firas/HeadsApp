import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Plus,
  Search,
  Edit,
  UserX,
  UserCheck,
  Building2,
  Shield,
  Users as UsersIcon,
  Key,
  Mail,
  Loader2,
  CheckCircle2,
  XCircle,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  resetUserPassword,
  getUserStats,
  getExternalLaboratoryRequests,
  createLaboratoryFromExternalRequest,
  type User,
  type CreateUserData,
  type UpdateUserData,
  type UserStats,
  type ExternalLaboratoryRequest,
} from '@/lib/api/users';

export default function Users() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [externalLabRequests, setExternalLabRequests] = useState<ExternalLaboratoryRequest[]>([]);
  const [isLoadingExternalRequests, setIsLoadingExternalRequests] = useState(false);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<CreateUserData>({
    nom: '',
    prenom: '',
    email: '',
    fonction: '',
    specialite: '',
    role: 'PARTICIPANT',
    nomLaboratoire: '',
    contactEmail: '',
    telephone: '',
    adresse: '',
    customPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchUsers();
    fetchStats();
    fetchExternalLabRequests();
  }, [search, roleFilter, statusFilter]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, roleFilter, statusFilter]);

  // Pagination calculations
  const totalPages = Math.ceil(users.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = users.slice(startIndex, endIndex);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const filters: any = {};
      if (search.trim()) filters.search = search.trim();
      if (roleFilter !== 'all') filters.role = roleFilter;
      if (statusFilter !== 'all') filters.statut = statusFilter;
      const data = await getAllUsers(filters);
      setUsers(data.users);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to load users',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const statsData = await getUserStats();
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchExternalLabRequests = async () => {
    try {
      setIsLoadingExternalRequests(true);
      const data = await getExternalLaboratoryRequests();
      setExternalLabRequests(data);
    } catch (error) {
      console.error('Failed to fetch external laboratory requests:', error);
    } finally {
      setIsLoadingExternalRequests(false);
    }
  };

  const handleCreateLabFromRequest = async (request: ExternalLaboratoryRequest) => {
    try {
      setProcessingRequestId(request.registrationId);
      const result = await createLaboratoryFromExternalRequest(request.registrationId);
      toast({
        title: 'Laboratory processed',
        description: result.message,
      });
      await Promise.all([fetchExternalLabRequests(), fetchUsers(), fetchStats()]);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to process external laboratory request',
        variant: 'destructive',
      });
    } finally {
      setProcessingRequestId(null);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Basic validation
    if (!formData.nom.trim()) newErrors.nom = 'Last name is required';
    if (!formData.prenom.trim()) newErrors.prenom = 'First name is required';

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    // Lab-specific validation
    if (formData.role === 'LABORATORY') {
      if (!formData.nomLaboratoire?.trim()) {
        newErrors.nomLaboratoire = 'Laboratory name is required';
      }
      if (formData.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail)) {
        newErrors.contactEmail = 'Invalid email format';
      }
      if (formData.telephone && !/^[\d\s\+\-\(\)]+$/.test(formData.telephone)) {
        newErrors.telephone = 'Invalid phone number format';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createUser(formData);
      toast({
        title: 'User Created',
        description: result.message || 'User successfully created',
      });
      setIsCreateOpen(false);
      setFormData({
        nom: '',
        prenom: '',
        email: '',
        fonction: '',
        specialite: '',
        role: 'PARTICIPANT',
        nomLaboratoire: '',
        contactEmail: '',
        telephone: '',
        adresse: '',
        domain: '',
        customPassword: '',
      });
      setErrors({});
      fetchUsers();
      fetchStats();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create user',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const updateData: UpdateUserData = {
        nom: formData.nom,
        prenom: formData.prenom,
        fonction: formData.fonction,
        specialite: formData.specialite,
        role: formData.role,
      };

      if (formData.role === 'LABORATORY') {
        updateData.nomLaboratoire = formData.nomLaboratoire;
        updateData.contactEmail = formData.contactEmail;
        updateData.telephone = formData.telephone;
        updateData.adresse = formData.adresse;
      }

      await updateUser(selectedUser.id, updateData);
      toast({ title: 'User Updated', description: 'Changes saved successfully' });
      setIsEditOpen(false);
      setSelectedUser(null);
      setErrors({});
      fetchUsers();
    } catch (error: any) {
      console.error('Edit error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Error while updating user';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      const newStatut = user.statut === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await updateUser(user.id, { statut: newStatut });
      toast({ title: user.statut === 'ACTIVE' ? 'User Deactivated' : 'User Activated' });
      fetchUsers();
      fetchStats();
    } catch (error: any) {
      console.error('Toggle status error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Error while changing status';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const handleResetPassword = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      await resetUserPassword(selectedUser.id);
      toast({ title: 'Password Reset', description: 'New password sent by email' });
      setIsResetPasswordOpen(false);
      setSelectedUser(null);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to reset password',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      await deleteUser(selectedUser.id);
      toast({ title: 'User Deleted', description: 'User successfully deleted' });
      setIsDeleteOpen(false);
      setSelectedUser(null);
      fetchUsers();
      fetchStats();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to delete user',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditDialog = (user: User) => {
    setSelectedUser(user);
    setFormData({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      fonction: user.fonction || '',
      specialite: user.specialite || '',
      role: user.role,
      nomLaboratoire: user.laboratoire?.nomLaboratoire || '',
      contactEmail: user.laboratoire?.contactEmail || '',
      telephone: user.laboratoire?.telephone || '',
      adresse: user.laboratoire?.adresse || '',
      customPassword: '',
    });
    setErrors({});
    setIsEditOpen(true);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return (
          <Badge variant="outline" className="bg-violet-100 border-violet-300 text-violet-800">
            <Shield className="w-3 h-3 mr-1" />
            Administrator
          </Badge>
        );
      case 'LABORATORY':
        return (
          <Badge variant="outline" className="bg-blue-100 border-blue-300 text-blue-800">
            <Building2 className="w-3 h-3 mr-1" />
            Laboratory
          </Badge>
        );
      case 'PARTICIPANT':
        return (
          <Badge variant="outline" className="bg-emerald-100 border-emerald-300 text-emerald-800">
            <UsersIcon className="w-3 h-3 mr-1" />
            Participant
          </Badge>
        );
      default:
        return <Badge>{role}</Badge>;
    }
  };

  return (
    <AppLayout title="User Management" subtitle="Manage users and permissions" layoutVariant="laboratory-dashboard">
      <style>{`
        .admin-users-pro .admin-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .admin-users-pro table thead tr {
          background-color: #f8fafc;
          border-bottom: 2px solid #e2e8f0;
        }
        .admin-users-pro table tbody tr:hover {
          background-color: #f8fafc;
        }
      `}</style>
      <div className="admin-users-pro space-y-6">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="shadow-lg relative overflow-hidden" style={{background: '#6b7280'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-slate-400 rounded-full opacity-30"></div>
              <CardHeader className="pb-3 relative z-10">
                <CardTitle className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                  Total Users
                </CardTitle>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="text-3xl font-bold text-white">{stats.totalUsers}</div>
              </CardContent>
            </Card>
            <Card className="shadow-lg relative overflow-hidden" style={{background: '#10b981'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-400 rounded-full opacity-30"></div>
              <CardHeader className="pb-3 relative z-10">
                <CardTitle className="text-sm font-bold text-emerald-100 uppercase tracking-wide">
                  Active
                </CardTitle>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="text-3xl font-bold text-white">
                  {stats.activeUsers}
                </div>
              </CardContent>
            </Card>
            <Card className="shadow-lg relative overflow-hidden" style={{background: '#3b82f6'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-400 rounded-full opacity-30"></div>
              <CardHeader className="pb-3 relative z-10">
                <CardTitle className="text-sm font-bold text-blue-100 uppercase tracking-wide">
                  Laboratories
                </CardTitle>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="text-3xl font-bold text-white">
                  {stats.laboratoryUsers}
                </div>
              </CardContent>
            </Card>
            <Card className="shadow-lg relative overflow-hidden" style={{background: '#a855f7'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-purple-400 rounded-full opacity-30"></div>
              <CardHeader className="pb-3 relative z-10">
                <CardTitle className="text-sm font-bold text-purple-100 uppercase tracking-wide">
                  Participants
                </CardTitle>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="text-3xl font-bold text-white">
                  {stats.participantUsers}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <Input
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[180px] border-slate-300 bg-white text-slate-900">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="ADMIN">Administrator</SelectItem>
              <SelectItem value="LABORATORY">Laboratory</SelectItem>
              <SelectItem value="PARTICIPANT">Participant</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px] border-slate-300 bg-white text-slate-900">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create User
          </Button>
        </div>

        {/* External Laboratory Requests */}
        <Card className="admin-card bg-white">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-slate-900">
              <Mail className="w-4 h-4" />
              External Laboratory Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingExternalRequests ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
              </div>
            ) : externalLabRequests.length === 0 ? (
              <p className="text-sm text-slate-500">No pending external laboratory requests.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-200">
                    <TableHead className="text-slate-900">Laboratory</TableHead>
                    <TableHead className="text-slate-900">Participant</TableHead>
                    <TableHead className="text-slate-900">Event</TableHead>
                    <TableHead className="text-slate-900">Requested Amount</TableHead>
                    <TableHead className="text-right text-slate-900">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {externalLabRequests.map((request) => (
                    <TableRow key={request.registrationId} className="border-slate-200 hover:bg-slate-50">
                      <TableCell>
                        <div className="font-medium text-slate-900">{request.laboratory.name}</div>
                        <div className="text-xs text-slate-500">{request.laboratory.email}</div>
                        {request.laboratory.phone && (
                          <div className="text-xs text-slate-500">{request.laboratory.phone}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-slate-900">{request.participant.prenom} {request.participant.nom}</div>
                        <div className="text-xs text-slate-500">{request.participant.email}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-slate-900">{request.event?.nom || '-'}</div>
                        <div className="text-xs text-slate-500">
                          {request.event?.dateDebut ? new Date(request.event.dateDebut).toLocaleDateString('en-US') : '-'}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-700">
                        {request.requestedAmount != null
                          ? `${request.requestedAmount.toLocaleString('fr-DZ')} DA`
                          : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => handleCreateLabFromRequest(request)}
                          disabled={processingRequestId === request.registrationId}
                        >
                          {processingRequestId === request.registrationId ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            'Create & Link Laboratory'
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Users Table */}
        <div className="admin-card rounded-lg bg-white">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200">
                  <TableHead className="text-slate-900">Name</TableHead>
                  <TableHead className="text-slate-900">Email</TableHead>
                  <TableHead className="text-slate-900">Role</TableHead>
                  <TableHead className="text-slate-900">Function</TableHead>
                  <TableHead className="text-slate-900">Laboratory</TableHead>
                  <TableHead className="text-slate-900">Status</TableHead>
                  <TableHead className="text-right text-slate-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentUsers.map((user) => (
                  <TableRow key={user.id} className="border-slate-200 hover:bg-slate-50">
                    <TableCell className="font-medium text-slate-900">
                      {user.prenom} {user.nom}
                    </TableCell>
                    <TableCell className="text-slate-700">{user.email}</TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell className="text-slate-700">{user.fonction || '-'}</TableCell>
                    <TableCell className="text-slate-700">
                      {user.laboratoire?.nomLaboratoire || '-'}
                    </TableCell>
                    <TableCell>
                      {user.statut === 'ACTIVE' ? (
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 border-emerald-200 text-emerald-700"
                        >
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Active
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-red-50 border-red-200 text-red-700"
                        >
                          <XCircle className="w-3 h-3 mr-1" />
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(user)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedUser(user);
                            setIsResetPasswordOpen(true);
                          }}
                        >
                          <Key className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleStatus(user)}
                        >
                          {user.statut === 'ACTIVE' ? (
                            <UserX className="w-4 h-4 text-orange-600" />
                          ) : (
                            <UserCheck className="w-4 h-4 text-green-600" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedUser(user);
                            setIsDeleteOpen(true);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {users.length > 0 && totalPages > 1 && !isLoading && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        onClick={() => setCurrentPage(page)}
                        className="w-10"
                      >
                        {page}
                      </Button>
                    );
                  } else if (
                    page === currentPage - 2 ||
                    page === currentPage + 2
                  ) {
                    return <span key={page} className="text-slate-600">...</span>;
                  }
                  return null;
                })}
              </div>

              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
              
              <div className="ml-4 text-sm text-slate-600">
                Page {currentPage} of {totalPages} ({users.length} users)
              </div>
            </div>
          )}
        </div>

        {/* Create User Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create User</DialogTitle>
              <DialogDescription>
                Login credentials will be sent by email
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name *</Label>
                    <Input
                      value={formData.prenom}
                      onChange={(e) =>
                        setFormData({ ...formData, prenom: e.target.value })
                      }
                      className={errors.prenom ? 'border-red-500' : ''}
                    />
                    {errors.prenom && (
                      <p className="text-xs text-red-500">{errors.prenom}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name *</Label>
                    <Input
                      value={formData.nom}
                      onChange={(e) =>
                        setFormData({ ...formData, nom: e.target.value })
                      }
                      className={errors.nom ? 'border-red-500' : ''}
                    />
                    {errors.nom && (
                      <p className="text-xs text-red-500">{errors.nom}</p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className={errors.email ? 'border-red-500' : ''}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-500">{errors.email}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Function</Label>
                    <Input
                      value={formData.fonction}
                      onChange={(e) =>
                        setFormData({ ...formData, fonction: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Specialty</Label>
                    <Input
                      value={formData.specialite}
                      onChange={(e) =>
                        setFormData({ ...formData, specialite: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Role *</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value: any) =>
                      setFormData({ ...formData, role: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PARTICIPANT">Participant</SelectItem>
                      <SelectItem value="LABORATORY">Laboratory</SelectItem>
                      <SelectItem value="ADMIN">Administrator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Laboratory-specific fields */}
                {formData.role === 'LABORATORY' && (
                  <div className="border-t pt-4 space-y-4">
                    <h4 className="font-semibold">Laboratory Information</h4>
                    <div className="space-y-2">
                      <Label>Laboratory Name *</Label>
                      <Input
                        value={formData.nomLaboratoire}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            nomLaboratoire: e.target.value,
                          })
                        }
                        className={errors.nomLaboratoire ? 'border-red-500' : ''}
                      />
                      {errors.nomLaboratoire && (
                        <p className="text-xs text-red-500">
                          {errors.nomLaboratoire}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Contact Email</Label>
                        <Input
                          type="email"
                          value={formData.contactEmail}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              contactEmail: e.target.value,
                            })
                          }
                          className={errors.contactEmail ? 'border-red-500' : ''}
                        />
                        {errors.contactEmail && (
                          <p className="text-xs text-red-500">
                            {errors.contactEmail}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Phone</Label>
                        <Input
                          value={formData.telephone}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              telephone: e.target.value,
                            })
                          }
                          placeholder="+216 XX XXX XXX"
                          className={errors.telephone ? 'border-red-500' : ''}
                        />
                        {errors.telephone && (
                          <p className="text-xs text-red-500">
                            {errors.telephone}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Address</Label>
                      <Textarea
                        value={formData.adresse}
                        onChange={(e) =>
                          setFormData({ ...formData, adresse: e.target.value })
                        }
                        rows={3}
                        placeholder="Full laboratory address"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        Team Email Domain
                        <span className="text-xs text-muted-foreground font-normal">(optional)</span>
                      </Label>
                      <div className="flex items-center border rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-primary/30">
                        <span className="px-3 py-2 bg-muted text-sm text-muted-foreground border-r">@</span>
                        <Input
                          className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                          value={(formData.domain || '').replace(/^@/, '')}
                          onChange={(e) =>
                            setFormData({ ...formData, domain: e.target.value ? '@' + e.target.value.replace(/^@/, '') : '' })
                          }
                          placeholder="adwya.com"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Supervisors created by this lab must use this email domain (e.g. user@adwya.com).
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateOpen(false);
                    setErrors({});
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit User Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEdit}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name *</Label>
                    <Input
                      value={formData.prenom}
                      onChange={(e) =>
                        setFormData({ ...formData, prenom: e.target.value })
                      }
                      className={errors.prenom ? 'border-red-500' : ''}
                    />
                    {errors.prenom && (
                      <p className="text-xs text-red-500">{errors.prenom}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name *</Label>
                    <Input
                      value={formData.nom}
                      onChange={(e) =>
                        setFormData({ ...formData, nom: e.target.value })
                      }
                      className={errors.nom ? 'border-red-500' : ''}
                    />
                    {errors.nom && (
                      <p className="text-xs text-red-500">{errors.nom}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Function</Label>
                    <Input
                      value={formData.fonction}
                      onChange={(e) =>
                        setFormData({ ...formData, fonction: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Specialty</Label>
                    <Input
                      value={formData.specialite}
                      onChange={(e) =>
                        setFormData({ ...formData, specialite: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Laboratory-specific fields */}
                {formData.role === 'LABORATORY' && (
                  <div className="border-t pt-4 space-y-4">
                    <h4 className="font-semibold">Laboratory Information</h4>
                    <div className="space-y-2">
                      <Label>Laboratory Name *</Label>
                      <Input
                        value={formData.nomLaboratoire}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            nomLaboratoire: e.target.value,
                          })
                        }
                        className={errors.nomLaboratoire ? 'border-red-500' : ''}
                      />
                      {errors.nomLaboratoire && (
                        <p className="text-xs text-red-500">
                          {errors.nomLaboratoire}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Contact Email</Label>
                        <Input
                          type="email"
                          value={formData.contactEmail}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              contactEmail: e.target.value,
                            })
                          }
                          className={errors.contactEmail ? 'border-red-500' : ''}
                        />
                        {errors.contactEmail && (
                          <p className="text-xs text-red-500">
                            {errors.contactEmail}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Phone</Label>
                        <Input
                          value={formData.telephone}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              telephone: e.target.value,
                            })
                          }
                          placeholder="+216 XX XXX XXX"
                          className={errors.telephone ? 'border-red-500' : ''}
                        />
                        {errors.telephone && (
                          <p className="text-xs text-red-500">
                            {errors.telephone}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Address</Label>
                      <Textarea
                        value={formData.adresse}
                        onChange={(e) =>
                          setFormData({ ...formData, adresse: e.target.value })
                        }
                        rows={3}
                        placeholder="Full laboratory address"
                      />
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditOpen(false);
                    setErrors({});
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Reset Password Dialog */}
        <AlertDialog
          open={isResetPasswordOpen}
          onOpenChange={setIsResetPasswordOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset Password</AlertDialogTitle>
              <AlertDialogDescription>
                A new password will be generated and sent to{' '}
                <strong>{selectedUser?.email}</strong>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleResetPassword} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reset'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete User</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete{' '}
                <strong>
                  {selectedUser?.prenom} {selectedUser?.nom}
                </strong>
                ? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={isSubmitting}
                className="bg-red-600 hover:bg-red-700"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Delete'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
