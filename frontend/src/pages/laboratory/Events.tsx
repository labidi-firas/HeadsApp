import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { EventCard } from '@/components/events/EventCard';
import { Event } from '@/types';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { getAllEvents } from '@/lib/api/events';
import { toast } from 'sonner';
import { Search } from 'lucide-react';

const ITEMS_PER_PAGE = 6;

export default function Events() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') ?? '';
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalEvents, setTotalEvents] = useState(0);

  // Reset to page 1 when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  useEffect(() => {
    loadEvents();
  }, [currentPage, searchQuery]);

  const loadEvents = async () => {
    try {
      setIsLoading(true);
      const offset = (currentPage - 1) * ITEMS_PER_PAGE;
      const response = await getAllEvents({ 
        limit: ITEMS_PER_PAGE,
        offset,
        ...(searchQuery ? { search: searchQuery } : {}),
      });
      setEvents(response.events);
      setTotalEvents(response.total);
    } catch (error: any) {
      console.error('Error loading events:', error);
      toast.error('Error loading events');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectEvent = (event: Event) => {
    navigate(`/sponsorships?eventId=${event.id}`);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalPages = Math.ceil(totalEvents / ITEMS_PER_PAGE);

  const renderPaginationItems = () => {
    const items = [];
    const showEllipsisStart = currentPage > 3;
    const showEllipsisEnd = currentPage < totalPages - 2;

    // First page
    items.push(
      <PaginationItem key={1}>
        <PaginationLink
          onClick={() => handlePageChange(1)}
          isActive={currentPage === 1}
          className="cursor-pointer"
        >
          1
        </PaginationLink>
      </PaginationItem>
    );

    // Ellipsis at start
    if (showEllipsisStart) {
      items.push(
        <PaginationItem key="ellipsis-start">
          <PaginationEllipsis />
        </PaginationItem>
      );
    }

    // Pages around current
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            onClick={() => handlePageChange(i)}
            isActive={currentPage === i}
            className="cursor-pointer"
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }

    // Ellipsis at end
    if (showEllipsisEnd) {
      items.push(
        <PaginationItem key="ellipsis-end">
          <PaginationEllipsis />
        </PaginationItem>
      );
    }

    // Last page
    if (totalPages > 1) {
      items.push(
        <PaginationItem key={totalPages}>
          <PaginationLink
            onClick={() => handlePageChange(totalPages)}
            isActive={currentPage === totalPages}
            className="cursor-pointer"
          >
            {totalPages}
          </PaginationLink>
        </PaginationItem>
      );
    }

    return items;
  };

  // Categorize events
  const now = new Date();
  const publishedEvents = events.filter(e => {
    if (e.status !== 'PUBLISHED') return false;
    const endDate = new Date(e.dateFin);
    return endDate >= now;
  });
  
  const upcomingEvents = events.filter(e => {
    if (e.status !== 'PUBLISHED') return false;
    const startDate = new Date(e.dateDebut);
    return startDate > now;
  });
  
  const completedEvents = events.filter(e => {
    if (e.status === 'COMPLETED') return true;
    if (e.status === 'PUBLISHED') {
      const endDate = new Date(e.dateFin);
      return endDate < now;
    }
    return false;
  });

  if (isLoading) {
    return (
      <AppLayout
        title="Events"
        subtitle="Select an event to manage your declarations"
        layoutVariant="laboratory-dashboard"
      >
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading events...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Events"
      subtitle="Select an event to manage your declarations"
      layoutVariant="laboratory-dashboard"
    >
      <div className="space-y-6 animate-fade-in-up">
        {/* Search result status */}
        {searchQuery && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Search className="w-4 h-4" />
            <span>Results for <span className="font-medium text-foreground">"{searchQuery}"</span> — {totalEvents} event{totalEvents !== 1 ? 's' : ''} found</span>
          </div>
        )}

        <Tabs defaultValue="published">
          <TabsList className="mb-6" style={{ background: 'rgba(8,145,178,0.08)', border: '1px solid rgba(8,145,178,0.18)', borderRadius: '12px', padding: '4px' }}>
            <TabsTrigger value="published" style={{ borderRadius: '8px', fontWeight: 500, color: '#0e7490' }}>
              Published ({publishedEvents.length})
            </TabsTrigger>
            <TabsTrigger value="upcoming" style={{ borderRadius: '8px', fontWeight: 500, color: '#0e7490' }}>
              Upcoming ({upcomingEvents.length})
            </TabsTrigger>
            <TabsTrigger value="completed" style={{ borderRadius: '8px', fontWeight: 500, color: '#0e7490' }}>
              Completed ({completedEvents.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="published" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publishedEvents.map((event) => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onSelect={handleSelectEvent} 
                />
              ))}
            </div>
            {publishedEvents.length === 0 && (
              <p className="text-center text-muted-foreground py-12">
                No published events
              </p>
            )}
          </TabsContent>

          <TabsContent value="upcoming" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.map((event) => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onSelect={handleSelectEvent} 
                />
              ))}
            </div>
            {upcomingEvents.length === 0 && (
              <p className="text-center text-muted-foreground py-12">
                No upcoming events
              </p>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {completedEvents.map((event) => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onSelect={handleSelectEvent} 
                />
              ))}
            </div>
            {completedEvents.length === 0 && (
              <p className="text-center text-muted-foreground py-12">
                No completed events
              </p>
            )}
          </TabsContent>
        </Tabs>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-4 pt-4 border-t">
            <div className="text-sm text-muted-foreground hidden sm:block">
              Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to{' '}
              {Math.min(currentPage * ITEMS_PER_PAGE, totalEvents)} of{' '}
              {totalEvents} events
            </div>
            
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => currentPage > 1 && handlePageChange(currentPage - 1)}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                
                {renderPaginationItems()}
                
                <PaginationItem>
                  <PaginationNext
                    onClick={() => currentPage < totalPages && handlePageChange(currentPage + 1)}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
