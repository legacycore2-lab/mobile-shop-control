import { useState } from 'react'
import { Eye, EyeOff, LogIn, ShoppingBag, BarChart3, Package, Users, Shield } from 'lucide-react'
import { signIn, enterDemoMode } from '@/lib/auth'
import { isConfigured } from '@/lib/supabase'

const FEATURES = [
  { icon: ShoppingBag, text: 'إدارة المبيعات والمشتريات' },
  { icon: Package,     text: 'متابعة المخزون والأجهزة'   },
  { icon: BarChart3,   text: 'تقارير وأرباح دقيقة'       },
  { icon: Users,       text: 'صلاحيات متعددة للمستخدمين' },
]

export function LoginPage() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(false)
  const [forgot,   setForgot]   = useState(false)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
    } catch {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg) } }
        @keyframes glow    { 0%,100%{opacity:.6} 50%{opacity:1} }
        @keyframes floatY  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-14px)} }
        .ms-inp {
          width:100%; height:48px;
          background:color-mix(in srgb,var(--text) 5%,transparent);
          border:1px solid var(--border);
          border-radius:10px;
          color:var(--text); font-size:14px;
          font-family:inherit; outline:none;
          transition:border-color .2s, box-shadow .2s;
        }
        .ms-inp::placeholder { color:var(--muted); }
        .ms-inp:focus {
          border-color:color-mix(in srgb,var(--accent) 70%,transparent);
          box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 15%,transparent);
          background:color-mix(in srgb,var(--accent) 8%,transparent);
        }
      `}</style>

      <div dir="rtl" style={{
        minHeight:'100vh', display:'flex', flexDirection:'column',
        background:'var(--bg)', fontFamily:"'Segoe UI',system-ui,sans-serif",
      }}>

        {/* ══ BRAND PANEL ══ */}
        <div style={{
          position:'relative', overflow:'hidden',
          display:'flex', flexDirection:'column',
          padding:'clamp(28px,4vw,52px) clamp(20px,4vw,48px)',
          minHeight:'clamp(280px,40vw,100vh)',
          background:'linear-gradient(140deg,var(--surface) 0%,var(--surface-2) 50%,var(--bg) 100%)',
          flex:'0 0 auto',
        }}
          className="lg:w-[52%] lg:min-h-screen"
        >
          {/* Glow orbs */}
          <div style={{ position:'absolute', top:'30%', left:'40%', width:320, height:320, borderRadius:'50%', background:'radial-gradient(circle,color-mix(in srgb,var(--accent) 35%,transparent) 0%,transparent 65%)', filter:'blur(40px)', animation:'glow 4s ease-in-out infinite', pointerEvents:'none' }}/>
          <div style={{ position:'absolute', bottom:'10%', right:'5%', width:200, height:200, borderRadius:'50%', background:'radial-gradient(circle,color-mix(in srgb,var(--accent-2) 20%,transparent) 0%,transparent 70%)', filter:'blur(30px)', pointerEvents:'none' }}/>
          {/* Grid */}
          <div style={{ position:'absolute', inset:0, pointerEvents:'none', opacity:.03, backgroundImage:'linear-gradient(var(--text) 1px,transparent 1px),linear-gradient(90deg,var(--text) 1px,transparent 1px)', backgroundSize:'40px 40px' }}/>

          {/* Phone shapes — large screens only */}
          <div className="hidden lg:block">
            <div style={{ position:'absolute', bottom:0, left:'50%', transform:'translateX(-50%)', animation:'floatY 5s ease-in-out infinite', zIndex:1 }}>
              <div style={{ width:160, height:300, borderRadius:28, background:'linear-gradient(160deg,var(--surface),var(--surface-2),var(--surface))', border:'2px solid color-mix(in srgb,var(--accent) 50%,transparent)', boxShadow:'0 0 60px color-mix(in srgb,var(--accent) 40%,transparent)', display:'flex', flexDirection:'column' }}>
                <div style={{ display:'flex', justifyContent:'center', padding:'12px 0 8px', gap:4 }}>
                  {[0,1,2].map(i => <div key={i} style={{ width:8, height:8, borderRadius:'50%', background:'color-mix(in srgb,var(--scrim) 60%,transparent)', border:'1px solid var(--border)' }}/>)}
                </div>
                <div style={{ flex:1, margin:'0 8px 8px', borderRadius:16, background:'linear-gradient(160deg,color-mix(in srgb,var(--accent) 20%,transparent),color-mix(in srgb,var(--accent-2) 10%,transparent))', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <div style={{ textAlign:'center' }}>
                    <div style={{ width:36, height:36, borderRadius:10, background:'var(--accent)', margin:'0 auto 8px', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <ShoppingBag size={18} color="var(--on-accent)"/>
                    </div>
                    <div style={{ width:60, height:3, borderRadius:2, background:'color-mix(in srgb,var(--text) 15%,transparent)', margin:'0 auto 5px' }}/>
                    <div style={{ width:42, height:2, borderRadius:2, background:'color-mix(in srgb,var(--text) 8%,transparent)', margin:'0 auto' }}/>
                  </div>
                </div>
                <div style={{ width:40, height:3, borderRadius:2, background:'color-mix(in srgb,var(--text) 15%,transparent)', margin:'8px auto' }}/>
              </div>
              <div style={{ position:'absolute', right:-70, bottom:20, width:120, height:220, borderRadius:22, background:'linear-gradient(160deg,var(--surface),var(--surface-2))', border:'1.5px solid color-mix(in srgb,var(--accent) 35%,transparent)', boxShadow:'0 0 30px color-mix(in srgb,var(--accent) 25%,transparent)' }}>
                <div style={{ margin:'10px 7px 0', height:160, borderRadius:14, background:'color-mix(in srgb,var(--accent) 10%,transparent)', border:'1px solid color-mix(in srgb,var(--accent) 15%,transparent)' }}/>
                <div style={{ width:30, height:2, borderRadius:2, background:'color-mix(in srgb,var(--text) 10%,transparent)', margin:'8px auto' }}/>
              </div>
            </div>
          </div>

          {/* Logo */}
          <div style={{ position:'relative', zIndex:10, display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:44, height:44, borderRadius:14, background:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 8px 24px color-mix(in srgb,var(--accent) 50%,transparent)', flexShrink:0 }}>
              <ShoppingBag size={22} color="var(--on-accent)"/>
            </div>
            <div>
              <p style={{ color:'var(--text)', fontWeight:800, fontSize:20, lineHeight:1, letterSpacing:'-0.02em' }}>
                MOBILE <span style={{ color:'var(--accent)' }}>STORE</span>
              </p>
              <p style={{ color:'var(--muted)', fontSize:11, marginTop:3 }}>إدارة متجرك في مكان واحد</p>
            </div>
          </div>

          {/* Headline + Features — visible on md+ */}
          <div style={{ position:'relative', zIndex:10, marginTop:'auto', paddingTop:24 }}>
            <h1 className="hidden sm:block" style={{ color:'var(--text)', fontWeight:800, fontSize:'clamp(22px,3.5vw,40px)', lineHeight:1.35, marginBottom:20, textShadow:'0 2px 20px color-mix(in srgb,var(--accent) 30%,transparent)' }}>
              سيطر على كل جهاز<br/>
              <span style={{ background:'linear-gradient(90deg,var(--accent),var(--accent-2))', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
                من الشراء للبيع
              </span>
            </h1>
            <div className="hidden sm:flex" style={{ flexDirection:'column', gap:14 }}>
              {FEATURES.map(({ icon: Icon, text }) => (
                <div key={text} style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:32, height:32, borderRadius:9, flexShrink:0, background:'color-mix(in srgb,var(--accent) 15%,transparent)', border:'1px solid color-mix(in srgb,var(--accent) 25%,transparent)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <Icon size={15} color="var(--accent)"/>
                  </div>
                  <p style={{ color:'var(--text)', fontSize:14 }}>{text}</p>
                </div>
              ))}
            </div>
          </div>

          <p style={{ position:'relative', zIndex:10, color:'var(--muted)', fontSize:11, marginTop:28 }}>
            © {new Date().getFullYear()} Mobile Store — All rights reserved
          </p>
        </div>

        {/* ══ FORM PANEL ══ */}
        <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:'clamp(32px,5vw,48px) clamp(20px,5vw,48px)' }}>
          <div style={{ width:'100%', maxWidth:400 }}>

            <div style={{ textAlign:'center', marginBottom:28 }}>
              <h2 style={{ color:'var(--text)', fontWeight:800, fontSize:'clamp(22px,3vw,30px)', marginBottom:6 }}>مرحباً بك</h2>
              <p style={{ color:'var(--muted)', fontSize:14 }}>سجل دخولك للمتابعة</p>
            </div>

            {/* Demo banner */}
            {!isConfigured && (
              <div style={{ marginBottom:20, borderRadius:14, background:'linear-gradient(135deg,color-mix(in srgb,var(--accent) 10%,transparent),color-mix(in srgb,var(--accent) 10%,transparent))', border:'1px solid color-mix(in srgb,var(--accent) 25%,transparent)', padding:16 }}>
                <p style={{ color:'var(--accent)', fontSize:13, fontWeight:600, marginBottom:8 }}>⚡ وضع العرض التجريبي</p>
                <p style={{ color:'var(--muted)', fontSize:12, marginBottom:12, lineHeight:1.6 }}>جرّب كل مميزات النظام بدون بيانات حقيقية</p>
                <button onClick={enterDemoMode} style={{ width:'100%', height:38, borderRadius:10, background:'var(--accent)', color:'var(--on-accent)', fontSize:13, fontWeight:600, border:'none', cursor:'pointer', boxShadow:'0 4px 12px color-mix(in srgb,var(--accent) 40%,transparent)' }}>
                  دخول تجريبي
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>

              <div style={{ position:'relative' }}>
                <span style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', color:'var(--muted)', display:'flex' }}>
                  <Users size={16}/>
                </span>
                <input className="ms-inp" type="email" placeholder="البريد الإلكتروني" value={email}
                  onChange={e => setEmail(e.target.value)} required disabled={!isConfigured}
                  style={{ paddingRight:44, paddingLeft:14 }}/>
              </div>

              <div style={{ position:'relative' }}>
                <span style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', color:'var(--muted)', display:'flex' }}>
                  <Shield size={16}/>
                </span>
                <input className="ms-inp" type={showPass ? 'text' : 'password'} placeholder="كلمة المرور"
                  value={password} onChange={e => setPassword(e.target.value)} required disabled={!isConfigured}
                  style={{ paddingRight:44, paddingLeft:44 }}/>
                <button type="button" onClick={() => setShowPass(v => !v)}
                  style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'var(--muted)', background:'none', border:'none', cursor:'pointer', display:'flex' }}>
                  {showPass ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>

              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <label style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }}>
                  <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}
                    style={{ width:16, height:16, accentColor:'var(--accent)', cursor:'pointer' }}/>
                  <span style={{ color:'var(--muted)', fontSize:13 }}>تذكرني</span>
                </label>
                <button type="button" aria-expanded={forgot} onClick={() => setForgot(v => !v)} style={{ color:'var(--accent)', fontSize:13, background:'none', border:'none', cursor:'pointer' }}>
                  نسيت كلمة المرور؟
                </button>
              </div>

              {forgot && (
                <div role="status" style={{ background:'color-mix(in srgb,var(--accent) 10%,transparent)', border:'1px solid color-mix(in srgb,var(--accent) 30%,transparent)', borderRadius:10, padding:'10px 14px', color:'var(--accent)', fontSize:13, lineHeight:1.7 }}>
                  كلّم صاحب المحل يغيّرلك كلمة المرور، وبعدها ادخل بالجديدة.
                </div>
              )}

              {error && (
                <div style={{ background:'color-mix(in srgb,var(--danger) 10%,transparent)', border:'1px solid color-mix(in srgb,var(--danger) 30%,transparent)', borderRadius:10, padding:'10px 14px', color:'var(--danger)', fontSize:13 }}>
                  {error}
                </div>
              )}

              <button type="submit" disabled={!isConfigured || loading} style={{ width:'100%', height:50, borderRadius:12, border:'none', cursor: loading ? 'not-allowed' : 'pointer', fontSize:16, fontWeight:700, color:'var(--on-accent)', background:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 6px 24px color-mix(in srgb,var(--accent) 45%,transparent)', opacity: (!isConfigured && false) || loading ? 0.7 : 1, marginTop:4 }}>
                {loading
                  ? <span style={{ width:20, height:20, border:'2px solid color-mix(in srgb,var(--on-accent) 30%,transparent)', borderTopColor:'var(--on-accent)', borderRadius:'50%', animation:'spin .7s linear infinite', display:'inline-block' }}/>
                  : <><LogIn size={18}/> تسجيل الدخول</>
                }
              </button>
            </form>

            <p style={{ textAlign:'center', color:'var(--muted)', fontSize:12, marginTop:28 }}>
              © {new Date().getFullYear()} Mobile Store — All rights reserved
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
