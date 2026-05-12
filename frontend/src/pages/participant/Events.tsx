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

  const CARD_ACCENTS = [
    { top: 'linear-gradient(90deg,#7c3aed,#a855f7)', btn: 'linear-gradient(135deg,#7c3aed,#a855f7)', shadow: 'rgba(124,58,237,0.22)' },
    { top: 'linear-gradient(90deg,#6d28d9,#7c3aed)', btn: 'linear-gradient(135deg,#6d28d9,#7c3aed)', shadow: 'rgba(109,40,217,0.22)' },
    { top: 'linear-gradient(90deg,#8b5cf6,#7c3aed)', btn: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', shadow: 'rgba(139,92,246,0.22)' },
    { top: 'linear-gradient(90deg,#a855f7,#7c3aed)', btn: 'linear-gradient(135deg,#a855f7,#7c3aed)', shadow: 'rgba(168,85,247,0.22)' },
    { top: 'linear-gradient(90deg,#7c3aed,#6d28d9)', btn: 'linear-gradient(135deg,#7c3aed,#6d28d9)', shadow: 'rgba(124,58,237,0.22)' },
    { top: 'linear-gradient(90deg,#6d28d9,#a855f7)', btn: 'linear-gradient(135deg,#6d28d9,#a855f7)', shadow: 'rgba(109,40,217,0.22)' },
  ];

  const eventsContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: '4px 0 40px' }}>
      <style>{`
        @keyframes floatOrb { 0%,100%{transform:translateY(0) scale(1);}50%{transform:translateY(-24px) scale(1.05);} }
        @keyframes pingDot { 0%{transform:scale(1);opacity:.7;}75%,100%{transform:scale(2.2);opacity:0;} }
        @keyframes fadeUpCard { from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);} }
        @keyframes spinLoader { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
        .ev-hero-orb1{position:absolute;top:-20%;left:-6%;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle,rgba(167,139,250,.22) 0%,transparent 70%);animation:floatOrb 11s ease-in-out infinite;pointer-events:none;z-index:0;}
        .ev-hero-orb2{position:absolute;bottom:-20%;right:-4%;width:420px;height:420px;border-radius:50%;background:radial-gradient(circle,rgba(109,40,217,.18) 0%,transparent 70%);animation:floatOrb 14s ease-in-out infinite reverse;pointer-events:none;z-index:0;}
        .ev-hero-orb3{position:absolute;top:25%;right:10%;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(196,181,253,.14) 0%,transparent 70%);animation:floatOrb 8s ease-in-out infinite 2s;pointer-events:none;z-index:0;}
        .ev-search{width:100%;height:50px;border-radius:14px;border:2px solid rgba(255,255,255,0.25);background:rgba(255,255,255,0.14);padding:0 16px 0 48px;font-size:14px;color:white;outline:none;transition:border-color .2s,box-shadow .2s;}
        .ev-search:focus{border-color:rgba(255,255,255,.55);box-shadow:0 0 0 3px rgba(255,255,255,.08);}
        .ev-search::placeholder{color:rgba(221,214,254,.65);}
        .ev-card{border-radius:18px;background:white;border:1px solid rgba(124,58,237,.1);box-shadow:0 2px 14px rgba(124,58,237,.07);overflow:hidden;transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease;animation:fadeUpCard .4s ease forwards;}
        .ev-card:hover{transform:translateY(-5px);box-shadow:0 14px 36px rgba(124,58,237,.18);border-color:rgba(124,58,237,.22);}
        .ev-card-media{position:relative;height:196px;overflow:hidden;}
        .ev-card-media img{width:100%;height:100%;object-fit:cover;transition:transform .35s ease;}
        .ev-card:hover .ev-card-media img{transform:scale(1.05);}
        .ev-card-media-placeholder{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#f5f3ff,#ede9fe,#e0e7ff);}
        .ev-page-btn{width:36px;height:36px;border-radius:10px;border:1.5px solid rgba(124,58,237,.18);background:white;cursor:pointer;font-size:13px;font-weight:600;color:#475569;display:flex;align-items:center;justify-content:center;transition:all .15s;}
        .ev-page-btn:hover:not(:disabled){border-color:#7c3aed;color:#7c3aed;background:rgba(124,58,237,.05);}
        .ev-page-btn:disabled{opacity:.4;cursor:not-allowed;}
        .ev-page-btn.active{background:linear-gradient(135deg,#7c3aed,#a855f7);border-color:transparent;color:white;box-shadow:0 4px 14px rgba(124,58,237,.35);}
        .meta-icon-box{width:26px;height:26px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
        .register-btn{width:100%;height:44px;border-radius:12px;color:white;border:none;font-weight:700;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:opacity .18s,transform .18s;}
        .register-btn:hover{opacity:.9;transform:translateY(-1px);}
      `}</style>

      {/* ── HERO BANNER ── */}
      <section style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, background: 'linear-gradient(135deg, #1e0a4a 0%, #4c1d95 38%, #7c3aed 78%, #6d28d9 100%)', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 8px 40px rgba(124,58,237,0.32)', padding: '36px 40px' }}>
        <div className="ev-hero-orb1" />
        <div className="ev-hero-orb2" />
        <div className="ev-hero-orb3" />

        {[{t:'12%',l:'20%',c:'rgba(196,181,253,.7)',dur:'3s',del:'0s'},{t:'60%',l:'6%',c:'rgba(167,139,250,.6)',dur:'2.8s',del:'1s'},{t:'22%',r:'10%',c:'rgba(221,214,254,.65)',dur:'3.5s',del:'.5s'},{t:'72%',r:'16%',c:'rgba(196,181,253,.5)',dur:'4s',del:'1.5s'}].map((p,i)=>(
          <div key={i} style={{ position:'absolute',top:p.t,left:(p as any).l,right:(p as any).r,width:7,height:7,borderRadius:'50%',background:p.c,animation:`pingDot ${p.dur} cubic-bezier(0,0,0.2,1) infinite ${p.del}`,pointerEvents:'none',zIndex:1 }} />
        ))}

        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24 }}>
            <div style={{ maxWidth: 560 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 100, padding: '5px 14px', marginBottom: 14 }}>
                <Sparkles style={{ width: 13, height: 13, color: '#ddd6fe' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(241,245,249,.92)', letterSpacing: '.1em', textTransform: 'uppercase' }}>Premium Medical Events</span>
              </div>
              <h1 style={{ fontSize: 34, fontWeight: 900, color: 'white', letterSpacing: '-0.5px', lineHeight: 1.18, margin: '0 0 12px' }}>
                Discover & Register for<br />
                <span style={{ color: '#c4b5fd' }}>Medical Congresses</span>
              </h1>
              <p style={{ color: 'rgba(226,232,240,.88)', fontSize: 14, lineHeight: 1.7, margin: 0, maxWidth: 460 }}>
                Explore international medical conferences, apply for laboratory sponsorships, and manage your professional development — all in one place.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 210 }}>
              {[
                { icon: <Globe2 style={{ width:15,height:15,color:'#c4b5fd' }}/>, label:'International Events', sub:'Accessible worldwide' },
                { icon: <ShieldCheck style={{ width:15,height:15,color:'#c4b5fd' }}/>, label:'Secure Registration', sub:'Trusted & transparent' },
                { icon: <FlaskConical style={{ width:15,height:15,color:'#c4b5fd' }}/>, label:'Lab Sponsorships', sub:'Apply with one click' },
              ].map((f,i)=>(
                <div key={i} style={{ display:'flex',alignItems:'center',gap:11,background:'rgba(255,255,255,0.12)',border:'1px solid rgba(255,255,255,0.22)',borderRadius:13,padding:'11px 13px' }}>
                  <div style={{ width:34,height:34,borderRadius:10,background:'rgba(255,255,255,0.16)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>{f.icon}</div>
                  <div>
                    <p style={{ color:'white',fontWeight:700,fontSize:12,margin:0 }}>{f.label}</p>
                    <p style={{ color:'rgba(226,232,240,.72)',fontSize:11,margin:0 }}>{f.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))', gap: 10 }}>
            {[
              { icon:<Calendar style={{ width:17,height:17,color:'#c4b5fd' }}/>, val:events.length, label:'Total Events' },
              { icon:<HeartPulse style={{ width:17,height:17,color:'#c4b5fd' }}/>, val:publishedCount, label:'Open Now' },
              { icon:<Users style={{ width:17,height:17,color:'#c4b5fd' }}/>, val:totalParticipants.toLocaleString(), label:'Participants' },
              { icon:<Stethoscope style={{ width:17,height:17,color:'#c4b5fd' }}/>, val:filteredEvents.length, label:'Matching' },
            ].map((s,i)=>(
              <div key={i} style={{ background:'rgba(255,255,255,0.12)',border:'1px solid rgba(255,255,255,0.2)',borderRadius:14,padding:'13px 15px' }}>
                <div style={{ width:34,height:34,borderRadius:9,background:'rgba(255,255,255,0.16)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:9 }}>{s.icon}</div>
                <p style={{ color:'white',fontWeight:800,fontSize:21,margin:0,lineHeight:1 }}>{s.val}</p>
                <p style={{ color:'rgba(226,232,240,.72)',fontSize:10,fontWeight:600,margin:'4px 0 0',textTransform:'uppercase',letterSpacing:'.06em' }}>{s.label}</p>
              </div>
            ))}
          </div>

          <div style={{ position: 'relative', maxWidth: 540 }}>
            <Search style={{ position:'absolute',left:15,top:'50%',transform:'translateY(-50%)',width:17,height:17,color:'rgba(221,214,254,.65)',pointerEvents:'none' }} />
            <input className="ev-search" placeholder="Search by event name or location…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
        </div>
      </section>

      {/* ── LOADING ── */}
      {isLoading && (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'64px 0' }}>
          <div style={{ display:'flex',alignItems:'center',gap:12,background:'white',border:'1px solid rgba(124,58,237,.14)',borderRadius:14,padding:'16px 24px',boxShadow:'0 4px 24px rgba(124,58,237,.08)' }}>
            <Loader2 style={{ width:20,height:20,color:'#7c3aed',animation:'spinLoader 1s linear infinite' }} />
            <span style={{ color:'#475569',fontSize:14,fontWeight:500 }}>Loading events…</span>
          </div>
        </div>
      )}

      {/* ── ERROR ── */}
      {error && !isLoading && (
        <div style={{ textAlign:'center',padding:'48px 0' }}>
          <div style={{ display:'inline-block',background:'#fff1f2',border:'1px solid #fecdd3',borderRadius:16,padding:'28px 36px',maxWidth:480 }}>
            <p style={{ color:'#be123c',fontSize:14,margin:'0 0 16px' }}>{error}</p>
            <button onClick={fetchEvents} style={{ background:'linear-gradient(135deg,#7c3aed,#a855f7)',color:'white',border:'none',borderRadius:10,padding:'9px 20px',cursor:'pointer',fontWeight:600,fontSize:13 }}>Try Again</button>
          </div>
        </div>
      )}

      {/* ── EVENTS GRID ── */}
      {!isLoading && !error && currentEvents.length > 0 && (
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:20 }}>
          {currentEvents.map((event, idx) => {
            const acc = CARD_ACCENTS[idx % CARD_ACCENTS.length];
            const isOpen = event.status === 'PUBLISHED';
            return (
              <div key={event.id} className="ev-card">
                <div style={{ height: 4, background: acc.top }} />

                <div className="ev-card-media">
                  {event.image ? (
                    <img src={event.image} alt={event.nom} />
                  ) : (
                    <div className="ev-card-media-placeholder">
                      <div style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:10 }}>
                        <div style={{ width:56,height:56,borderRadius:16,background:'rgba(124,58,237,0.12)',display:'flex',alignItems:'center',justifyContent:'center' }}>
                          <Calendar style={{ width:26,height:26,color:'#7c3aed' }} />
                        </div>
                        <span style={{ color:'#6d28d9',fontSize:12,fontWeight:600 }}>Medical Congress</span>
                      </div>
                    </div>
                  )}
                  <div style={{ position:'absolute',top:11,left:11,background:isOpen?'#dcfce7':'#f1f5f9',border:`1px solid ${isOpen?'#86efac':'#e2e8f0'}`,borderRadius:100,padding:'4px 10px',display:'flex',alignItems:'center',gap:5 }}>
                    <div style={{ width:6,height:6,borderRadius:'50%',background:isOpen?'#16a34a':'#94a3b8' }} />
                    <span style={{ fontSize:11,fontWeight:700,color:isOpen?'#15803d':'#64748b' }}>{isOpen?'Open':'Closed'}</span>
                  </div>
                  {event.participantCount != null && (
                    <div style={{ position:'absolute',top:11,right:11,background:'rgba(124,58,237,0.82)',backdropFilter:'blur(6px)',border:'1px solid rgba(255,255,255,0.28)',borderRadius:100,padding:'4px 10px',display:'flex',alignItems:'center',gap:4 }}>
                      <Users style={{ width:11,height:11,color:'white' }} />
                      <span style={{ fontSize:11,fontWeight:700,color:'white' }}>{event.participantCount}</span>
                    </div>
                  )}
                </div>

                <div style={{ padding:'16px 16px 0' }}>
                  <h3 style={{ color:'#0f172a',fontWeight:800,fontSize:15,lineHeight:1.35,margin:'0 0 12px',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden' }}>{event.nom}</h3>

                  <div style={{ display:'flex',flexDirection:'column',gap:7,marginBottom:12 }}>
                    {[
                      { icon:<Calendar style={{ width:12,height:12,color:'#7c3aed' }}/>, val:`${formatDate(event.dateDebut)} → ${formatDate(event.dateFin)}`, bg:'rgba(124,58,237,0.07)' },
                      { icon:<MapPin style={{ width:12,height:12,color:'#7c3aed' }}/>, val:formatLocation(event.location), bg:'rgba(124,58,237,0.07)' },
                      ...(event.prix != null ? [{ icon:<BadgeDollarSign style={{ width:12,height:12,color:'#059669' }}/>, val:`${event.prix.toLocaleString('fr-DZ')} DA`, bg:'rgba(5,150,105,0.07)' }] : []),
                    ].map((m,i)=>(
                      <div key={i} style={{ display:'flex',alignItems:'center',gap:7 }}>
                        <div className="meta-icon-box" style={{ background:m.bg }}>{m.icon}</div>
                        <span style={{ color:'#475569',fontSize:12,fontWeight:500,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{m.val}</span>
                      </div>
                    ))}
                    {(event.nbrNuites != null || event.nbrDiners != null) && (
                      <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                        {event.nbrNuites != null && (
                          <div style={{ display:'flex',alignItems:'center',gap:4 }}>
                            <div className="meta-icon-box" style={{ background:'rgba(124,58,237,0.07)',width:22,height:22 }}><Moon style={{ width:10,height:10,color:'#7c3aed' }}/></div>
                            <span style={{ color:'#64748b',fontSize:11 }}>{event.nbrNuites}n</span>
                          </div>
                        )}
                        {event.nbrDiners != null && (
                          <div style={{ display:'flex',alignItems:'center',gap:4 }}>
                            <div className="meta-icon-box" style={{ background:'rgba(5,150,105,0.07)',width:22,height:22 }}><UtensilsCrossed style={{ width:10,height:10,color:'#059669' }}/></div>
                            <span style={{ color:'#64748b',fontSize:11 }}>{event.nbrDiners}d</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {event.capacity != null && event.participantCount != null && (
                  <div style={{ padding:'0 16px 12px' }}>
                    <div style={{ display:'flex',justifyContent:'space-between',marginBottom:4 }}>
                      <span style={{ fontSize:11,color:'#94a3b8',fontWeight:500 }}>Spots filled</span>
                      <span style={{ fontSize:11,fontWeight:700,color:'#7c3aed' }}>{Math.min(event.participantCount,event.capacity)}/{event.capacity}</span>
                    </div>
                    <div style={{ height:4,borderRadius:100,background:'rgba(124,58,237,0.1)',overflow:'hidden' }}>
                      <div style={{ height:'100%',background:acc.top,borderRadius:100,width:`${Math.min(100,Math.round((event.participantCount/event.capacity)*100))}%`,transition:'width .5s ease' }} />
                    </div>
                  </div>
                )}

                <div style={{ padding:'0 16px 16px' }}>
                  {isOpen ? (
                    <button className="register-btn" style={{ background:acc.btn,boxShadow:`0 6px 18px ${acc.shadow}` }} onClick={()=>handleRegister(event.id)}>
                      Register Now <ArrowRight style={{ width:14,height:14 }} />
                    </button>
                  ) : (
                    <button className="register-btn" style={{ background:'rgba(100,116,139,0.08)',color:'#94a3b8',cursor:'not-allowed',border:'1px solid rgba(148,163,184,0.2)' }} disabled>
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
        <div style={{ textAlign:'center',padding:'60px 0' }}>
          <div style={{ display:'inline-flex',flexDirection:'column',alignItems:'center',gap:16,background:'white',border:'1.5px dashed rgba(124,58,237,.2)',borderRadius:20,padding:'48px 56px',maxWidth:400 }}>
            <div style={{ width:60,height:60,borderRadius:18,background:'#f5f3ff',display:'flex',alignItems:'center',justifyContent:'center' }}>
              <Calendar style={{ width:26,height:26,color:'#7c3aed' }} />
            </div>
            <div>
              <p style={{ color:'#0f172a',fontWeight:700,fontSize:17,margin:'0 0 6px' }}>No events found</p>
              <p style={{ color:'#94a3b8',fontSize:13,margin:0 }}>Try a different search term or check back later.</p>
            </div>
            {searchQuery && (
              <button onClick={()=>setSearchQuery('')} style={{ background:'linear-gradient(135deg,#7c3aed,#a855f7)',color:'white',border:'none',borderRadius:10,padding:'9px 20px',cursor:'pointer',fontWeight:600,fontSize:13 }}>Clear Search</button>
            )}
          </div>
        </div>
      )}

      {/* ── PAGINATION ── */}
      {!isLoading && !error && totalPages > 1 && (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:7,flexWrap:'wrap',background:'white',border:'1px solid rgba(124,58,237,.1)',borderRadius:14,padding:'14px 22px',boxShadow:'0 2px 16px rgba(124,58,237,.05)' }}>
          <button className="ev-page-btn" onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1} style={{ width:'auto',padding:'0 13px',display:'flex' }}>‹ Prev</button>
          {Array.from({length:totalPages},(_,i)=>i+1).map(page=>{
            if(page===1||page===totalPages||(page>=currentPage-1&&page<=currentPage+1))
              return <button key={page} className={`ev-page-btn${currentPage===page?' active':''}`} onClick={()=>setCurrentPage(page)}>{page}</button>;
            if(page===currentPage-2||page===currentPage+2)
              return <span key={page} style={{ color:'#94a3b8',fontSize:13 }}>…</span>;
            return null;
          })}
          <button className="ev-page-btn" onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages} style={{ width:'auto',padding:'0 13px',display:'flex' }}>Next ›</button>
          <span style={{ color:'#94a3b8',fontSize:12,marginLeft:6 }}>{filteredEvents.length} events · Page {currentPage}/{totalPages}</span>
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return (
      <AppLayout title="Available Events" subtitle="Browse and register for medical conferences" layoutVariant="participant-dashboard">
        {eventsContent}
      </AppLayout>
    );
  }

  return (
    <div style={{ minHeight:'100vh',background:'linear-gradient(160deg,#f5f3ff 0%,#faf5ff 30%,#ede9fe 70%,#f5f3ff 100%)' }}>
      <header style={{ position:'sticky',top:0,zIndex:20,background:'rgba(255,255,255,0.92)',backdropFilter:'blur(16px)',borderBottom:'1px solid #f1f5f9',boxShadow:'0 2px 10px rgba(0,0,0,0.04)' }}>
        <div style={{ maxWidth:1280,margin:'0 auto',padding:'0 24px',display:'flex',alignItems:'center',justifyContent:'space-between',height:64 }}>
          <div style={{ display:'flex',alignItems:'center',gap:11 }}>
            <div style={{ width:38,height:38,borderRadius:11,background:'linear-gradient(135deg,#7c3aed,#a855f7)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 12px rgba(124,58,237,.3)' }}>
              <span style={{ color:'white',fontWeight:900,fontSize:17 }}>H</span>
            </div>
            <div>
              <div style={{ fontWeight:800,fontSize:16,color:'#0f172a',letterSpacing:'-0.3px' }}>HeadsApp</div>
              <div style={{ fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'.1em' }}>Medical Platform</div>
            </div>
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:9 }}>
            <button onClick={()=>navigate('/login')} style={{ display:'flex',alignItems:'center',gap:6,background:'transparent',border:'1.5px solid #e2e8f0',borderRadius:10,padding:'8px 15px',cursor:'pointer',color:'#475569',fontWeight:600,fontSize:13 }}>
              <LogIn style={{ width:14,height:14 }} /> Login
            </button>
            <button onClick={()=>navigate('/register')} style={{ display:'flex',alignItems:'center',gap:6,background:'linear-gradient(135deg,#7c3aed,#a855f7)',border:'none',borderRadius:10,padding:'9px 17px',cursor:'pointer',color:'white',fontWeight:700,fontSize:13,boxShadow:'0 4px 12px rgba(124,58,237,.28)' }}>
              <Star style={{ width:13,height:13 }} /> Sign Up Free
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth:1280,margin:'0 auto',padding:'32px 24px 64px' }}>
        <div style={{ textAlign:'center',marginBottom:32 }}>
          <div style={{ display:'inline-flex',alignItems:'center',gap:7,background:'linear-gradient(135deg,rgba(124,58,237,.07),rgba(168,85,247,.07))',border:'1px solid rgba(124,58,237,.14)',borderRadius:100,padding:'6px 15px',marginBottom:14 }}>
            <Star style={{ width:12,height:12,color:'#7c3aed' }} />
            <span style={{ fontSize:11,fontWeight:700,color:'#7c3aed',letterSpacing:'.1em',textTransform:'uppercase' }}>Discover · Compare · Register</span>
          </div>
          <h1 style={{ fontSize:38,fontWeight:900,color:'#0f172a',letterSpacing:'-0.5px',margin:'0 0 10px' }}>Medical events worth attending</h1>
          <p style={{ color:'#64748b',fontSize:15,lineHeight:1.7,maxWidth:520,margin:'0 auto' }}>
            Explore premium medical congresses, apply for laboratory sponsorships, and advance your career.
          </p>
        </div>
        {eventsContent}
      </main>
    </div>
  );
}
