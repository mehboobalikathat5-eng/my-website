import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { doc, getDoc } from 'firebase/firestore'
import { useSiteLanguage } from '@/App'
import { ArrowLeft, Camera, Check, LockKeyhole, Phone, Share2, Star } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { db, getFirebaseErrorMessage } from '@/lib/firebase'
import { getTradeLabel, type PublicWorkerProfile } from '@/lib/workers'

type DemoWorker = { name: string; trade: 'Mason' | 'Helper' | 'Contractor'; state: string; district: string; panchayatSamiti: string; gramPanchayat: string }
const demoWorkers: Record<string, DemoWorker> = {
  'ravi-kumar': { name: 'Ravi Kumar (रवि कुमार)', trade: 'Mason', state: 'Rajasthan (राजस्थान)', district: 'Bhilwara (भीलवाड़ा)', panchayatSamiti: 'Asind (आसीन्द)', gramPanchayat: 'Barana (बराणा)' },
  'mohan-singh': { name: 'Mohan Singh (मोहन सिंह)', trade: 'Helper', state: 'Rajasthan (राजस्थान)', district: 'Bhilwara (भीलवाड़ा)', panchayatSamiti: 'Asind (आसीन्द)', gramPanchayat: 'Sulwada (सुलवाड़ा)' },
  'suresh-yadav': { name: 'Suresh Yadav (सुरेश यादव)', trade: 'Contractor', state: 'Rajasthan (राजस्थान)', district: 'Bhilwara (भीलवाड़ा)', panchayatSamiti: 'Kareda (करेड़ा)', gramPanchayat: 'Thana (थाणा)' }
}
const tradeHindi: Record<DemoWorker['trade'], string> = { Mason: 'राजमिस्त्री', Helper: 'बेलदार', Contractor: 'ठेकेदार' }

