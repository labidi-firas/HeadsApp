import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getAllEvents, Event } from '@/lib/api/events';
import { Calendar, MapPin, Users, Search, ArrowRight, LogIn, Loader2, BadgeDollarSign, Moon, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export default function ParticipantEvents() {
  const [searchQuery, setSearchQuery] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(9);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await getAllEvents({ status: 'PUBLISHED', limit: 100 });
      setEvents(response.events || []);
    } catch (err: any) {
      console.error('Error fetching events:', err);
      setError('Failed to load events. Please try again later.');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredEvents = events.filter(event =>
    event.nom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (typeof event.location === 'string' && event.location?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Reset to page 1 when search changes
  useEffect(() => { setCurrentPage(1); }, [searchQuery]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEvents = filteredEvents.slice(startIndex, endIndex);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <Badge className="bg-success text-success-foreground">Active</Badge>;
      case 'DRAFT':
        return <Badge variant="secondary">Upcoming</Badge>;
      case 'COMPLETED':
        return <Badge variant="outline">Completed</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return null;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatLocation = (location: any): string => {
    if (typeof location === 'string') return location;
    if (location && typeof location === 'object') {
      return location.address || location.city || location.name || 'Location TBD';
    }
    return 'Location TBD';
  };

  const handleRegister = (eventId: string) => {
    // Navigate to public event registration form (works for both authenticated and non-authenticated users)
    navigate(`/event/register/${eventId}`);
  };

  const eventsContent = (
    <div className="space-y-6 animate-fade-in-up">
      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search events..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Loading events...</span>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div className="text-center py-12">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={fetchEvents} variant="outline">
            Try Again
          </Button>
        </div>
      )}

        {/* Events Grid */}
        {!isLoading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentEvents.map((event) => (
              <Card key={event.id} className="hover:shadow-lg transition-shadow overflow-hidden">
                {/* Event image banner */}
                <div className="w-full h-40 bg-gradient-to-br from-primary/20 to-primary/5 relative overflow-hidden">
                  {event.image ? (
                    <img
                      src={event.image}
                      alt={event.nom}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Calendar className="w-12 h-12 text-primary/30" />
                    </div>
                  )}
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg leading-tight">{event.nom}</CardTitle>
                    {getStatusBadge(event.status)}
                  </div>
                  <CardDescription className="flex flex-col gap-2 mt-3">
                    <span className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {formatDate(event.dateDebut)} - {formatDate(event.dateFin)}
                    </span>
                    <span className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {formatLocation(event.location)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      {event.participantCount || 0} participants
                    </span>
                    {event.prix != null && (
                      <span className="flex items-center gap-2">
                        <BadgeDollarSign className="w-4 h-4" />
                        {event.prix.toLocaleString('fr-DZ')} DA
                      </span>
                    )}
                    {(event.nbrNuites != null || event.nbrDiners != null) && (
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {event.nbrNuites != null && <><Moon className="w-3 h-3" />{event.nbrNuites} nuit{event.nbrNuites > 1 ? 's' : ''}</>}
                        {event.nbrNuites != null && event.nbrDiners != null && <span className="mx-1">·</span>}
                        {event.nbrDiners != null && <><UtensilsCrossed className="w-3 h-3" />{event.nbrDiners} dîner{event.nbrDiners > 1 ? 's' : ''}</>}
                      </span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {event.status === 'PUBLISHED' ? (
                    <Button 
                      className="w-full" 
                      onClick={() => handleRegister(event.id)}
                    >
                      Register
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full" disabled>
                      {event.status === 'COMPLETED' ? 'Event Ended' : 'Not Available'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !error && filteredEvents.length > 0 && totalPages > 1 && (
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
              Page {currentPage} of {totalPages} ({filteredEvents.length} events)
            </div>
          </div>
        )}

      {!isLoading && !error && filteredEvents.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No events found</p>
        </div>
      )}
    </div>
  );

  // If authenticated, show with sidebar (AppLayout)
  if (isAuthenticated) {
    return (
      <AppLayout 
        title="Available Events"
        subtitle="Browse and register for medical conferences"
      >
        {eventsContent}
      </AppLayout>
    );
  }

  // If not authenticated, show without sidebar (public landing page)
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold">H</span>
            </div>
            <h1 className="text-xl font-bold">HeadsApp</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => navigate('/login')}>
              <LogIn className="w-4 h-4 mr-2" />
              Login
            </Button>
            <Button onClick={() => navigate('/register')}>
              Sign Up
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2">Medical Events</h1>
          <p className="text-xl text-muted-foreground">Discover and register for medical conferences</p>
        </div>
        {eventsContent}
      </main>
    </div>
  );
}
