import { Event } from '@/types';
import { Calendar, MapPin, Users, ArrowRight, CalendarDays } from 'lucide-react';

interface EventCardProps {
  event: Event;
  onSelect: (event: Event) => void;
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string; border: string }> = {
  PUBLISHED:  { label: 'Published',  bg: 'rgba(16,185,129,0.12)', color: '#047857',  border: '1px solid rgba(16,185,129,0.3)'  },
  DRAFT:      { label: 'Draft',      bg: 'rgba(100,116,139,0.1)', color: '#475569',  border: '1px solid rgba(100,116,139,0.25)' },
  COMPLETED:  { label: 'Completed',  bg: 'rgba(100,116,139,0.1)', color: '#475569',  border: '1px solid rgba(100,116,139,0.25)' },
  CANCELLED:  { label: 'Cancelled',  bg: 'rgba(239,68,68,0.1)',   color: '#b91c1c',  border: '1px solid rgba(239,68,68,0.25)'   },
};

export function EventCard({ event, onSelect }: EventCardProps) {
  const status = STATUS_CONFIG[event.status] ?? STATUS_CONFIG.DRAFT;

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

  const dateRange = event.dateDebut && event.dateFin
    ? `${formatDate(event.dateDebut)} - ${formatDate(event.dateFin)}`
    : 'Date TBD';

  const locationStr = typeof event.location === 'string'
    ? event.location
    : event.location?.address || event.location?.city || 'Location TBD';

  const isEventPassed = event.dateFin
    ? new Date(event.dateFin).getTime() < Date.now()
    : false;
  const isDisabled = event.status === 'COMPLETED' || event.status === 'CANCELLED' || isEventPassed;

  return (
    <div
      style={{
        background: 'white',
        borderRadius: '16px',
        border: '1px solid rgba(8,145,178,0.14)',
        boxShadow: '0 2px 16px rgba(8,145,178,0.1)',
        overflow: 'hidden',
        transition: 'all 0.22s ease',
        cursor: 'default',
        display: 'flex',
        flexDirection: 'column',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)';
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 12px 36px rgba(8,145,178,0.22)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(8,145,178,0.28)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 16px rgba(8,145,178,0.1)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(8,145,178,0.14)';
      }}
    >
      {/* Image / header */}
      <div style={{ position: 'relative', height: '148px', overflow: 'hidden', background: 'linear-gradient(135deg, #ccfbf1 0%, #cffafe 50%, #e0f2fe 100%)' }}>
        {event.image ? (
          <img
            src={event.image}
            alt={event.nom}
            style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
            onMouseEnter={e => { (e.currentTarget as HTMLImageElement).style.transform = 'scale(1.05)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLImageElement).style.transform = 'scale(1)'; }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CalendarDays style={{ width: '48px', height: '48px', color: 'rgba(8,145,178,0.35)' }} />
          </div>
        )}
        {/* Status badge */}
        <div style={{
          position: 'absolute', top: '10px', right: '10px',
          padding: '3px 10px', borderRadius: '100px',
          fontSize: '11px', fontWeight: 600,
          background: status.bg,
          color: status.color,
          border: status.border,
          backdropFilter: 'blur(8px)',
          backgroundColor: 'rgba(255,255,255,0.88)',
        }}>
          {status.label}
        </div>
        {/* Bottom gradient fade */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '40px', background: 'linear-gradient(to top, rgba(255,255,255,0.6), transparent)' }} />
      </div>

      {/* Body */}
      <div style={{ padding: '16px 18px 18px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a', lineHeight: 1.35, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {event.nom}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#475569' }}>
            <Calendar style={{ width: '14px', height: '14px', flexShrink: 0, color: '#0891b2' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dateRange}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#475569' }}>
            <MapPin style={{ width: '14px', height: '14px', flexShrink: 0, color: '#0891b2' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{locationStr}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#475569' }}>
            <Users style={{ width: '14px', height: '14px', flexShrink: 0, color: '#0891b2' }} />
            <span>{event.participantCount || 0} registered</span>
          </div>
        </div>

        <button
          onClick={() => !isDisabled && onSelect(event)}
          disabled={isDisabled}
          style={{
            marginTop: 'auto',
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            padding: '10px 0', borderRadius: '10px',
            background: isDisabled
              ? 'rgba(100,116,139,0.12)'
              : 'linear-gradient(135deg, #0891b2 0%, #0e7490 60%, #047857 100%)',
            color: isDisabled ? '#94a3b8' : 'white',
            fontWeight: 600, fontSize: '13.5px',
            border: 'none', cursor: isDisabled ? 'not-allowed' : 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: isDisabled ? 'none' : '0 4px 14px rgba(8,145,178,0.35)',
          }}
          onMouseEnter={e => {
            if (!isDisabled) (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 20px rgba(8,145,178,0.5)';
          }}
          onMouseLeave={e => {
            if (!isDisabled) (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 14px rgba(8,145,178,0.35)';
          }}
        >
          {isEventPassed ? 'Event Ended' : 'View Event'}
          <ArrowRight style={{ width: '15px', height: '15px' }} />
        </button>
      </div>
    </div>
  );
}
