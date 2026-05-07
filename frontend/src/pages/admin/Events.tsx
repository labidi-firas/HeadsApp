import { useState, useEffect, useCallback } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Calendar, MapPin, Users, Plus, Pencil, Trash2, Eye, Search,
  Loader2, RefreshCw, XCircle, CheckCircle, Clock, Ban, Filter, X,
  Upload, ImageIcon, ListPlus, Trash,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getAllEvents, createEvent, updateEvent, deleteEvent, getEventStats, type Event, type CreateEventData, type UpdateEventData, type EventStats } from '@/lib/api/events';

interface FormData {
  nom: string;
  location: string;
  dateDebut: string;
  dateFin: string;
  description: string;
  capacity: string;
  association: string;
  contactEmail: string;
  contactPhoneNumber: string;
  prix: string;
  nbrNuites: string;
  nbrDiners: string;
  programme: string;
}

interface FormErrors {
  nom?: string;
  location?: string;
  dateDebut?: string;
  dateFin?: string;
  capacity?: string;
  contactEmail?: string;
  contactPhoneNumber?: string;
}

const CLOUDINARY_CLOUD = 'dtyhd43m1';
const CLOUDINARY_PRESET = 'headsapp';

const initialFormData: FormData = {
  nom: '',
  location: '',
  dateDebut: '',
  dateFin: '',
  description: '',
  capacity: '100',
  association: '',
  contactEmail: '',
  contactPhoneNumber: '',
  prix: '',
  nbrNuites: '',
  nbrDiners: '',
  programme: '',
};