export default function Profile({ language }: { language: 'hi' | 'en' }) {
  const hi = language === 'hi'
  const { username = '' } = useParams()
  const demoWorker = demoWorkers[username]
  const [liveWorker, setLiveWorker] = useState<PublicWorkerProfile | null>(null)
  const [loading, setLoading] = useState(!demoWorker && Boolean(username))
  const [loadError, setLoadError] = useState('')
  const [rating, setRating] = useState(0)
  const [profilePhoto, setProfilePhoto] = useState('')
  const profilePhotoInput = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')
  const { setLanguage } = useSiteLanguage()
  const [photos, setPhotos] = useState<string[]>([])
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (demoWorker || !username) {
      setLiveWorker(null)
      setLoading(false)
      setLoadError('')
      return
    }
    let active = true
    setLoading(true)
    setLoadError('')
    getDoc(doc(db, 'workers', username))
      .then(snapshot => {
        if (!active) return
        if (snapshot.exists()) {
          setLiveWorker(snapshot.data() as PublicWorkerProfile)
        } else {
          setLiveWorker(null)
        }
      })
      .catch(error => {
        if (!active) return
        setLiveWorker(null)
        setLoadError(getFirebaseErrorMessage(error, hi))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [demoWorker, username, hi])

  const worker = demoWorker
    ? {
        name: demoWorker.name,
        tradeLabel: hi ? tradeHindi[demoWorker.trade] : demoWorker.trade,
        state: demoWorker.state,
        district: demoWorker.district,
        panchayatSamiti: demoWorker.panchayatSamiti,
        gramPanchayat: demoWorker.gramPanchayat,
        blueTick: false,
        isDemo: true,
      }
    : liveWorker
      ? {
          name: liveWorker.name,
          tradeLabel: getTradeLabel(liveWorker.trade, hi),
          state: liveWorker.state,
          district: liveWorker.district,
          panchayatSamiti: liveWorker.panchayatSamiti,
          gramPanchayat: liveWorker.gramPanchayat,
          blueTick: Boolean(liveWorker.blueTick),
          isDemo: false,
        }
      : null

  const isNotFound = !loading && !worker

  function handleProfilePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setProfilePhoto(URL.createObjectURL(file))
    setNotice(hi ? 'तस्वीर केवल इस preview में दिखेगी; अभी अपलोड या स्थायी रूप से सेव नहीं होती।' : 'This photo appears in this preview only; it is not uploaded or saved permanently.')
    event.target.value = ''
  }

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 4 - photos.length)
    if (!files.length) return
    const urls = files.map(file => URL.createObjectURL(file))
    setPhotos(current => [...current, ...urls].slice(0, 4))
    setNotice(hi ? 'तस्वीरें इस preview में ही दिखाई देंगी; अभी अपलोड या सेव नहीं होतीं।' : 'Photos appear in this preview only; they are not uploaded or saved.')
    event.target.value = ''
  }
  function requestPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(hi ? '₹399 का भुगतान अभी उपलब्ध नहीं है। कोई भुगतान या सत्यापन नहीं हुआ।' : '₹399 payment is not available yet. No payment or verification took place.')
  }
  const ratingLabel = (value: number) => hi ? `${value} में से 5 स्टार` : `${value} out of 5 stars`
  const demoPhone = '9876543210'
  const maskedPhone = `××××××${demoPhone.slice(-4)}`
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
  const shareText = worker ? (hi ? `${worker.name} — ${worker.tradeLabel} की प्रोफ़ाइल` : `${worker.name} — ${worker.tradeLabel} profile`) : ''
  function shareProfile() {
    if (navigator.share) {
      navigator.share({ title: shareText, text: shareText, url: shareUrl }).catch(() => {})
      return
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, '_blank', 'noopener,noreferrer')
  }

  return <div className={worker ? 'profile-premium' : ''}>
    <header className="border-b border-border bg-background overflow-x-clip"><div className="mx-auto flex min-h-[4.5rem] max-w-content flex-wrap items-center justify-between gap-3 px-gutter [&>a]:min-w-0 [&>a]:max-w-full [&>a]:overflow-hidden"><Link to="/" aria-label={hi ? 'होम' : 'Home'}><Brand /></Link><div className="flex min-w-0 flex-wrap items-center justify-end gap-2"><label className="flex min-h-11 items-center gap-2 text-sm font-medium"><span className="sr-only">{hi ? 'भाषा चुनें' : 'Choose language'}</span><select aria-label={hi ? 'भाषा चुनें' : 'Choose language'} value={language} onChange={event => setLanguage(event.target.value as 'hi' | 'en')} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="hi">हिंदी</option><option value="en">English</option></select></label><Button asChild variant="outline" className="min-h-11 whitespace-normal"><Link to="/"><ArrowLeft className="mr-2 size-4" aria-hidden="true" />{hi ? 'खोज पर लौटें' : 'Back to search'}</Link></Button></div></div>
    </header>
    <main id="main-content" className="mx-auto w-full min-w-0 max-w-content overflow-x-clip px-gutter py-8 sm:py-12">
      <h1 id="page-title" className={isNotFound || loading ? 'text-center text-4xl' : 'sr-only'}>
        {loading ? (hi ? 'प्रोफ़ाइल लोड हो रही है…' : 'Loading profile…') : isNotFound ? (hi ? 'प्रोफ़ाइल नहीं मिली' : 'Profile not found') : `${worker?.name} — ${worker?.tradeLabel}`}
      </h1>
      {loading ? <section className="grid min-h-72 place-items-center text-center"><p className="text-muted-foreground">{hi ? 'Firebase से प्रोफ़ाइल लोड की जा रही है…' : 'Loading profile from Firebase…'}</p></section>
      : isNotFound ? <section className="grid min-h-72 place-items-center text-center"><div><p className="text-4xl font-semibold">{hi ? 'प्रोफ़ाइल नहीं मिली' : 'Profile not found'}</p><p className="mt-3 text-muted-foreground">{loadError || (hi ? 'यह प्रोफ़ाइल नाम उपलब्ध नहीं है।' : 'That profile name is not available.')}</p><Button asChild className="mt-6 min-h-11"><Link to="/">{hi ? 'खोज पर लौटें' : 'Back to search'}</Link></Button></div></section> : worker && <>
        {username === 'ravi-kumar' ? <div className="mb-8 rounded-panel border border-[var(--profile-gold)] bg-[var(--profile-gold-soft)] p-5 shadow-raised sm:p-7">
          <div className="mb-3 flex justify-end"><Button type="button" variant="outline" className="min-h-11" onClick={shareProfile}><Share2 className="mr-2 size-4" aria-hidden="true" />{hi ? 'प्रोफ़ाइल शेयर करें' : 'Share profile'}</Button></div>
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              {profilePhoto ? <img src={profilePhoto} width="112" height="112" alt={hi ? 'Ravi Kumar की चुनी हुई प्रोफ़ाइल तस्वीर' : 'Ravi Kumar’s chosen profile photo'} className="size-28 rounded-full border-4 border-background object-cover shadow-raised" /> : <div className="grid size-28 place-items-center rounded-full border-4 border-background bg-[var(--profile-gold)] font-display text-4xl font-bold text-[var(--profile-gold-foreground)] shadow-raised" aria-label={hi ? 'प्रोफ़ाइल तस्वीर उपलब्ध नहीं' : 'No profile photo'}>RK</div>}
              <input ref={profilePhotoInput} type="file" accept="image/*" onChange={handleProfilePhoto} className="sr-only" aria-label={hi ? 'अपनी प्रोफ़ाइल तस्वीर बदलें' : 'Change your profile photo'} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="profile-name" className="font-display text-4xl font-bold leading-tight text-[var(--profile-gold-ink)] sm:text-5xl">Ravi Kumar (रवि कुमार)</h2>
                <button type="button" onClick={() => setNotice(hi ? 'Blue Tick अभी खरीदें — ₹399। भुगतान अभी उपलब्ध नहीं है।' : 'Buy Blue Tick now — ₹399. Payment is not available yet.')} aria-label={hi ? 'Blue Tick अभी खरीदें' : 'Buy Blue Tick'} className="grid size-11 place-items-center rounded-full bg-background text-foreground hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" title={hi ? 'Blue Tick अभी खरीदें' : 'Buy Blue Tick'}><Check className="size-5" strokeWidth={3} aria-hidden="true" /></button>
              </div>
              <p className="mt-1 font-label text-lg font-semibold text-[var(--profile-gold-deep)]">{hi ? 'राजमिस्त्री · नमूना प्रोफ़ाइल' : 'Mason · Demo profile'}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1" role="group" aria-label={hi ? 'Ravi Kumar को रेटिंग दें' : 'Rate Ravi Kumar'}>{[1, 2, 3, 4, 5].map(value => <button key={value} type="button" onClick={() => { setRating(value); setNotice(hi ? 'धन्यवाद। यह रेटिंग केवल इस preview में है; अभी किसी खाते से नहीं जुड़ती।' : 'Thanks. This rating is only in this preview and is not linked to an account.') }} aria-label={ratingLabel(value)} aria-pressed={rating === value} className="grid size-11 place-items-center rounded-md text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Star className={`size-6 ${rating >= value ? 'fill-primary' : ''}`} aria-hidden="true" /></button>)}</div>
              <p className="mt-1 text-sm text-muted-foreground">{hi ? 'आपकी रेटिंग का नाम प्रोफ़ाइल पर नहीं दिखता।' : 'Your name is not shown with your rating.'}</p>
              <Button type="button" variant="outline" className="mt-4 min-h-11" onClick={() => profilePhotoInput.current?.click()}><Camera className="mr-2 size-4" aria-hidden="true" />{hi ? 'अपनी तस्वीर बदलें' : 'Change your photo'}</Button>
              <p className="mt-2 text-xs text-muted-foreground">{hi ? 'यह डेमो है: तस्वीर और रेटिंग केवल इसी preview में रहती हैं।' : 'Demo only: photo and rating stay in this preview.'}</p>
            </div>
          </div>
        </div> : null}
        <section className="grid min-w-0 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] md:items-end">
          <div className="relative min-w-0 overflow-hidden rounded-panel bg-foreground text-primary-foreground"><img src="/images/hero-brickwork.webp" alt={hi ? 'ईंट की दीवार बनाते राजमिस्त्री' : 'Mason building a brick wall'} width="1200" height="800" className="h-64 w-full object-cover md:h-[27rem]" /><div className="absolute inset-0 bg-gradient-to-t from-foreground/75 via-transparent to-transparent" /><div className="absolute inset-x-0 bottom-0 p-5 sm:p-8"><h2 className="font-display text-5xl font-bold leading-tight text-primary-foreground sm:text-6xl">{worker.name}</h2><p className="mt-1 font-label text-xl font-semibold">{worker.tradeLabel}</p></div></div>
          <div className="min-w-0 pb-2"><p className="text-sm leading-relaxed text-muted-foreground">{worker.isDemo ? (hi ? 'कारीगर की नमूना प्रोफ़ाइल' : 'Sample worker profile') : (hi ? 'Firebase से लोड की गई कारीगर प्रोफ़ाइल' : 'Worker profile loaded from Firebase')}</p>
            <dl className="mt-5 grid grid-cols-1 gap-3 rounded-panel border border-[var(--profile-gold)] bg-[var(--profile-gold-soft)] p-4 sm:grid-cols-2">
              {[
                [hi ? 'काम का प्रकार' : 'Work type', worker.tradeLabel],
                [hi ? 'राज्य' : 'State', worker.state],
                [hi ? 'जिला' : 'District', worker.district],
                [hi ? 'पंचायत समिति' : 'Panchayat samiti', worker.panchayatSamiti],
                [hi ? 'ग्राम पंचायत' : 'Gram panchayat', worker.gramPanchayat],
              ].map(([label, value]) => <div key={label} className="min-w-0 border-b border-border/70 pb-2 last:border-0 sm:[&:nth-last-child(2)]:border-0"><dt className="text-xs font-medium text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>)}
            </dl>
            <div className="mt-5 flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold"><span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-muted text-muted-foreground"><Check className="size-4" strokeWidth={3} /></span>{hi ? 'ब्लू टिक' : 'Blue tick'} <span className="text-[var(--profile-blue-ink)]">{worker.blueTick ? (hi ? 'सक्रिय' : 'Active') : (hi ? 'अभी नहीं' : 'Not active')}</span></span><form onSubmit={requestPurchase}><Button type="submit" variant="outline" className="min-h-11">{hi ? '₹399 में Purchase' : 'Purchase for ₹399'}</Button></form></div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{hi ? 'भुगतान चालू नहीं है। केवल सफल ₹399 भुगतान के बाद ही टिक सक्रिय हो सकता है।' : 'Payments are not live. The tick can only activate after a successful ₹399 payment.'}</p>
            <section aria-label={hi ? 'रेटिंग और निजी जानकारी' : 'Rating and private details'} className="mt-7 border-t border-border pt-6"><h2 className="font-display text-2xl font-semibold">{hi ? 'रेटिंग' : 'Rating'}</h2><div className="mt-3 flex items-center gap-3"><div className="flex gap-1" role="group" aria-label={hi ? 'रेटिंग दें' : 'Rate this worker'}>{[1,2,3,4,5].map(value => <button type="button" key={value} onClick={() => { setRating(value); setNotice(hi ? 'रेटिंग सिर्फ़ इस preview में दिखाई देती है; यह जमा या सेव नहीं हुई।' : 'Your rating is shown in this preview only; it was not submitted or saved.') }} aria-label={ratingLabel(value)} aria-pressed={rating === value} className="grid size-11 place-items-center rounded-md text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Star className={`size-6 ${rating >= value ? 'fill-primary text-primary' : ''}`} aria-hidden="true" /></button>)}</div><span className="text-sm font-medium">{rating ? `${rating}.0` : hi ? 'अभी रेटिंग नहीं' : 'No ratings yet'}</span></div><p className="mt-2 text-xs text-muted-foreground">{hi ? 'रेटिंग देने वाले की पहचान नहीं दिखाई जाती। यहाँ कोई रेटिंग सहेजी नहीं जाती।' : 'Rater identities are not shown. Ratings are not stored here.'}</p></section>
              {worker.isDemo ? (
                <div className="mt-6 rounded-panel border border-border bg-card p-4"><div className="flex items-start gap-3"><LockKeyhole className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true"/><div className="min-w-0 flex-1"><h2 className="font-semibold">{hi ? 'निजी जानकारी' : 'Private details'}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{hi ? 'नंबर के केवल आख़िरी चार अंक दिखेंगे। Call now मूल नंबर पर कॉल शुरू करेगा; यह नमूना नंबर है। सुरक्षित OTP सत्यापन और निजी डेटा सुरक्षा अभी उपलब्ध नहीं हैं।' : 'Only the last four digits are shown. Call now starts a call to the underlying number; this is a sample number. Secure OTP verification and private data protection are not available yet.'}</p><div className="mt-4 flex flex-wrap items-center gap-3"><span className="font-mono text-sm tracking-wider" aria-label={hi ? `नंबर, आख़िरी चार अंक ${demoPhone.slice(-4)}` : `Number ending in ${demoPhone.slice(-4)}`}>{maskedPhone}</span><Button asChild className="min-h-11"><a href={`tel:${demoPhone}`} aria-label={hi ? `दिए गए नंबर पर कॉल करें, समाप्त ${demoPhone.slice(-4)}` : `Call the listed number ending in ${demoPhone.slice(-4)}`}><Phone className="mr-2 size-4" aria-hidden="true"/>{hi ? 'अभी कॉल करें' : 'Call now'}</a></Button></div></div></div></div>
              ) : (
                <div className="mt-6 rounded-panel border border-border bg-card p-4"><div className="flex items-start gap-3"><LockKeyhole className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true"/><div className="min-w-0 flex-1"><h2 className="font-semibold">{hi ? 'निजी संपर्क जानकारी सुरक्षित है' : 'Private contact details protected'}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{hi ? 'सुरक्षा नियमों के कारण कारीगर का फ़ोन नंबर और ईमेल सार्वजनिक रूप से नहीं दिखाया जाता।' : 'For privacy, the worker’s phone number and email are kept private and not exposed publicly.'}</p><Button type="button" variant="outline" className="mt-3 min-h-11" onClick={shareProfile}><Share2 className="mr-2 size-4" aria-hidden="true" />{hi ? 'प्रोफ़ाइल शेयर करें' : 'Share profile'}</Button></div></div></div>
              )}
          </div>
        </section>
        <section className="mt-12 border-t border-border pt-8 sm:mt-16"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 id="gallery-heading" className="font-display text-3xl font-semibold">{hi ? 'काम की Gallery' : 'Work gallery'}</h2><p className="mt-1 text-sm text-muted-foreground">{hi ? `${photos.length} / 4 तस्वीरें` : `${photos.length} / 4 photos`}</p></div><div><input ref={fileInput} type="file" accept="image/*" multiple onChange={handleUpload} className="sr-only" aria-label={hi ? 'गैलरी में तस्वीरें चुनें' : 'Choose gallery photos'} /><Button type="button" variant="outline" className="min-h-11" disabled={photos.length >= 4} onClick={() => fileInput.current?.click()}><Camera className="mr-2 size-4" aria-hidden="true" />{hi ? 'तस्वीरें जोड़ें' : 'Add photos'}</Button></div></div>
          {photos.length ? <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{photos.map((src, index) => <img key={src} src={src} alt={hi ? `काम की तस्वीर ${index + 1}` : `Work gallery photo ${index + 1}`} width="600" height="600" className="aspect-square w-full rounded-panel object-cover" />)}</div> : <div className="mt-6 grid min-h-44 place-items-center rounded-panel bg-secondary p-6 text-center"><div><Camera className="mx-auto size-8 text-muted-foreground" aria-hidden="true"/><p className="mt-3 font-medium">{hi ? 'अभी कोई तस्वीर नहीं' : 'No photos yet'}</p><p className="mt-1 text-sm text-muted-foreground">{hi ? 'इस preview में अधिकतम चार तस्वीरें चुनें।' : 'Choose up to four photos for this preview.'}</p></div></div>}
        </section>
        {notice && <p role="status" className="mt-6 rounded-md bg-secondary p-4 text-sm leading-relaxed">{notice}</p>}
      </>}

    </main>
      <footer className="mx-auto w-full min-w-0 max-w-content px-gutter pb-8" aria-label={hi ? 'प्रोफ़ाइल जानकारी और सेवा की सीमाएँ' : 'Profile info and service limits'}>
      <p className="flex min-w-0 items-start gap-2 rounded-md border border-border p-4 text-sm leading-relaxed text-muted-foreground"><LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{worker && !worker.isDemo ? (hi ? 'यह प्रोफ़ाइल Cloud Firestore से लोड हुई है। निजी फ़ोन नंबर/ईमेल सुरक्षा नियमों से सुरक्षित हैं। भुगतान, फोटो स्टोरेज और SMS OTP अभी सेटअप होने बाकी हैं।' : 'This profile is loaded from Cloud Firestore. Private phone/email fields are protected by security rules. Payments, photo storage and SMS OTP are not enabled yet.') : (hi ? 'यह नमूना प्रोफ़ाइल है। असली कारीगर प्रोफ़ाइल पंजीकरण के बाद Cloud Firestore से लोड होती हैं। भुगतान, फोटो स्टोरेज और SMS OTP अभी चालू नहीं हैं।' : 'This is a sample profile. Real worker profiles load from Cloud Firestore after registration. Payments, photo storage and SMS OTP are not enabled yet.')}</p>
      </footer>
  </div>
}
