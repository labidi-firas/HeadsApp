import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { getAllEvents, Event } from '@/lib/api/events';
import { Calendar, MapPin, Users, Search, ArrowRight, LogIn, Loader2, BadgeDollarSign, Moon, UtensilsCrossed, Sparkles, Star, Globe2, ShieldCheck, FlaskConical, Stethoscope, HeartPulse } from 'lucide-react';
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

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    try {
      setIsLoading(true); setError(null);
      const response = await getAllEvents({ status: 'PUBLISHED', limit: 100 });
      setEvents(response.events || []);
    } catch (err: any) {
      setError('Failed to load events. Please try again later.');
      setEvents([]);
    } finally { setIsLoading(false); }
  };

  const filteredEvents = events.filter(event =>
    event.nom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (typeof event.location === 'string' && event.location?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  useEffect(() => { setCurrentPage(1); }, [searchQuery]);

  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentEvents = filteredEvents.slice(startIndex, startIndex + itemsPerPage);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const formatLocation = (loc: any): string => {
    if (typeof loc === 'string') return loc;
    if (loc && typeof loc === 'object') return loc.address || loc.city || loc.name || 'Location TBD';
    return 'Location TBD';
  };
  const handleRegister = (id: string) => navigate(`/event/register/${id}`);

  const publishedCount = events.filter(e => e.status === 'PUBLISHED').length;
  const totalParticipants = events.reduce((s, e) => s + (e.participantCount || 0), 0);

  // 6 card accent color schemes — cycling per index
  const CARD_ACCENTS = [
    { top: 'linear-gradient(90deg,#0891b2,#0e7490)', btn: 'linear-gradient(135deg,#0891b2,#0e7490)', shadow: 'rgba(8,145,178,0.2)' },
    { top: 'linear-gradient(90deg,#0891b2,#047857)', btn: 'linear-gradient(135deg,#0891b2,#047857)', shadow: 'rgba(8,145,178,0.2)' },
    { top: 'linear-gradient(90deg,#0e7490,#065f46)', btn: 'linear-gradient(135deg,#0e7490,#065f46)', shadow: 'rgba(14,116,144,0.2)' },
    { top: 'linear-gradient(90deg,#047857,#0891b2)', btn: 'linear-gradient(135deg,#047857,#0891b2)', shadow: 'rgba(4,120,87,0.2)' },
    { top: 'linear-gradient(90deg,#0284c7,#0891b2)', btn: 'linear-gradient(135deg,#0284c7,#0891b2)', shadow: 'rgba(2,132,199,0.2)' },
    { top: 'linear-gradient(90deg,#065f46,#0891b2)', btn: 'linear-gradient(135deg,#065f46,#0891b2)', shadow: 'rgba(6,95,70,0.2)' },
  ];

  const eventsContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, position: 'relative', margin: '-24px', padding: '28px 24px 40px', background: 'linear-gradient(170deg, #f0fdf4 0%, #ecfeff 50%, #f0fdf4 100%)', minHeight: 'calc(100vh - 80px)', overflow: 'hidden' }}>
      <style>{`
        @keyframes floatBg { 0%,100%{transform:translateY(0) scale(1);}50%{transform:translateY(-28px) scale(1.06);} }
        @keyframes floatBg2 { 0%,100%{transform:translate(0,0);}33%{transform:translate(16px,-20px);}66%{transform:translate(-10px,12px);} }
        @keyframes pingDot { 0%{transform:scale(1);opacity:.6;}75%,100%{transform:scale(2.4);opacity:0;} }
        @keyframes fadeUpCard { from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);} }
        @keyframes spin { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
        @keyframes spinSlow { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
        @keyframes spinSlowR { from{transform:rotate(0deg);}to{transform:rotate(-360deg);} }
        .ev-bg-orb { position:fixed;border-radius:50%;pointer-events:none;z-index:0; }
        .ev-hero-orb1 { position:absolute;top:-15%;left:-8%;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,rgba(8,145,178,.12) 0%,transparent 70%);animation:floatBg 10s ease-in-out infinite;pointer-events:none;z-index:1; }
        .ev-hero-orb2 { position:absolute;bottom:-20%;right:-5%;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,rgba(4,120,87,.1) 0%,transparent 70%);animation:floatBg 13s ease-in-out infinite reverse;pointer-events:none;z-index:1; }
        .ev-hero-orb3 { position:absolute;top:30%;right:15%;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(8,145,178,.08) 0%,transparent 70%);animation:floatBg 8s ease-in-out infinite 2s;pointer-events:none;z-index:1; }
        .ev-search { width:100%;height:50px;border-radius:14px;border:2px solid rgba(8,145,178,.2);background:white;padding:0 16px 0 48px;font-size:14px;color:#1e293b;outline:none;transition:border-color .2s,box-shadow .2s; }
        .ev-search:focus { border-color:#0891b2;box-shadow:0 0 0 3px rgba(8,145,178,.12);background:white; }
        .ev-search::placeholder { color:#94a3b8; }
        .ev-card { border-radius:20px;background:white;border:1px solid rgba(8,145,178,.14);box-shadow:0 2px 16px rgba(8,145,178,.1);overflow:hidden;transition:transform .22s ease,box-shadow .22s ease;animation:fadeUpCard .4s ease forwards;position:relative;z-index:1; }
        .ev-card:hover { transform:translateY(-6px);box-shadow:0 12px 36px rgba(8,145,178,.22);border-color:rgba(8,145,178,.28); }
        .ev-card-media { position:relative;height:200px;overflow:hidden; }
        .ev-card-media img { width:100%;height:100%;object-fit:cover;transition:transform .35s ease; }
        .ev-card:hover .ev-card-media img { transform:scale(1.06); }
        .ev-card-media-placeholder { width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#ccfbf1,#cffafe,#e0f2fe); }
        .ev-page-btn { width:36px;height:36px;border-radius:10px;border:1.5px solid rgba(8,145,178,.2);background:white;cursor:pointer;font-size:13px;font-weight:600;color:#475569;display:flex;align-items:center;justify-content:center;transition:all .15s; }
        .ev-page-btn:hover:not(:disabled) { border-color:#0891b2;color:#0891b2;background:rgba(8,145,178,.05); }
        .ev-page-btn:disabled { opacity:.4;cursor:not-allowed; }
        .ev-page-btn.active { background:linear-gradient(135deg,#0891b2,#047857);border-color:transparent;color:white;box-shadow:0 4px 12px rgba(8,145,178,.3); }
        .meta-icon-box { width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
        .register-btn { width:100%;height:44px;border-radius:12px;color:white;border:none;font-weight:700;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:opacity .18s,transform .18s; }
        .register-btn:hover { opacity:.9;transform:translateY(-1px); }
      `}</style>

      {/* Full-page background animated orbs */}
      <div className="ev-bg-orb" style={{ top:'-5%',left:'-8%',width:500,height:500,background:'radial-gradient(circle,rgba(37,99,235,.08) 0%,transparent 70%)',animation:'floatBg 12s ease-in-out infinite' }} />
      <div className="ev-bg-orb" style={{ top:'30%',right:'-6%',width:420,height:420,background:'radial-gradient(circle,rgba(6,182,212,.07) 0%,transparent 70%)',animation:'floatBg2 14s ease-in-out infinite' }} />
      <div className="ev-bg-orb" style={{ bottom:'5%',left:'20%',width:380,height:380,background:'radial-gradient(circle,rgba(124,58,237,.06) 0%,transparent 70%)',animation:'floatBg 10s ease-in-out infinite 3s' }} />
      <div className="ev-bg-orb" style={{ top:'60%',right:'25%',width:280,height:280,background:'radial-gradient(circle,rgba(16,185,129,.07) 0%,transparent 70%)',animation:'floatBg2 9s ease-in-out infinite 1s' }} />
      {/* Spinning ring decorations */}
      <div style={{ position:'fixed',top:'8%',right:'3%',width:220,height:220,borderRadius:'50%',border:'1px solid rgba(37,99,235,.08)',animation:'spinSlow 30s linear infinite',pointerEvents:'none',zIndex:0 }} />
      <div style={{ position:'fixed',bottom:'10%',left:'2%',width:300,height:300,borderRadius:'50%',border:'1px solid rgba(6,182,212,.07)',animation:'spinSlowR 35s linear infinite',pointerEvents:'none',zIndex:0 }} />
      <div style={{ position:'fixed',top:'45%',left:'8%',width:160,height:160,borderRadius:'50%',border:'1px solid rgba(124,58,237,.08)',animation:'spinSlow 20s linear infinite 5s',pointerEvents:'none',zIndex:0 }} />
      {/* Floating ping dots across full page */}
      {[{t:'8%',l:'5%',c:'rgba(37,99,235,.5)',dur:'3.2s',del:'0s'},{t:'25%',r:'4%',c:'rgba(6,182,212,.5)',dur:'2.8s',del:'1.1s'},{t:'50%',l:'2%',c:'rgba(16,185,129,.5)',dur:'4s',del:'.6s'},{t:'70%',r:'8%',c:'rgba(124,58,237,.5)',dur:'3.5s',del:'1.8s'},{t:'85%',l:'12%',c:'rgba(6,182,212,.4)',dur:'2.6s',del:'2.2s'},{t:'40%',r:'2%',c:'rgba(37,99,235,.4)',dur:'3.8s',del:'.3s'}].map((p,i)=>(
        <div key={i} style={{ position:'fixed',top:p.t,left:(p as any).l,right:(p as any).r,width:8,height:8,borderRadius:'50%',background:p.c,animation:`pingDot ${p.dur} cubic-bezier(0,0,0.2,1) infinite ${p.del}`,pointerEvents:'none',zIndex:0 }} />
      ))}

      {/* ── HERO BANNER ── */}
      <section style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, background: 'linear-gradient(135deg, #1f4858 0%, #2f6172 55%, #3f7689 100%)', border: '1px solid rgba(255,255,255,0.24)', boxShadow: '0 8px 40px rgba(31,72,88,0.35)', padding: '36px 40px', zIndex: 1 }}>
        <div className="ev-hero-orb1" />
        <div className="ev-hero-orb2" />
        <div className="ev-hero-orb3" />

        {/* Floating dots */}
        {[{t:'15%',l:'18%',c:'rgba(37,99,235,.6)',dur:'3s',del:'0s'},{t:'55%',l:'8%',c:'rgba(6,182,212,.6)',dur:'2.8s',del:'1s'},{t:'25%',r:'12%',c:'rgba(16,185,129,.6)',dur:'3.5s',del:'.5s'},{t:'70%',r:'18%',c:'rgba(124,58,237,.5)',dur:'4s',del:'1.5s'}].map((p,i)=>(
          <div key={i} style={{ position:'absolute',top:p.t,left:(p as any).l,right:(p as any).r,width:7,height:7,borderRadius:'50%',background:p.c,animation:`pingDot ${p.dur} cubic-bezier(0,0,0.2,1) infinite ${p.del}`,pointerEvents:'none' }} />
        ))}

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Top row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24 }}>
            <div style={{ maxWidth: 580 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.35)', borderRadius: 100, padding: '6px 14px', marginBottom: 16 }}>
                <Sparkles style={{ width: 14, height: 14, color: '#c7f9e5' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(241,245,249,0.95)', letterSpacing: '.1em', textTransform: 'uppercase' }}>Premium Medical Events</span>
              </div>
              <h1 style={{ fontSize: 36, fontWeight: 900, color: 'white', letterSpacing: '-0.5px', lineHeight: 1.15, margin: '0 0 12px' }}>
                Discover & Register for<br />
                <span style={{ color: '#c7f9e5' }}>Medical Congresses</span>
              </h1>
              <p style={{ color: 'rgba(226,232,240,0.9)', fontSize: 14, lineHeight: 1.7, margin: 0, maxWidth: 480 }}>
                Explore international medical conferences, apply for laboratory sponsorships, and manage your professional development — all in one place.
              </p>
            </div>

            {/* Feature badges */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 220 }}>
              {[
                { icon: <Globe2 style={{ width:16,height:16,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', label:'International Events', sub:'Accessible worldwide' },
                { icon: <ShieldCheck style={{ width:16,height:16,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', label:'Secure Registration', sub:'Trusted & transparent' },
                { icon: <FlaskConical style={{ width:16,height:16,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', label:'Lab Sponsorships', sub:'Apply with one click' },
              ].map((f,i)=>(
                <div key={i} style={{ display:'flex',alignItems:'center',gap:12,background:'rgba(255,255,255,0.16)',border:'1px solid rgba(255,255,255,0.3)',borderRadius:14,padding:'12px 14px' }}>
                  <div style={{ width:36,height:36,borderRadius:10,background:f.bg,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>{f.icon}</div>
                  <div>
                    <p style={{ color:'white',fontWeight:700,fontSize:13,margin:0 }}>{f.label}</p>
                    <p style={{ color:'rgba(226,232,240,0.82)',fontSize:11,margin:0 }}>{f.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 12 }}>
            {[
              { icon:<Calendar style={{ width:18,height:18,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', val:events.length, label:'Total Events' },
              { icon:<HeartPulse style={{ width:18,height:18,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', val:publishedCount, label:'Open Now' },
              { icon:<Users style={{ width:18,height:18,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', val:totalParticipants.toLocaleString(), label:'Participants' },
              { icon:<Stethoscope style={{ width:18,height:18,color:'#c7f9e5' }}/>, bg:'rgba(255,255,255,0.22)', val:`${filteredEvents.length}`, label:'Matching Search' },
            ].map((s,i)=>(
              <div key={i} style={{ background:'rgba(255,255,255,0.16)',border:'1px solid rgba(255,255,255,0.3)',borderRadius:16,padding:'14px 16px' }}>
                <div style={{ width:36,height:36,borderRadius:10,background:s.bg,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:10 }}>{s.icon}</div>
                <p style={{ color:'white',fontWeight:800,fontSize:22,margin:0,lineHeight:1 }}>{s.val}</p>
                <p style={{ color:'rgba(226,232,240,0.82)',fontSize:11,fontWeight:600,margin:'4px 0 0',textTransform:'uppercase',letterSpacing:'.06em' }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Search */}
          <div style={{ position: 'relative', maxWidth: 560 }}>
            <Search style={{ position:'absolute',left:16,top:'50%',transform:'translateY(-50%)',width:18,height:18,color:'#94a3b8',pointerEvents:'none' }} />
            <input className="ev-search" placeholder="Search by event name or location…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
        </div>
      </section>

      {/* ── LOADING ── */}
      {isLoading && (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'64px 0',position:'relative',zIndex:1 }}>
          <div style={{ display:'flex',alignItems:'center',gap:12,background:'rgba(255,255,255,.8)',backdropFilter:'blur(12px)',border:'1px solid rgba(255,255,255,.9)',borderRadius:14,padding:'16px 24px',boxShadow:'0 4px 24px rgba(37,99,235,.1)' }}>
            <Loader2 style={{ width:20,height:20,color:'#2563eb',animation:'spin 1s linear infinite' }} />
            <span style={{ color:'#475569',fontSize:14,fontWeight:500 }}>Loading events…</span>
          </div>
        </div>
      )}

      {/* ── ERROR ── */}
      {error && !isLoading && (
        <div style={{ textAlign:'center',padding:'48px 0',position:'relative',zIndex:1 }}>
          <div style={{ display:'inline-block',background:'rgba(255,241,242,.9)',backdropFilter:'blur(12px)',border:'1px solid #fecdd3',borderRadius:16,padding:'28px 36px',maxWidth:480 }}>
            <p style={{ color:'#be123c',fontSize:14,margin:'0 0 16px' }}>{error}</p>
            <button onClick={fetchEvents} style={{ background:'linear-gradient(135deg,#dc2626,#ea580c)',color:'white',border:'none',borderRadius:10,padding:'9px 20px',cursor:'pointer',fontWeight:600,fontSize:13 }}>Try Again</button>
          </div>
        </div>
      )}

      {/* ── EVENTS GRID ── */}
      {!isLoading && !error && currentEvents.length > 0 && (
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:20,position:'relative',zIndex:1 }}>
          {currentEvents.map((event, idx) => {
            const acc = CARD_ACCENTS[idx % CARD_ACCENTS.length];
            const isOpen = event.status === 'PUBLISHED';
            return (
              <div key={event.id} className="ev-card" style={{ boxShadow: `0 4px 24px ${acc.shadow}` }}>
                {/* Colored top accent */}
                <div style={{ height: 4, background: acc.top }} />

                {/* Media */}
                <div className="ev-card-media">
                  {event.image ? (
                    <img src={event.image} alt={event.nom} />
                  ) : (
                    <div className="ev-card-media-placeholder">
                      <div style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:12 }}>
                        <div style={{ width:60,height:60,borderRadius:18,background:'rgba(8,145,178,0.15)',display:'flex',alignItems:'center',justifyContent:'center' }}>
                          <Calendar style={{ width:28,height:28,color:'#0891b2' }} />
                        </div>
                        <span style={{ color:'#475569',fontSize:12,fontWeight:600 }}>Medical Congress</span>
                      </div>
                    </div>
                  )}
                  {/* Status pill */}
                  <div style={{ position:'absolute',top:12,left:12,background:isOpen?'#dcfce7':'#f1f5f9',border:`1px solid ${isOpen?'#86efac':'#e2e8f0'}`,borderRadius:100,padding:'4px 10px',display:'flex',alignItems:'center',gap:5 }}>
                    <div style={{ width:6,height:6,borderRadius:'50%',background:isOpen?'#16a34a':'#94a3b8' }} />
                    <span style={{ fontSize:11,fontWeight:700,color:isOpen?'#15803d':'#64748b' }}>{isOpen?'Open':'Closed'}</span>
                  </div>
                  {/* Participants badge */}
                  {event.participantCount != null && (
                    <div style={{ position:'absolute',top:12,right:12,background:'rgba(8,145,178,0.85)',backdropFilter:'blur(8px)',border:'1px solid rgba(255,255,255,0.3)',borderRadius:100,padding:'4px 10px',display:'flex',alignItems:'center',gap:4 }}>
                      <Users style={{ width:11,height:11,color:'white' }} />
                      <span style={{ fontSize:11,fontWeight:700,color:'white' }}>{event.participantCount}</span>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div style={{ padding:'18px 18px 0' }}>
                  <h3 style={{ color:'#0f172a',fontWeight:800,fontSize:16,lineHeight:1.3,margin:'0 0 14px',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden' }}>{event.nom}</h3>

                  <div style={{ display:'flex',flexDirection:'column',gap:8,marginBottom:14 }}>
                    {[
                      { icon:<Calendar style={{ width:13,height:13,color:'#0891b2' }}/>, val:`${formatDate(event.dateDebut)} → ${formatDate(event.dateFin)}`, bg:'rgba(8,145,178,0.1)' },
                      { icon:<MapPin style={{ width:13,height:13,color:'#0891b2' }}/>, val:formatLocation(event.location), bg:'rgba(8,145,178,0.1)' },
                      ...(event.prix != null ? [{ icon:<BadgeDollarSign style={{ width:13,height:13,color:'#047857' }}/>, val:`${event.prix.toLocaleString('fr-DZ')} DA`, bg:'rgba(4,120,87,0.1)' }] : []),
                    ].map((m,i)=>(
                      <div key={i} style={{ display:'flex',alignItems:'center',gap:8 }}>
                        <div className="meta-icon-box" style={{ background:m.bg }}>{m.icon}</div>
                        <span style={{ color:'#475569',fontSize:12,fontWeight:500,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{m.val}</span>
                      </div>
                    ))}
                    {(event.nbrNuites != null || event.nbrDiners != null) && (
                      <div style={{ display:'flex',alignItems:'center',gap:12 }}>
                        {event.nbrNuites != null && (
                          <div style={{ display:'flex',alignItems:'center',gap:4 }}>
                            <div className="meta-icon-box" style={{ background:'rgba(8,145,178,0.1)',width:24,height:24 }}><Moon style={{ width:11,height:11,color:'#0891b2' }}/></div>
                            <span style={{ color:'#64748b',fontSize:11 }}>{event.nbrNuites} night{event.nbrNuites>1?'s':''}</span>
                          </div>
                        )}
                        {event.nbrDiners != null && (
                          <div style={{ display:'flex',alignItems:'center',gap:4 }}>
                            <div className="meta-icon-box" style={{ background:'rgba(4,120,87,0.1)',width:24,height:24 }}><UtensilsCrossed style={{ width:11,height:11,color:'#047857' }}/></div>
                            <span style={{ color:'#64748b',fontSize:11 }}>{event.nbrDiners} dinner{event.nbrDiners>1?'s':''}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Capacity bar */}
                {event.capacity != null && event.participantCount != null && (
                  <div style={{ padding:'0 18px 14px' }}>
                    <div style={{ display:'flex',justifyContent:'space-between',marginBottom:5 }}>
                      <span style={{ fontSize:11,color:'#64748b',fontWeight:500 }}>Spots filled</span>
                      <span style={{ fontSize:11,fontWeight:700,color:'#0e7490' }}>{Math.min(event.participantCount,event.capacity)}/{event.capacity}</span>
                    </div>
                    <div style={{ height:5,borderRadius:100,background:'rgba(8,145,178,0.12)',overflow:'hidden' }}>
                      <div style={{ height:'100%',background:acc.top,borderRadius:100,width:`${Math.min(100,Math.round((event.participantCount/event.capacity)*100))}%`,transition:'width .5s ease' }} />
                    </div>
                  </div>
                )}

                {/* CTA */}
                <div style={{ padding:'0 18px 18px' }}>
                  {isOpen ? (
                    <button className="register-btn" style={{ background:acc.btn,boxShadow:`0 6px 20px ${acc.shadow}` }} onClick={()=>handleRegister(event.id)}>
                      Register Now
                      <ArrowRight style={{ width:15,height:15 }} />
                    </button>
                  ) : (
                    <button className="register-btn" style={{ background:'rgba(100,116,139,0.12)',color:'#94a3b8',cursor:'not-allowed',boxShadow:'none',border:'1px solid rgba(148,163,184,0.3)' }} disabled>
                      {event.status==='COMPLETED'?'Event Ended':'Not Available'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── EMPTY STATE ── */}
      {!isLoading && !error && filteredEvents.length === 0 && (
        <div style={{ textAlign:'center',padding:'64px 0',position:'relative',zIndex:1 }}>
          <div style={{ display:'inline-flex',flexDirection:'column',alignItems:'center',gap:16,background:'rgba(255,255,255,.75)',backdropFilter:'blur(16px)',border:'1.5px dashed rgba(37,99,235,.25)',borderRadius:20,padding:'48px 56px',maxWidth:420 }}>
            <div style={{ width:64,height:64,borderRadius:20,background:'#eff6ff',display:'flex',alignItems:'center',justifyContent:'center' }}>
              <Calendar style={{ width:28,height:28,color:'#2563eb' }} />
            </div>
            <div>
              <p style={{ color:'#0f172a',fontWeight:700,fontSize:18,margin:'0 0 8px' }}>No events found</p>
              <p style={{ color:'#94a3b8',fontSize:13,margin:0 }}>Try a different search term or check back later for new medical events.</p>
            </div>
            {searchQuery && (
              <button onClick={()=>setSearchQuery('')} style={{ background:'linear-gradient(135deg,#2563eb,#06b6d4)',color:'white',border:'none',borderRadius:10,padding:'9px 20px',cursor:'pointer',fontWeight:600,fontSize:13 }}>Clear Search</button>
            )}
          </div>
        </div>
      )}

      {/* ── PAGINATION ── */}
      {!isLoading && !error && totalPages > 1 && (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:8,flexWrap:'wrap',background:'rgba(255,255,255,.7)',backdropFilter:'blur(16px)',WebkitBackdropFilter:'blur(16px)',border:'1px solid rgba(255,255,255,.9)',borderRadius:16,padding:'16px 24px',boxShadow:'0 4px 24px rgba(37,99,235,.08)',position:'relative',zIndex:1 }}>
          <button className="ev-page-btn" onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1} style={{ width:'auto',padding:'0 14px',gap:4,display:'flex' }}>
            ‹ Prev
          </button>
          {Array.from({length:totalPages},(_,i)=>i+1).map(page=>{
            if(page===1||page===totalPages||(page>=currentPage-1&&page<=currentPage+1))
              return <button key={page} className={`ev-page-btn${currentPage===page?' active':''}`} onClick={()=>setCurrentPage(page)}>{page}</button>;
            if(page===currentPage-2||page===currentPage+2)
              return <span key={page} style={{ color:'#94a3b8',fontSize:13 }}>…</span>;
            return null;
          })}
          <button className="ev-page-btn" onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages} style={{ width:'auto',padding:'0 14px',gap:4,display:'flex' }}>
            Next ›
          </button>
          <span style={{ color:'#94a3b8',fontSize:12,marginLeft:8 }}>{filteredEvents.length} events · Page {currentPage}/{totalPages}</span>
        </div>
      )}
    </div>
  );

  // ── AUTHENTICATED: inside AppLayout ──
  if (isAuthenticated) {
    return (
      <AppLayout title="Available Events" subtitle="Browse and register for medical conferences" layoutVariant="participant-dashboard">
        {eventsContent}
      </AppLayout>
    );
  }

  // ── PUBLIC: standalone page with header ──
  return (
    <div style={{ minHeight:'100vh',background:'linear-gradient(160deg,#eff6ff 0%,#f8faff 25%,#ecfeff 55%,#f0fdf4 80%,#faf5ff 100%)' }}>
      <header style={{ position:'sticky',top:0,zIndex:20,background:'rgba(255,255,255,0.92)',backdropFilter:'blur(16px)',borderBottom:'1px solid #f1f5f9',boxShadow:'0 2px 12px rgba(0,0,0,0.05)' }}>
        <div style={{ maxWidth:1280,margin:'0 auto',padding:'0 24px',display:'flex',alignItems:'center',justifyContent:'space-between',height:64 }}>
          <div style={{ display:'flex',alignItems:'center',gap:12 }}>
            <div style={{ width:40,height:40,borderRadius:12,background:'linear-gradient(135deg,#2563eb,#06b6d4)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 14px rgba(37,99,235,.3)' }}>
              <span style={{ color:'white',fontWeight:900,fontSize:18 }}>H</span>
            </div>
            <div>
              <div style={{ fontWeight:800,fontSize:17,color:'#0f172a',letterSpacing:'-0.3px' }}>HeadsApp</div>
              <div style={{ fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'.12em' }}>Medical Platform</div>
            </div>
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            <button onClick={()=>navigate('/login')} style={{ display:'flex',alignItems:'center',gap:7,background:'transparent',border:'1.5px solid #e2e8f0',borderRadius:10,padding:'8px 16px',cursor:'pointer',color:'#475569',fontWeight:600,fontSize:13,transition:'all .15s' }}>
              <LogIn style={{ width:15,height:15 }} /> Login
            </button>
            <button onClick={()=>navigate('/register')} style={{ display:'flex',alignItems:'center',gap:7,background:'linear-gradient(135deg,#2563eb,#06b6d4)',border:'none',borderRadius:10,padding:'9px 18px',cursor:'pointer',color:'white',fontWeight:700,fontSize:13,boxShadow:'0 4px 14px rgba(37,99,235,.3)' }}>
              <Star style={{ width:14,height:14 }} /> Sign Up Free
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth:1280,margin:'0 auto',padding:'32px 24px 64px' }}>
        <div style={{ textAlign:'center',marginBottom:32 }}>
          <div style={{ display:'inline-flex',alignItems:'center',gap:8,background:'linear-gradient(135deg,rgba(37,99,235,.08),rgba(6,182,212,.08))',border:'1px solid rgba(37,99,235,.15)',borderRadius:100,padding:'6px 16px',marginBottom:16 }}>
            <Star style={{ width:13,height:13,color:'#2563eb' }} />
            <span style={{ fontSize:11,fontWeight:700,color:'#2563eb',letterSpacing:'.1em',textTransform:'uppercase' }}>Discover · Compare · Register</span>
          </div>
          <h1 style={{ fontSize:40,fontWeight:900,color:'#0f172a',letterSpacing:'-0.5px',margin:'0 0 12px' }}>Medical events worth attending</h1>
          <p style={{ color:'#64748b',fontSize:15,lineHeight:1.7,maxWidth:560,margin:'0 auto' }}>
            Explore premium medical congresses, apply for laboratory sponsorships, and advance your career.
          </p>
        </div>
        {eventsContent}
      </main>
    </div>
  );
}
