import { useState, useRef, useCallback, useEffect } from 'react'
import './App.css'

// ─── GOOGLE CLIENT ID ─────────────────────────────────────────────────────────
const GOOGLE_CLIENT_ID = '1084912314934-uf7bdsb0c4ti561b5trb01846g2k6ke3.apps.googleusercontent.com'

// ─── Auth Manager ─────────────────────────────────────────────────────────────
const AuthManager = {
  getUser: () => {
    const data = localStorage.getItem('ramadan_user')
    return data ? JSON.parse(data) : null
  },
  setUser: (user) => {
    localStorage.setItem('ramadan_user', JSON.stringify(user))
  },
  logout: () => {
    localStorage.removeItem('ramadan_user')
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect()
    }
  },
  saveEmailUser: (email, password, name) => {
    const users = JSON.parse(localStorage.getItem('ramadan_email_users') || '[]')
    const existing = users.find(u => u.email === email)
    if (existing) return { error: 'Email already registered' }
    users.push({ email, password, name, createdAt: Date.now() })
    localStorage.setItem('ramadan_email_users', JSON.stringify(users))
    return { success: true }
  },
  loginEmailUser: (email, password) => {
    const users = JSON.parse(localStorage.getItem('ramadan_email_users') || '[]')
    const user = users.find(u => u.email === email && u.password === password)
    if (!user) return { error: 'Invalid email or password' }
    return { success: true, user: { email: user.email, name: user.name, picture: null } }
  }
}

// ─── SVG Decorations ──────────────────────────────────────────────────────────
const LanternSVG = ({ size = 80, style = {} }) => (
  <svg width={size} height={size * 1.4} viewBox="0 0 80 112" fill="none" style={style}>
    <rect x="30" y="0" width="20" height="8" rx="3" fill="#C9921A"/>
    <line x1="40" y1="8" x2="40" y2="16" stroke="#C9921A" strokeWidth="2"/>
    <ellipse cx="40" cy="24" rx="18" ry="8" fill="#D4A017"/>
    <rect x="22" y="24" width="36" height="56" rx="8" fill="#D4960A" stroke="#C9921A" strokeWidth="1.5"/>
    <circle cx="40" cy="52" r="14" fill="#FFF176" opacity="0.5"/>
    <circle cx="32" cy="40" r="8" fill="#F5C518" opacity="0.3"/>
    <circle cx="48" cy="60" r="6" fill="#F5C518" opacity="0.3"/>
    <rect x="22" y="35" width="36" height="2" fill="#C9921A" opacity="0.4"/>
    <rect x="22" y="55" width="36" height="2" fill="#C9921A" opacity="0.4"/>
    <ellipse cx="40" cy="80" rx="18" ry="7" fill="#D4A017"/>
    <polygon points="40,87 32,100 48,100" fill="#C9921A"/>
    <circle cx="40" cy="52" r="8" fill="#FFF8DC" opacity="0.7"/>
  </svg>
)

const MosqueSVG = () => (
  <svg width="540" height="120" viewBox="0 0 540 120" fill="none">
    <rect x="0" y="90" width="540" height="30" fill="rgba(160,130,60,0.15)"/>
    <rect x="70" y="50" width="100" height="40" fill="rgba(160,130,60,0.12)"/>
    <ellipse cx="120" cy="50" rx="50" ry="55" fill="rgba(160,130,60,0.12)"/>
    <rect x="230" y="30" width="80" height="60" fill="rgba(160,130,60,0.12)"/>
    <ellipse cx="270" cy="30" rx="40" ry="45" fill="rgba(160,130,60,0.12)"/>
    <rect x="70" y="85" width="8" height="35" fill="rgba(160,130,60,0.25)"/>
    <polygon points="74,85 74,75 78,85" fill="rgba(160,130,60,0.25)"/>
    <rect x="360" y="50" width="100" height="40" fill="rgba(160,130,60,0.12)"/>
    <ellipse cx="410" cy="50" rx="50" ry="55" fill="rgba(160,130,60,0.12)"/>
    <rect x="458" y="85" width="8" height="35" fill="rgba(160,130,60,0.25)"/>
    <polygon points="462,85 462,75 466,85" fill="rgba(160,130,60,0.25)"/>
  </svg>
)

// ─── Unique IDs ───────────────────────────────────────────────────────────────
let idCounter = 1000
const uid = () => `el_${++idCounter}`

