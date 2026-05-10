import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { getSponsorshipStats, type SponsorshipStats } from '@/lib/api/sponsorships';
import axiosInstance from '@/lib/axios';
import {
  Users, CheckCircle, Clock, XCircle, UserPlus, Loader2,
  Calendar, ArrowRight, Sparkles, FileText, Activity,
  TrendingUp, Award, FlaskConical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

function LaboratoryDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sponsorshipStats, setSponsorshipStats] = useState<SponsorshipStats | null>(null);
  const [loadingSponsorship, setLoadingSponsorship] = useState(true);
  const [userStats, setUserStats] = useState<any>(null);
  const [loadingUserStats, setLoadingUserStats] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  useEffect(() => {
    if (user?.laboratoireId) {
      loadSponsorshipStats();
      loadUserStats();
    }
  }, [user]);

  const loadSponsorshipStats = async () => {
    try {
      setLoadingSponsorship(true);
      const data = await getSponsorshipStats(user!.laboratoireId!);
      setSponsorshipStats(data);
    } catch (error) {
      console.error('Error loading sponsorship stats:', error);
    } finally {
      setLoadingSponsorship(false);
    }
  };

  const loadUserStats = async () => {
    try {
      setLoadingUserStats(true);
      const response = await axiosInstance.get(`/laboratories/${user!.laboratoireId}/user-statistics`);
      if (response.data.success) setUserStats(response.data.data);
    } catch (error) {
      console.error('Error loading user stats:', error);
    } finally {
      setLoadingUserStats(false);
    }
  };

  const handleUserClick = async (selectedUserData: any) => {
    setSelectedUser(selectedUserData);
    setShowUserModal(true);
    setLoadingUserDetails(true);
    const labId = user?.laboratoireId;
    try {
      const [sponsorshipsResponse, requestsResponse] = await Promise.all([
        axiosInstance.get(`/prises-en-charge/laboratory/${labId}`),
        axiosInstance.get(`/sponsorships/laboratory/${labId}/all`).catch(() => ({ data: { data: [] } })),
      ]);
      const userSponsorships = (sponsorshipsResponse.data.data || sponsorshipsResponse.data || [])
        .filter((s: any) => s.email?.toLowerCase() === selectedUserData.email.toLowerCase());
      const userRequests = (requestsResponse.data.data || [])
        .filter((r: any) => r.email?.toLowerCase() === selectedUserData.email.toLowerCase());
      const eventIds: string[] = [...new Set(selectedUserData.eventIds)] as string[];
      const eventsResponses = await Promise.all(eventIds.map((id: string) => axiosInstance.get(`/events/${id}`).catch(() => null)));
      const events = eventsResponses.filter((r: any) => r && r.data?.success).map((r: any) => r.data.data);
      setUserDetails({ ...selectedUserData, sponsorships: userSponsorships, requests: userRequests, events });
    } catch (error) {
      console.error('Error loading user details:', error);
      setUserDetails({ ...selectedUserData, sponsorships: [], requests: [], events: [] });
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const closeUserModal = () => {
    setShowUserModal(false);
    setSelectedUser(null);
    setUserDetails(null);
  };

  const labName = user?.laboratoire?.nomLaboratoire || 'Laboratory';
  const total = sponsorshipStats?.total ?? 0;
  const pending = sponsorshipStats?.pending ?? 0;
  const approved = sponsorshipStats?.approved ?? 0;
  const rejected = sponsorshipStats?.rejected ?? 0;
  const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;

  const kpis = [
    {
      label: 'Total Sponsorships',
      value: total,
      icon: Users,
      color: '#38bdf8',
      bg: 'rgba(56,189,248,0.12)',
      border: 'rgba(56,189,248,0.25)',
      trend: null,
    },
    {
      label: 'Validated',
      value: approved,
      icon: CheckCircle,
      color: '#34d399',
      bg: 'rgba(52,211,153,0.12)',
      border: 'rgba(52,211,153,0.25)',
      trend: approvalRate > 0 ? `${approvalRate}% rate` : null,
    },
    {
      label: 'Pending Review',
      value: pending,
      icon: Clock,
      color: '#fbbf24',
      bg: 'rgba(251,191,36,0.12)',
      border: 'rgba(251,191,36,0.25)',
      trend: null,
    },
    {
      label: 'Rejected',
      value: rejected,
      icon: XCircle,
      color: '#f87171',
      bg: 'rgba(248,113,113,0.12)',
      border: 'rgba(248,113,113,0.25)',
      trend: null,
    },
  ];

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Clinical operations overview"
      layoutVariant="laboratory-dashboard"
    >
      {/* Keyframes */}
      <style>{`
        @keyframes dashPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(8,145,178,0); }
          50% { box-shadow: 0 0 0 8px rgba(8,145,178,0.08); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .dash-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .dash-card:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(0,0,0,0.25) !important; }
      `}</style>

      {/* Dark full-bleed wrapper — escapes the white p-6 area */}
      <div style={{
        margin: '-24px', padding: '24px',
        minHeight: 'calc(100vh - 180px)',
        background: 'linear-gradient(135deg, #020617 0%, #0c1445 40%, #0f172a 100%)',
      }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>

        {/* ── Hero banner ── */}
        <div style={{
          borderRadius: 20, overflow: 'hidden', marginBottom: 28,
          background: 'linear-gradient(135deg, #0f172a 0%, #0c1445 55%, #1e1b4b 100%)',
          border: '1px solid rgba(8,145,178,0.18)',
          boxShadow: '0 4px 32px rgba(8,145,178,0.08)',
          position: 'relative',
        }}>
          {/* Background dots */}
          <div style={{
            position: 'absolute', inset: 0, opacity: 0.4,
            backgroundImage: 'radial-gradient(rgba(56,189,248,0.15) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }} />
          <div style={{ position: 'relative', padding: '28px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{
                width: 56, height: 56, borderRadius: 16, flexShrink: 0,
                background: 'linear-gradient(135deg, rgba(8,145,178,0.3), rgba(2,132,199,0.2))',
                border: '1px solid rgba(8,145,178,0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 20px rgba(8,145,178,0.3)',
              }}>
                <FlaskConical style={{ width: 26, height: 26, color: '#38bdf8' }} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h1 style={{ fontSize: 20, fontWeight: 800, color: 'white', letterSpacing: '-0.02em', margin: 0 }}>
                    {labName}
                  </h1>
                  <span style={{
                    fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase',
                    color: '#34d399', background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)',
                    borderRadius: 999, padding: '2px 10px',
                  }}>Active</span>
                </div>
                <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>
                  Clinical dashboard · {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate('/declare')}
                style={{
                  height: 40, padding: '0 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
                  background: 'linear-gradient(135deg, #0891b2, #0284c7)',
                  color: 'white', fontSize: 13, fontWeight: 700,
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: '0 4px 14px rgba(8,145,178,0.4)',
                }}
              >
                <UserPlus style={{ width: 15, height: 15 }} />
                Declare Participant
              </button>
              <button
                onClick={() => navigate('/sponsorship-requests')}
                style={{
                  height: 40, padding: '0 20px', borderRadius: 10, cursor: 'pointer',
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                  color: '#94a3b8', fontSize: 13, fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                <FileText style={{ width: 15, height: 15 }} />
                View Requests
              </button>
            </div>
          </div>
        </div>

        {/* ── KPI cards ── */}
        {loadingSponsorship ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <Loader2 style={{ width: 32, height: 32, color: '#0891b2', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px,1fr))', gap: 16, marginBottom: 28 }}>
            {kpis.map(({ label, value, icon: Icon, color, bg, border, trend }) => (
              <div
                key={label}
                className="dash-card"
                onClick={() => navigate('/sponsorship-requests')}
                style={{
                  borderRadius: 16, padding: '20px 22px', cursor: 'pointer',
                  background: 'rgba(15,23,42,0.8)',
                  border: `1px solid ${border}`,
                  boxShadow: `0 4px 16px rgba(0,0,0,0.2)`,
                  backdropFilter: 'blur(12px)',
                  position: 'relative', overflow: 'hidden',
                }}
              >
                <div style={{
                  position: 'absolute', top: -20, right: -20, width: 80, height: 80, borderRadius: '50%',
                  background: bg, filter: 'blur(20px)',
                }} />
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: bg, border: `1px solid ${border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon style={{ width: 18, height: 18, color }} />
                  </div>
                  {trend && (
                    <span style={{ fontSize: 10, fontWeight: 700, color, background: bg, border: `1px solid ${border}`, borderRadius: 999, padding: '2px 8px' }}>
                      {trend}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 36, fontWeight: 900, color: 'white', lineHeight: 1, marginBottom: 6 }}>{value}</div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{label}</div>
                <div style={{ marginTop: 14, height: 2, borderRadius: 99, background: 'rgba(255,255,255,0.06)' }}>
                  <div style={{
                    height: '100%', borderRadius: 99, background: color,
                    width: total > 0 ? `${Math.round((value / total) * 100)}%` : label === 'Total Sponsorships' ? '100%' : '0%',
                    boxShadow: `0 0 8px ${color}66`,
                    transition: 'width 0.8s ease',
                  }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Two-column layout ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>

          {/* Left: Quick actions */}
          <div style={{
            borderRadius: 18, overflow: 'hidden',
            background: 'rgba(15,23,42,0.8)',
            border: '1px solid rgba(8,145,178,0.15)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid rgba(8,145,178,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Sparkles style={{ width: 16, height: 16, color: '#38bdf8' }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'white' }}>Quick Actions</span>
              </div>
            </div>
            <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Declare New Participant', desc: 'Add a participant manually with AI verification', icon: UserPlus, color: '#38bdf8', path: '/declare' },
                { label: 'Sponsorship Requests', desc: 'Review incoming requests from participants', icon: FileText, color: '#34d399', path: '/sponsorship-requests' },
                { label: 'View Sponsorships', desc: 'Manage all declared and validated sponsorships', icon: Award, color: '#a78bfa', path: '/sponsorships' },
                { label: 'Import Participants', desc: 'Bulk import from Excel or CSV file', icon: TrendingUp, color: '#fbbf24', path: '/import' },
              ].map(({ label, desc, icon: Icon, color, path }) => (
                <button
                  key={label}
                  onClick={() => navigate(path)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                    borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)',
                    background: 'rgba(255,255,255,0.03)', cursor: 'pointer', textAlign: 'left',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)';
                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)';
                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)';
                  }}
                >
                  <div style={{
                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                    background: `${color}18`, border: `1px solid ${color}30`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon style={{ width: 17, height: 17, color }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'white', marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{desc}</div>
                  </div>
                  <ArrowRight style={{ width: 14, height: 14, color: '#334155', flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>

          {/* Right: User analytics */}
          <div style={{
            borderRadius: 18, overflow: 'hidden',
            background: 'rgba(15,23,42,0.8)',
            border: '1px solid rgba(8,145,178,0.15)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid rgba(8,145,178,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Activity style={{ width: 16, height: 16, color: '#38bdf8' }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'white' }}>Top Participants</span>
              </div>
              {userStats && (
                <span style={{ fontSize: 11, color: '#64748b' }}>
                  {userStats.stats?.totalUsers ?? 0} total users
                </span>
              )}
            </div>

            {loadingUserStats ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                <Loader2 style={{ width: 24, height: 24, color: '#0891b2', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : userStats?.users?.length > 0 ? (
              <div style={{ padding: '10px 0' }}>
                {userStats.users.slice(0, 6).map((u: any, i: number) => (
                  <div
                    key={i}
                    onClick={() => handleUserClick(u)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px',
                      cursor: 'pointer', transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <div style={{
                      width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, #0891b2, #0284c7)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 800, color: 'white',
                    }}>
                      {(u.prenom?.[0] || u.nom?.[0] || '?').toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {u.prenom} {u.nom}
                      </div>
                      <div style={{ fontSize: 11, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#38bdf8', background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: 6, padding: '2px 8px' }}>
                        {u.eventCount} events
                      </span>
                      {u.approvedCount > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#34d399', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: 6, padding: '2px 8px' }}>
                          {u.approvedCount} ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '40px 22px', textAlign: 'center', color: '#475569', fontSize: 13 }}>
                No participant data yet
              </div>
            )}
          </div>
        </div>

        {/* ── Sponsorship request stats bar ── */}
        {!loadingSponsorship && total > 0 && (
          <div
            className="dash-card"
            style={{
              borderRadius: 16, padding: '18px 24px',
              background: 'rgba(15,23,42,0.8)',
              border: '1px solid rgba(8,145,178,0.15)',
              display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap',
              cursor: 'pointer',
            }}
            onClick={() => navigate('/sponsorship-requests')}
          >
            <div style={{ flex: '1 1 200px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'white', marginBottom: 8 }}>Sponsorship Request Breakdown</div>
              <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden', display: 'flex' }}>
                <div style={{ height: '100%', width: `${approvalRate}%`, background: 'linear-gradient(90deg, #34d399, #0891b2)', transition: 'width 0.8s ease' }} />
                <div style={{ height: '100%', width: `${total > 0 ? Math.round((pending / total) * 100) : 0}%`, background: '#fbbf24', transition: 'width 0.8s ease' }} />
                <div style={{ height: '100%', flex: 1, background: '#f87171' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 20, flexShrink: 0 }}>
              {[
                { label: 'Approved', value: approved, color: '#34d399' },
                { label: 'Pending', value: pending, color: '#fbbf24' },
                { label: 'Rejected', value: rejected, color: '#f87171' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
                  <div style={{ fontSize: 10, color: '#475569', fontWeight: 600, marginTop: 3 }}>{label}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748b', fontSize: 12 }}>
              View All <ArrowRight style={{ width: 13, height: 13 }} />
            </div>
          </div>
        )}
      </div>
      </div> {/* end dark wrapper */}

      {/* ── User Detail Modal ── */}
      <Dialog open={showUserModal} onOpenChange={closeUserModal}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto" style={{ background: '#0f172a', border: '1px solid rgba(8,145,178,0.25)', borderRadius: 18, color: 'white' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#38bdf8', fontSize: 18 }}>
              {selectedUser?.prenom} {selectedUser?.nom}
            </DialogTitle>
            <DialogDescription style={{ color: '#64748b' }}>{selectedUser?.email}</DialogDescription>
          </DialogHeader>
          {loadingUserDetails ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
              <Loader2 style={{ width: 32, height: 32, color: '#0891b2', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : userDetails ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
                {[
                  { label: 'Events', value: userDetails.eventCount, color: '#38bdf8' },
                  { label: 'Sponsorships', value: userDetails.sponsorshipCount || 0, color: '#34d399' },
                  { label: 'Requests', value: userDetails.requestCount || 0, color: '#a78bfa' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, fontWeight: 600 }}>{label}</div>
                  </div>
                ))}
              </div>

              {userDetails.events?.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
                    Events ({userDetails.events.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {userDetails.events.map((event: any, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>{event.nom}</div>
                          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                            {event.dateDebut ? new Date(event.dateDebut).toLocaleDateString('fr-FR') : '—'}
                            {event.location?.ville ? ` · ${event.location.ville}` : ''}
                          </div>
                        </div>
                        <Badge style={{ fontSize: 10, background: event.status === 'PUBLISHED' ? 'rgba(52,211,153,0.15)' : 'rgba(100,116,139,0.15)', color: event.status === 'PUBLISHED' ? '#34d399' : '#94a3b8', border: 'none' }}>
                          {event.status || 'N/A'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {userDetails.sponsorships?.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
                    Sponsorships ({userDetails.sponsorships.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {userDetails.sponsorships.map((s: any, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>{s.specialite || 'No specialty'}</div>
                          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{s.institution || '—'}{s.ville ? ` · ${s.ville}` : ''}</div>
                        </div>
                        <Badge style={{
                          fontSize: 10, border: 'none',
                          background: (s.statut === 'accepte' || s.statut === 'valide') ? 'rgba(52,211,153,0.15)' : s.statut === 'refuse' ? 'rgba(248,113,113,0.15)' : 'rgba(100,116,139,0.15)',
                          color: (s.statut === 'accepte' || s.statut === 'valide') ? '#34d399' : s.statut === 'refuse' ? '#f87171' : '#94a3b8',
                        }}>
                          {s.statut || 'pending'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {userDetails.events?.length === 0 && userDetails.sponsorships?.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px 0', color: '#475569', fontSize: 13 }}>No detailed records found</div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default LaboratoryDashboard;
