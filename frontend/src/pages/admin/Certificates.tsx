import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Award, Loader2, Download, Mail, Link2, CheckCircle, Clock, AlertCircle, Zap, Send, Shield } from 'lucide-react';
import {
  getCertificatesByEvent, getCertificateTemplates, generateCertificates,
  sendAllCertificateEmails, anchorToBlockchain, sendSingleCertificateEmail,
  downloadCertificate, Certificate, CertificateTemplate,
} from '@/lib/api/certificates';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';
import { useSearchParams } from 'react-router-dom';

const api = axiosInstance;

interface Event { id: string; nom: string; }

const BLOCKCHAIN_STATUS_CONFIG = {
  ANCHORED: { label: 'Anchored', color: '#15803d', bg: '#dcfce7', icon: <CheckCircle style={{ width: 10, height: 10 }} /> },
  PENDING:  { label: 'Pending',  color: '#92400e', bg: '#fef3c7', icon: <Clock style={{ width: 10, height: 10 }} /> },
  FAILED:   { label: 'Failed',   color: '#be123c', bg: '#fee2e2', icon: <AlertCircle style={{ width: 10, height: 10 }} /> },
};

export default function AdminCertificates() {
  const [searchParams] = useSearchParams();
  const [events, setEvents]       = useState<Event[]>([]);
  const [eventId, setEventId]     = useState(searchParams.get('event') || '');
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('classic');
  const [certs, setCerts]         = useState<Certificate[]>([]);
  const [loading, setLoading]     = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sendingAll, setSendingAll] = useState(false);
  const [anchoring, setAnchoring] = useState(false);
  const [generationResult, setGenerationResult] = useState<{ created: number } | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/events').then((r: any) => {
        const d = r.data;
        return Array.isArray(d?.data?.events) ? d.data.events
             : Array.isArray(d?.events) ? d.events
             : Array.isArray(d) ? d : [];
      }),
      getCertificateTemplates(),
    ]).then(([evts, tmps]) => {
      setEvents(evts);
      setTemplates(tmps);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    getCertificatesByEvent(eventId)
      .then(setCerts)
      .catch(() => toast.error('Failed to load certificates'))
      .finally(() => setLoading(false));
  }, [eventId]);

  const handleGenerate = async () => {
    if (!eventId) { toast.error('Select an event'); return; }
    setGenerating(true);
    try {
      const result = await generateCertificates(eventId, selectedTemplate);
      setGenerationResult(result);
      toast.success(`${result.created} certificate(s) generated`);
      const updated = await getCertificatesByEvent(eventId);
      setCerts(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Generation failed');
    } finally { setGenerating(false); }
  };

  const handleSendAll = async () => {
    if (!eventId) return;
    setSendingAll(true);
    try {
      const result = await sendAllCertificateEmails(eventId);
      toast.success(`${result.sent} certificate emails sent`);
      const updated = await getCertificatesByEvent(eventId);
      setCerts(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Email sending failed');
    } finally { setSendingAll(false); }
  };

  const handleAnchor = async () => {
    if (!eventId) return;
    setAnchoring(true);
    try {
      const result = await anchorToBlockchain(eventId);
      toast.success(`${result.anchored} certificates anchored to blockchain`);
      const updated = await getCertificatesByEvent(eventId);
      setCerts(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Blockchain anchoring failed');
    } finally { setAnchoring(false); }
  };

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

  const handleSendSingle = async (certId: string) => {
    try {
      await sendSingleCertificateEmail(certId);
      toast.success('Certificate emailed');
      const updated = await getCertificatesByEvent(eventId);
      setCerts(updated);
    } catch { toast.error('Email failed'); }
  };

  const pendingAnchoring = certs.filter(c => c.blockchainStatus === 'PENDING').length;
  const anchored         = certs.filter(c => c.blockchainStatus === 'ANCHORED').length;
  const unEmailed        = certs.filter(c => !c.emailedAt).length;

  return (
    <AppLayout title="Certificates" subtitle="Generate, verify and deliver blockchain-certified attendance certificates" layoutVariant="default">
      <style>{`
        .cert-row:hover { background: #fafafe !important; }
        .tmpl-card { cursor: pointer; transition: all .18s; }
        .tmpl-card:hover { transform: translateY(-2px); }
      `}</style>

      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg,#1e1b4b 0%,#312e81 50%,#4f46e5 100%)', borderRadius: 20, padding: '28px 32px', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(99,102,241,.28)' }}>
          <div style={{ position: 'absolute', top: '-30%', right: '-5%', width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle,rgba(165,180,252,.18) 0%,transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p style={{ color: '#a5b4fc', fontSize: 10, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>Admin → Certificates</p>
              <h2 style={{ color: 'white', fontSize: 26, fontWeight: 900, margin: '0 0 4px' }}>Certificate Management</h2>
              <p style={{ color: 'rgba(226,232,240,.72)', fontSize: 13, margin: 0 }}>Generate, anchor to Polygon blockchain, and deliver signed certificates</p>
            </div>
            {certs.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
                {[
                  { val: certs.length,      label: 'Total',    color: '#a5b4fc' },
                  { val: anchored,           label: 'Anchored', color: '#6ee7b7' },
                  { val: pendingAnchoring,   label: 'Pending',  color: '#fde68a' },
                  { val: unEmailed,          label: 'Unsent',   color: '#fca5a5' },
                ].map((s, i) => (
                  <div key={i} style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 12, padding: '10px 14px', textAlign: 'center' }}>
                    <p style={{ color: s.color, fontWeight: 800, fontSize: 22, margin: 0, lineHeight: 1 }}>{s.val}</p>
                    <p style={{ color: 'rgba(226,232,240,.65)', fontSize: 10, fontWeight: 600, margin: '4px 0 0', textTransform: 'uppercase' }}>{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Event selector + actions */}
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.07em', display: 'block', marginBottom: 6 }}>Event</label>
            <Select value={eventId} onValueChange={setEventId}>
              <SelectTrigger style={{ borderRadius: 10 }}><SelectValue placeholder="Select event…" /></SelectTrigger>
              <SelectContent>{events.map(e => <SelectItem key={e.id} value={e.id}>{e.nom}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {eventId && (
            <>
              <Button onClick={handleGenerate} disabled={generating} style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: 'white', border: 'none', borderRadius: 10, marginTop: 20 }}>
                {generating ? <Loader2 style={{ width: 14, height: 14, marginRight: 6, animation: 'spin 1s linear infinite' }} /> : <Zap style={{ width: 14, height: 14, marginRight: 6 }} />}
                Generate Certificates
              </Button>
              <Button onClick={handleAnchor} disabled={anchoring || pendingAnchoring === 0} variant="outline" style={{ borderRadius: 10, marginTop: 20, borderColor: '#d4af37', color: '#92702c' }}>
                {anchoring ? <Loader2 style={{ width: 14, height: 14, marginRight: 6, animation: 'spin 1s linear infinite' }} /> : <Shield style={{ width: 14, height: 14, marginRight: 6 }} />}
                Anchor to Blockchain {pendingAnchoring > 0 ? `(${pendingAnchoring})` : ''}
              </Button>
              <Button onClick={handleSendAll} disabled={sendingAll || unEmailed === 0} variant="outline" style={{ borderRadius: 10, marginTop: 20 }}>
                {sendingAll ? <Loader2 style={{ width: 14, height: 14, marginRight: 6, animation: 'spin 1s linear infinite' }} /> : <Send style={{ width: 14, height: 14, marginRight: 6 }} />}
                Email All {unEmailed > 0 ? `(${unEmailed})` : ''}
              </Button>
            </>
          )}
        </div>

        {/* Template Selection */}
        {eventId && templates.length > 0 && (
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 16px' }}>Certificate Template</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
              {templates.map(tmpl => (
                <div
                  key={tmpl.id}
                  className="tmpl-card"
                  onClick={() => setSelectedTemplate(tmpl.id)}
                  style={{ border: `2px solid ${selectedTemplate === tmpl.id ? '#4f46e5' : '#e2e8f0'}`, borderRadius: 14, overflow: 'hidden', background: selectedTemplate === tmpl.id ? 'rgba(99,102,241,.04)' : 'white', boxShadow: selectedTemplate === tmpl.id ? '0 4px 16px rgba(99,102,241,.16)' : '0 1px 4px rgba(0,0,0,.04)' }}
                >
                  {/* Template preview band */}
                  <div style={{ height: 80, background: tmpl.preview, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 24, background: 'rgba(255,255,255,.15)', borderRadius: 4 }} />
                    <div style={{ position: 'absolute', bottom: 8, left: 8, width: 60, height: 6, background: 'rgba(255,255,255,.3)', borderRadius: 3 }} />
                    <Award style={{ width: 32, height: 32, color: 'rgba(255,255,255,.8)' }} />
                    {selectedTemplate === tmpl.id && (
                      <div style={{ position: 'absolute', top: 8, left: 8, width: 20, height: 20, borderRadius: '50%', background: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CheckCircle style={{ width: 12, height: 12, color: 'white' }} />
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '12px 14px' }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>{tmpl.name}</p>
                    <p style={{ fontSize: 11, color: '#64748b', margin: 0 }}>{tmpl.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Generation result */}
        {generationResult && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle style={{ width: 20, height: 20, color: '#16a34a' }} />
            <div>
              <p style={{ fontWeight: 700, color: '#14532d', margin: 0, fontSize: 14 }}>{generationResult.created} certificate(s) generated successfully</p>
              <p style={{ color: '#15803d', margin: 0, fontSize: 12 }}>Ready to anchor to blockchain and send via email</p>
            </div>
          </div>
        )}

        {/* Certificates table */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60 }}>
            <Loader2 style={{ width: 32, height: 32, color: '#6366f1', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : !eventId ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 60, background: 'white', borderRadius: 16, border: '1px solid #e2e8f0' }}>
            <Award style={{ width: 48, height: 48, color: '#cbd5e1', marginBottom: 14 }} />
            <p style={{ color: '#64748b', fontSize: 14 }}>Select an event to manage certificates</p>
          </div>
        ) : certs.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 60, background: 'white', borderRadius: 16, border: '1px solid #e2e8f0' }}>
            <Award style={{ width: 40, height: 40, color: '#cbd5e1', marginBottom: 12 }} />
            <p style={{ color: '#0f172a', fontWeight: 600, fontSize: 15, margin: '0 0 6px' }}>No certificates generated yet</p>
            <p style={{ color: '#94a3b8', fontSize: 13 }}>Select a template and click "Generate Certificates"</p>
          </div>
        ) : (
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#fafafa' }}>
                    {['Certificate ID', 'Recipient', 'Specialty', 'Template', 'Blockchain', 'Email', 'Issued', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.07em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {certs.map(cert => {
                    const bc = BLOCKCHAIN_STATUS_CONFIG[cert.blockchainStatus as keyof typeof BLOCKCHAIN_STATUS_CONFIG] ?? BLOCKCHAIN_STATUS_CONFIG.PENDING;
                    return (
                      <tr key={cert.id} className="cert-row" style={{ borderBottom: '1px solid #f8fafc' }}>
                        <td style={{ padding: '13px 16px' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 700, color: '#4f46e5', background: '#ede9fe', borderRadius: 6, padding: '3px 8px' }}>{cert.certificateId}</span>
                        </td>
                        <td style={{ padding: '13px 16px' }}>
                          <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: 0 }}>{cert.recipientName}</p>
                          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{cert.recipientEmail}</p>
                        </td>
                        <td style={{ padding: '13px 16px', fontSize: 12, color: '#475569' }}>{cert.specialty || '—'}</td>
                        <td style={{ padding: '13px 16px' }}>
                          <span style={{ background: '#f1f5f9', color: '#475569', borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600, textTransform: 'capitalize' }}>{cert.templateId}</span>
                        </td>
                        <td style={{ padding: '13px 16px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: bc.bg, color: bc.color, borderRadius: 100, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
                            {bc.icon} {bc.label}
                          </span>
                          {cert.blockchainTxHash && (
                            <p style={{ margin: '3px 0 0', fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>{cert.blockchainTxHash.slice(0, 14)}…</p>
                          )}
                        </td>
                        <td style={{ padding: '13px 16px' }}>
                          {cert.emailedAt
                            ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#15803d', fontSize: 11, fontWeight: 600 }}><CheckCircle style={{ width: 11, height: 11 }} />Sent</span>
                            : <span style={{ color: '#94a3b8', fontSize: 11 }}>—</span>}
                        </td>
                        <td style={{ padding: '13px 16px', fontSize: 11, color: '#64748b' }}>
                          {new Date(cert.issuedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '13px 16px' }}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => handleDownload(cert.id, cert.certificateId)}
                              disabled={downloading === cert.id}
                              style={{ padding: 6, borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', cursor: downloading === cert.id ? 'not-allowed' : 'pointer', color: '#6366f1', display: 'flex', alignItems: 'center', opacity: downloading === cert.id ? 0.6 : 1 }}>
                              {downloading === cert.id
                                ? <Loader2 style={{ width: 13, height: 13, animation: 'spin 1s linear infinite' }} />
                                : <Download style={{ width: 13, height: 13 }} />}
                            </button>
                            <button onClick={() => handleSendSingle(cert.id)} style={{ padding: 6, borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer', color: '#0891b2', display: 'flex', alignItems: 'center' }}>
                              <Mail style={{ width: 13, height: 13 }} />
                            </button>
                            <a href={`/verify/certificate/${cert.verificationToken}`} target="_blank" rel="noreferrer"
                              style={{ padding: 6, borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer', color: '#10b981', display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
                              <Link2 style={{ width: 13, height: 13 }} />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