// ─── Default layers per template ─────────────────────────────────────────────
const getDefaultLayers = (templateId) => {
  if (templateId === 1) return [
    { id:uid(), type:'bg', x:0, y:0, w:540, h:540, locked:true,
      fill:'linear-gradient(160deg,#fdf6e3 0%,#ffffff 50%,#f5e6c8 100%)', label:'Background' },
    { id:uid(), type:'rect', x:0, y:0, w:14, h:540, locked:true,
      fill:'linear-gradient(180deg,#006B3F 33%,#FCD116 33%,#FCD116 66%,#EF3340 66%)', label:'Side Bar', opacity:1 },
    { id:uid(), type:'mosque', x:0, y:358, w:540, h:120, label:'Mosque' },
    { id:uid(), type:'lantern', x:18, y:10, w:90, h:126, label:'Lantern Left' },
    { id:uid(), type:'lantern', x:380, y:10, w:72, h:101, flip:true, label:'Lantern Right' },
    { id:uid(), type:'photo-circle', x:175, y:28, w:190, h:190, label:'Photo', photoSlot:true },
    { id:uid(), type:'text', x:20, y:238, w:500, h:60, text:'Ramadan', fontSize:54,
      fontWeight:'900', color:'#1a1a1a', textAlign:'center', fontFamily:'Georgia, serif', label:'Heading' },
    { id:uid(), type:'text', x:20, y:300, w:500, h:50, text:'Karëem', fontSize:40,
      fontWeight:'700', color:'#D4A017', textAlign:'center', fontFamily:'Georgia, serif',
      fontStyle:'italic', label:'Subheading' },
    { id:uid(), type:'divider', x:160, y:358, w:220, h:2, fill:'#D4A017', label:'Divider' },
    { id:uid(), type:'text', x:48, y:366, w:444, h:80, text:'Wishing our Muslim brothers and sisters a blessed and peaceful Ramadan. May this holy month bring you closer to Allah, fill your hearts with joy, and your homes with endless blessings.',
      fontSize:13, fontWeight:'400', color:'#555', textAlign:'center', fontFamily:'Georgia, serif',
      fontStyle:'italic', label:'Message' },
    { id:uid(), type:'rect', x:0, y:474, w:540, h:66, fill:'#1a1a1a', label:'Footer Bar' },
    { id:uid(), type:'text', x:0, y:483, w:540, h:22, text:'HON. YOUR NAME', fontSize:15,
      fontWeight:'800', color:'#fff', textAlign:'center', letterSpacing:2, label:'Brand Name' },
    { id:uid(), type:'text', x:0, y:508, w:540, h:18, text:'MP FOR YOUR CONSTITUENCY',
      fontSize:11, color:'#D4A017', textAlign:'center', letterSpacing:1, label:'Subtitle' },
  ]

  if (templateId === 2) return [
    { id:uid(), type:'bg', x:0, y:0, w:540, h:540, locked:true, fill:'#f9f9f9', label:'Background' },
    { id:uid(), type:'rect', x:0, y:0, w:540, h:66, fill:'#ffffff', stroke:'#e8f5e9', label:'Header Bar' },
    { id:uid(), type:'photo-square', x:20, y:10, w:46, h:46, label:'Logo', photoSlot:true },
    { id:uid(), type:'text', x:78, y:14, w:300, h:22, text:'Gesundes Kitchen', fontSize:17,
      fontWeight:'800', color:'#1b5e20', label:'Brand Name' },
    { id:uid(), type:'text', x:78, y:38, w:300, h:16, text:'Your Tagline Here', fontSize:10,
      color:'#888', label:'Tagline' },
    { id:uid(), type:'text', x:220, y:80, w:100, h:60, text:'🕌', fontSize:48, textAlign:'center', label:'Mosque Icon' },
    { id:uid(), type:'text', x:20, y:140, w:500, h:60, text:'Ramadan', fontSize:50,
      fontWeight:'900', color:'#1b5e20', textAlign:'center', fontFamily:'Georgia, serif', label:'Heading' },
    { id:uid(), type:'text', x:20, y:200, w:500, h:50, text:'Kareem', fontSize:38,
      fontWeight:'900', color:'#2e7d32', textAlign:'center', fontFamily:'Georgia, serif',
      fontStyle:'italic', label:'Subheading' },
    { id:uid(), type:'text', x:48, y:255, w:444, h:60, text:'Wishing you and your loved ones a Blessed Ramadan filled with Joy Harmony and Countless blessings',
      fontSize:13, color:'#555', textAlign:'center', fontStyle:'italic', label:'Message' },
    { id:uid(), type:'rect', x:20, y:325, w:500, h:2, fill:'#43a047', label:'Top Divider' },
    { id:uid(), type:'text', x:20, y:332, w:500, h:40, text:'FUFU | BANKU | WAAKYE | FRIED RICE | AMPESIE AND MORE',
      fontSize:11, fontWeight:'800', color:'#c62828', textAlign:'center', label:'Services' },
    { id:uid(), type:'rect', x:20, y:374, w:500, h:2, fill:'#43a047', label:'Bottom Divider' },
    { id:uid(), type:'rect', x:0, y:480, w:540, h:60, fill:'linear-gradient(90deg,#1b5e20,#2e7d32)', label:'Footer' },
    { id:uid(), type:'text', x:20, y:490, w:280, h:40, text:'📍 Star Oil Filling Station, Your City',
      fontSize:12, color:'#ffffff', label:'Address' },
    { id:uid(), type:'text', x:320, y:486, w:200, h:20, text:'📞 +000 000 0000',
      fontSize:14, fontWeight:'800', color:'#ffffff', textAlign:'right', label:'Phone' },
  ]

  // Template 3
  return [
    { id:uid(), type:'bg', x:0, y:0, w:540, h:540, locked:true,
      fill:'linear-gradient(150deg,#f0f0f0 0%,#ffffff 55%,#ebebeb 100%)', label:'Background' },
    { id:uid(), type:'rect', x:0, y:0, w:540, h:58, fill:'rgba(255,255,255,0.95)', stroke:'#e0e0e0', label:'Header' },
    { id:uid(), type:'rect', x:20, y:12, w:5, h:34, fill:'#c62828', label:'Red Accent' },
    { id:uid(), type:'text', x:32, y:14, w:200, h:20, text:'STOWECROFT', fontSize:14,
      fontWeight:'900', color:'#1a1a1a', letterSpacing:1, label:'Brand Name' },
    { id:uid(), type:'text', x:32, y:36, w:200, h:14, text:'CONSULTING GROUP', fontSize:9,
      color:'#888', letterSpacing:1, label:'Tagline' },
    { id:uid(), type:'lantern', x:280, y:40, w:220, h:308, label:'Lantern Large' },
    { id:uid(), type:'text', x:22, y:74, w:260, h:70, text:'Ramadan', fontSize:58,
      fontWeight:'300', color:'#1a1a1a', fontFamily:'Georgia, serif', label:'Heading' },
    { id:uid(), type:'text', x:22, y:145, w:260, h:60, text:'kareem', fontSize:50,
      fontWeight:'900', color:'#1a1a1a', fontFamily:'Georgia, serif', label:'Subheading' },
    { id:uid(), type:'text', x:22, y:230, w:240, h:100, text:'wishing you and your loved ones a blessed Ramadan Filled with joy, harmony and countless blessing',
      fontSize:13, color:'#444', lineHeight:1.7, label:'Message' },
    { id:uid(), type:'photo-square', x:0, y:290, w:230, h:200, label:'Photo', photoSlot:true },
    { id:uid(), type:'rect', x:360, y:488, w:180, h:3, fill:'#c62828', label:'Red Line' },
    { id:uid(), type:'rect', x:0, y:490, w:540, h:50, fill:'#1a1a1a', label:'Footer' },
    { id:uid(), type:'text', x:20, y:500, w:300, h:30, text:'𝕏 @yourhandle  f yourpage  📷 @yourhandle',
      fontSize:10, color:'#ffffff', label:'Social Links' },
    { id:uid(), type:'text', x:360, y:500, w:160, h:30, text:'📱 +000 000 0000',
      fontSize:11, fontWeight:'700', color:'#ffffff', textAlign:'right', label:'Phone' },
  ]
}