export default function AdminEvents() {
  const { toast } = useToast();

  const [events, setEvents] = useState<Event[]>([]);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [total, setTotal] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('dateDebut');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(6);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [eventImageUrl, setEventImageUrl] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please select an image file.', variant: 'destructive' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Image must be under 5 MB.', variant: 'destructive' });
      return;
    }
    setIsUploadingImage(true);
    try {
      const data = new FormData();
      data.append('file', file);
      data.append('upload_preset', CLOUDINARY_PRESET);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, {
        method: 'POST', body: data,
      });
      const json = await res.json();
      if (!res.ok || !json.secure_url) throw new Error(json.error?.message || `Upload failed (${res.status})`);
      setEventImageUrl(json.secure_url);
      toast({ title: 'Image uploaded!', description: 'Event image has been uploaded.' });
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const fetchEvents = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await getAllEvents({
        search: searchQuery,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        sortBy,
        sortOrder,
        limit: 50,
      });
      setEvents(result.events);
      setTotal(result.total);
    } catch (error) {
      console.error('Error fetching events:', error);
      toast({ title: 'Error', description: 'Failed to load events', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter, sortBy, sortOrder, toast]);

  const fetchStats = async () => {
    try {
      const data = await getEventStats();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  useEffect(() => { fetchEvents(); fetchStats(); }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchEvents(), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter, sortBy, sortOrder]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, sortBy, sortOrder]);

  // Pagination calculations
  const totalPages = Math.ceil(events.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEvents = events.slice(startIndex, endIndex);

  const validateForm = (): boolean => {
    const errors: FormErrors = {};
    if (!formData.nom.trim()) errors.nom = 'Title is required';
    else if (formData.nom.length < 3) errors.nom = 'Title must be at least 3 characters';
    if (!formData.location.trim()) errors.location = 'Location is required';
    if (!formData.dateDebut) errors.dateDebut = 'Start date is required';
    if (!formData.dateFin) errors.dateFin = 'End date is required';
    if (formData.dateDebut && formData.dateFin && new Date(formData.dateDebut) >= new Date(formData.dateFin)) {
      errors.dateFin = 'End date must be after start date';
    }
    if (formData.capacity && (parseInt(formData.capacity) < 1 || parseInt(formData.capacity) > 10000)) {
      errors.capacity = 'Capacity must be between 1 and 10,000';
    }
    if (formData.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail)) {
      errors.contactEmail = 'Invalid email format';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const eventData: CreateEventData = {
        nom: formData.nom.trim(),
        location: formData.location.trim(),
        dateDebut: formData.dateDebut,
        dateFin: formData.dateFin,
        description: formData.description.trim() || undefined,
        capacity: parseInt(formData.capacity) || 100,
        association: formData.association.trim() || undefined,
        contactEmail: formData.contactEmail.trim() || undefined,
        contactPhoneNumber: formData.contactPhoneNumber.trim() || undefined,
        image: eventImageUrl || undefined,
        prix: formData.prix ? parseFloat(formData.prix) : undefined,
        nbrNuites: formData.nbrNuites ? parseInt(formData.nbrNuites) : undefined,
        nbrDiners: formData.nbrDiners ? parseInt(formData.nbrDiners) : undefined,
        programme: formData.programme.trim() || undefined,
      };
      await createEvent(eventData);
      toast({ title: 'Success', description: 'Event created successfully' });
      setIsCreateOpen(false);
      setFormData(initialFormData);
      setFormErrors({});
      setEventImageUrl('');
      fetchEvents();
      fetchStats();
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Error creating event', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedEvent || !validateForm()) return;
    setIsSubmitting(true);
    try {
      const updateData: UpdateEventData = {
        nom: formData.nom.trim(),
        location: formData.location.trim(),
        dateDebut: formData.dateDebut,
        dateFin: formData.dateFin,
        description: formData.description.trim() || undefined,
        prix: formData.prix ? parseFloat(formData.prix) : undefined,
        nbrNuites: formData.nbrNuites ? parseInt(formData.nbrNuites) : undefined,
        nbrDiners: formData.nbrDiners ? parseInt(formData.nbrDiners) : undefined,
        programme: formData.programme.trim() || undefined,
        capacity: parseInt(formData.capacity) || 100,
        association: formData.association.trim() || undefined,
        contactEmail: formData.contactEmail.trim() || undefined,
        contactPhoneNumber: formData.contactPhoneNumber.trim() || undefined,
        image: eventImageUrl || undefined,
      };
      await updateEvent(selectedEvent.id, updateData);
      toast({ title: 'Success', description: 'Event updated successfully' });
      setIsEditOpen(false);
      setSelectedEvent(null);
      setFormData(initialFormData);
      setFormErrors({});
      setEventImageUrl('');
      fetchEvents();
      fetchStats();
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Error updating event', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedEvent) return;
    setIsSubmitting(true);
    try {
      await deleteEvent(selectedEvent.id);
      toast({ title: 'Success', description: 'Event deleted successfully' });
      setIsDeleteOpen(false);
      setSelectedEvent(null);
      fetchEvents();
      fetchStats();
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Error deleting event', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (event: Event, newStatus: string) => {
    try {
      await updateEvent(event.id, { status: newStatus as any });
      toast({ title: 'Success', description: 'Status updated' });
      fetchEvents();
      fetchStats();
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Error', variant: 'destructive' });
    }
  };

  const openEditDialog = (event: Event) => {
    setSelectedEvent(event);
    setFormData({
      nom: event.nom,
      location: typeof event.location === 'string' ? event.location : (event.location?.address || ''),
      dateDebut: event.dateDebut.split('T')[0],
      dateFin: event.dateFin.split('T')[0],
      description: event.description || '',
      capacity: String(event.capacity),
      association: event.association || '',
      contactEmail: event.contactEmail || '',
      contactPhoneNumber: event.contactPhoneNumber || '',
      prix: event.prix != null ? String(event.prix) : '',
      nbrNuites: event.nbrNuites != null ? String(event.nbrNuites) : '',
      nbrDiners: event.nbrDiners != null ? String(event.nbrDiners) : '',
      programme: event.programme || '',
    });
    setEventImageUrl(event.image || '');
    setFormErrors({});
    setIsEditOpen(true);
  };

  const openViewDialog = (event: Event) => { setSelectedEvent(event); setIsViewOpen(true); };
  const openDeleteDialog = (event: Event) => { setSelectedEvent(event); setIsDeleteOpen(true); };
  const clearFilters = () => { setSearchQuery(''); setStatusFilter('all'); setSortBy('dateDebut'); setSortOrder('desc'); };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PUBLISHED': return <Badge className="bg-green-500 text-white"><CheckCircle className="w-3 h-3 mr-1" />Published</Badge>;
      case 'DRAFT': return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Draft</Badge>;
      case 'COMPLETED': return <Badge variant="outline"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'CANCELLED': return <Badge variant="destructive"><Ban className="w-3 h-3 mr-1" />Cancelled</Badge>;
      default: return null;
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <AppLayout title="Event Management" subtitle="Create and manage medical conferences" layoutVariant="laboratory-dashboard">
      <style>{`
        .admin-events-pro .admin-panel {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .admin-events-pro table thead tr {
          background-color: #f8fafc;
          border-bottom: 2px solid #e2e8f0;
        }
        .admin-events-pro table tbody tr:hover {
          background-color: #f8fafc;
        }
        .stat-card-blue {
          background: #3b82f6 !important;
          border: none !important;
        }
        .stat-card-amber {
          background: #f59e0b !important;
          border: none !important;
        }
        .stat-card-emerald {
          background: #10b981 !important;
          border: none !important;
        }
        .stat-card-slate {
          background: #6b7280 !important;
          border: none !important;
        }
        .stat-card-purple {
          background: #a855f7 !important;
          border: none !important;
        }
      `}</style>

      <div className="admin-events-pro space-y-6 animate-fade-in-up">
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className="stat-card-blue shadow-lg relative overflow-hidden" style={{background: '#3b82f6'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-400 rounded-full opacity-30"></div>
              <CardContent className="p-6 relative z-10">
                <div className="text-xs font-bold text-blue-100 uppercase tracking-wide mb-4">Total</div>
                <div className="text-4xl font-bold text-white">{stats.total}</div>
                <div className="text-sm text-blue-100 mt-3">Events</div>
              </CardContent>
            </Card>
            <Card className="stat-card-amber shadow-lg relative overflow-hidden" style={{background: '#f59e0b'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-400 rounded-full opacity-30"></div>
              <CardContent className="p-6 relative z-10">
                <div className="text-xs font-bold text-amber-100 uppercase tracking-wide mb-4">Upcoming</div>
                <div className="text-4xl font-bold text-white">{stats.draft}</div>
                <div className="text-sm text-amber-100 mt-3">Drafts</div>
              </CardContent>
            </Card>
            <Card className="stat-card-emerald shadow-lg relative overflow-hidden" style={{background: '#10b981'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-400 rounded-full opacity-30"></div>
              <CardContent className="p-6 relative z-10">
                <div className="text-xs font-bold text-emerald-100 uppercase tracking-wide mb-4">Ongoing</div>
                <div className="text-4xl font-bold text-white">{stats.published}</div>
                <div className="text-sm text-emerald-100 mt-3">Published</div>
              </CardContent>
            </Card>
            <Card className="stat-card-slate shadow-lg relative overflow-hidden" style={{background: '#6b7280'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-slate-400 rounded-full opacity-30"></div>
              <CardContent className="p-6 relative z-10">
                <div className="text-xs font-bold text-slate-100 uppercase tracking-wide mb-4">Completed</div>
                <div className="text-4xl font-bold text-white">{stats.completed}</div>
                <div className="text-sm text-slate-100 mt-3">Events</div>
              </CardContent>
            </Card>
            <Card className="stat-card-purple shadow-lg relative overflow-hidden" style={{background: '#a855f7'}}>
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-purple-400 rounded-full opacity-30"></div>
              <CardContent className="p-6 relative z-10">
                <div className="text-xs font-bold text-purple-100 uppercase tracking-wide mb-4">Registrations</div>
                <div className="text-4xl font-bold text-white">{stats.totalRegistrations}</div>
                <div className="text-sm text-purple-100 mt-3">Total</div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="flex flex-1 flex-col md:flex-row gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400" />
              {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>}
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-40 border-slate-300 bg-white text-slate-900"><Filter className="w-4 h-4 mr-2" /><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={`-`} onValueChange={(v) => { const [f, o] = v.split('-'); setSortBy(f); setSortOrder(o as 'asc' | 'desc'); }}>
              <SelectTrigger className="w-full md:w-48 border-slate-300 bg-white text-slate-900"><SelectValue placeholder="Sort" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dateDebut-desc">Date (Recent)</SelectItem>
                <SelectItem value="dateDebut-asc">Date (Oldest)</SelectItem>
                <SelectItem value="nom-asc">Title (A-Z)</SelectItem>
                <SelectItem value="nom-desc">Title (Z-A)</SelectItem>
              </SelectContent>
            </Select>
            {(searchQuery || statusFilter !== 'all') && <Button variant="ghost" size="sm" onClick={clearFilters}><X className="w-4 h-4 mr-1" />Clear</Button>}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" className="border-slate-600/70 bg-slate-900/70 text-slate-100 hover:bg-slate-800" onClick={() => fetchEvents()}><RefreshCw className={`w-4 h-4 `} /></Button>
            <Button onClick={() => { setFormData(initialFormData); setFormErrors({}); setIsCreateOpen(true); }}><Plus className="w-4 h-4 mr-2" />New Event</Button>
          </div>
        </div>
        <div className="text-sm text-slate-600">{total} event(s){searchQuery && ` for ""`}</div>

        <Card className="admin-panel">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : events.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar className="w-12 h-12 text-slate-400 mb-4" />
                <h3 className="text-lg font-medium text-slate-900">No events</h3>
                <p className="text-sm text-slate-600 mt-1">{searchQuery ? 'No results found' : 'Start by creating an event'}</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-200 bg-slate-50">
                    <TableHead className="text-slate-900">Event</TableHead>
                    <TableHead className="text-slate-900">Dates</TableHead>
                    <TableHead className="text-slate-900">Location</TableHead>
                    <TableHead className="text-slate-900">Participants</TableHead>
                    <TableHead className="text-slate-900">Status</TableHead>
                    <TableHead className="text-right text-slate-900">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentEvents.map((event) => (
                    <TableRow key={event.id} className="border-slate-200 hover:bg-slate-50">
                      <TableCell>
                        <div className="font-medium text-slate-900">{event.nom}</div>
                        {event.association && <div className="text-xs text-slate-600">{event.association}</div>}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <div>
                            <div>{formatDate(event.dateDebut)}</div>
                            <div className="text-xs text-slate-600">→ {formatDate(event.dateFin)}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /><span className="text-sm text-slate-700">{typeof event.location === 'string' ? event.location : (event.location?.address || 'Online')}</span></div></TableCell>
                      <TableCell><div className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" /><span className="text-slate-700">{event.participantCount || 0} / {event.capacity}</span></div></TableCell>
                      <TableCell>
                        <Select value={event.status} onValueChange={(v) => handleStatusChange(event, v)}>
                          <SelectTrigger className="w-32 h-8 border-slate-300 bg-white text-slate-900"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DRAFT">Draft</SelectItem>
                            <SelectItem value="PUBLISHED">Published</SelectItem>
                            <SelectItem value="COMPLETED">Completed</SelectItem>
                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openViewDialog(event)}><Eye className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(event)}><Pencil className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(event)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {/* Pagination */}
            {events.length > 0 && totalPages > 1 && !isLoading && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="disabled:opacity-50 disabled:cursor-not-allowed"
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
                  className="disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
                
                <div className="ml-4 text-sm text-slate-600">
                  Page {currentPage} of {totalPages} ({events.length} events)
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={isCreateOpen} onOpenChange={(v) => { setIsCreateOpen(v); if (!v) setEventImageUrl(''); }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Event</DialogTitle>
              <DialogDescription>Create a new conference</DialogDescription>
            </DialogHeader>
            <EventForm formData={formData} setFormData={setFormData} formErrors={formErrors} imageUrl={eventImageUrl} onImageUpload={handleImageUpload} onImageClear={() => setEventImageUrl('')} isUploadingImage={isUploadingImage} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSubmitting}>Cancel</Button>
              <Button onClick={handleCreate} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditOpen} onOpenChange={(v) => { setIsEditOpen(v); if (!v) setEventImageUrl(''); }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Event</DialogTitle>
              <DialogDescription>Modify event information</DialogDescription>
            </DialogHeader>
            <EventForm formData={formData} setFormData={setFormData} formErrors={formErrors} imageUrl={eventImageUrl} onImageUpload={handleImageUpload} onImageClear={() => setEventImageUrl('')} isUploadingImage={isUploadingImage} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)} disabled={isSubmitting}>Cancel</Button>
              <Button onClick={handleEdit} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedEvent?.nom}</DialogTitle>
              <DialogDescription>Event details</DialogDescription>
            </DialogHeader>
            {selectedEvent && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label className="text-xs text-muted-foreground">Location</Label><p className="font-medium">{typeof selectedEvent.location === 'string' ? selectedEvent.location : (selectedEvent.location?.address || 'Online')}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Status</Label><div className="mt-1">{getStatusBadge(selectedEvent.status)}</div></div>
                  <div><Label className="text-xs text-muted-foreground">Start Date</Label><p className="font-medium">{formatDate(selectedEvent.dateDebut)}</p></div>
                  <div><Label className="text-xs text-muted-foreground">End Date</Label><p className="font-medium">{formatDate(selectedEvent.dateFin)}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Capacity</Label><p className="font-medium">{selectedEvent.participantCount || 0} / {selectedEvent.capacity}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Association</Label><p className="font-medium">{selectedEvent.association || '-'}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Email</Label><p className="font-medium">{selectedEvent.contactEmail || '-'}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Phone</Label><p className="font-medium">{selectedEvent.contactPhoneNumber || '-'}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Prix</Label><p className="font-medium">{selectedEvent.prix != null ? `${selectedEvent.prix.toLocaleString('fr-DZ')} DA` : '-'}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Nuits</Label><p className="font-medium">{selectedEvent.nbrNuites ?? '-'}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Diners</Label><p className="font-medium">{selectedEvent.nbrDiners ?? '-'}</p></div>
                </div>
                {selectedEvent.description && <div><Label className="text-xs text-muted-foreground">Description</Label><p className="mt-1 text-sm">{selectedEvent.description}</p></div>}
                {selectedEvent.programme && <div><Label className="text-xs text-muted-foreground">Programme</Label><p className="mt-1 text-sm whitespace-pre-line">{selectedEvent.programme}</p></div>}
                <div className="text-xs text-muted-foreground pt-4 border-t">Created on {new Date(selectedEvent.createdAt).toLocaleString('en-US')}</div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsViewOpen(false)}>Close</Button>
              <Button onClick={() => { setIsViewOpen(false); selectedEvent && openEditDialog(selectedEvent); }}><Pencil className="w-4 h-4 mr-2" />Edit</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Event?</AlertDialogTitle>
              <AlertDialogDescription>Are you sure you want to delete "{selectedEvent?.nom}"? This action is irreversible.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={isSubmitting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}

interface EventFormProps {
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  formErrors: FormErrors;
  imageUrl: string;
  onImageUpload: (file: File) => void;
  onImageClear: () => void;
  isUploadingImage: boolean;
}

interface ProgrammeItem {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  title: string;
  speaker: string;
  room: string;
  notes: string;
}

function createEmptyProgrammeItem(): ProgrammeItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    day: '',
    startTime: '',
    endTime: '',
    title: '',
    speaker: '',
    room: '',
    notes: '',
  };
}

function parseProgrammeText(raw: string): ProgrammeItem[] {
  if (!raw || !raw.trim()) return [createEmptyProgrammeItem()];

  // Backward-compatible parser: each legacy line becomes a session title.
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((title) => ({
      ...createEmptyProgrammeItem(),
      title,
    }));
}

function serializeProgrammeItems(items: ProgrammeItem[]): string {
  return items
    .map((item) => {
      if (!item.title.trim()) return '';

      const timeRange = item.startTime && item.endTime
        ? `${item.startTime}-${item.endTime}`
        : item.startTime || item.endTime || '';

      const left = [item.day.trim(), timeRange].filter(Boolean).join(' ');
      const right = [
        item.title.trim(),
        item.speaker.trim() ? `Speaker: ${item.speaker.trim()}` : '',
        item.room.trim() ? `Room: ${item.room.trim()}` : '',
        item.notes.trim() ? `Notes: ${item.notes.trim()}` : '',
      ].filter(Boolean).join(' | ');

      return left ? `${left} - ${right}` : right;
    })
    .filter(Boolean)
    .join('\n');
}

function EventForm({ formData, setFormData, formErrors, imageUrl, onImageUpload, onImageClear, isUploadingImage }: EventFormProps) {
  const [programmeItems, setProgrammeItems] = useState<ProgrammeItem[]>(() => parseProgrammeText(formData.programme));

  useEffect(() => {
    const serialized = serializeProgrammeItems(programmeItems);
    if (serialized !== formData.programme) {
      setFormData((prev) => ({ ...prev, programme: serialized }));
    }
  }, [programmeItems, formData.programme, setFormData]);

  useEffect(() => {
    const fromItems = serializeProgrammeItems(programmeItems);
    if ((formData.programme || '') !== fromItems) {
      setProgrammeItems(parseProgrammeText(formData.programme));
    }
  }, [formData.programme]);

  const addProgrammeItem = () => {
    setProgrammeItems((prev) => [...prev, createEmptyProgrammeItem()]);
  };

  const removeProgrammeItem = (id: string) => {
    setProgrammeItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      return next.length ? next : [createEmptyProgrammeItem()];
    });
  };

  const updateProgrammeItem = (id: string, field: keyof ProgrammeItem, value: string) => {
    setProgrammeItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  return (
    <div className="space-y-4 py-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="nom">Title *</Label>
          <Input id="nom" placeholder="Ex: National Cardiology Conference" value={formData.nom} onChange={(e) => setFormData({ ...formData, nom: e.target.value })} className={formErrors.nom ? 'border-red-500' : ''} />
          {formErrors.nom && <p className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />{formErrors.nom}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="dateDebut">Start Date *</Label>
          <Input id="dateDebut" type="date" value={formData.dateDebut} onChange={(e) => setFormData({ ...formData, dateDebut: e.target.value })} className={formErrors.dateDebut ? 'border-red-500' : ''} />
          {formErrors.dateDebut && <p className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />{formErrors.dateDebut}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="dateFin">End Date *</Label>
          <Input id="dateFin" type="date" value={formData.dateFin} onChange={(e) => setFormData({ ...formData, dateFin: e.target.value })} className={formErrors.dateFin ? 'border-red-500' : ''} />
          {formErrors.dateFin && <p className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />{formErrors.dateFin}</p>}
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="location">Location *</Label>
          <Input id="location" placeholder="Ex: Convention Center, Tunis" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className={formErrors.location ? 'border-red-500' : ''} />
          {formErrors.location && <p className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />{formErrors.location}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="association">Association/Organizer</Label>
          <Input id="association" placeholder="Ex: Tunisian Cardiology Society" value={formData.association} onChange={(e) => setFormData({ ...formData, association: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contactEmail">Contact Email</Label>
          <Input id="contactEmail" type="email" placeholder="contact@event.com" value={formData.contactEmail} onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })} className={formErrors.contactEmail ? 'border-red-500' : ''} />
          {formErrors.contactEmail && <p className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />{formErrors.contactEmail}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="contactPhoneNumber">Phone</Label>
          <Input id="contactPhoneNumber" type="tel" placeholder="+216 XX XXX XXX" value={formData.contactPhoneNumber} onChange={(e) => setFormData({ ...formData, contactPhoneNumber: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prix">Prix (DA)</Label>
          <Input id="prix" type="number" min="0" step="0.01" placeholder="Ex: 5000" value={formData.prix} onChange={(e) => setFormData({ ...formData, prix: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="capacity">Max Capacity</Label>
          <Input id="capacity" type="number" min="1" max="10000" placeholder="100" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: e.target.value })} className={formErrors.capacity ? 'border-red-500' : ''} />
          {formErrors.capacity && <p className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />{formErrors.capacity}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="nbrNuites">Nbre de nuitées</Label>
          <Input id="nbrNuites" type="number" min="0" placeholder="Ex: 2" value={formData.nbrNuites} onChange={(e) => setFormData({ ...formData, nbrNuites: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nbrDiners">Nbre de diners</Label>
          <Input id="nbrDiners" type="number" min="0" placeholder="Ex: 1" value={formData.nbrDiners} onChange={(e) => setFormData({ ...formData, nbrDiners: e.target.value })} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" placeholder="Description..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="resize-none" />
          <p className="text-xs text-muted-foreground text-right">{formData.description.length}/2000</p>
        </div>
        <div className="space-y-3 md:col-span-2 rounded-lg border p-4 bg-slate-50/60">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-semibold">Programme Builder</Label>
              <p className="text-xs text-muted-foreground mt-1">Add structured sessions with day, time, speaker and room.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addProgrammeItem}>
              <ListPlus className="w-4 h-4 mr-2" />Add Session
            </Button>
          </div>

          <div className="space-y-3">
            {programmeItems.map((item, idx) => (
              <div key={item.id} className="rounded-md border bg-white p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Session {idx + 1}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeProgrammeItem(item.id)}
                  >
                    <Trash className="w-4 h-4 mr-1" />Remove
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    placeholder="Day / Date (e.g. Day 1 or 2026-10-12)"
                    value={item.day}
                    onChange={(e) => updateProgrammeItem(item.id, 'day', e.target.value)}
                  />
                  <Input
                    placeholder="Session title"
                    value={item.title}
                    onChange={(e) => updateProgrammeItem(item.id, 'title', e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="time"
                      value={item.startTime}
                      onChange={(e) => updateProgrammeItem(item.id, 'startTime', e.target.value)}
                    />
                    <Input
                      type="time"
                      value={item.endTime}
                      onChange={(e) => updateProgrammeItem(item.id, 'endTime', e.target.value)}
                    />
                  </div>
                  <Input
                    placeholder="Speaker (optional)"
                    value={item.speaker}
                    onChange={(e) => updateProgrammeItem(item.id, 'speaker', e.target.value)}
                  />
                  <Input
                    placeholder="Room / Hall (optional)"
                    value={item.room}
                    onChange={(e) => updateProgrammeItem(item.id, 'room', e.target.value)}
                  />
                  <Input
                    placeholder="Notes (optional)"
                    value={item.notes}
                    onChange={(e) => updateProgrammeItem(item.id, 'notes', e.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="programme" className="text-xs text-muted-foreground">Generated Programme Preview</Label>
            <Textarea id="programme" value={formData.programme} readOnly rows={5} className="resize-none bg-muted/40" />
          </div>
        </div>

        {/* Image upload */}
        <div className="space-y-2 md:col-span-2">
          <Label>Event Image</Label>
          <input
            type="file"
            accept="image/*"
            id="event-image-input"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onImageUpload(f); e.target.value = ''; }}
          />
          {imageUrl ? (
            <div className="relative rounded-lg overflow-hidden border bg-gray-50" style={{ height: 160 }}>
              <img src={imageUrl} alt="Event" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={onImageClear}
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-colors"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="event-image-input"
              className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
              style={{ height: 120 }}
            >
              {isUploadingImage ? (
                <><Loader2 className="w-6 h-6 animate-spin text-primary" /><span className="text-sm text-muted-foreground">Uploading...</span></>
              ) : (
                <><ImageIcon className="w-8 h-8 text-gray-300" /><span className="text-sm text-muted-foreground">Click to upload event image</span><span className="text-xs text-gray-400">PNG, JPG, WEBP · max 5 MB</span></>
              )}
            </label>
          )}
          {imageUrl && (
            <label htmlFor="event-image-input" className="inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer">
              <Upload className="w-3 h-3" />Change image
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
