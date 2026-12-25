import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LogOut } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSiteLanguage } from '@/App'
import { auth, db, getFirebaseErrorMessage } from '@/lib/firebase'
import { TRADE_OPTIONS, normalizeLocationKey } from '@/lib/workers'

export default function SignIn({ language }: { language: 'hi' | 'en' }) {
  const { setLanguage } = useSiteLanguage()
  const hi = language === 'hi'
  const location = useLocation()
  const [mode, setMode] = useState<'register' | 'login'>(() => new URLSearchParams(location.search).get('mode') === 'login' ? 'login' : 'register')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState<'info' | 'success' | 'error'>('info')
  const [submitting, setSubmitting] = useState(false)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [selectedTrade, setSelectedTrade] = useState('')
  const [selectedState, setSelectedState] = useState('राजस्थान')
  const [selectedDistrict, setSelectedDistrict] = useState('')
  const [selectedSamiti, setSelectedSamiti] = useState('')
  const [selectedGramPanchayat, setSelectedGramPanchayat] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [savedNotice, setSavedNotice] = useState('')
  const [previewProfile, setPreviewProfile] = useState<{ name: string; trade: string; state: string; district: string; samiti: string; gram: string; uid?: string } | null>(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, user => {
      setCurrentUser(user)
    })
    return unsubscribe
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    setSavedNotice('')
    const form = event.currentTarget
    const data = new FormData(form)

    if (mode === 'login') {
      const identifier = String(data.get('login-identifier') ?? '').trim()
      const password = String(data.get('password') ?? '')
      if (!identifier.includes('@')) {
        setNoticeType('error')
        setNotice(
          hi
            ? 'कृपया अपना पंजीकृत ईमेल पता (Gmail ID) दर्ज करें। फोन नंबर OTP लॉगिन के लिए Firebase Console में Phone Auth अलग से सेटअप करना होगा।'
            : 'Please enter your registered email address. Phone OTP login requires enabling Phone Auth in Firebase Console.',
        )
        return
      }
      setSubmitting(true)
      try {
        await signInWithEmailAndPassword(auth, identifier, password)
        setNoticeType('success')
        setNotice(hi ? 'सफलतापूर्वक लॉगिन हो गया।' : 'Signed in successfully.')
      } catch (error) {
        setNoticeType('error')
        setNotice(getFirebaseErrorMessage(error, hi))
      } finally {
        setSubmitting(false)
      }
      return
    }

    const firstName = String(data.get('first-name') ?? '').trim()
    const middleName = String(data.get('middle-name') ?? '').trim()
    const lastName = String(data.get('last-name') ?? '').trim()
    const contactNumber = String(data.get('contact-number') ?? '').trim()
    const email = String(data.get('gmail-id') ?? '').trim()
    const dateOfBirth = String(data.get('date-of-birth') ?? '').trim()
    const gender = String(data.get('gender') ?? 'male').trim()
    const password = String(data.get('password') ?? '')
    const confirmPassword = String(data.get('confirm-password') ?? '')

    if (password !== confirmPassword) {
      setNoticeType('error')
      setNotice(hi ? 'दोनों पासवर्ड मेल नहीं खाते। कृपया पुष्टि पासवर्ड जाँचें।' : 'Passwords do not match. Please check the confirmation password.')
      return
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_+\-=]{8,}$/.test(password)) {
      setNoticeType('error')
      setNotice(hi ? 'Password कम से कम 8 characters का हो और उसमें letters तथा numbers हों।' : 'Password must be at least 8 characters and include letters and numbers.')
      return
    }

    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ')
    const normalizedSamiti = normalizeLocationKey(selectedSamiti)
    const normalizedGram = normalizeLocationKey(selectedGramPanchayat)

    setSubmitting(true)
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password)
      const user = credential.user
      await updateProfile(user, { displayName: fullName })

      const batch = writeBatch(db)
      batch.set(doc(db, 'users', user.uid), {
        uid: user.uid,
        name: fullName,
        firstName,
        middleName,
        lastName,
        email,
        contactNumber,
        dateOfBirth,
        gender,
        trade: selectedTrade,
        state: selectedState,
        district: selectedDistrict,
        panchayatSamiti: normalizedSamiti,
        gramPanchayat: normalizedGram,
        plan: 'free',
        blueTick: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      batch.set(doc(db, 'workers', user.uid), {
        uid: user.uid,
        name: fullName,
        nameLower: fullName.toLocaleLowerCase(),
        trade: selectedTrade,
        state: selectedState,
        district: selectedDistrict,
        panchayatSamiti: normalizedSamiti,
        gramPanchayat: normalizedGram,
        blueTick: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      await batch.commit()

      setPreviewProfile({
        uid: user.uid,
        name: fullName,
        trade: selectedTrade,
        state: selectedState,
        district: selectedDistrict,
        samiti: selectedSamiti,
        gram: selectedGramPanchayat,
      })
      setNoticeType('success')
      setSavedNotice(hi ? 'Firebase में प्रोफ़ाइल सेव हो गई' : 'Profile saved to Firebase')
      setNotice(
        hi
          ? 'पंजीकरण सफल! आपका खाता बन गया है और सार्वजनिक प्रोफ़ाइल निर्देशिका में जोड़ दी गई है।'
          : 'Registration complete! Your account was created and your public profile is now listed in the directory.',
      )
    } catch (error) {
      setNoticeType('error')
      setNotice(getFirebaseErrorMessage(error, hi))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleForgotPassword() {
    const email = loginEmail.trim()
    if (!email || !email.includes('@')) {
      setNoticeType('error')
      setNotice(
        hi
          ? 'पासवर्ड रीसेट लिंक भेजने के लिए ऊपर पहले अपना सही ईमेल पता दर्ज करें।'
          : 'Enter your registered email address above before requesting a password reset link.',
      )
      return
    }
    setSubmitting(true)
    try {
      await sendPasswordResetEmail(auth, email)
      setNoticeType('success')
      setNotice(
        hi
          ? `${email} पर पासवर्ड रीसेट लिंक भेज दिया गया है। अपना इनबॉक्स और स्पैम फ़ोल्डर जाँचें।`
          : `A password reset link has been sent to ${email}. Check your inbox and spam folder.`,
      )
    } catch (error) {
      setNoticeType('error')
      setNotice(getFirebaseErrorMessage(error, hi))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSignOut() {
    setSubmitting(true)
    try {
      await signOut(auth)
      setNoticeType('info')
      setNotice(hi ? 'आप सफलतापूर्वक लॉगआउट हो गए हैं।' : 'You have signed out.')
    } catch (error) {
      setNoticeType('error')
      setNotice(getFirebaseErrorMessage(error, hi))
    } finally {
      setSubmitting(false)
    }
  }

  const stateOptions = [
    ['आंध्र प्रदेश', 'Andhra Pradesh'], ['अरुणाचल प्रदेश', 'Arunachal Pradesh'], ['असम', 'Assam'], ['बिहार', 'Bihar'], ['छत्तीसगढ़', 'Chhattisgarh'], ['गोवा', 'Goa'], ['गुजरात', 'Gujarat'], ['हरियाणा', 'Haryana'], ['हिमाचल प्रदेश', 'Himachal Pradesh'], ['झारखंड', 'Jharkhand'], ['कर्नाटक', 'Karnataka'], ['केरल', 'Kerala'], ['मध्य प्रदेश', 'Madhya Pradesh'], ['महाराष्ट्र', 'Maharashtra'], ['मणिपुर', 'Manipur'], ['मेघालय', 'Meghalaya'], ['मिज़ोरम', 'Mizoram'], ['नागालैंड', 'Nagaland'], ['ओडिशा', 'Odisha'], ['पंजाब', 'Punjab'], ['राजस्थान', 'Rajasthan'], ['सिक्किम', 'Sikkim'], ['तमिलनाडु', 'Tamil Nadu'], ['तेलंगाना', 'Telangana'], ['त्रिपुरा', 'Tripura'], ['उत्तर प्रदेश', 'Uttar Pradesh'], ['उत्तराखंड', 'Uttarakhand'], ['पश्चिम बंगाल', 'West Bengal'],
  ]
  const districtOptions = [
    ['अजमेर', 'Ajmer'], ['अलवर', 'Alwar'], ['बालोतरा', 'Balotra'], ['बांसवाड़ा', 'Banswara'], ['बारां', 'Baran'], ['बाड़मेर', 'Barmer'], ['ब्यावर', 'Beawar'], ['भरतपुर', 'Bharatpur'], ['भीलवाड़ा', 'Bhilwara'], ['बीकानेर', 'Bikaner'], ['बूंदी', 'Bundi'], ['चित्तौड़गढ़', 'Chittorgarh'], ['चूरू', 'Churu'], ['दौसा', 'Dausa'], ['डीग', 'Deeg'], ['धौलपुर', 'Dholpur'], ['डीडवाना-कुचामन', 'Didwana-Kuchaman'], ['डूंगरपुर', 'Dungarpur'], ['हनुमानगढ़', 'Hanumangarh'], ['जयपुर', 'Jaipur'], ['जैसलमेर', 'Jaisalmer'], ['जालोर', 'Jalore'], ['झालावाड़', 'Jhalawar'], ['झुंझुनूं', 'Jhunjhunu'], ['जोधपुर', 'Jodhpur'], ['करौली', 'Karauli'], ['खैरथल-तिजारा', 'Khairthal-Tijara'], ['कोटा', 'Kota'], ['कोटपूतली-बहरोड़', 'Kotputli-Behror'], ['नागौर', 'Nagaur'], ['पाली', 'Pali'], ['फलोदी', 'Phalodi'], ['प्रतापगढ़', 'Pratapgarh'], ['राजसमंद', 'Rajsamand'], ['सलूम्बर', 'Salumbar'], ['सवाई माधोपुर', 'Sawai Madhopur'], ['सीकर', 'Sikar'], ['सिरोही', 'Sirohi'], ['श्रीगंगानगर', 'Sri Ganganagar'], ['टोंक', 'Tonk'], ['उदयपुर', 'Udaipur'],
  ]
  const bhilwaraSamitis = [
    ['आसीन्द', 'Asind', ['बराणा / Barana', 'सुलवाड़ा / Sulwada', 'बोरेला / Borela', 'बामणी / Bamani', 'दांतड़ा / Dantra', 'दड़ावट / Darawat', 'जालरिया / Jalariya', 'पाण्डरू / Pandaru', 'करजालिया / Karjaliya', 'कटार / Katar', 'मोड़ का निम्बाहेड़ा / Mod Ka Nimbaheda', 'जीवलिया / Jivliya', 'नेगड़िया / Negariya', 'पालड़ी / Paladi', 'रघुनाथपुरा / Raghunathpura', 'झालरा / Jhalara', 'रूपपुरा / Rooppura', 'बागमाली / Bagmali', 'तिलोली / Tiloli', 'राजपुरा / Rajpura', 'मालासेरी / Malaseri', 'कांवलास / Kanwlas', 'ब्राह्मणों की सरेरी / Brahamano ki Sareri', 'दौलतगढ़ / Daulatgarh', 'जिन्द्रास / Jindras', 'लाछुड़ा / Lachhura', 'रतनपुरा (लाछुड़ा) / Ratanpura (Lachhura)']],
    ['करेड़ा', 'Kareda', ['थाणा / Thana', 'धापडा / Dhapada', 'शिवपुर / Shivpur', 'गाजुणा / Gajuna', 'किड़ीमाल / Kidimal', 'नारेली / Nareli', 'चानसेन / Chansen', 'ज्ञानगढ़ / Gyangarh', 'मोटा का खेड़ा / Mota Ka Khera', 'गोरधनपुरा / Gordhanpura', 'सुलिया / Suliya', 'चिताम्बा / Chitamba', 'धुंवाला (क.) / Dhunwala (Kareda)', 'दन्तेड़ी / Dantedi', 'गोरख्या / Gorkhya', 'उदयरामजी का गुढा / Udairamji ka Guda', 'डोडखेड़ा / Dodkheda', 'भभाणा / Bhabhana', 'अलगवास / Alagwas', 'सेहणून्दा / Sehnunda', 'बढ्ढू / Baddhu', 'आमदला / Amdala', 'दहीमथा / Dahimatha', 'जालमपुरा / Jalampura', 'करेड़ा / Karera', 'निम्बाहेड़ा जाटान / Nimbahera Jatan', 'भैरूखेडा उर्फ तख्तपुरा / Bherukheda urf Takhtpura', 'चिलेश्वर / Chileshwar', 'उमरी / Umari', 'रामपुरिया / Rampuriya', 'डेलास / Delas', 'चावण्ड़िया / Chawandiya', 'गोपालपुरा / Gopalpura', 'बेमाली / Bemali', 'लादूवास / Laduwas', 'गराडिया / Garadiya', 'गोविन्दपुरा / Govindpura']],
  ] as const
  const samitiOptions = selectedDistrict === 'भीलवाड़ा' ? bhilwaraSamitis : []
  const gramOptions = samitiOptions.find(([hiName, enName]) => selectedSamiti === hiName || selectedSamiti === enName)?.[2] ?? []

  const fields = [
    { id: 'first-name', name: 'first-name', label: hi ? 'पहला नाम' : 'First Name', autoComplete: 'given-name', type: 'text' },
    { id: 'middle-name', name: 'middle-name', label: hi ? 'मध्य नाम' : 'Middle Name', autoComplete: 'additional-name', type: 'text' },
    { id: 'last-name', name: 'last-name', label: hi ? 'उपनाम' : 'Last Name', autoComplete: 'family-name', type: 'text', required: true },
    { id: 'contact-number', name: 'contact-number', label: hi ? 'संपर्क नंबर' : 'Contact Number', autoComplete: 'tel', type: 'tel', required: true },
    { id: 'gmail-id', name: 'gmail-id', label: hi ? 'ईमेल पता' : 'Email address', autoComplete: 'email', type: 'email', required: true },
  ].map(field => ({ ...field, required: 'required' in field ? field.required : field.id === 'first-name' }))

  const noticeClass =
    noticeType === 'error'
      ? 'rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive'
      : noticeType === 'success'
        ? 'rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-sm leading-relaxed text-foreground'
        : 'rounded-md border border-border bg-secondary px-4 py-3 text-sm leading-relaxed'

  return (
    <><main className="min-h-dvh bg-secondary px-gutter py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center justify-between gap-3">
          <Link to="/" aria-label={hi ? 'Mason & Helper का होम पेज' : 'Mason & Helper home'} className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"><Brand /></Link>
          <div className="flex items-center gap-3"><label className="flex min-h-11 items-center gap-2 text-sm font-medium"><span className="sr-only">{hi ? 'भाषा चुनें' : 'Choose language'}</span><select aria-label={hi ? 'भाषा चुनें' : 'Choose language'} value={language} onChange={event => setLanguage(event.target.value as 'hi' | 'en')} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="hi">हिंदी</option><option value="en">English</option></select></label><Button variant="outline" asChild className="min-h-11 shrink-0"><Link to="/"><ArrowLeft aria-hidden="true" className="mr-2 size-4" />{hi ? 'होम' : 'Home'}</Link></Button></div>
        </header>
        <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-raised sm:mt-12 sm:p-9">
          <h1 className="sr-only">{hi ? 'पंजीकरण करें और लॉगिन' : 'Register and login'}</h1>
          {currentUser && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{hi ? 'आप लॉगिन हैं' : 'Signed in'}</p>
                  <p className="text-sm text-muted-foreground">{currentUser.displayName ? `${currentUser.displayName} · ` : ''}{currentUser.email}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" className="min-h-11">
                  <Link to={`/profile/${currentUser.uid}`}>{hi ? 'मेरी प्रोफ़ाइल' : 'My profile'}</Link>
                </Button>
                <Button type="button" variant="outline" className="min-h-11" disabled={submitting} onClick={handleSignOut}>
                  <LogOut className="mr-2 size-4" aria-hidden="true" />{hi ? 'लॉगआउट' : 'Log out'}
                </Button>
              </div>
            </div>
          )}
          <form key={mode} className="mt-6 grid gap-5" onSubmit={handleSubmit}>
            {mode === 'register' ? <>
            <h2 className="font-display text-3xl font-semibold leading-tight">{hi ? 'पंजीकरण करें' : 'Register'}</h2>
            {fields.map(field => <div key={field.id} className="grid gap-2">
              <Label htmlFor={field.id}>{field.label}{field.required && <span className="ml-1 text-destructive" aria-label={hi ? 'अनिवार्य' : 'required'}>*</span>}</Label>
              <Input id={field.id} name={field.name} type={field.type} autoComplete={field.autoComplete} required={field.required} className="min-h-11" />
            </div>)}
            <div className="grid gap-2">
              <Label htmlFor="date-of-birth">{hi ? 'जन्मतिथि' : 'Date of Birth'} <span className="ml-1 text-destructive" aria-label={hi ? 'अनिवार्य' : 'required'}>*</span></Label>
              <Input id="date-of-birth" name="date-of-birth" type="date" required max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().slice(0, 10)} className="min-h-11" />
              <p className="text-xs text-muted-foreground">{hi ? 'केवल 18 वर्ष या उससे अधिक आयु के लिए।' : 'You must be at least 18 years old.'}</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="gender">{hi ? 'लिंग' : 'Gender'}</Label>
              <select id="gender" name="gender" defaultValue="male" className="min-h-11 rounded-md border border-input bg-background px-3 text-foreground focus-visible:outline-2 focus-visible:outline-ring"><option value="male">{hi ? 'पुरुष' : 'Male'}</option></select>
            </div>
            <fieldset className="grid gap-4 rounded-lg border border-border p-4">
              <legend className="px-2 font-semibold">{hi ? 'काम और पता' : 'Work and address'}</legend>
              <div className="grid gap-2"><Label htmlFor="work-type">{hi ? 'काम का प्रकार' : 'Work type'}</Label><select id="work-type" name="work-type" required value={selectedTrade} onChange={event => setSelectedTrade(event.target.value)} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="">{hi ? 'काम चुनें' : 'Choose work'}</option>{TRADE_OPTIONS.map(item => <option key={item.en} value={item.en}>{hi ? item.hi : item.en}</option>)}</select></div>
              <div className="grid gap-2"><Label htmlFor="work-state">{hi ? 'राज्य' : 'State'}</Label><select id="work-state" name="state" required value={selectedState} onChange={event => { setSelectedState(event.target.value); setSelectedDistrict(''); setSelectedSamiti(''); setSelectedGramPanchayat('') }} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="">{hi ? 'राज्य चुनें' : 'Choose state'}</option>{stateOptions.map(([hindi, english]) => <option key={english} value={hindi}>{hi ? hindi : english}</option>)}</select></div>
              <div className="grid gap-2"><Label htmlFor="work-district">{hi ? 'ज़िला' : 'District'}</Label><select id="work-district" name="district" required value={selectedDistrict} onChange={event => { setSelectedDistrict(event.target.value); setSelectedSamiti(''); setSelectedGramPanchayat('') }} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="">{hi ? 'ज़िला चुनें' : 'Choose district'}</option>{districtOptions.map(([hindi, english]) => <option key={english} value={hindi}>{hi ? hindi : english}</option>)}</select></div>
              <div className="grid gap-2"><Label htmlFor="work-samiti">{hi ? 'पंचायत समिति' : 'Panchayat Samiti'}</Label><select id="work-samiti" name="panchayat-samiti" required value={selectedSamiti} onChange={event => { setSelectedSamiti(event.target.value); setSelectedGramPanchayat('') }} disabled={!selectedDistrict || !samitiOptions.length} className="min-h-11 rounded-md border border-input bg-background px-3 disabled:opacity-60"><option value="">{hi ? (selectedDistrict === 'भीलवाड़ा' ? 'पंचायत समिति चुनें' : 'इस ज़िले की सूची अभी उपलब्ध नहीं') : (selectedDistrict === 'भीलवाड़ा' ? 'Choose panchayat samiti' : 'List not available for this district')}</option>{samitiOptions.map(([hindi, english]) => <option key={english} value={hindi}>{hi ? hindi : english}</option>)}</select>{selectedDistrict && !samitiOptions.length && <p className="text-sm text-muted-foreground">{hi ? 'इस prototype में पंचायत समिति/ग्राम पंचायत की पूरी सूची उपलब्ध नहीं है।' : 'The complete samiti/gram panchayat list is not available in this prototype.'}</p>}</div>
              <div className="grid gap-2"><Label htmlFor="work-gram">{hi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</Label><select id="work-gram" name="gram-panchayat" required value={selectedGramPanchayat} onChange={event => setSelectedGramPanchayat(event.target.value)} disabled={!selectedSamiti} className="min-h-11 rounded-md border border-input bg-background px-3 disabled:opacity-60"><option value="">{hi ? 'ग्राम पंचायत चुनें' : 'Choose gram panchayat'}</option>{gramOptions.map(item => { const [hindi, english] = item.split(' / '); return <option key={item} value={hindi}>{hi ? hindi : english}</option> })}</select></div>
              <p className="text-sm leading-relaxed text-muted-foreground">{hi ? 'आपका फ़ोन नंबर, ईमेल और जन्मतिथि निजी रहते हैं (केवल आपके लिए)। निर्देशिका में केवल नाम, काम और क्षेत्र दिखेगा।' : 'Your phone number, email and date of birth stay private (owner-only). Only your name, trade and area appear in the public directory.'}</p>
              {savedNotice && <p className="text-sm font-semibold text-foreground" role="status">{savedNotice}</p>}
            </fieldset>
            {previewProfile && <section className="rounded-panel border border-border bg-secondary p-5" aria-labelledby="profile-preview-title"><h3 id="profile-preview-title" className="font-display text-2xl font-semibold">{hi ? 'दूसरे उपयोगकर्ताओं को ऐसा दिखेगा' : 'What other users will see'}</h3><dl className="mt-4 grid gap-3 sm:grid-cols-2"><div><dt className="text-sm text-muted-foreground">{hi ? 'नाम' : 'Name'}</dt><dd className="font-semibold">{previewProfile.name}</dd></div><div><dt className="text-sm text-muted-foreground">{hi ? 'काम' : 'Work'}</dt><dd className="font-semibold">{previewProfile.trade}</dd></div><div><dt className="text-sm text-muted-foreground">{hi ? 'राज्य' : 'State'}</dt><dd>{previewProfile.state}</dd></div><div><dt className="text-sm text-muted-foreground">{hi ? 'ज़िला' : 'District'}</dt><dd>{previewProfile.district}</dd></div><div><dt className="text-sm text-muted-foreground">{hi ? 'पंचायत समिति' : 'Panchayat Samiti'}</dt><dd>{previewProfile.samiti}</dd></div><div><dt className="text-sm text-muted-foreground">{hi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</dt><dd>{previewProfile.gram}</dd></div></dl>{previewProfile.uid && <Button asChild className="mt-4 min-h-11"><Link to={`/profile/${previewProfile.uid}`}>{hi ? 'अपनी प्रोफ़ाइल देखें' : 'View your profile'}</Link></Button>}</section>}
            <div className="grid gap-2">
              <Label htmlFor="register-password">{hi ? 'पासवर्ड सेट करें' : 'Set password'} <span className="ml-1 text-destructive" aria-label={hi ? 'अनिवार्य' : 'required'}>*</span></Label>
              <div className="relative">
                <Input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required className="min-h-11 pr-12" />
                <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? (hi ? 'पासवर्ड छिपाएँ' : 'Hide password') : (hi ? 'पासवर्ड दिखाएँ' : 'Show password')} className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{showPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}</button>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirm-password">{hi ? 'पासवर्ड की पुष्टि करें' : 'Confirm Password'} <span className="ml-1 text-destructive" aria-label={hi ? 'अनिवार्य' : 'required'}>*</span></Label>
              <div className="relative">
                <Input id="confirm-password" name="confirm-password" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required className="min-h-11 pr-12" />
                <button type="button" onClick={() => setShowConfirmPassword(value => !value)} aria-label={showConfirmPassword ? (hi ? 'पुष्टि पासवर्ड छिपाएँ' : 'Hide confirmation password') : (hi ? 'पुष्टि पासवर्ड दिखाएँ' : 'Show confirmation password')} className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{showConfirmPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}</button>
              </div>
            </div>
            </> : <>
            <h2 className="font-display text-3xl font-semibold leading-tight">{hi ? 'लॉगिन करें' : 'Login'}</h2>
            <div className="grid gap-2">
              <Label htmlFor="login-identifier">{hi ? 'ईमेल पता (Gmail ID)' : 'Email address (Gmail ID)'} <span className="ml-1 text-destructive" aria-label={hi ? 'अनिवार्य' : 'required'}>*</span></Label>
              <Input id="login-identifier" name="login-identifier" type="email" autoComplete="email" required value={loginEmail} onChange={event => setLoginEmail(event.target.value)} className="min-h-11" placeholder={hi ? 'example@gmail.com' : 'example@gmail.com'} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password <span className="ml-1 text-destructive" aria-label={hi ? 'अनिवार्य' : 'required'}>*</span></Label>
              <div className="relative">
                <Input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" minLength={8} required className="min-h-11 pr-12" />
                <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? (hi ? 'पासवर्ड छिपाएँ' : 'Hide password') : (hi ? 'पासवर्ड दिखाएँ' : 'Show password')} className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{showPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}</button>
              </div>
            </div>
            <div className="mt-1 text-right">
              <button type="button" disabled={submitting} onClick={handleForgotPassword} className="min-h-11 rounded-md px-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{hi ? 'पासवर्ड भूल गए?' : 'Forgot Password?'}</button>
            </div>
            </>}
            {notice && <p role="status" aria-live="polite" className={noticeClass}>{notice}</p>}
            <p className="text-xs leading-relaxed text-muted-foreground">{hi ? 'यह फ़ॉर्म Firebase Authentication और Cloud Firestore (project: fir-testing-1abed) से जुड़ा है।' : 'This form is connected to Firebase Authentication and Cloud Firestore (project: fir-testing-1abed).'}</p>
            {mode === 'register'
              ? <Button type="submit" disabled={submitting} className="mt-1 min-h-11 w-full">{submitting ? (hi ? 'पंजीकरण हो रहा है…' : 'Registering…') : (hi ? 'पंजीकरण करें' : 'Register')}</Button>
              : <Button type="submit" disabled={submitting} className="mt-1 min-h-11 w-full">{submitting ? (hi ? 'लॉगिन हो रहा है…' : 'Signing in…') : (hi ? 'लॉगिन' : 'Login')}</Button>}
          </form>
           <div className="mt-6 border-t border-border pt-5">
             <Button type="button" variant="outline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setNotice(''); setSavedNotice('') }} className="min-h-11 w-full">{mode === 'login' ? (hi ? 'पंजीकरण करें' : 'Register') : (hi ? 'लॉगिन' : 'Login')}</Button>
           </div>
        </section>
      </div>
    </main></>
  )
}
