import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, CheckCircle, Clock, XCircle, Building2, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getMyRegistrations, EventRegistration } from '@/lib/api/events';
import { toast } from 'sonner';

export default function ParticipantRegistrations() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(6);

  // Fetch registrations on component mount
  useEffect(() => {
    const fetchRegistrations = async () => {
      if (!user?.id) return;

      try {
        setIsLoading(true);
        const data = await getMyRegistrations(user.id, user.email);
        setRegistrations(data);
      } catch (error: any) {
        console.error('Error fetching registrations:', error);
        toast.error('Error loading registrations');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRegistrations();
  }, [user]);

  // Pagination calculations
  const totalPages = Math.ceil(registrations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRegistrations = registrations.slice(startIndex, endIndex);

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
      case 'confirmed':
        return (
          <Badge className="bg-success text-success-foreground flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Confirmed
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </Badge>
        );
      case 'rejected':
      case 'cancelled':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </Badge>
        );
      default:
        return null;
    }
  };

  const getSponsorshipBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return (
          <Badge className="bg-blue-500 text-white flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Sponsorship approved
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Sponsorship pending
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="text-muted-foreground flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Sponsorship rejected
          </Badge>
        );
      case 'none':
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground">
            No sponsorship
          </Badge>
        );
    }
  };

  const formatDate = (dateDebut: string, dateFin: string) => {
    const startDate = new Date(dateDebut);
    const endDate = new Date(dateFin);
    
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
    
    if (startDate.toDateString() === endDate.toDateString()) {
      return startDate.toLocaleDateString('en-US', options);
    }
    
    return `${startDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long' })} - ${endDate.toLocaleDateString('en-US', options)}`;
  };

  return (
    <AppLayout 
      title="My Registrations"
      subtitle="Track your event registrations"
    >
      <div className="space-y-6 animate-fade-in-up">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : registrations.length > 0 ? (
          <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {currentRegistrations.map((registration) => (
              <Card key={registration.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{registration.event?.nom || 'Event'}</CardTitle>
                    {getStatusBadge(registration.status)}
                  </div>
                  <CardDescription className="flex flex-col gap-2 mt-3">
                    {registration.event && (
                      <>
                        <span className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {formatDate(registration.event.dateDebut, registration.event.dateFin)}
                        </span>
                        {registration.event.location && (
                          <span className="flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            {typeof registration.event.location === 'string' 
                              ? registration.event.location 
                              : registration.event.location.address || 'Location not specified'}
                          </span>
                        )}
                      </>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Registration Info */}
                  <div className="p-3 bg-muted rounded-lg space-y-2">
                    <div className="flex items-start gap-2">
                      <Building2 className="w-4 h-4 mt-0.5 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground">Role</p>
                        <p className="font-medium text-sm">{registration.fonction}</p>
                      </div>
                    </div>
                    {registration.institution && (
                      <div className="flex items-start gap-2 pt-2 border-t">
                        <Building2 className="w-4 h-4 mt-0.5 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground">Institution</p>
                          <p className="font-medium text-sm">{registration.institution}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sponsorship Status */}
                  <div className="pt-2">
                    {getSponsorshipBadge(registration.sponsorshipStatus)}
                  </div>

                  {/* Registration Date */}
                  <div className="text-xs text-muted-foreground pt-2 border-t">
                    Registered on {new Date(registration.createdAt).toLocaleDateString('en-US', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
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
                    return <span key={page} className="text-gray-400">...</span>;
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
              
              <div className="ml-4 text-sm text-gray-600">
                Page {currentPage} of {totalPages} ({registrations.length} registrations)
              </div>
            </div>
          )}
          </>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <p className="text-muted-foreground mb-4">You don't have any registrations yet</p>
              <Button onClick={() => window.location.href = '/participant/events'}>
                View Events
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
