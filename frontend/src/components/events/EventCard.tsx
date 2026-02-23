import { Event } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, Users, ArrowRight, CalendarDays } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface EventCardProps {
  event: Event;
  onSelect: (event: Event) => void;
}

export function EventCard({ event, onSelect }: EventCardProps) {
  const statusConfig = {
    PUBLISHED: { label: 'Published', class: 'bg-success/10 text-success border-success/20' },
    DRAFT: { label: 'Draft', class: 'bg-muted text-muted-foreground border-muted' },
    COMPLETED: { label: 'Completed', class: 'bg-muted text-muted-foreground border-muted' },
    CANCELLED: { label: 'Cancelled', class: 'bg-destructive/10 text-destructive border-destructive/20' },
  };

  const { label, class: statusClass } = statusConfig[event.status];

  // Format date range
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const dateRange = event.dateDebut && event.dateFin
    ? `${formatDate(event.dateDebut)} - ${formatDate(event.dateFin)}`
    : 'Date TBD';

  // Get location string
  const locationStr = typeof event.location === 'string' 
    ? event.location 
    : event.location?.address || event.location?.city || 'Location TBD';

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 hover:scale-[1.02] group">
      {/* Event Image */}
      <div className="relative h-32 bg-gradient-to-br from-primary/20 via-primary/10 to-background overflow-hidden">
        {event.image ? (
          <img
            src={event.image}
            alt={event.nom}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <CalendarDays className="w-12 h-12 text-primary/40" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Badge variant="outline" className={cn('text-xs backdrop-blur-sm bg-background/80', statusClass)}>
            {label}
          </Badge>
        </div>
      </div>

      <CardHeader className="pb-2">
        <CardTitle className="text-lg line-clamp-2">{event.nom}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span className="line-clamp-1">{dateRange}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="line-clamp-1">{locationStr}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4 flex-shrink-0" />
            <span>{event.participantCount || 0} registered</span>
          </div>
        </div>

        <Button 
          className="w-full" 
          onClick={() => onSelect(event)}
          disabled={event.status === 'COMPLETED' || event.status === 'CANCELLED'}
        >
          View Event
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}
