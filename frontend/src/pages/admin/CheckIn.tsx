import { useState, useEffect, useRef, useCallback } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, XCircle, Camera, CameraOff, Loader2, Users, QrCode, Clock, ScanLine } from 'lucide-react';
import { checkIn, getAttendanceByEvent, getAttendanceStats, AttendanceRecord, AttendanceStats } from '@/lib/api/attendance';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';
import jsQR from 'jsqr';
const api = axiosInstance;

interface Event { id: string; nom: string; dateDebut: string; }

export default function AdminCheckIn() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [scanning, setScanning]   = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [lastResult, setLastResult]   = useState<{ success: boolean; participant?: any; message: string } | null>(null);
  const [records, setRecords]     = useState<AttendanceRecord[]>([]);
  const [stats, setStats]         = useState<AttendanceStats | null>(null);
  const [processing, setProcessing] = useState(false);

  const videoRef   = useRef<HTMLVideoElement>(null);
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const streamRef  = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastScannedRef = useRef<string>('');

  useEffect(() => {
    api.get('/events').then((r: any) => {
      const d = r.data;
      const raw = Array.isArray(d?.data?.events) ? d.data.events
                : Array.isArray(d?.events) ? d.events
                : Array.isArray(d) ? d : [];
      setEvents(raw.filter((e: any) => e.status !== 'DRAFT'));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;
    refreshData();
  }, [selectedEventId]);

  const refreshData = useCallback(async () => {
    if (!selectedEventId) return;
    try {
      const [recs, st] = await Promise.all([
        getAttendanceByEvent(selectedEventId),
        getAttendanceStats(selectedEventId),
      ]);
      setRecords(recs);
      setStats(st);
    } catch {}
  }, [selectedEventId]);

  const handleTokenSubmit = async (token: string) => {
    if (!token.trim() || processing) return;
    if (!selectedEventId) { toast.error('Please select an event first'); return; }
    if (token === lastScannedRef.current) return;
    lastScannedRef.current = token;

    setProcessing(true);
    try {
      const result = await checkIn(token.trim());
      setLastResult({ success: true, participant: result.participant, message: result.message });
      toast.success(`✅ ${result.participant?.name || 'Participant'} checked in!`);
      setManualToken('');
      refreshData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Check-in failed';
      const isDuplicate = err?.response?.status === 409;
      setLastResult({ success: false, message: msg });
      if (isDuplicate) toast.warning(msg);
      else toast.error(msg);
    } finally {
      setProcessing(false);
      setTimeout(() => { lastScannedRef.current = ''; }, 3000);
    }
  };

  const startScanning = async () => {
    if (!selectedEventId) { toast.error('Select an event first'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);

      intervalRef.current = setInterval(() => {
        const video  = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < video.HAVE_ENOUGH_DATA) return;

        canvas.width  = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
        if (code?.data) handleTokenSubmit(code.data);
      }, 300);
    } catch {
      toast.error('Could not access camera. Use manual input below.');
    }
  };

  const stopScanning = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => stopScanning(), []);

  return (
    <AppLayout title="QR Check-In" subtitle="Scan badges to register attendance" layoutVariant="default">
      <style>{`
        @keyframes scanLine { 0%{top:10%}100%{top:90%} }
        .scan-pulse { animation: scanLine 2s ease-in-out infinite alternate; }
        .checkin-card { transition: all .2s; }
        .checkin-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(99,102,241,.1) !important; }
      `}</style>

      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg,#1e1b4b 0%,#312e81 50%,#4f46e5 100%)', borderRadius: 20, padding: '28px 32px', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(99,102,241,.28)' }}>
          <div style={{ position: 'absolute', top: '-30%', right: '-5%', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle,rgba(165,180,252,.18) 0%,transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p style={{ color: '#a5b4fc', fontSize: 10, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>Admin</p>
              <h2 style={{ color: 'white', fontSize: 26, fontWeight: 900, margin: '0 0 4px' }}>QR Attendance Check-In</h2>
              <p style={{ color: 'rgba(226,232,240,.72)', fontSize: 13, margin: 0 }}>Scan participant badges to validate attendance and add to official list</p>
            </div>
            {stats && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
                {[
                  { val: stats.total,      label: 'Checked In',  color: '#6ee7b7' },
                  { val: stats.today,      label: 'Today',       color: '#a5b4fc' },
                  { val: stats.totalBadges, label: 'Total Badges', color: '#fde68a' },
                  { val: stats.remaining,  label: 'Remaining',   color: '#fca5a5' },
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

        {/* Event selector */}
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>SELECT EVENT</label>
            <Select value={selectedEventId} onValueChange={v => { setSelectedEventId(v); setLastResult(null); }}>
              <SelectTrigger style={{ border: '1.5px solid #e2e8f0', borderRadius: 10 }}>
                <SelectValue placeholder="Choose an event to check in participants..." />
              </SelectTrigger>
              <SelectContent>
                {events.map(e => (
                  <SelectItem key={e.id} value={e.id}>{e.nom}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedEventId && (
            <Button onClick={refreshData} variant="outline" style={{ borderRadius: 10, marginTop: 22 }}>Refresh</Button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>

          {/* Left: Scanner + Manual */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Camera scanner */}
            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 10px rgba(99,102,241,.05)' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Camera style={{ width: 16, height: 16, color: '#6366f1' }} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Camera Scanner</h3>
                    <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>jsQR — works in all browsers</p>
                  </div>
                </div>
                <Button
                  onClick={scanning ? stopScanning : startScanning}
                  disabled={!selectedEventId}
                  style={{ background: scanning ? '#ef4444' : 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: 'white', border: 'none', borderRadius: 10, padding: '8px 18px', fontSize: 13 }}
                >
                  {scanning ? <><CameraOff style={{ width: 14, height: 14, marginRight: 6 }} />Stop</> : <><Camera style={{ width: 14, height: 14, marginRight: 6 }} />Start Camera</>}
                </Button>
              </div>

              <canvas ref={canvasRef} style={{ display: 'none' }} />
              <div style={{ position: 'relative', background: '#0f172a', aspectRatio: '4/3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <video ref={videoRef} style={{ width: '100%', height: '100%', objectFit: 'cover', display: scanning ? 'block' : 'none' }} muted playsInline />
                {!scanning && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 64, height: 64, borderRadius: 16, background: 'rgba(99,102,241,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <QrCode style={{ width: 32, height: 32, color: '#a5b4fc' }} />
                    </div>
                    <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>
                      {selectedEventId ? 'Click "Start Camera" to begin scanning' : 'Select an event to start'}
                    </p>
                  </div>
                )}
                {scanning && (
                  <>
                    <div style={{ position: 'absolute', inset: 0, border: '2px solid transparent', pointerEvents: 'none' }}>
                      <div style={{ position: 'absolute', top: '20%', left: '20%', right: '20%', bottom: '20%', border: '2px solid rgba(99,102,241,.8)', borderRadius: 12 }} />
                      <div className="scan-pulse" style={{ position: 'absolute', left: '20%', right: '20%', height: 2, background: 'rgba(99,102,241,.9)', boxShadow: '0 0 8px rgba(99,102,241,1)' }} />
                    </div>
                    <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', background: 'rgba(15,23,42,.8)', borderRadius: 20, padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981', animation: 'pulse 1.5s infinite' }} />
                      <span style={{ color: 'white', fontSize: 12, fontWeight: 600 }}>Scanning for QR codes…</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Manual input */}
            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ScanLine style={{ width: 16, height: 16, color: '#6366f1' }} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Manual Token Entry</h3>
                  <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>Paste QR token or use a barcode scanner</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <Input
                  value={manualToken}
                  onChange={e => setManualToken(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleTokenSubmit(manualToken); }}
                  placeholder="Paste QR token here or scan with barcode reader…"
                  style={{ flex: 1, borderRadius: 10, borderColor: '#e2e8f0' }}
                  disabled={!selectedEventId}
                />
                <Button
                  onClick={() => handleTokenSubmit(manualToken)}
                  disabled={!manualToken.trim() || processing || !selectedEventId}
                  style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: 'white', border: 'none', borderRadius: 10, padding: '0 20px' }}
                >
                  {processing ? <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} /> : 'Check In'}
                </Button>
              </div>
            </div>

            {/* Last result */}
            {lastResult && (
              <div style={{ background: lastResult.success ? '#f0fdf4' : '#fef2f2', border: `1px solid ${lastResult.success ? '#bbf7d0' : '#fecaca'}`, borderRadius: 16, padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: lastResult.participant ? 12 : 0 }}>
                  {lastResult.success
                    ? <CheckCircle style={{ width: 22, height: 22, color: '#16a34a', flexShrink: 0 }} />
                    : <XCircle style={{ width: 22, height: 22, color: '#dc2626', flexShrink: 0 }} />
                  }
                  <span style={{ fontSize: 15, fontWeight: 700, color: lastResult.success ? '#14532d' : '#991b1b' }}>
                    {lastResult.message}
                  </span>
                </div>
                {lastResult.participant && (
                  <div style={{ marginLeft: 32, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {[
                      { label: 'Name', value: lastResult.participant.name },
                      { label: 'Email', value: lastResult.participant.email },
                      { label: 'Specialty', value: lastResult.participant.specialty },
                      { label: 'Laboratory', value: lastResult.participant.laboratoryName },
                    ].filter(d => d.value).map((d, i) => (
                      <div key={i}>
                        <p style={{ fontSize: 10, fontWeight: 700, color: '#86efac', textTransform: 'uppercase', margin: '0 0 2px' }}>{d.label}</p>
                        <p style={{ fontSize: 13, fontWeight: 600, color: '#14532d', margin: 0 }}>{d.value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Recent check-ins */}
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 10px rgba(99,102,241,.05)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users style={{ width: 16, height: 16, color: '#6366f1' }} />
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Recent Check-ins</h3>
              </div>
              <span style={{ background: 'rgba(99,102,241,.1)', color: '#6366f1', borderRadius: 100, padding: '2px 10px', fontSize: 11, fontWeight: 700 }}>
                {records.length}
              </span>
            </div>
            <div style={{ maxHeight: 520, overflowY: 'auto' }}>
              {records.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center' }}>
                  <Clock style={{ width: 32, height: 32, color: '#cbd5e1', margin: '0 auto 10px' }} />
                  <p style={{ color: '#94a3b8', fontSize: 13, margin: 0 }}>No check-ins yet</p>
                </div>
              ) : records.map((rec) => (
                <div key={rec.id} className="checkin-card" style={{ padding: '14px 20px', borderBottom: '1px solid #f8fafc', borderLeft: '3px solid #6366f1' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>{rec.participantName}</p>
                      <p style={{ fontSize: 11, color: '#64748b', margin: 0 }}>{rec.specialty || rec.participantEmail}</p>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', margin: '0 0 4px auto' }} />
                      <p style={{ fontSize: 10, color: '#94a3b8', margin: 0 }}>
                        {new Date(rec.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
