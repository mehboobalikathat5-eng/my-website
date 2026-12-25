import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Public Firebase web app configuration (project: fir-testing-1abed).
// Values can be overridden via VITE_FIREBASE_* environment variables in .env.
// Never place service account keys or private server secrets in this file.
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyA5Kv1GtycojYXm985g9Cwo8wwGVurBZDw',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'fir-testing-1abed.firebaseapp.com',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://fir-testing-1abed-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'fir-testing-1abed',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'fir-testing-1abed.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1078960210053',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1078960210053:web:93144dc2b81d809e9ae9ec',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-408JCZW1KB',
} as const

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId,
)

// Guard against duplicate initialization during Vite HMR reloads.
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)

export const firebaseStatus = 'Firebase modular SDK (App, Auth, Firestore) initialized.'

export function getFirebaseErrorMessage(error: unknown, hi: boolean): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''

  switch (code) {
    case 'auth/email-already-in-use':
      return hi
        ? 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।'
        : 'This email is already registered. Please log in instead.'
    case 'auth/invalid-email':
      return hi
        ? 'कृपया सही ईमेल पता दर्ज करें।'
        : 'Please enter a valid email address.'
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return hi
        ? 'ईमेल या पासवर्ड गलत है।'
        : 'Incorrect email or password.'
    case 'auth/weak-password':
      return hi
        ? 'पासवर्ड कमजोर है। कम से कम 8 अक्षर और संख्या उपयोग करें।'
        : 'Password is too weak. Use at least 8 characters with letters and numbers.'
    case 'auth/operation-not-allowed':
      return hi
        ? 'Firebase Console में Email/Password Sign-In अभी सक्षम नहीं है। कृपया Authentication → Sign-in method में इसे Enable करें।'
        : 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method).'
    case 'auth/unauthorized-domain':
      return hi
        ? 'यह डोमेन Firebase Authorized Domains में नहीं जुड़ा है। कृपया Authentication → Settings → Authorized domains में इसे जोड़ें।'
        : 'This domain is not listed under Firebase Console → Authentication → Settings → Authorized domains.'
    case 'auth/too-many-requests':
      return hi
        ? 'बहुत अधिक प्रयास हो गए हैं। कृपया थोड़ी देर बाद फिर कोशिश करें।'
        : 'Too many attempts. Please wait a moment and try again.'
    case 'auth/network-request-failed':
      return hi
        ? 'इंटरनेट या नेटवर्क त्रुटि। कृपया कनेक्शन जाँचें।'
        : 'Network error. Please check your internet connection.'
    case 'permission-denied':
      return hi
        ? 'Firestore अनुमति अस्वीकृत (permission-denied)। कृपया Firestore Database बनाएं और firestore.rules deploy करें।'
        : 'Firestore permission denied. Please create the Firestore database and deploy firestore.rules.'
    case 'unavailable':
      return hi
        ? 'Firestore अभी उपलब्ध नहीं है। कृपया कुछ देर बाद प्रयास करें।'
        : 'Firestore is currently unavailable. Please try again shortly.'
    default: {
      const detail =
        error instanceof Error ? error.message : String(error ?? '')
      return hi
        ? `Firebase त्रुटि${code ? ` (${code})` : ''}: ${detail || 'अनुरोध पूरा नहीं हो सका।'}`
        : `Firebase error${code ? ` (${code})` : ''}: ${detail || 'Could not complete the request.'}`
    }
  }
}
