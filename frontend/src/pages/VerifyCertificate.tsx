import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, AlertTriangle, Shield, Calendar, MapPin, Award, ExternalLink, Loader2 } from 'lucide-react';
import { verifyCertificate, VerifyResult } from '@/lib/api/certificates';

export default function VerifyCertificate() {
  const { token } = useParams<{ token: string }>();
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    if (!token) { setError('No token provided'); setLoading(false); return; }
    verifyCertificate(token)
      .then(r => setResult(r))
      .catch(err => setError(err?.response?.data?.message || 'Verification failed'))
      .finally(() => setLoading(false));
  }, [token]);

  const cert = result?.certificate;
  const isSimulated = cert?.blockchainNetwork === 'polygon-simulated';
  const polygonExplorer =
    cert?.blockchainTxHash && !isSimulated
      ? `https://amoy.polygonscan.com/tx/${cert.blockchainTxHash}`
      : null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', padding: '40px 16px' }}>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);} }
        @keyframes spin { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 32, textAlign: 'center', animation: 'fadeUp .4s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield style={{ width: 18, height: 18, color: 'white' }} />
          </div>
          <span style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>HeadsApp</span>
        </div>
        <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>Certificate Verification Portal</p>
      </div>

      <div style={{ width: '100%', maxWidth: 640, animation: 'fadeUp .4s ease .1s both' }}>

        {loading ? (
          <div style={{ background: 'white', borderRadius: 20, padding: 60, textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
            <Loader2 style={{ width: 40, height: 40, color: '#6366f1', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
            <p style={{ color: '#64748b', fontSize: 15 }}>Verifying certificate…</p>
          </div>

        ) : error || !result ? (
          <div style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
            <div style={{ background: '#fef2f2', borderBottom: '1px solid #fecaca', padding: '28px 32px', textAlign: 'center' }}>
              <XCircle style={{ width: 48, height: 48, color: '#dc2626', margin: '0 auto 12px' }} />
              <h2 style={{ color: '#991b1b', fontWeight: 800, fontSize: 22, margin: '0 0 6px' }}>Certificate Not Found</h2>
              <p style={{ color: '#b91c1c', margin: 0, fontSize: 14 }}>{error || 'This verification link is invalid or expired'}</p>
            </div>
          </div>

        ) : result.tampered ? (
          <div style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
            <div style={{ background: '#fef2f2', borderBottom: '1px solid #fecaca', padding: '28px 32px', textAlign: 'center' }}>
              <AlertTriangle style={{ width: 48, height: 48, color: '#dc2626', margin: '0 auto 12px' }} />
              <h2 style={{ color: '#991b1b', fontWeight: 800, fontSize: 22, margin: '0 0 6px' }}>⚠️ Tampered Certificate</h2>
              <p style={{ color: '#b91c1c', margin: 0, fontSize: 14 }}>This certificate has been modified and is no longer valid</p>
            </div>
          </div>

        ) : result.valid && cert ? (
          <>
            {/* Valid banner */}
            <div style={{ background: 'linear-gradient(135deg,#14532d,#15803d)', borderRadius: 16, padding: '22px 28px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <CheckCircle style={{ width: 28, height: 28, color: 'white' }} />
              </div>
              <div>
                <h2 style={{ color: 'white', fontWeight: 900, fontSize: 20, margin: '0 0 4px' }}>✅ Valid Certificate</h2>
                <p style={{ color: 'rgba(255,255,255,.8)', margin: 0, fontSize: 13 }}>This certificate is authentic and unmodified</p>
              </div>
            </div>

            {/* Certificate card */}
            <div style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
              <div style={{ height: 6, background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />
              <div style={{ padding: '28px 32px' }}>

                {/* Recipient */}
                <div style={{ textAlign: 'center', marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg,#7c3aed,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                    <Award style={{ width: 30, height: 30, color: 'white' }} />
                  </div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.1em', margin: '0 0 6px' }}>Certificate of Attendance</p>
                  <h3 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: '0 0 6px' }}>{cert.recipientName}</h3>
                  {cert.specialty && <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>{cert.specialty}</p>}
                </div>

                {/* Event info */}
                <div style={{ marginBottom: 24 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.07em', margin: '0 0 12px' }}>Event Details</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(124,58,237,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Award style={{ width: 14, height: 14, color: '#7c3aed' }} />
                      </div>
                      <div>
                        <p style={{ fontSize: 10, color: '#94a3b8', margin: 0, textTransform: 'uppercase', fontWeight: 700 }}>Event</p>
                        <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>{cert.eventName}</p>
                      </div>
                    </div>
                    {cert.eventDate && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(124,58,237,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Calendar style={{ width: 14, height: 14, color: '#7c3aed' }} />
                        </div>
                        <div>
                          <p style={{ fontSize: 10, color: '#94a3b8', margin: 0, textTransform: 'uppercase', fontWeight: 700 }}>Date</p>
                          <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>{cert.eventDate}</p>
                        </div>
                      </div>
                    )}
                    {cert.eventLocation && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(124,58,237,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <MapPin style={{ width: 14, height: 14, color: '#7c3aed' }} />
                        </div>
                        <div>
                          <p style={{ fontSize: 10, color: '#94a3b8', margin: 0, textTransform: 'uppercase', fontWeight: 700 }}>Location</p>
                          <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>{cert.eventLocation}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Blockchain info */}
                <div style={{ background: cert.blockchainStatus === 'ANCHORED' ? '#f0fdf4' : '#fef9c3', border: `1px solid ${cert.blockchainStatus === 'ANCHORED' ? '#bbf7d0' : '#fde68a'}`, borderRadius: 12, padding: '14px 18px', marginBottom: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <Shield style={{ width: 16, height: 16, color: cert.blockchainStatus === 'ANCHORED' ? '#16a34a' : '#92400e' }} />
                    <p style={{ fontWeight: 700, fontSize: 13, color: cert.blockchainStatus === 'ANCHORED' ? '#14532d' : '#78350f', margin: 0 }}>
                      {cert.blockchainStatus === 'ANCHORED' ? 'Blockchain Verified' : 'Awaiting Blockchain Anchoring'}
                    </p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {cert.blockchainTxHash && (
                      <div style={{ gridColumn: '1/-1' }}>
                        <p style={{ fontSize: 10, color: '#15803d', fontWeight: 700, textTransform: 'uppercase', margin: '0 0 2px' }}>Transaction Hash</p>
                        <p style={{ fontSize: 11, color: '#14532d', fontFamily: 'monospace', margin: 0, wordBreak: 'break-all' }}>{cert.blockchainTxHash}</p>
                      </div>
                    )}
                    <div>
                      <p style={{ fontSize: 10, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', margin: '0 0 2px' }}>Network</p>
                      <p style={{ fontSize: 12, color: '#0f172a', margin: 0, textTransform: 'capitalize' }}>{cert.blockchainNetwork}</p>
                    </div>
                    {cert.blockchainAnchoredAt && (
                      <div>
                        <p style={{ fontSize: 10, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', margin: '0 0 2px' }}>Anchored At</p>
                        <p style={{ fontSize: 12, color: '#0f172a', margin: 0 }}>
                          {new Date(cert.blockchainAnchoredAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    )}
                  </div>
                  {polygonExplorer && (
                    <a href={polygonExplorer} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, color: '#16a34a', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}>
                      <ExternalLink style={{ width: 12, height: 12 }} /> View on PolygonScan
                    </a>
                  )}
                  {isSimulated && cert?.blockchainTxHash && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 8, padding: '4px 10px' }}>
                      <span style={{ fontSize: 11, color: '#92400e', fontWeight: 600 }}>⚠ Ancrage blockchain simulé — intégration Polygon en cours</span>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div style={{ paddingTop: 16, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>
                    Issued {new Date(cert.issuedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p style={{ fontSize: 11, fontFamily: 'monospace', color: '#94a3b8', margin: 0 }}>{cert.certificateId}</p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
            <div style={{ background: '#fef2f2', padding: '28px 32px', textAlign: 'center' }}>
              <XCircle style={{ width: 48, height: 48, color: '#dc2626', margin: '0 auto 12px' }} />
              <h2 style={{ color: '#991b1b', fontWeight: 800, fontSize: 20, margin: '0 0 6px' }}>Certificate Invalid</h2>
              <p style={{ color: '#b91c1c', margin: 0, fontSize: 14 }}>{result.reason}</p>
            </div>
          </div>
        )}

        <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12, marginTop: 24 }}>
          Powered by <Link to="/" style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>HeadsApp</Link> · Blockchain Certificate Verification
        </p>
      </div>
    </div>
  );
}