// ─── Shape Library ────────────────────────────────────────────────────────────
const SHAPES = [
  { type:'rect', label:'Rectangle', icon:'▬' },
  { type:'circle', label:'Circle', icon:'●' },
  { type:'triangle', label:'Triangle', icon:'▲' },
  { type:'star', label:'Star', icon:'★' },
  { type:'diamond', label:'Diamond', icon:'◆' },
  { type:'crescent', label:'Crescent', icon:'☽' },
  { type:'line', label:'Line', icon:'—' },
]

// ─── Render a single layer element ───────────────────────────────────────────
const RenderLayer = ({ layer, photoUrl, isSelected, onSelect, onDragStart, isPreview }) => {
  const style = {
    position: 'absolute',
    left: layer.x,
    top: layer.y,
    width: layer.w,
    height: layer.h,
    opacity: layer.opacity ?? 1,
    cursor: layer.locked ? 'default' : (isPreview ? 'default' : 'move'),
    userSelect: 'none',
    zIndex: layer.zIndex || 1,
  }

  if (isSelected && !layer.locked && !isPreview) {
    style.outline = '2px solid #4FC3F7'
    style.outlineOffset = '1px'
  }

  const handleMouseDown = (e) => {
    if (layer.locked || isPreview) return
    e.stopPropagation()
    onSelect(layer.id)
    onDragStart(e, layer.id)
  }

  if (layer.type === 'bg') {
    return (
      <div style={{ ...style, background: layer.fill, cursor: 'default' }}
        onMouseDown={handleMouseDown}/>
    )
  }

  if (layer.type === 'rect') {
    return (
      <div style={{
        ...style,
        background: layer.fill || '#D4A017',
        border: layer.stroke ? `1px solid ${layer.stroke}` : 'none',
        borderRadius: layer.radius || 0,
      }} onMouseDown={handleMouseDown}/>
    )
  }

  if (layer.type === 'circle') {
    return (
      <div style={{
        ...style,
        background: layer.fill || '#D4A017',
        borderRadius: '50%',
        border: layer.stroke ? `2px solid ${layer.stroke}` : 'none',
      }} onMouseDown={handleMouseDown}/>
    )
  }

  if (layer.type === 'triangle') {
    return (
      <div style={{ ...style, background: 'none', overflow: 'visible' }} onMouseDown={handleMouseDown}>
        <svg width={layer.w} height={layer.h} style={{ position: 'absolute', top: 0, left: 0 }}>
          <polygon points={`${layer.w/2},0 0,${layer.h} ${layer.w},${layer.h}`}
            fill={layer.fill || '#D4A017'} stroke={layer.stroke || 'none'} strokeWidth="2"/>
        </svg>
      </div>
    )
  }

  if (layer.type === 'star') {
    const cx = layer.w/2, cy = layer.h/2
    const R = Math.min(layer.w, layer.h)/2, r = R*0.4
    let pts = []
    for(let i=0;i<5;i++){
      const a1 = (i*72-90)*Math.PI/180
      const a2 = (i*72-90+36)*Math.PI/180
      pts.push(`${cx+R*Math.cos(a1)},${cy+R*Math.sin(a1)}`)
      pts.push(`${cx+r*Math.cos(a2)},${cy+r*Math.sin(a2)}`)
    }
    return (
      <div style={{ ...style, background: 'none' }} onMouseDown={handleMouseDown}>
        <svg width={layer.w} height={layer.h} style={{ position: 'absolute', top:0, left:0 }}>
          <polygon points={pts.join(' ')} fill={layer.fill||'#D4A017'} stroke={layer.stroke||'none'} strokeWidth="2"/>
        </svg>
      </div>
    )
  }

  if (layer.type === 'diamond') {
    const cx=layer.w/2, cy=layer.h/2
    return (
      <div style={{ ...style, background:'none' }} onMouseDown={handleMouseDown}>
        <svg width={layer.w} height={layer.h} style={{ position:'absolute',top:0,left:0 }}>
          <polygon points={`${cx},0 ${layer.w},${cy} ${cx},${layer.h} 0,${cy}`}
            fill={layer.fill||'#D4A017'} stroke={layer.stroke||'none'} strokeWidth="2"/>
        </svg>
      </div>
    )
  }

  if (layer.type === 'crescent') {
    const r = Math.min(layer.w, layer.h)/2
    return (
      <div style={{ ...style, background:'none' }} onMouseDown={handleMouseDown}>
        <svg width={layer.w} height={layer.h} style={{ position:'absolute',top:0,left:0 }}>
          <path d={`M ${layer.w*0.7} ${layer.h*0.15}
            A ${r*0.85} ${r*0.85} 0 1 1 ${layer.w*0.7} ${layer.h*0.85}
            A ${r*0.55} ${r*0.55} 0 1 0 ${layer.w*0.7} ${layer.h*0.15} Z`}
            fill={layer.fill||'#D4A017'}/>
        </svg>
      </div>
    )
  }

  if (layer.type === 'line') {
    return (
      <div style={{ ...style, background:'none' }} onMouseDown={handleMouseDown}>
        <svg width={layer.w} height={Math.max(layer.h,4)} style={{ position:'absolute',top:0,left:0 }}>
          <line x1="0" y1={Math.max(layer.h,4)/2} x2={layer.w} y2={Math.max(layer.h,4)/2}
            stroke={layer.fill||'#D4A017'} strokeWidth={layer.strokeWidth||3}/>
        </svg>
      </div>
    )
  }

  if (layer.type === 'divider') {
    return (
      <div style={{ ...style, background: layer.fill || '#D4A017' }} onMouseDown={handleMouseDown}/>
    )
  }

  if (layer.type === 'mosque') {
    return (
      <div style={{ ...style }} onMouseDown={handleMouseDown}>
        <MosqueSVG/>
      </div>
    )
  }

  if (layer.type === 'lantern') {
    return (
      <div style={{ ...style }} onMouseDown={handleMouseDown}>
        <LanternSVG size={layer.w} style={layer.flip ? { transform:'scaleX(-1)' } : {}}/>
      </div>
    )
  }

  if (layer.type === 'photo-circle') {
    return (
      <div style={{
        ...style,
        borderRadius: '50%',
        overflow: 'hidden',
        background: 'linear-gradient(135deg,#e0c88a,#f5dfa0)',
        border: '5px solid #D4A017',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 8px 32px rgba(212,160,23,0.3)',
      }} onMouseDown={handleMouseDown}>
        {photoUrl
          ? <img src={photoUrl} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', objectPosition:'top', pointerEvents:'none' }}/>
          : <div style={{ color:'#8a6a1a', textAlign:'center', pointerEvents:'none' }}>
              <div style={{ fontSize:48 }}>👤</div>
              <div style={{ fontSize:11, marginTop:4 }}>Upload Photo</div>
            </div>
        }
      </div>
    )
  }

  if (layer.type === 'photo-square') {
    return (
      <div style={{
        ...style,
        overflow: 'hidden',
        background: '#eee',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: '2px dashed #D4A017',
      }} onMouseDown={handleMouseDown}>
        {photoUrl
          ? <img src={photoUrl} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', objectPosition:'top', pointerEvents:'none' }}/>
          : <div style={{ color:'#999', fontSize:11, textAlign:'center', pointerEvents:'none' }}>
              <div style={{ fontSize:28 }}>📷</div>Upload
            </div>
        }
      </div>
    )
  }

  if (layer.type === 'text') {
    return (
      <div
        onMouseDown={handleMouseDown}
        style={{
          ...style,
          fontSize: layer.fontSize || 14,
          fontWeight: layer.fontWeight || '400',
          color: layer.color || '#1a1a1a',
          fontFamily: layer.fontFamily || 'inherit',
          fontStyle: layer.fontStyle || 'normal',
          textAlign: layer.textAlign || 'left',
          letterSpacing: layer.letterSpacing || 'normal',
          lineHeight: layer.lineHeight || 1.4,
          whiteSpace: 'pre-wrap',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: layer.textAlign === 'center' ? 'center' : layer.textAlign === 'right' ? 'flex-end' : 'flex-start',
        }}
      >
        <span>{layer.text}</span>
      </div>
    )
  }

  return null
}

