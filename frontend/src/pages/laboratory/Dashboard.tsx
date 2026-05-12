import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { getSponsorshipStats, type SponsorshipStats } from '@/lib/api/sponsorships';
import axiosInstance from '@/lib/axios';
import {
  Users, CheckCircle, Clock, XCircle, UserPlus, Loader2,
  Calendar, ArrowRight, Sparkles, FileText, TrendingUp,
  Award, Upload, Filter,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

/* ── Mini sparkline SVG ── */
function Sparkline({ color, rising = true }: { color: string; rising?: boolean }) {
  const path = rising
    ? 'M0,28 L14,22 L28,24 L42,16 L56,18 L70,10 L84,12 L100,5'
    : 'M0,10 L14,12 L28,8 L42,16 L56,14 L70,20 L84,22 L100,26';
  return (
    <svg viewBox="0 0 100 32" style={{ width: '100%', height: 36, marginTop: 8 }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`sg-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L100,32 L0,32 Z`} fill={`url(#sg-${color.replace('#', '')})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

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
  const [recentDeclarations, setRecentDeclarations] = useState<any[]>([]);

  useEffect(() => {
    if (user?.laboratoireId) {
      loadSponsorshipStats();
      loadUserStats();
      loadRecentDeclarations();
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

  const loadRecentDeclarations = async () => {
    try {
      const response = await axiosInstance.get(`/prises-en-charge/laboratory/${user!.laboratoireId}`);
      const data = response.data.data || response.data || [];
      setRecentDeclarations(data.slice(0, 8));
    } catch {
      setRecentDeclarations([]);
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
    } catch {
      setUserDetails({ ...selectedUserData, sponsorships: [], requests: [], events: [] });
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const closeUserModal = () => { setShowUserModal(false); setSelectedUser(null); setUserDetails(null); };

  const labName = user?.laboratoire?.nomLaboratoire || 'Laboratory';
  const total = sponsorshipStats?.total ?? 0;
  const pending = sponsorshipStats?.pending ?? 0;
  const approved = sponsorshipStats?.approved ?? 0;
  const rejected = sponsorshipStats?.rejected ?? 0;
  const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;

  const kpis = [
    { label: 'Active Sponsorships', value: total, icon: FileText, color: '#0d9488', trend: '+9%', rising: true },
    { label: 'Validated', value: approved, icon: CheckCircle, color: '#10b981', trend: `${approvalRate}%`, rising: true },
    { label: 'Pending Review', value: pending, icon: Clock, color: '#f59e0b', trend: null, rising: false },
    { label: 'Rejected', value: rejected, icon: XCircle, color: '#ef4444', trend: '0%', rising: false },
  ];

  const getStatusColor = (statut: string) => {
    const s = statut?.toLowerCase();
    if (s === 'valide' || s === 'accepte' || s === 'validated') return { bg: '#dcfce7', color: '#16a34a', label: 'Validated' };
    if (s === 'refuse' || s === 'rejected') return { bg: '#fee2e2', color: '#dc2626', label: 'Rejected' };
    return { bg: '#fef9c3', color: '#d97706', label: 'Pending' };
  };

  return (
    <AppLayout
      title="Laboratory Dashboard"
      subtitle={`${labName} — ${total} active sponsorships`}
      layoutVariant="laboratory-dashboard"
    >
      <style>{`
        @keyframes kpiIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .kpi-card { animation: kpiIn 0.4s ease both; }
        .kpi-card:hover { transform: translateY(-3px); box-shadow: 0 12px 32px rgba(0,0,0,0.1) !important; }
        .action-btn:hover { opacity: 0.88; transform: translateY(-1px); }
        .decl-row:hover { background: #f0fdfa !important; }
      `}</style>

      {/* ── Hero banner ── */}
      <div style={{
        borderRadius: 16, overflow: 'hidden', marginBottom: 24,
        background: 'linear-gradient(135deg, #0f172a 0%, #134e4a 50%, #0c1445 100%)',
        position: 'relative',
      }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.3, backgroundImage: 'radial-gradient(rgba(20,184,166,0.2) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div style={{ position: 'relative', padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10,
              background: 'rgba(20,184,166,0.15)', border: '1px solid rgba(20,184,166,0.3)',
              borderRadius: 999, padding: '4px 12px',
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#14b8a6', animation: 'pulse 2s infinite', display: 'inline-block' }} />
              <span style={{ fontSize: 10, fontWeight: 700, color: '#14b8a6', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Sponsor Console</span>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 800, color: 'white', margin: 0, letterSpacing: '-0.02em' }}>Welcome, {labName}</h2>
            <p style={{ fontSize: 13, color: 'rgba(148,163,184,0.85)', marginTop: 6, margin: '6px 0 0' }}>
              {pending > 0
                ? <><span style={{ color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>{pending} declarations</span> are being verified. <strong style={{ color: '#fbbf24' }}>{pending} require attention.</strong></>
                : 'All declarations are up to date.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => navigate('/import')} style={{
              height: 38, padding: '0 16px', borderRadius: 10, cursor: 'pointer',
              background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
              color: 'white', fontSize: 13, fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: 7,
            }}>
              <Upload style={{ width: 14, height: 14 }} /> Bulk Import
            </button>
            <button onClick={() => navigate('/declare')} style={{
              height: 38, padding: '0 16px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: '#0d9488', color: 'white', fontSize: 13, fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 7,
              boxShadow: '0 4px 14px rgba(13,148,136,0.45)',
            }}>
              <UserPlus style={{ width: 14, height: 14 }} /> New Declaration
            </button>
          </div>
        </div>
      </div>

      {/* ── KPI cards ── */}
      {loadingSponsorship ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
          <Loader2 style={{ width: 28, height: 28, color: '#0d9488', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {kpis.map(({ label, value, icon: Icon, color, trend, rising }, i) => (
            <div
              key={label}
              className="kpi-card"
              style={{
                background: 'white', borderRadius: 14, padding: '18px 20px',
                border: '1px solid #f1f5f9',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s',
                animationDelay: `${i * 80}ms`,
              }}
              onClick={() => navigate('/sponsorship-requests')}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10,
                  background: `${color}18`, border: `1px solid ${color}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon style={{ width: 17, height: 17, color }} />
                </div>
                {trend && (
                  <span style={{
                    fontSize: 11, fontWeight: 700,
                    color: rising ? '#10b981' : '#ef4444',
                    display: 'flex', alignItems: 'center', gap: 2,
                  }}>
                    {rising ? '↑' : '↓'} {trend}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', lineHeight: 1, marginBottom: 4 }}>{value}</div>
              <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>{label}</div>
              <Sparkline color={color} rising={rising} />
            </div>
          ))}
        </div>
      )}

      {/* ── Two-column: Quick Actions + Recent Declarations ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 20 }}>

        {/* Left: Quick actions panel */}
        <div style={{ background: 'white', borderRadius: 14, border: '1px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#f0fdfa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles style={{ width: 15, height: 15, color: '#0d9488' }} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Declare Participant</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>AI verifies in &lt; 2 min</div>
            </div>
          </div>

          {/* Step indicator */}
          <div style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 0, borderBottom: '1px solid #f8fafc' }}>
            {[{ n: 1, label: 'Identity' }, { n: 2, label: 'Event' }, { n: 3, label: 'Review' }].map(({ n, label }, i) => (
              <div key={n} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                    background: n === 1 ? '#0d9488' : '#f1f5f9',
                    border: n === 1 ? '2px solid #0d9488' : '2px solid #e5e7eb',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 800,
                    color: n === 1 ? 'white' : '#9ca3af',
                  }}>{n}</div>
                  <span style={{ fontSize: 11, fontWeight: n === 1 ? 700 : 500, color: n === 1 ? '#0d9488' : '#9ca3af' }}>{label}</span>
                </div>
                {i < 2 && <div style={{ flex: 1, height: 1, background: '#e5e7eb', margin: '0 6px' }} />}
              </div>
            ))}
          </div>

          {/* Mini form fields */}
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'FULL NAME', placeholder: 'Dr. Lina Rahmani', icon: '👤' },
              { label: 'EMAIL', placeholder: 'lina.rahmani@chu-oran.dz', icon: '✉' },
            ].map(({ label, placeholder }) => (
              <div key={label}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.1em', marginBottom: 5 }}>{label}</div>
                <div style={{
                  height: 38, borderRadius: 8, border: '1px solid #e5e7eb',
                  background: '#fafafa', padding: '0 12px',
                  display: 'flex', alignItems: 'center', gap: 8,
                  fontSize: 13, color: '#d1d5db', cursor: 'text',
                }}
                  onClick={() => navigate('/declare')}
                >
                  {placeholder}
                </div>
              </div>
            ))}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[{ label: 'DATE OF BIRTH', placeholder: '14 / 03 / 1986' }, { label: 'NATIONAL ID', placeholder: '•••• •••• 4821' }].map(({ label, placeholder }) => (
                <div key={label}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.1em', marginBottom: 5 }}>{label}</div>
                  <div style={{
                    height: 38, borderRadius: 8, border: '1px solid #e5e7eb',
                    background: '#fafafa', padding: '0 10px',
                    display: 'flex', alignItems: 'center',
                    fontSize: 13, color: '#d1d5db', cursor: 'text',
                  }} onClick={() => navigate('/declare')}>
                    {placeholder}
                  </div>
                </div>
              ))}
            </div>

            {/* AI suggestion */}
            <div style={{ padding: '10px 12px', borderRadius: 8, background: '#f0fdfa', border: '1px solid rgba(13,148,136,0.2)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles style={{ width: 13, height: 13, color: '#0d9488', flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: '#0d9488', fontWeight: 600 }}>AI will automatically verify identity on submission</span>
            </div>

            <button
              onClick={() => navigate('/declare')}
              style={{
                width: '100%', height: 40, borderRadius: 10, border: 'none', cursor: 'pointer',
                background: '#0d9488', color: 'white', fontSize: 13, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                boxShadow: '0 4px 14px rgba(13,148,136,0.35)',
                marginTop: 4,
              }}
            >
              Continue <ArrowRight style={{ width: 14, height: 14 }} />
            </button>
          </div>

          {/* Quick actions */}
          <div style={{ padding: '4px 12px 14px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { label: 'View Sponsorships', icon: FileText, path: '/sponsorships' },
              { label: 'Import', icon: Upload, path: '/import' },
              { label: 'Requests', icon: Users, path: '/sponsorship-requests' },
            ].map(({ label, icon: Icon, path }) => (
              <button key={label} onClick={() => navigate(path)} className="action-btn" style={{
                height: 30, padding: '0 10px', borderRadius: 7, cursor: 'pointer',
                background: '#f8fafc', border: '1px solid #e5e7eb',
                color: '#374151', fontSize: 11, fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 5, transition: 'all 0.15s',
              }}>
                <Icon style={{ width: 12, height: 12 }} /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Recent Declarations */}
        <div style={{ background: 'white', borderRadius: 14, border: '1px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Recent Declarations</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>This month — sorted by date</div>
            </div>
            <button style={{ width: 30, height: 30, borderRadius: 8, border: '1px solid #e5e7eb', background: '#f8fafc', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Filter style={{ width: 13, height: 13, color: '#6b7280' }} />
            </button>
          </div>

          <div style={{ padding: '8px 0', maxHeight: 460, overflowY: 'auto' }}>
            {loadingUserStats ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
                <Loader2 style={{ width: 22, height: 22, color: '#0d9488', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : recentDeclarations.length > 0 ? (
              recentDeclarations.map((decl: any, i: number) => {
                const status = getStatusColor(decl.statut || 'pending');
                const initials = `${decl.prenom?.[0] ?? ''}${decl.nom?.[0] ?? ''}`.toUpperCase();
                const avatarColors = ['#0d9488', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981'];
                const avatarColor = avatarColors[i % avatarColors.length];
                return (
                  <div key={decl.id || i} className="decl-row" style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px',
                    cursor: 'pointer', transition: 'background 0.12s', borderBottom: i < recentDeclarations.length - 1 ? '1px solid #fafafa' : 'none',
                  }}
                    onClick={() => navigate('/sponsorships')}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                      background: avatarColor,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 800, color: 'white',
                    }}>
                      {initials || '?'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {decl.prenom ? `Dr. ${decl.prenom} ${decl.nom ?? ''}`.trim() : decl.nom ?? 'Unknown'}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {decl.specialite ?? '—'}
                        {decl.ville ? ` · ${decl.ville}` : ''}
                      </div>
                    </div>
                    {decl.aiScore != null && (
                      <span style={{ fontSize: 13, fontWeight: 800, color: decl.aiScore >= 80 ? '#10b981' : decl.aiScore >= 60 ? '#f59e0b' : '#ef4444', flexShrink: 0 }}>
                        {decl.aiScore}%
                      </span>
                    )}
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 999, flexShrink: 0,
                      background: status.bg, color: status.color,
                    }}>
                      {status.label}
                    </span>
                  </div>
                );
              })
            ) : userStats?.users?.length > 0 ? (
              userStats.users.slice(0, 8).map((u: any, i: number) => {
                const avatarColors = ['#0d9488', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981'];
                const avatarColor = avatarColors[i % avatarColors.length];
                const initials = `${u.prenom?.[0] ?? ''}${u.nom?.[0] ?? ''}`.toUpperCase();
                return (
                  <div key={i} className="decl-row" style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px',
                    cursor: 'pointer', transition: 'background 0.12s',
                  }} onClick={() => handleUserClick(u)}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, background: avatarColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: 'white' }}>
                      {initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {u.prenom} {u.nom}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{u.email}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#0d9488', background: '#f0fdfa', border: '1px solid rgba(13,148,136,0.2)', borderRadius: 6, padding: '2px 8px', flexShrink: 0 }}>
                      {u.eventCount} events
                    </span>
                    {u.approvedCount > 0 && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#16a34a', background: '#dcfce7', borderRadius: 999, padding: '3px 8px', flexShrink: 0 }}>Validated</span>
                    )}
                    {u.pendingCount > 0 && !u.approvedCount && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#d97706', background: '#fef9c3', borderRadius: 999, padding: '3px 8px', flexShrink: 0 }}>Pending</span>
                    )}
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280', fontSize: 13 }}>
                No declarations yet
              </div>
            )}
          </div>

          <div style={{ padding: '10px 20px', borderTop: '1px solid #f1f5f9' }}>
            <button onClick={() => navigate('/sponsorships')} style={{
              width: '100%', height: 34, borderRadius: 8, cursor: 'pointer',
              background: '#f8fafc', border: '1px solid #e5e7eb',
              color: '#0d9488', fontSize: 12, fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            }}>
              View all declarations <ArrowRight style={{ width: 13, height: 13 }} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats row ── */}
      {!loadingSponsorship && total > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 20 }}>
          {[
            { icon: TrendingUp, label: 'Approval Rate', value: `${approvalRate}%`, color: '#10b981' },
            { icon: Users, label: 'Total Users', value: userStats?.stats?.totalUsers ?? '—', color: '#3b82f6' },
            { icon: Award, label: 'Avg Events/User', value: userStats?.stats?.averageEventsPerUser ?? '—', color: '#8b5cf6' },
            { icon: Calendar, label: 'Total Events', value: userStats?.stats?.totalEvents ?? '—', color: '#f59e0b' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} style={{ background: 'white', borderRadius: 12, padding: '14px 16px', border: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon style={{ width: 16, height: 16, color }} />
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{value}</div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── User Detail Modal ── */}
      <Dialog open={showUserModal} onOpenChange={closeUserModal}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto" style={{ background: 'white', borderRadius: 16 }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#0f172a', fontSize: 18 }}>
              {selectedUser?.prenom} {selectedUser?.nom}
            </DialogTitle>
            <DialogDescription style={{ color: '#6b7280' }}>{selectedUser?.email}</DialogDescription>
          </DialogHeader>
          {loadingUserDetails ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
              <Loader2 style={{ width: 28, height: 28, color: '#0d9488', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : userDetails ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
                {[
                  { label: 'Events', value: userDetails.eventCount, color: '#0d9488' },
                  { label: 'Sponsorships', value: userDetails.sponsorshipCount || 0, color: '#10b981' },
                  { label: 'Requests', value: userDetails.requestCount || 0, color: '#8b5cf6' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #e5e7eb', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 5, fontWeight: 600 }}>{label}</div>
                  </div>
                ))}
              </div>
              {userDetails.events?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>Events ({userDetails.events.length})</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {userDetails.events.map((event: any, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e5e7eb' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{event.nom}</div>
                          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{event.dateDebut ? new Date(event.dateDebut).toLocaleDateString('fr-FR') : '—'}</div>
                        </div>
                        <Badge style={{ fontSize: 10, background: event.status === 'PUBLISHED' ? '#dcfce7' : '#f1f5f9', color: event.status === 'PUBLISHED' ? '#16a34a' : '#6b7280', border: 'none' }}>
                          {event.status || 'N/A'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {userDetails.sponsorships?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>Sponsorships ({userDetails.sponsorships.length})</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {userDetails.sponsorships.map((s: any, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e5e7eb' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{s.specialite || 'No specialty'}</div>
                          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{s.institution || '—'}</div>
                        </div>
                        <Badge style={{ fontSize: 10, border: 'none', background: (s.statut === 'accepte' || s.statut === 'valide') ? '#dcfce7' : s.statut === 'refuse' ? '#fee2e2' : '#fef9c3', color: (s.statut === 'accepte' || s.statut === 'valide') ? '#16a34a' : s.statut === 'refuse' ? '#dc2626' : '#d97706' }}>
                          {s.statut || 'pending'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!userDetails.events?.length && !userDetails.sponsorships?.length && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: '#6b7280', fontSize: 13 }}>No records found</div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default LaboratoryDashboard;
