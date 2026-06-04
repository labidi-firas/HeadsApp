import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { getMyCertificates, downloadCertificate, Certificate } from '@/lib/api/certificates';
import { Award, Download, ExternalLink, Clock, AlertCircle, Shield, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const BLOCKCHAIN_CONFIG = {
  ANCHORED: { label: 'Blockchain Verified', color: '#15803d', bg: '#dcfce7', border: '#bbf7d0', icon: <Shield style={{ width: 11, height: 11 }} /> },
  PENDING:  { label: 'Pending Verification', color: '#92400e', bg: '#fef3c7', border: '#fde68a', icon: <Clock style={{ width: 11, height: 11 }} /> },
  FAILED:   { label: 'Verification Failed',  color: '#be123c', bg: '#fee2e2', border: '#fca5a5', icon: <AlertCircle style={{ width: 11, height: 11 }} /> },
};

export default function ParticipantCertificates() {
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = async (certId: string, certificateId: string) => {
    setDownloading(certId);
    try {
      await downloadCertificate(certId, `${certificateId}.pdf`);
    } catch {
      toast.error('Failed to download certificate');
    } finally {
      setDownloading(null);
    }
  };

  useEffect(() => {
    getMyCertificates()
      .then(setCerts)
      .catch(() => toast.error('Failed to load certificates'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout title="My Certificates" subtitle="Your verified attendance certificates" layoutVariant="participant-dashboard">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 80 }}>
          <Loader2 style={{ width: 32, height: 32, color: '#a855f7', animation: 'spin 1s linear infinite' }} />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="My Certificates" subtitle="Your verified attendance certificates" layoutVariant="participant-dashboard">
      <style>{`
        @keyframes certFadeUp { from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);} }
        .cert-card { transition: transform .2s, box-shadow .2s; }
        .cert-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(168,85,247,.14) !important; }
      `}</style>

      <div style={{ maxWidth: 960, margin: '0 auto' }}>

        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg,#1e0a4a 0%,#4c1d95 38%,#7c3aed 78%,#6d28d9 100%)', borderRadius: 20, padding: '28px 32px', marginBottom: 24, position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(124,58,237,.28)' }}>
          <div style={{ position: 'absolute', top: '-30%', right: '-5%', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle,rgba(196,181,253,.18) 0%,transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p style={{ color: '#c4b5fd', fontSize: 10, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>Participant</p>
              <h2 style={{ color: 'white', fontSize: 26, fontWeight: 900, margin: '0 0 4px' }}>My Certificates</h2>
              <p style={{ color: 'rgba(226,232,240,.72)', fontSize: 13, margin: 0 }}>Download and verify your blockchain-certified attendance certificates</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
              {[
                { val: certs.length, label: 'Total', color: '#c4b5fd' },
                { val: certs.filter(c => c.blockchainStatus === 'ANCHORED').length, label: 'Verified', color: '#6ee7b7' },
              ].map((s, i) => (
                <div key={i} style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 12, padding: '12px 20px', textAlign: 'center' }}>
                  <p style={{ color: s.color, fontWeight: 800, fontSize: 26, margin: 0, lineHeight: 1 }}>{s.val}</p>
                  <p style={{ color: 'rgba(226,232,240,.65)', fontSize: 10, fontWeight: 600, margin: '4px 0 0', textTransform: 'uppercase' }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {certs.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', textAlign: 'center', animation: 'certFadeUp .4s ease' }}>
            <div style={{ width: 80, height: 80, borderRadius: 24, background: 'linear-gradient(135deg,#f5f3ff,#ede9fe)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20, boxShadow: '0 8px 24px rgba(124,58,237,.14)' }}>
              <Award style={{ width: 36, height: 36, color: '#7c3aed' }} />
            </div>
            <h2 style={{ color: '#0f172a', fontWeight: 800, fontSize: 20, margin: '0 0 8px' }}>No certificates yet</h2>
            <p style={{ color: '#64748b', fontSize: 14, margin: 0, maxWidth: 360, lineHeight: 1.6 }}>
              Certificates are issued after attending events and are blockchain-verified for authenticity.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {certs.map((cert, idx) => {
              const bc = BLOCKCHAIN_CONFIG[cert.blockchainStatus as keyof typeof BLOCKCHAIN_CONFIG] ?? BLOCKCHAIN_CONFIG.PENDING;
              const frontendUrl = window.location.origin;
              const verifyUrl = `${frontendUrl}/verify/certificate/${cert.verificationToken}`;

              return (
                <div
                  key={cert.id}
                  className="cert-card"
                  style={{ background: 'white', border: '1px solid rgba(124,58,237,.09)', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 10px rgba(124,58,237,.05)', animation: `certFadeUp .35s ease ${idx * .06}s both` }}
                >
                  {/* Top accent */}
                  <div style={{ height: 4, background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />

                  <div style={{ padding: '22px 26px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 16 }}>
                      <div style={{ flex: 1 }}>
                        {/* Certificate ID */}
                        <span style={{ fontFamily: 'monospace', fontSize: 10, fontWeight: 700, color: '#7c3aed', background: '#ede9fe', borderRadius: 6, padding: '2px 8px', letterSpacing: '.05em' }}>{cert.certificateId}</span>

                        <h3 style={{ color: '#0f172a', fontWeight: 800, fontSize: 20, margin: '10px 0 6px', lineHeight: 1.3 }}>Certificate of Attendance</h3>
                        <p style={{ color: '#7c3aed', fontWeight: 700, fontSize: 15, margin: '0 0 4px' }}>{cert.eventName}</p>
                        {cert.specialty && <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>{cert.specialty}</p>}
                      </div>
                      {/* Blockchain status */}
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: bc.bg, color: bc.color, border: `1px solid ${bc.border}`, borderRadius: 100, padding: '5px 12px', fontSize: 11, fontWeight: 700 }}>
                          {bc.icon} {bc.label}
                        </span>
                      </div>
                    </div>

                    {/* Details grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, background: '#fafafa', borderRadius: 11, padding: '12px 16px', border: '1px solid #f1f5f9', marginBottom: 16 }}>
                      {[
                        { label: 'Event Date',  value: cert.eventDate },
                        { label: 'Location',    value: cert.eventLocation },
                        { label: 'Sponsored by', value: cert.laboratoryName },
                      ].map((d, i) => (
                        <div key={i}>
                          <p style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.07em', margin: '0 0 3px' }}>{d.label}</p>
                          <p style={{ fontSize: 12, fontWeight: 600, color: d.value ? '#0f172a' : '#cbd5e1', margin: 0 }}>{d.value || '—'}</p>
                        </div>
                      ))}
                    </div>

                    {/* Blockchain info */}
                    {cert.blockchainStatus === 'ANCHORED' && cert.blockchainTxHash && (
                      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '10px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Shield style={{ width: 16, height: 16, color: '#16a34a', flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: 10, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '.07em', margin: '0 0 2px' }}>Blockchain Transaction</p>
                          <p style={{ fontSize: 11, color: '#14532d', fontFamily: 'monospace', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cert.blockchainTxHash}</p>
                        </div>
                        <p style={{ fontSize: 10, color: '#15803d', margin: 0, flexShrink: 0 }}>{cert.blockchainNetwork}</p>
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
                      <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>
                        Issued {new Date(cert.issuedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <a
                          href={verifyUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'transparent', border: '1.5px solid rgba(124,58,237,.25)', borderRadius: 10, padding: '7px 14px', color: '#7c3aed', fontWeight: 600, fontSize: 12, textDecoration: 'none' }}
                        >
                          <ExternalLink style={{ width: 12, height: 12 }} /> Verify
                        </a>
                        <button
                          onClick={() => handleDownload(cert.id, cert.certificateId)}
                          disabled={downloading === cert.id}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg,#7c3aed,#a855f7)', border: 'none', borderRadius: 10, padding: '7px 16px', color: 'white', fontWeight: 700, fontSize: 12, cursor: downloading === cert.id ? 'not-allowed' : 'pointer', opacity: downloading === cert.id ? 0.7 : 1, boxShadow: '0 4px 12px rgba(124,58,237,.3)' }}
                        >
                          {downloading === cert.id
                            ? <><Loader2 style={{ width: 12, height: 12, animation: 'spin 1s linear infinite' }} /> Downloading…</>
                            : <><Download style={{ width: 12, height: 12 }} /> Download PDF</>}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