// ─── Google Icon ──────────────────────────────────────────────────────────────
const GoogleIcon = () => (
  <svg className="google-icon" viewBox="0 0 24 24" style={{ width: 20, height: 20 }}>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
)

// ─── Auth Modal ───────────────────────────────────────────────────────────────
function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login')
  const [authType, setAuthType] = useState('google')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (window.google && authType === 'google') {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleSuccess,
      })
      window.google.accounts.id.renderButton(
        document.getElementById('googleSignInDiv'),
        { theme: 'outline', size: 'large', width: 350 }
      )
    }
  }, [authType])

  const handleGoogleSuccess = (response) => {
    const token = response.credential
    const payload = JSON.parse(atob(token.split('.')[1]))
    const user = {
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      provider: 'google'
    }
    AuthManager.setUser(user)
    onSuccess(user)
  }

  const handleEmailAuth = (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    setTimeout(() => {
      if (mode === 'signup') {
        if (!name || !email || !password) {
          setError('All fields are required')
          setLoading(false)
          return
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters')
          setLoading(false)
          return
        }
        const result = AuthManager.saveEmailUser(email, password, name)
        if (result.error) {
          setError(result.error)
          setLoading(false)
          return
        }
        const user = { email, name, picture: null, provider: 'email' }
        AuthManager.setUser(user)
        onSuccess(user)
      } else {
        if (!email || !password) {
          setError('Email and password are required')
          setLoading(false)
          return
        }
        const result = AuthManager.loginEmailUser(email, password)
        if (result.error) {
          setError(result.error)
          setLoading(false)
          return
        }
        AuthManager.setUser(result.user)
        onSuccess(result.user)
      }
      setLoading(false)
    }, 600)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-header">
          <div className="modal-title">Sign in to Download</div>
          <div className="modal-subtitle">Create your flyer and save it instantly</div>
        </div>
        <div className="modal-body">
          <div className="auth-tabs">
            <div className={`auth-tab ${authType==='google'?'active':''}`} onClick={()=>setAuthType('google')}>
              Google Sign-In
            </div>
            <div className={`auth-tab ${authType==='email'?'active':''}`} onClick={()=>setAuthType('email')}>
              Email & Password
            </div>
          </div>

          {authType === 'google' ? (
            <>
              <div id="googleSignInDiv" style={{display:'flex',justifyContent:'center',marginBottom:16}}></div>
              <div className="divider">or</div>
              <button className="google-btn" onClick={() => setAuthType('email')}>
                Continue with Email
              </button>
            </>
          ) : (
            <form onSubmit={handleEmailAuth}>
              <div style={{display:'flex',gap:8,marginBottom:16}}>
                <button type="button" className={`auth-tab ${mode==='login'?'active':''}`} onClick={()=>{setMode('login');setError('');}}>
                  Login
                </button>
                <button type="button" className={`auth-tab ${mode==='signup'?'active':''}`} onClick={()=>{setMode('signup');setError('');}}>
                  Sign Up
                </button>
              </div>

              {mode === 'signup' && (
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input type="text" className="form-input" placeholder="Enter your name"
                    value={name} onChange={e=>setName(e.target.value)} required/>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-input" placeholder="you@example.com"
                  value={email} onChange={e=>setEmail(e.target.value)} required/>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="form-input" placeholder="Enter password"
                  value={password} onChange={e=>setPassword(e.target.value)} required/>
                {error && <div className="form-error">{error}</div>}
              </div>

              <button type="submit" className="form-btn" disabled={loading}>
                {loading ? 'Please wait...' : mode==='signup' ? 'Create Account' : 'Sign In'}
              </button>

              <div className="divider">or</div>

              <div id="googleSignInDiv" style={{display:'flex',justifyContent:'center'}}></div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Download Confirm Modal ───────────────────────────────────────────────────
function DownloadConfirmModal({ onClose, onDownload, user, flyerPreview }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal download-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-header">
          <div className="modal-title">Ready to Download</div>
          <div className="modal-subtitle">Hi {user?.name?.split(' ')[0]}! Your flyer is ready</div>
        </div>
        <div className="modal-body">
          <div className="success-icon" style={{textAlign:'center',fontSize:48,marginBottom:12}}>✅</div>
          <div className="download-preview" style={{width:'100%',aspectRatio:'1',background:'#0a0a0a',borderRadius:8,overflow:'hidden',marginBottom:16,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <div style={{transform:'scale(0.5)',transformOrigin:'center',width:540,height:540}}>
              {flyerPreview}
            </div>
          </div>
          <div className="download-info" style={{textAlign:'center',marginBottom:20}}>
            <div className="download-filename" style={{fontSize:16,fontWeight:700,color:'#fff',marginBottom:4}}>ramadan-flyer.png</div>
            <div className="download-meta" style={{fontSize:12,color:'#888'}}>1080×1080px • High Quality • PNG</div>
          </div>
          <button className="form-btn" onClick={onDownload}>
            📥 Download Flyer
          </button>
          <div className="form-footer" style={{textAlign:'center',marginTop:16,fontSize:12,color:'#888'}}>
            <span style={{color:'#555'}}>Need changes?</span>{' '}
            <span className="form-link" onClick={onClose} style={{color:'#D4A017',cursor:'pointer',textDecoration:'none'}}>Go back to editor</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── User Menu ────────────────────────────────────────────────────────────────
function UserMenu({ user, onLogout }) {
  const [show, setShow] = useState(false)

  return (
    <div style={{position:'relative'}}>
      {user.picture ? (
        <img src={user.picture} alt="" className="user-avatar" onClick={()=>setShow(!show)}/>
      ) : (
        <div className="user-avatar" onClick={()=>setShow(!show)}
          style={{background:'#D4A017',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:14,fontWeight:700}}>
          {user.name?.[0]?.toUpperCase() || 'U'}
        </div>
      )}
      {show && (
        <div className="user-menu">
          <div className="user-menu-item" style={{cursor:'default',opacity:0.7}}>
            <span>👤</span>
            <div>
              <div style={{fontWeight:600,color:'#fff',fontSize:12}}>{user.name}</div>
              <div style={{fontSize:10,color:'#666'}}>{user.email}</div>
            </div>
          </div>
          <div className="user-menu-divider"/>
          <div className="user-menu-item" onClick={()=>{onLogout();setShow(false);}}>
            <span>🚪</span> Sign Out
          </div>
        </div>
      )}
      {show && <div style={{position:'fixed',inset:0,zIndex:9998}} onClick={()=>setShow(false)}/>}
    </div>
  )
}

// ─── Color Presets ────────────────────────────────────────────────────────────
const COLOR_PRESETS = [
  '#1a1a1a','#ffffff','#D4A017','#C9921A','#006B3F',
  '#FCD116','#EF3340','#1b5e20','#2e7d32','#c62828',
  '#0f3460','#4FC3F7','#FF6B6B','#A8E6CF','#FFD93D',
]

const FONT_OPTIONS = [
  'Georgia, serif','Arial, sans-serif','Verdana, sans-serif',
  "'Times New Roman', serif","'Courier New', monospace",
  'Impact, fantasy','Trebuchet MS, sans-serif','Palatino Linotype, serif',
]

// ─── Sidebar Panels ───────────────────────────────────────────────────────────
const LayerPanel = ({ layers, selectedId, setSelectedId, setLayers }) => {
  const move = (idx, dir) => {
    const arr = [...layers]
    const to = idx + dir
    if (to < 0 || to >= arr.length) return
    ;[arr[idx], arr[to]] = [arr[to], arr[idx]]
    setLayers(arr)
  }
  const del = (id) => {
    const l = layers.find(l=>l.id===id)
    if (l?.locked) return
    setLayers(layers.filter(l=>l.id!==id))
    setSelectedId(null)
  }

  return (
    <div className="panel">
      <div className="panel-title">Layers</div>
      <div className="layer-list">
        {[...layers].reverse().map((l, ri) => {
          const idx = layers.length - 1 - ri
          return (
            <div key={l.id}
              className={`layer-item ${selectedId === l.id ? 'active' : ''} ${l.locked ? 'locked' : ''}`}
              onClick={() => setSelectedId(l.id)}>
              <span className="layer-icon">
                {l.type === 'text' ? '𝑻' : l.type === 'rect' ? '▬' : l.type === 'circle' ? '●' :
                 l.type === 'lantern' ? '🏮' : l.type === 'mosque' ? '🕌' :
                 l.type.startsWith('photo') ? '📷' : l.type === 'bg' ? '🖼' : '◆'}
              </span>
              <span className="layer-name">{l.label || l.type}</span>
              <div className="layer-actions" onClick={e=>e.stopPropagation()}>
                <button title="Move up" onClick={()=>move(idx,1)}>↑</button>
                <button title="Move down" onClick={()=>move(idx,-1)}>↓</button>
                {!l.locked && <button title="Delete" className="del" onClick={()=>del(l.id)}>×</button>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const PropertiesPanel = ({ layer, onChange }) => {
  if (!layer) return (
    <div className="panel">
      <div className="panel-title">Properties</div>
      <div className="panel-empty">Select an element to edit its properties</div>
    </div>
  )

  const set = (k, v) => onChange({ ...layer, [k]: v })

  return (
    <div className="panel">
      <div className="panel-title">Properties — <span style={{color:'#D4A017',fontSize:11}}>{layer.label||layer.type}</span></div>
      <div className="prop-scroll">

        {/* Position & Size */}
        <div className="prop-section">
          <div className="prop-section-label">Position & Size</div>
          <div className="prop-grid4">
            {[['X','x'],['Y','y'],['W','w'],['H','h']].map(([lbl,k])=>(
              <label key={k}>
                <span>{lbl}</span>
                <input type="number" value={Math.round(layer[k])} onChange={e=>set(k,+e.target.value)}/>
              </label>
            ))}
          </div>
        </div>

        {/* Text properties */}
        {layer.type === 'text' && <>
          <div className="prop-section">
            <div className="prop-section-label">Text</div>
            <textarea className="prop-textarea" rows={3} value={layer.text}
              onChange={e=>set('text',e.target.value)}/>
          </div>
          <div className="prop-section">
            <div className="prop-section-label">Typography</div>
            <label className="prop-row">
              <span>Font</span>
              <select value={layer.fontFamily||'inherit'} onChange={e=>set('fontFamily',e.target.value)}>
                {FONT_OPTIONS.map(f=><option key={f} value={f}>{f.split(',')[0]}</option>)}
              </select>
            </label>
            <label className="prop-row">
              <span>Size</span>
              <input type="number" value={layer.fontSize||14} onChange={e=>set('fontSize',+e.target.value)}/>
            </label>
            <label className="prop-row">
              <span>Weight</span>
              <select value={layer.fontWeight||'400'} onChange={e=>set('fontWeight',e.target.value)}>
                {['100','300','400','600','700','800','900'].map(w=><option key={w}>{w}</option>)}
              </select>
            </label>
            <label className="prop-row">
              <span>Style</span>
              <select value={layer.fontStyle||'normal'} onChange={e=>set('fontStyle',e.target.value)}>
                <option value="normal">Normal</option>
                <option value="italic">Italic</option>
              </select>
            </label>
            <label className="prop-row">
              <span>Align</span>
              <div className="align-btns">
                {['left','center','right'].map(a=>(
                  <button key={a} className={layer.textAlign===a?'active':''} onClick={()=>set('textAlign',a)}>
                    {a==='left'?'⬅':a==='center'?'⬆':'➡'}
                  </button>
                ))}
              </div>
            </label>
            <label className="prop-row">
              <span>Letter Spacing</span>
              <input type="number" step="0.5" value={layer.letterSpacing||0} onChange={e=>set('letterSpacing',+e.target.value)}/>
            </label>
            <label className="prop-row">
              <span>Line Height</span>
              <input type="number" step="0.1" value={layer.lineHeight||1.4} onChange={e=>set('lineHeight',+e.target.value)}/>
            </label>
            <div className="prop-section-label" style={{marginTop:8}}>Text Color</div>
            <ColorPicker value={layer.color||'#1a1a1a'} onChange={v=>set('color',v)}/>
          </div>
        </>}

        {/* Fill color */}
        {layer.type !== 'text' && layer.type !== 'bg' && layer.type !== 'mosque' &&
         layer.type !== 'lantern' && !layer.type.startsWith('photo') && (
          <div className="prop-section">
            <div className="prop-section-label">Fill Color</div>
            <ColorPicker value={layer.fill||'#D4A017'} onChange={v=>set('fill',v)}/>
          </div>
        )}

        {/* Stroke */}
        {['rect','circle','triangle','star','diamond','line'].includes(layer.type) && (
          <div className="prop-section">
            <div className="prop-section-label">Stroke Color</div>
            <ColorPicker value={layer.stroke||'#000000'} onChange={v=>set('stroke',v)}/>
            {layer.type === 'line' && (
              <label className="prop-row" style={{marginTop:6}}>
                <span>Thickness</span>
                <input type="number" min="1" value={layer.strokeWidth||3} onChange={e=>set('strokeWidth',+e.target.value)}/>
              </label>
            )}
          </div>
        )}

        {/* Opacity */}
        <div className="prop-section">
          <div className="prop-section-label">Opacity</div>
          <div className="prop-row">
            <input type="range" min="0" max="1" step="0.05"
              value={layer.opacity??1} onChange={e=>set('opacity',+e.target.value)}
              style={{flex:1}}/>
            <span style={{color:'#aaa',fontSize:11,minWidth:32}}>{Math.round((layer.opacity??1)*100)}%</span>
          </div>
        </div>

        {/* Border radius for rect */}
        {layer.type === 'rect' && (
          <div className="prop-section">
            <div className="prop-section-label">Border Radius</div>
            <input type="number" min="0" value={layer.radius||0} onChange={e=>set('radius',+e.target.value)}
              className="prop-input-full"/>
          </div>
        )}

        {/* Flip for lantern */}
        {layer.type === 'lantern' && (
          <div className="prop-section">
            <label className="prop-row">
              <span>Flip Horizontal</span>
              <input type="checkbox" checked={!!layer.flip} onChange={e=>set('flip',e.target.checked)}/>
            </label>
          </div>
        )}
      </div>
    </div>
  )
}

const ColorPicker = ({ value, onChange }) => (
  <div className="color-picker">
    <div className="color-presets">
      {COLOR_PRESETS.map(c=>(
        <div key={c} className="color-swatch" style={{ background:c, outline: value===c?'2px solid #4FC3F7':'none' }}
          onClick={()=>onChange(c)}/>
      ))}
    </div>
    <div className="color-custom">
      <input type="color" value={value.startsWith('#')?value:'#D4A017'} onChange={e=>onChange(e.target.value)}/>
      <input type="text" value={value} onChange={e=>onChange(e.target.value)} placeholder="#D4A017"/>
    </div>
  </div>
)

const ShapePanel = ({ onAdd }) => (
  <div className="panel">
    <div className="panel-title">Add Elements</div>
    <div className="shapes-grid">
      {SHAPES.map(s=>(
        <button key={s.type} className="shape-btn" onClick={()=>onAdd(s.type)}>
          <span className="shape-icon">{s.icon}</span>
          <span className="shape-label">{s.label}</span>
        </button>
      ))}
      <button className="shape-btn" onClick={()=>onAdd('text')}>
        <span className="shape-icon">T</span>
        <span className="shape-label">Text</span>
      </button>
      <button className="shape-btn" onClick={()=>onAdd('lantern')}>
        <span className="shape-icon">🏮</span>
        <span className="shape-label">Lantern</span>
      </button>
      <button className="shape-btn" onClick={()=>onAdd('crescent')}>
        <span className="shape-icon">☽</span>
        <span className="shape-label">Crescent</span>
      </button>
    </div>
  </div>
)

// ─── Home Screen ──────────────────────────────────────────────────────────────
const HomeScreen = ({ onSelect }) => (
  <div className="home">
    <div className="hero">
      <span className="hero-moon">🌙</span>
      <h1>Ramadan Flyer Studio</h1>
      <p>Fully customizable flyer builder — drag, resize, recolor, and add shapes</p>
    </div>
    <div className="tgrid">
      {[
        { id:1, label:'Person Spotlight', hint:'Photo • Lanterns • Mosque' },
        { id:2, label:'Business Promo', hint:'Logo • Services • Contact' },
        { id:3, label:'Elegant Minimal', hint:'Photo • Lantern • Social' },
      ].map(t => (
        <div key={t.id} className="tcard" onClick={() => onSelect(t.id)}>
          <div className="tcard-preview">
            <div style={{ transform:'scale(0.37)', transformOrigin:'top left',
              width:540, height:540, pointerEvents:'none' }}>
              <FlyerCanvas layers={getDefaultLayers(t.id)} photoUrl={null} isPreview={true}/>
            </div>
          </div>
          <div className="tcard-body">
            <strong>{t.label}</strong>
            <span>{t.hint}</span>
            <button>Open in Editor →</button>
          </div>
        </div>
      ))}
    </div>
  </div>
)

// ─── Flyer Canvas ─────────────────────────────────────────────────────────────
const FlyerCanvas = ({ layers, photoUrl, selectedId, onSelect, onDragStart, isPreview }) => (
  <div style={{ width:540, height:540, position:'relative', overflow:'hidden', background:'#fff' }}>
    {layers.map(l => (
      <RenderLayer key={l.id} layer={l} photoUrl={l.photoSlot ? photoUrl : null}
        isSelected={selectedId === l.id} onSelect={onSelect||(()=>{})}
        onDragStart={onDragStart||(() =>{})} isPreview={isPreview}/>
    ))}
  </div>
)

// ─── Main Editor ──────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState('home')
  const [templateId, setTemplateId] = useState(null)
  const [layers, setLayers] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [photoUrl, setPhotoUrl] = useState(null)
  const [sideTab, setSideTab] = useState('layers')
  const [user, setUser] = useState(AuthManager.getUser())
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showDownloadModal, setShowDownloadModal] = useState(false)
  const flyerRef = useRef(null)
  const dragState = useRef(null)
  const canvasRef = useRef(null)

  const selectedLayer = layers.find(l => l.id === selectedId)

  useEffect(() => {
    // Load Google Sign-In script
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    document.body.appendChild(script)
    return () => document.body.removeChild(script)
  }, [])

  const openTemplate = (id) => {
    setTemplateId(id)
    setLayers(getDefaultLayers(id))
    setSelectedId(null)
    setPhotoUrl(null)
    setScreen('editor')
  }

  // ── Drag handling ──────────────────────────────────────────────────────────
  const handleDragStart = useCallback((e, id) => {
    const layer = layers.find(l => l.id === id)
    if (!layer || layer.locked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    dragState.current = {
      id,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: layer.x,
      startY: layer.y,
      canvasLeft: rect?.left || 0,
      canvasTop: rect?.top || 0,
      scale: (rect?.width || 540) / 540,
    }
    e.preventDefault()
  }, [layers])

  useEffect(() => {
    const onMove = (e) => {
      if (!dragState.current) return
      const { id, startMouseX, startMouseY, startX, startY, scale } = dragState.current
      const dx = (e.clientX - startMouseX) / scale
      const dy = (e.clientY - startMouseY) / scale
      setLayers(prev => prev.map(l => l.id === id
        ? { ...l, x: Math.round(startX + dx), y: Math.round(startY + dy) }
        : l
      ))
    }
    const onUp = () => { dragState.current = null }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [])

  // ── Update layer ──────────────────────────────────────────────────────────
  const updateLayer = (updated) => {
    setLayers(prev => prev.map(l => l.id === updated.id ? updated : l))
  }

  // ── Add shape ─────────────────────────────────────────────────────────────
  const addShape = (type) => {
    const defaults = {
      rect: { w:120, h:60, fill:'#D4A017', label:'Rectangle' },
      circle: { w:80, h:80, fill:'#D4A017', label:'Circle' },
      triangle: { w:100, h:100, fill:'#D4A017', label:'Triangle' },
      star: { w:80, h:80, fill:'#D4A017', label:'Star' },
      diamond: { w:80, h:80, fill:'#D4A017', label:'Diamond' },
      crescent: { w:80, h:80, fill:'#D4A017', label:'Crescent' },
      line: { w:200, h:4, fill:'#D4A017', strokeWidth:3, label:'Line' },
      text: { w:200, h:40, text:'New Text', fontSize:24, fontWeight:'700', color:'#1a1a1a',
        textAlign:'center', fontFamily:'Georgia, serif', label:'Text' },
      lantern: { w:80, h:112, label:'Lantern' },
    }
    const d = defaults[type] || {}
    const newLayer = { id:uid(), type, x:160, y:160, ...d }
    setLayers(prev => [...prev, newLayer])
    setSelectedId(newLayer.id)
    setSideTab('props')
  }

  // ── Photo upload ──────────────────────────────────────────────────────────
  const handlePhoto = (e) => {
    const f = e.target.files[0]
    if (f) setPhotoUrl(URL.createObjectURL(f))
  }

  // ── Download ──────────────────────────────────────────────────────────────
  const handleDownloadClick = () => {
    if (!user) {
      setShowAuthModal(true)
    } else {
      setShowDownloadModal(true)
    }
  }

  const handleDownload = () => {
    const node = flyerRef.current
    if (!node) return
    import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.esm.js')
      .then(m => m.default(node, { scale:2, useCORS:true, allowTaint:true }))
      .then(canvas => {
        const a = document.createElement('a')
        a.download = 'ramadan-flyer.png'
        a.href = canvas.toDataURL('image/png')
        a.click()
        setShowDownloadModal(false)
      })
      .catch(() => alert('Right-click the flyer preview and Save as image.'))
  }

  const handleAuthSuccess = (userData) => {
    setUser(userData)
    setShowAuthModal(false)
    setTimeout(() => setShowDownloadModal(true), 300)
  }

  const handleLogout = () => {
    AuthManager.logout()
    setUser(null)
  }

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (!selectedId || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const STEP = e.shiftKey ? 10 : 1
      const layer = layers.find(l => l.id === selectedId)
      if (!layer || layer.locked) return
      let dx=0, dy=0
      if (e.key === 'ArrowLeft') dx=-STEP
      if (e.key === 'ArrowRight') dx=STEP
      if (e.key === 'ArrowUp') dy=-STEP
      if (e.key === 'ArrowDown') dy=STEP
      if (e.key === 'Delete' || e.key === 'Backspace') {
        setLayers(prev => prev.filter(l => l.id !== selectedId))
        setSelectedId(null)
        return
      }
      if (dx || dy) {
        e.preventDefault()
        setLayers(prev => prev.map(l => l.id === selectedId ? {...l, x:l.x+dx, y:l.y+dy} : l))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, layers])

  if (screen === 'home') return <HomeScreen onSelect={openTemplate}/>

  return (
    <div className="editor">
      {/* Top Bar */}
      <div className="etop">
        <button className="ebtn-back" onClick={() => setScreen('home')}>← Templates</button>
        <div className="etop-center">
          <span className="etop-title">
            {templateId===1?'Person Spotlight':templateId===2?'Business Promo':'Elegant Minimal'}
          </span>
          <span className="etop-hint">Drag to move • Arrow keys • Delete key</span>
        </div>
        <div className="etop-right">
          <label className="ebtn-upload">
            📸 Upload Photo
            <input type="file" accept="image/*" onChange={handlePhoto} style={{display:'none'}}/>
          </label>
          <button className="ebtn-dl" onClick={handleDownloadClick}>
            {user ? '📥 Download' : '🔒 Sign In to Download'}
          </button>
          {user && <UserMenu user={user} onLogout={handleLogout}/>}
        </div>
      </div>

      <div className="ebody">
        {/* Left Sidebar */}
        <div className="sidebar left-sidebar">
          <div className="tab-bar">
            {[['layers','Layers'],['shapes','+ Add'],['props','Props']].map(([k,l])=>(
              <button key={k} className={`tab-btn ${sideTab===k?'active':''}`} onClick={()=>setSideTab(k)}>{l}</button>
            ))}
          </div>
          {sideTab === 'layers' && (
            <LayerPanel layers={layers} selectedId={selectedId}
              setSelectedId={(id)=>{setSelectedId(id);setSideTab('props')}}
              setLayers={setLayers}/>
          )}
          {sideTab === 'shapes' && <ShapePanel onAdd={(t)=>{addShape(t)}}/>}
          {sideTab === 'props' && (
            <PropertiesPanel layer={selectedLayer} onChange={updateLayer}/>
          )}
        </div>

        {/* Canvas */}
        <div className="epreview" onClick={() => setSelectedId(null)}>
          <div ref={canvasRef} style={{ position:'relative', display:'inline-block',
            boxShadow:'0 20px 60px rgba(0,0,0,0.5)', borderRadius:4 }}
            onClick={e => e.stopPropagation()}>
            <div ref={flyerRef}>
              <FlyerCanvas
                layers={layers}
                photoUrl={photoUrl}
                selectedId={selectedId}
                onSelect={id=>{setSelectedId(id);setSideTab('props')}}
                onDragStart={handleDragStart}
              />
            </div>
            {/* Selection handles */}
            {selectedLayer && !selectedLayer.locked && (
              <SelectionHandles layer={selectedLayer} onResize={(k,v)=>updateLayer({...selectedLayer,[k]:v})}/>
            )}
          </div>
          <div className="canvas-info">
            {selectedLayer && !selectedLayer.locked && (
              <span className="canvas-info-text">
                {selectedLayer.label} — x:{Math.round(selectedLayer.x)} y:{Math.round(selectedLayer.y)} w:{Math.round(selectedLayer.w)} h:{Math.round(selectedLayer.h)}
              </span>
            )}
          </div>
          <button className="ebtn-dl-lg" onClick={handleDownloadClick}>
            {user ? '📥 Download Flyer as PNG' : '🔒 Sign In to Download'}
          </button>
        </div>
      </div>

      {showAuthModal && (
        <AuthModal onClose={()=>setShowAuthModal(false)} onSuccess={handleAuthSuccess}/>
      )}

      {showDownloadModal && user && (
        <DownloadConfirmModal
          onClose={()=>setShowDownloadModal(false)}
          onDownload={handleDownload}
          user={user}
          flyerPreview={<FlyerCanvas layers={layers} photoUrl={photoUrl} isPreview={true}/>}
        />
      )}
    </div>
  )
}

// ─── Selection / Resize Handles ───────────────────────────────────────────────
const SelectionHandles = ({ layer, onResize }) => {
  const handleSize = 8
  const handles = [
    { cursor:'se-resize', side:'se', x:layer.x+layer.w-handleSize/2, y:layer.y+layer.h-handleSize/2 },
    { cursor:'e-resize',  side:'e',  x:layer.x+layer.w-handleSize/2, y:layer.y+layer.h/2-handleSize/2 },
    { cursor:'s-resize',  side:'s',  x:layer.x+layer.w/2-handleSize/2, y:layer.y+layer.h-handleSize/2 },
  ]

  const startResize = (e, side) => {
    e.stopPropagation()
    e.preventDefault()
    const startX = e.clientX, startY = e.clientY
    const startW = layer.w, startH = layer.h

    const onMove = (e) => {
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (side === 'se') onResize('w', Math.max(20, startW+dx)), onResize('h', Math.max(10, startH+dy))
      else if (side === 'e') onResize('w', Math.max(20, startW+dx))
      else if (side === 's') onResize('h', Math.max(10, startH+dy))
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <>
      {handles.map(h => (
        <div key={h.side} onMouseDown={e=>startResize(e,h.side)}
          style={{
            position:'absolute', left:h.x, top:h.y,
            width:handleSize, height:handleSize,
            background:'#4FC3F7', border:'1.5px solid #fff',
            borderRadius:2, cursor:h.cursor, zIndex:999, pointerEvents:'all',
          }}/>
      ))}
    </>
  )
}