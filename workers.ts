import type { Timestamp } from 'firebase/firestore'

// Public worker profile stored in Firestore at workers/{uid}.
// Private details (phone, email, DOB) stay in users/{uid} (owner-only).
export interface PublicWorkerProfile {
  uid: string
  name: string
  nameLower: string
  trade: string
  state: string
  district: string
  panchayatSamiti: string
  gramPanchayat: string
  blueTick: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface PrivateUserProfile {
  uid: string
  name: string
  firstName: string
  middleName: string
  lastName: string
  email: string
  contactNumber: string
  dateOfBirth: string
  gender: string
  trade: string
  state: string
  district: string
  panchayatSamiti: string
  gramPanchayat: string
  plan: 'free' | 'pro'
  blueTick: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

// Keep trade labels aligned between Home search and SignIn registration so
// Firestore queries match reliably.
export const TRADE_OPTIONS: ReadonlyArray<{ hi: string; en: string }> = [
  { hi: 'चुनाई मिस्त्री', en: 'Chunai Mason' },
  { hi: 'टाइल मिस्त्री', en: 'Tile Mason' },
  { hi: 'स्टील फिक्सर / आरसीसी काम', en: 'Steel Fixer / RCC Work' },
  { hi: 'वेल्डार / सहायक', en: 'Weldaar / Helper' },
  { hi: 'चुनाई मिस्त्री ठेकेदार', en: 'Chunai Mason Contractor' },
  { hi: 'टाइल मिस्त्री ठेकेदार', en: 'Tile Mason Contractor' },
  { hi: 'वेल्डिंग का काम', en: 'Welder Work' },
  { hi: 'बढ़ई का काम', en: 'Carpenter Work' },
  { hi: 'कार मिस्त्री', en: 'Car Mechanic' },
  { hi: 'बाइक मिस्त्री', en: 'Bike Mechanic' },
]

export function getTradeLabel(tradeValue: string, hi: boolean): string {
  const match = TRADE_OPTIONS.find(item => item.en === tradeValue || item.hi === tradeValue)
  if (!match) return tradeValue
  return hi ? match.hi : match.en
}

// Normalize Hindi/English compound labels (e.g. "आसीन्द / Asind") so matching
// between SignIn ("आसीन्द") and Home ("आसीन्द / Asind") works consistently.
export function normalizeLocationKey(value: string): string {
  return value.split(' / ')[0].trim().toLocaleLowerCase()
}
