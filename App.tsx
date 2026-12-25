import { createContext, lazy, Suspense, useContext, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { Meta } from '@/components/Meta'
import Home from '@/pages/Home'
const SignIn = lazy(() => import('@/pages/SignIn'))

const Profile = lazy(() => import('@/pages/Profile'))
const NotFound = lazy(() => import('@/pages/NotFound'))
type Language = 'hi' | 'en'
const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({ language: 'hi', setLanguage: () => {} })
export function useSiteLanguage() { return useContext(LanguageContext) }

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try { return 'hi' } catch { return 'hi' }
  })
  useEffect(() => {
    document.documentElement.lang = language
    try { window.localStorage.setItem('mason-helper-language', language) } catch { /* language still works for this visit */ }
  }, [language])
  const meta = language === 'hi'
    ? { homeTitle: 'अपने पास राजमिस्त्री, मज़दूर और ठेकेदार खोजें | Mason & Helper', homeDescription: 'निर्माण काम के लिए ट्रेड और शहर चुनें। अपने क्षेत्र के राजमिस्त्री, बेलदार और ठेकेदार खोजें।', notFoundTitle: 'पेज नहीं मिला | Mason & Helper', notFoundDescription: 'यह पता Mason & Helper निर्माण कामगार निर्देशिका में नहीं है।', signInTitle: 'लॉगिन | Mason & Helper', signInDescription: 'Mason & Helper पर Firebase Authentication से लॉगिन या नया कामगार पंजीकरण करें।', profileTitle: 'कारीगर की प्रोफ़ाइल | Mason & Helper', profileDescription: 'कारीगर का काम, सार्वजनिक रेटिंग और गैलरी देखें। निजी जानकारी केवल सुरक्षित सत्यापन के बाद दिखाई जानी चाहिए।' }
    : { homeTitle: 'Find local masons, helpers and contractors | Mason & Helper', homeDescription: 'Choose a construction trade and area to find local masons, helpers and contractors.', notFoundTitle: 'Not found | Mason & Helper', notFoundDescription: 'This address is not in the Mason & Helper construction workers directory.', signInTitle: 'Login | Mason & Helper', signInDescription: 'Sign in or register as a worker on Mason & Helper using Firebase Authentication.', profileTitle: 'Worker profile | Mason & Helper', profileDescription: 'View a worker’s trade, public rating and gallery. Private details should only be available after secure verification.' }
  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      <Suspense fallback={<div className="px-gutter py-24 text-sm text-muted-foreground">{language === 'hi' ? 'लोड हो रहा है…' : 'Loading…'}</div>}>
        <Routes>
          <Route index element={<><Meta title={meta.homeTitle} description={meta.homeDescription} /><Home /></>} />
          <Route path="sign-in" element={<><Meta title={meta.signInTitle} description={meta.signInDescription} /><SignIn language={language} /></>} />
          <Route path="profile/:username" element={<><Meta title={meta.profileTitle} description={meta.profileDescription} /><Profile language={language} /></>} />
          <Route path="*" element={<><Meta title={meta.notFoundTitle} description={meta.notFoundDescription} /><NotFound /></>} />
        </Routes>
      </Suspense>
    </LanguageContext.Provider>
  )
}
