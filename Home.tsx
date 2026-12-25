import { useEffect, useState, type FormEvent } from 'react'
import { collection, getDocs, limit, orderBy, query, startAt, endAt, where } from 'firebase/firestore'
import { ArrowRight, Menu, X } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Link } from 'react-router'
import { useSiteLanguage } from '@/App'
import { Brand } from '@/components/Brand'
import { PhotoCredits } from '@/components/PhotoCredits'
import { XMark } from '@/components/icons/XMark'
import { db, getFirebaseErrorMessage } from '@/lib/firebase'
import { getTradeLabel, normalizeLocationKey, type PublicWorkerProfile } from '@/lib/workers'

const states = [
  { hi: 'आंध्र प्रदेश', en: 'Andhra Pradesh' }, { hi: 'अरुणाचल प्रदेश', en: 'Arunachal Pradesh' },
  { hi: 'असम', en: 'Assam' }, { hi: 'बिहार', en: 'Bihar' }, { hi: 'छत्तीसगढ़', en: 'Chhattisgarh' },
  { hi: 'गोवा', en: 'Goa' }, { hi: 'गुजरात', en: 'Gujarat' }, { hi: 'हरियाणा', en: 'Haryana' },
  { hi: 'हिमाचल प्रदेश', en: 'Himachal Pradesh' }, { hi: 'झारखंड', en: 'Jharkhand' },
  { hi: 'कर्नाटक', en: 'Karnataka' }, { hi: 'केरल', en: 'Kerala' }, { hi: 'मध्य प्रदेश', en: 'Madhya Pradesh' },
  { hi: 'महाराष्ट्र', en: 'Maharashtra' }, { hi: 'मणिपुर', en: 'Manipur' }, { hi: 'मेघालय', en: 'Meghalaya' },
  { hi: 'मिज़ोरम', en: 'Mizoram' }, { hi: 'नागालैंड', en: 'Nagaland' }, { hi: 'ओडिशा', en: 'Odisha' },
  { hi: 'पंजाब', en: 'Punjab' }, { hi: 'राजस्थान', en: 'Rajasthan' }, { hi: 'सिक्किम', en: 'Sikkim' },
  { hi: 'तमिलनाडु', en: 'Tamil Nadu' }, { hi: 'तेलंगाना', en: 'Telangana' },
  { hi: 'त्रिपुरा', en: 'Tripura' }, { hi: 'उत्तर प्रदेश', en: 'Uttar Pradesh' },
  { hi: 'उत्तराखंड', en: 'Uttarakhand' }, { hi: 'पश्चिम बंगाल', en: 'West Bengal' },
]
const workCategories = [
  { hindi: 'चुनाई मिस्त्री', english: 'Chunai Mason', image: '/images/trade-brick-mason.webp', alt: 'राजमिस्त्री ईंटें और मसाला लगाकर दीवार बना रहा है' },
  { hindi: 'टाइल मिस्त्री', english: 'Tile Mason', image: '/images/trade-tile-mason.webp', alt: 'टाइल मिस्त्री फर्श पर टाइलें लगा रहा है' },
  { hindi: 'स्टील फिक्सर / आरसीसी काम', english: 'Steel Fixer / RCC Work', image: '/images/trade-steel-fixer.webp', alt: 'निर्माण स्थल पर स्टील रीबार का काम' },
  { hindi: 'वेल्डार / सहायक', english: 'Weldaar / Helper', image: '/images/trade-welder.webp', alt: 'सुरक्षा उपकरण पहनकर धातु वेल्ड करता कारीगर' },
  { hindi: 'चुनाई मिस्त्री ठेकेदार', english: 'Chunai Mason Contractor', image: '/images/trade-mason-contractor.webp', alt: 'निर्माण स्थल पर ईंट की दीवार का निरीक्षण करता ठेकेदार' },
  { hindi: 'टाइल मिस्त्री ठेकेदार', english: 'Tile Mason Contractor', image: '/images/trade-tile-contractor.webp', alt: 'टाइल लगाने के काम का निरीक्षण करता कारीगर' },
  { hindi: 'वेल्डिंग का काम', english: 'Welder Work', image: '/images/trade-welder-work.webp', alt: 'A welder working with metal as sparks fly in a workshop' },
  { hindi: 'बढ़ई का काम', english: 'Carpenter Work', image: '/images/trade-carpenter-work.webp', alt: 'A carpenter measuring a wooden plank in a workshop' },
  { hindi: 'कार मिस्त्री', english: 'Car Mechanic', image: '/images/trade-car-mechanic.webp', alt: 'An auto mechanic repairing a car engine in a garage' },
  { hindi: 'बाइक मिस्त्री', english: 'Bike Mechanic', image: '/images/trade-bike-mechanic.webp', alt: 'Mechanics repairing a motorcycle in a garage' },
]
const barmerPanchayatSamitis = {
  'आडेल / Aadel': ['आडेल पनजी / Aadel Panji', 'आदर्श आडेल / Adarsh Adel', 'आसूओं की ढाणी / Aasuon ki Dhani', 'आडेल / Adel', 'अणखिया / Ankhiya', 'अर्जून की ढाणी / Arjun ki Dhani', 'धोलानाडा / Dholanada', 'धोलपालिया नाडा / Dholpaliya Nada', 'गोलिया जैतमाल / Goliya Jetmal', 'खारड़ी बेरी / Khardi Beri', 'खारिया खुर्द / Khariya Khurd', 'मगासर / Magaasar', 'मालपुरा / Malpura', 'मंगले की बेरी / Mangle Ki Beri', 'मीठीबेरी / Meethi Beri', 'नेहरों का बेरा / Nehron ka Baira', 'नेहरों का तला / Nehron ka Tala', 'निम्बलकोट / Nimbalkot', 'नोखड़ा / Nokhara', 'सडेचा / Sadecha', 'सियाग नगर / Siyag Nagar', 'सियागों की ढाणी चक न. 1 / Siyagaon Ki Dhani Chak No.1', 'श्री टीकमगढ़ / Sri Tikamgarh', 'विजय नगर / Vijay Nagar'],
  'बाड़मेर / Barmer': ['आदर्श ढूंढा / Aadrsh Dundha', 'असाड़ा की बेरी / Asada ki Berry', 'आटी / Ati', 'बालेरा / Balera', 'बांदरा / Bandra', 'बाड़मेर आगोर / Barmer Agor', 'बाडमेर गादान / Barmer Gadan', 'बाड़मेर आगौर किशनदासपुरा / Barmer Agor Kishandaspura', 'बाड़मेर ग्रामीण / Barmer Gramin', 'बाड़मेर मगरा / Barmer Magra', 'बीदासर / Beedasar', 'भाडखा / Bhadkha', 'बोथिया जागीर / Bothiya Jageer', 'धोंकलसिंह का गांव / Dhokalsingh Ka Gaon', 'डूंगरसर / Dungarsar', 'हरियाली / Hariyali', 'हिमालय सागर / Himalaya Sagar', 'इन्द्रसिंह नगर / Indrasingh Nagar', 'जालीपा / Jalipa', 'जसाई / Jasai', 'जूना पतरासर / Juna Patrasar', 'कपूरड़ी / Kapurdi', 'काउ का खेड़ा / Kau Ka Kheda', 'कवास / Kawas', 'खारीया तला / Khariya Tala', 'कुर्जा / Kurja', 'लाखेटाली / Lakhetali', 'लंगेरा / Langera', 'महाबार / Mahabar', 'मारूडी / Maroodi', 'मीठड़ा / Meethda', 'मीठड़ी खुर्द / Meethri Khurd', 'मेवानगर / Mewanagar', 'मूढों की ढाणी / Moondhon Ki Dhani', 'मुरटाला गाला / Murtala Gala', 'नागाणा / Nagana', 'परा / Para', 'पुरोहितों की बस्ती / Purohiton ki Basti', 'राजुओणी जाखड़ों की ढाणी / Rajuoni Jakharo ki Dhani', 'रड़वा / Randwa', 'राणीगांव / Ranigaon', 'राणीगांव कला / Ranigaon Kala', 'नयानगर / Nayanagar', 'सदाराम जी का खेडा / Sadaram Ji ka Khera', 'श्यामपुरा / Shyampura', 'सुखपुरा / Sukhpura', 'विक्रमपुरा / Veekrampura'],
} as const
const locations = {
  राजस्थान: { districts: {
    'भीलवाड़ा': { english: 'Bhilwara', samitis: {
      'आसीन्द / Asind': ['बराणा / Barana', 'सुलवाड़ा / Sulwada', 'बोरेला / Borela', 'बामणी / Bamani', 'दांतड़ा / Dantra', 'दड़ावट / Darawat', 'जालरिया / Jalariya', 'पाण्डरू / Pandaru', 'करजालिया / Karjaliya', 'कटार / Katar', 'मोड़ का निम्बाहेड़ा / Mod Ka Nimbaheda', 'जीवलिया / Jivliya', 'नेगड़िया / Negariya', 'पालड़ी / Paladi', 'रघुनाथपुरा / Raghunathpura', 'झालरा / Jhalara', 'रूपपुरा / Rooppura', 'बागमाली / Bagmali', 'तिलोली / Tiloli', 'राजपुरा / Rajpura', 'मालासेरी / Malaseri', 'कांवलास / Kanwlas', 'ब्राह्मणों की सरेरी / Brahamano ki Sareri', 'दौलतगढ़ / Daulatgarh', 'जिन्द्रास / Jindras', 'लाछुड़ा / Lachhura', 'रतनपुरा (लाछुड़ा) / Ratanpura (Lachhura)'],
      'करेड़ा / Kareda': ['थाणा / Thana', 'धापडा / Dhapada', 'शिवपुर / Shivpur', 'गाजुणा / Gajuna', 'किड़ीमाल / Kidimal', 'नारेली / Nareli', 'चानसेन / Chansen', 'ज्ञानगढ़ / Gyangarh', 'मोटा का खेड़ा / Mota Ka Khera', 'गोरधनपुरा / Gordhanpura', 'सुलिया / Suliya', 'चिताम्बा / Chitamba', 'धुंवाला(क.) / Dhunwala (Kareda)', 'दन्तेड़ी / Dantedi', 'गोरख्या / Gorkhya', 'उदयरामजी का गुढा / Udairamji ka Guda', 'डोडखेड़ा / Dodkheda', 'भभाणा / Bhabhana', 'अलगवास / Alagwas', 'सेहणून्दा / Sehnunda', 'बढ्ढू / Baddhu', 'आमदला / Amdala', 'दहीमथा / Dahimatha', 'जालमपुरा / Jalampura', 'करेड़ा / Karera', 'निम्बाहेड़ा जाटान / Nimbahera Jatan', 'भैरूखेडा उर्फ तख्तपुरा / Bherukheda urf Takhtpura', 'चिलेश्वर / Chileshwar', 'उमरी / Umari', 'रामपुरिया / Rampuriya', 'डेलास / Delas', 'चावण्ड़िया / Chawandiya', 'गोपालपुरा / Gopalpura', 'बेमाली / Bemali', 'लादूवास / Laduwas', 'गराडिया / Garadiya', 'गोविन्दपुरा / Govindpura'],
      'कोटड़ी / Kotri': ['कांटी / Kanti', 'कोठाज / Kothaj', 'पारोली / Paroli', 'धनवाड़ा / Dhanwada', 'आसोप / Asop', 'रीठ / Reeth', 'लसाडिया / Lasariya', 'ढोकलिया / Dhokaliya', 'सातोला का खेड़ा / Satola Ka Khera', 'सवाईपुर / Sawaipur', 'सोपुरा / Shopura (Jato Ka)', 'बड़ला / Badla', 'रेड़वास / Redwas', 'बलियाखेड़ा / Baliyakheda', 'सांखड़ा / Sankhada', 'छापरेल / Chhaprel', 'बीरधोल / Birdhol', 'पपलाज / Paplaz', 'कोटड़ी / Kotri', 'नन्दराय / Nandrai', 'गोविन्दपुरा / Govindpura', 'कंकरोलिया घाटी / Kakroliya Ghati', 'गंधेरी / Gandheri', 'मंशा / Mansha', 'जावल / Jawal', 'अखेपुर / Akhepur', 'गहुँली / Gehnuli', 'इटावा / Itawa', 'बड़लियास / Badliyas', 'जीवाखेड़ा / Jeeva Ka Khera', 'दोवनी / Dovani', 'आमा / Ama', 'सुठेपा / Suthepa', 'उदलियास माफी / Udaliyas-Mafi', 'गेन्दलिया / Gendliya', 'रेणवास / Renwas', 'गेगा का खेड़ा / Gega Ka Khera', 'सोपुरा / Shopura', 'किशनगढ़ / Kishangarh', 'आकोला / Akola', 'बन का खेडा / Ban Ka Khera', 'बिशनियां / Bish niya', 'बोरड़ा / Borda', 'दांतड़ा / Dantra', 'रासेड / Raser', 'उदलियास / Udaliyas'],
      'बनेड़ा / Banera': ['सालरियाकला / Salriya Kalan', 'सुल्तानगढ़ / Kodlai', 'बालेसरिया / Balesariya', 'बरण / Baran', 'रामपुरिया उर्फ पायरा / Rampuriya urf Payara', 'बल्दरखा / Baldarkha', 'मुशी / Mushi', 'झांतल / Jhantal', 'निम्बाहेड़ा कला / Nimbahera Kalan', 'लाम्बिया कला / Lambia Kalan', 'लोटीयास / Lotiyas', 'बैरा / Bera', 'रूपाहेली खुर्द / Roopaheli Khurd', 'बबराना / Babrana', 'बामणिया / Bamniya', 'चमनपुरा / Chamanpura', 'डाबला / Dabla', 'घरटा / Gharta', 'कंकोलिया / Kankoliya', 'कासोरिया / Kasoriya', 'खेडलिया / Khedliya', 'कुण्डियाकलां / Kundiyakalan', 'लाम्बिया खुर्द / Lambia Khurd', 'महुआखुर्द / Mahuakhurd', 'मेघरास / Meghras', 'राक्षी / Rakshi', 'रायला / Rayla', 'सरदारनगर / Sardarnagar', 'उपरेडा / Upreda'],
      'बिजौलियां / Bijoliya': ['जलिन्द्री / Jalindri', 'मालका खेड़ा / Mal ka Khera', 'उन्दरो का खेड़ा (मुख्यालय धनवाडा) / Undero ka Khera (Mukyalaya Dhanwara)', 'मांगटला / Mangtala', 'आरोली / Aroli', 'रसदपुरा / Rasadpura', 'सलावटिया / Salawatiya', 'कास्या / Kansya', 'केरखेडा / Kerkhera', 'बणियो का तालाब / Baniyo ka Talab', 'मकरेडी / Makredi', 'भोपतपुरा / Bhopatpura', 'थडौदा / Tharoda', 'गोपालपुरा / Gopalpura', 'चांदजीकी खेड़ी / Chand Ji Ki Kheri', 'इन्द्रपुरा / Indrapura', 'तिलस्वां / Tilaswan', 'उमाजीका खेड़ा / Uma Ji Ka Khera', 'गुढ़ा / Gurha', 'लक्ष्मीखेड़ा / Laxmikhera', 'बिजौलिया खुर्द / Bijoliya Khurd', 'नयानगर / Nayanagar', 'सदाराम जी का खेडा / Sadaram Ji Ka Khera', 'श्यामपुरा / Shyampura', 'सुखपुरा / Sukhpura', 'विक्रमपुरा / Veekrampura'],
      'मांडल / Mandal': ['बनेड़ा / Banera', 'जीरा / Jeera', 'गन्धेर / Gandher', 'टीठोड़ा माफी / Tithoda Mafi', 'टीठोड़ी / Teetori', 'जामोली / Jamoli', 'बावड़ी / Baori', 'बेरी / Beri', 'रोंपा / Ropa', 'फलासिया / Phalasiya', 'ढगारिया कंजर कालोनी (मु.ढगारिया) / Dhagariya Kanjar Colony (Mu. Dhagariya)', 'सरसिया चारणान / Sarsiya Charnan'],
      'माण्डलगढ़ / Mandalgarh': ['बल्दरखा / Baldrakha', 'बीकरण / Beekran', 'बरूंदनी / Barundani', 'भारेण्डा (मुख्यालय पदमपुरा) / Bharenda (Mukhyalaya Padampura)', 'चैनपुरिया / Chainpuriya', 'देबीपुरा / Debipura', 'धाकडखेडी / Dhakarkheri', 'धामणिया / Dhamniya', 'दौलपुरा / Dolpura', 'गणेशपुरा / Ganeshpura', 'होडा / Hoda', 'गेणोली / Genoli', 'जगपुरा / Jagpura', 'जालिया / Jaliya', 'जस्सुजी का खेड़ा / Jassuji Ka Khera', 'झंझोला / Jhanjhola', 'जोजवा / Jojwa', 'कल्याणपुरा / Kalyanpura', 'काछोला / Kachhola', 'खाचरोल / Khachrol', 'खटवाड़ा / Khatwara', 'लाडपुरा / Ladpura', 'महुआ / Mahuwa', 'मानपुरा / Manpura', 'मोहनपुरा / Mohanpura', 'मोटरो का खेड़ा / Motaro Ka Khera', 'नीम का खेड़ा / Neem Ka Kheda', 'मुकंदपुरिया / Mukundpuriya', 'राजगढ़ / Rajgarh', 'रलायता / Ralayata', 'रानीखेड़ा / Ranikhera', 'साण्ड / Sand', 'सराणा / Sarana', 'सरथला / Sarthala', 'श्रीनगर / Shreenagar', 'श्यामगढ़ / Shyamgarh', 'सिंगोली / Singoli', 'सुरास / Suras', 'थलकंला / Thalkalan'],
      'फूलिया कलां / Phooliya Kalan': ['अरवड़ / Arwar', 'बच्छखेड़ा / Bachhkhera', 'बालापुरा / Balapura', 'बड़ला (तस्वारिया का) / Barla', 'बासेड़ा / Bansera', 'बावड़ी / Bawadi', 'बिलिया / Biliya', 'देवरिया / Deoriya', 'देवपुरी / Devpuri', 'धनोप / Dhanop', 'डोहरिया / Dohariya', 'हुकुमपुरा / Hukampura', 'कनेछन कलां / Kanechhan Kalan', 'कनेछन खुर्द / Kanechhan Khurd', 'खामोर / Khamor', 'खेड़ा हेतम / Kheda Hetam', 'कोठियां / Kothiyan', 'नई राज्यास / Nai Rajyas', 'पनोतिया / Panotiya', 'फूलिया कलां / Phooliya Kalan', 'रलायता / Ralayata', 'सणगारी / Sangari', 'सांगरिया / Sangariya', 'तस्वारिया बांसा / Taswariya Bansa'],
      'शम्भूगढ़ / Shambhugarh': ['आकड़सादा / Akarsada', 'आमेसर / Amesar', 'बारणी / Barni', 'बरसणी / Barsani', 'दांतडा / Dantda', 'धोली जेतपुरा / Dhouli Jaitpura', 'दूल्हेपुरा / Dulhepura', 'गांगलास / Ganglas', 'ईंरास / Iras', 'जगपुरा / Jagpura', 'जयनगर / Jainagar', 'जोधड़ास / Jodhras', 'कालियास / Kaliyas', 'मोतीपुर / Motipur', 'मोटरास / Motras', 'परासोली / Parasoli', 'फलामादा / Phalamada', 'रामपुरिया / Rampuriya', 'रायरा / Rayra', 'रुपपुरा / Ruppura', 'संग्रामगढ़ / Sangramgarh', 'शम्भूगढ़ / Shambugarh', 'सोडार / Sodar', 'उंखलिया / Unkhliya'],
      'जहाजपुर / Jahazpur': ['कुराड़िया / Kuradiya', 'धांधोला / Dhandhola', 'धुंवाला / Dhunwala', 'गांगीथला / Gangithala', 'सरसिया / Sarsiya', 'रूणिया बरड़ा / Runiya Barda', 'अमरवासी / Amarwasi', 'ईटुन्दा / Itunda', 'गुढ़ा बिजेठा (मु.बिजेठा) / Gudha Bijetha (Mu. Bijetha)', 'लुहारी कंला / Luhari Kalan', 'लुहारी खुर्द / Luharikhurd', 'गाड़ोली / Gadoli', 'उंचा / Uncha', 'धुधेशवर महादेव (मु.खेमा का खेड़ा) / Dhudheshwarmahdev (Mu. Khema ka Kheda)', 'कुचलवाड़ा कंला / Kuchalwada Kala', 'हनुमान नगर / Hanuman Nagar', 'टीकड़ / Teekar', 'पण्ड़ेर / Pander', 'रावतखेड़ा / Rawat Khera', 'जालमपुरा / Jalampura', 'बिहाड़ा / Bihara', 'जीरा / Jeera', 'गन्धेर / Gandher', 'टीठोड़ा माफी / Tithoda Mafi', 'टीठोड़ी / Teetori', 'जामोली / Jamoli', 'बावड़ी / Baori', 'बेरी / Beri', 'रोंपा / Ropa', 'फलासिया / Phalasiya', 'ढगारिया कंजर कालोनी (मु.ढगारिया) / Dhagariya Kanjar Colony (Mu. Dhagariya)', 'सरसिया चारणान / Sarsiya Charnan'],
    } },
    'बांसवाड़ा': { english: 'Banswara', samitis: {
      'अरथुना / Arthuna': ['अरथुना / Arthuna'], 'आनन्दपुरी / Anandpuri': ['आनन्दपुरी / Anandpuri'],
      'कुशलगढ़ / Kushalgarh': ['उंकाला / Unkala', 'खजुरा / Khajura', 'सारण / Saran', 'सब्बलपुरा / Sabbalpura', 'काकनिया / Kakaniya', 'बिलीपाड़ा / Biilipada', 'रसोडी / Rasodi', 'कोटड़ा / Kotada', 'पोटलिया कोटडा / Potaliya Kotada', 'काकनवानी / Kakanwani', 'घरतारा / Gharatara', 'वसुनी / Vasuni', 'पाडला / Padla', 'चरकनी / Charkani', 'चारण की गडली / Charan ki Gadli', 'घाटा / Ghata', 'आमलीपाड़ा / Aamlipada', 'बगायचा / Bagayacha', 'खाकरिया / Khakriya', 'रामगढ़ / Ramgarh', 'पोटलिया / Potalia', 'मुन्दड़ी / Mundri', 'भीमपुरा / Bheempura', 'खेरदा / Kherda', 'भगतपुरा / Bhagatpura', 'गैरछाभाटड़ा / Gerchabhatda', 'कुशलापाड़ा / Kushlapada', 'खेडपुर / Khedpur', 'नागदा बड़ी / Nagda Badi', 'बडवास बडी / Badwas Badi', 'बडवास छोटी / Badwas Chhoti', 'बाकानेर / Bakaner', 'चुडादा / Chudada', 'देवदासाथ / Devdasath', 'डुंगरीपाडा / Dungripada', 'झीकली / Jheekli', 'कलिंजरा / Kalinjara', 'लोहारिया बडा / Lohariya Bada', 'निशनावट / Nishnawat', 'टाडावडला / Tadavdla', 'ठुम्मठ / Thummath', 'टिमेडा बडा / Timeda Bada', 'टीमेडा छोटा / Timeda Chhota', 'खजुरा उनकाला / Khajura Unkala'],
      'गनोड़ा / Ganodha': ['बिछावाडा / Bichhawara', 'मोटाटाण्डा / Mota Tanda', 'कराणा / Karana', 'लाम्बापाडा / Lambapada', 'बस्सीआडा / Bassi Ada', 'दुकवाडा / Dukwara', 'बोरदा / Borda', 'चिरौला / Chorola', 'अमरसिंह का गडा / Amarsingh Ka Gada', 'बडलिया / Badliya', 'बामनपाडा / Baman Parda', 'भौयर / Bhoyar', 'भुवासा / Bhuwasa', 'चन्दुजी का गढा / Chanduji Ka Gara', 'चिरावाला गढा / Chirawala Garda', 'दौलत सिंह का गडा / Daulat Singh ka Gara', 'डिंडोरिया / Dindoriya', 'दुदका / Doodka', 'गनोड़ा / Ganora', 'जगपुरा / Jagpura', 'ईसरवाला / Isarwala', 'मोरडीनिचली / Mordinichali', 'मोटागांव / Motagaon', 'मुंगाणा / Mungana', 'नागवाला / Nagwala', 'सोनामगरी / Sona Magri'],
      'गढ़ी / Garhi': ['लसाडा / Lasara', 'ओडा / Odaa', 'कोटडा बड़ा / Kotra Bara', 'मेतवाला / Metwala', 'बाई का गड़ा / Bai ka Gada', 'अगरपुरा / Agar Pura', 'रोहनिया खेडा / Rohniya Khera', 'मादलदा / Madalada', 'भगोरा / Bhagora', 'बोदिया नाटावाडा / Bodiya Natawada', 'लोडदा / Lorda', 'नथेली ए. बी / Natheli A, B', 'चौपासाग / Chaupasag', 'वाकावाडा / Wakawada', 'मोर / Mor', 'पाराहेडा / Parahera', 'सेमलिया / Semaliya', 'बोरी / Bori', 'पनासी छोटी / Panasi Chhoti', 'कुवाड़ीया / Kuwadiya', 'रोहाल / Rohaal', 'अडोर / Ador', 'कांकरवा / Kankarwa', 'डकारकुंडी / Dakar Kundi', 'आमजा / Amja', 'बेडवा / Berwa', 'बिलोदा / Biloda', 'डडूका / Dadooka', 'गोपीनाथ का गडा / Gopinath Ka Gara', 'झड़स / Jhadas', 'खरवेडा / Kharveda', 'खेरन का पारडा / Kheran Ka Parda', 'खोडन / Khoran', 'लोहारीया / Lohariya', 'नवागांव / Nawagaon', 'पालोदा / Paloda', 'सामागढ़ा / Samagada', 'सुजाजी का गडा / Sujaji Ka Gara', 'उम्बाडा / Umbara', 'वखतपुरा / Vakhatpura'],
      'घाटोल / Ghatol': ['कडवाआमरी / Kadwa Amri'], 'छोटी सरवा / Chhoti Sarwa': ['बावडी निनामा / Bavadi Ninama', 'गलधर / Galdhar', 'गोपालपुरा / Gopalpura', 'चौखवाडा / Chokhwara', 'कुण्डिया / Kundiya', 'सरोना / Sarona', 'कदवाली बडी / Kadwali Badi', 'छोटी सरवा / Chhoti Sarwa', 'गांदवन / Gandvan', 'रुपगढ़ / Rupgarh', 'सुनारिया / Sunariya', 'वरसाला / Varsala', 'बडीसरवा / Badi Sarwa', 'बस्सी / Bassi', 'बावलिया पाडा / Bawaliya Pada', 'भंवरदा / Bhanwarda', 'बिजोरी बडी / Bijori Badi', 'दरोबाड़िया / Darobadiya', 'महूडा / Mahura', 'मोहकमपुरा / Mohkampura', 'पाटन / Patan', 'सातलिया / Sataliya', 'शोभावटी / Shobhawati'],
      'छोटी सरवन / Chhoti Sarwan': ['छोटी सरवन / Chhoti Sarwan'], 'बांसवाड़ा / Banswara': ['बडवी / Badvi', 'खेरडाबरा / Kher Dabra', 'चीब / Cheeb', 'सियापुर / Siyapur', 'पलोदरा / Palodara', 'नवागांव / Nawa Gaon', 'कडेलिया / Kareliya', 'सिंगपुरा / Singpura', 'कुण्डलाखुर्द / Kundlakhurd Mu-Bortalab', 'चाचाकोटा / Chacha Kota', 'बरोडा / Baroda', 'लक्ष्मणगढ़ झरी / Laxmangarh Jhari', 'सालिया / Saliya', 'पाडीकला / Padi Kalan', 'आंबापुरा / Abapura', 'बदरेल खुर्द / Badrel Khurd', 'देवगढ़ / Deogarh', 'बरवाला राजीया / Barwala Rajeeya', 'भापोर / Bhapor', 'बोदला / Bodla', 'बोरखाबर / Bor Khabar', 'बोरखेडा / Bor Khera', 'बोरीया / Boriya', 'बोरवट / Borwat', 'छापरीया / Chapariya', 'डाबरीमाल / Dabri Mal', 'गढ़ा / Gadha', 'गामडी / Gamdi', 'गणाऊ / Gannau', 'झरनीया / Jharniya', 'झुपेल / Jhoopel', 'कटियोर / Katiyor', 'केसरपुरा / Kesharpura', 'खेड़ा वड़लीपाड़ा / Kheda Barlipara', 'खोड़ी पीपली / Khori Peepli', 'लिमथान / Leemthan', 'महेशपुरा / Maheshpura', 'मलवासा / Malwasa', 'नल्दा / Nalda', 'नवाखेड़ा / Nawakhera', 'निचलाघंटाला / Nichla Ghantala', 'पलासवानी / Palaswani', 'प्रतापनगर / Pratapnagar', 'रामगढ़ / Ramgarh', 'सागडौद / Sagdaud', 'सागवाडिया / Sagwariya', 'सामरिया / Samriya', 'सेवना / Sevna', 'सुरवानिया / Surwaniya', 'टामटिया / Tamatiya', 'उमराई / Umrai', 'उपला घंटाला / Upla Ghantala', 'विरपुर / Veerpur'],
    } },
    'अजमेर': { english: 'Ajmer', samitis: {} }, 'अलवर': { english: 'Alwar', samitis: {} }, 'बालोतरा': { english: 'Balotra', samitis: { 'बालोतरा / Balotra': ['आकडली बक्सीराम / Akarli Bakshiram', 'असाडा / Asada', 'आसोतरा / Asotara', 'बागुंडी / Bagundi', 'भांडियावास / Bhandiyawas', 'भीमरलाई / Bhimarlai', 'भीमरलाई स्टेशन / Bhimarlai Station', 'बिठुजा / Bithuja', 'बुडीवाडा / Budiwara', 'चान्देसरा / Chandesara', 'दूदवा मल्लिनाथ / Doodwa Mallinath', 'दूदवा / Dudwa', 'घडोई नाडी / Ghadoi Nadi', 'गोल स्टेशन / Gole Station', 'गोपड़ी / Gopadi', 'हेमपुरा / Hempura', 'हिंगलाजगढ / Hinglaj Garh', 'जागसा / Jagsa', 'जानियाना / Janiyana', 'कालूड़ी / Kaludi', 'कानाना / Kanana', 'खट्टू / Khattoo', 'खेड़ / Kher', 'किटनोद / Kitnod', 'कितपाला / Kitpala', 'माजीवाला / Majiwala', 'मंडापुरा / Mandapura', 'मेवानगर / Mewanagar', 'मूंगड़ा / Moongra', 'नेवाई / Newai', 'पचपदरा / Pachpadra', 'पनोतरी नाडी / Panotari Nadi', 'पारलू / Parloo', 'पारलू महादेव नगर / Parloo Mahadev Nagar', 'राजेश्वर नगर / Rajeshwar Nagar', 'रामनगर / Ramnagar', 'रामसीन / Ramsin', 'रेवाड़ा जैतमाल / Rewada Jaitmal', 'रेवाड़ा मैया / Rewada Maiya', 'रूपादेवी / Roopadevi', 'सांभरा / Sambhra', 'संत श्री रामेश्वरगिरी नगर / Sant Shree Rameshwargiri Nagar', 'सराना / Sarana', 'शिवनगर / Shivnagar', 'श्री खेतेश्वर ब्रह्मधाम तीर्थ / Shree Kheteshwar Brhamdham Tirth', 'सिमालिया / Simaliya', 'सिणली चौसीरा / Sinali Chousira', 'सिणली जागीर / Sinali Jagir', 'सूरसिंह का ढाणा / Soorsingh ka Dhana', 'टापरा / Tapara', 'थान मललीनाथ / Than Mallinath', 'तिलवाड़ा / Tilwara', 'उमरलाई / Umarlai', 'वरिया भगजी / Variya Bhagji', 'वरीया वरेचा / Variya Varecha', 'विष्णु नगर / Vishnu Nagar'] } },
    'बारां': { english: 'Baran', samitis: {} }, 'बाड़मेर': { english: 'Barmer', samitis: { 'बाड़मेर ग्रामीण / Barmer Rural': ['आदर्श चवा / Aadarsh Chawa', 'आदर्श सांजटा / Aadarsh Sanjata', 'बांकासर / Bankasar', 'बानो का तला / Bano ka Tala', 'बेरीवाला तला / Beriwala Tala', 'भुरटिया / Bhurtiya', 'चवा / Chawa', 'चौधरी रामदान नगर / Choudhary Ramdan Nagar', 'डाबलीसरा / Dablisara', 'डउकियो की ढाणीयां / Daukiyon ki Dhaniya', 'देवाणियों की ढाणी / Devaniyon ki Dhani', 'धन्ने का तला / Dhanne ka Tala', 'डुडीयो की ढाणी / Dudiyon ki Dhani', 'गालाबेरी / Galaberi', 'गंगासरा / Gangasara', 'कंवराबाबा नगर / Kanwrababa Nagar', 'खेतावास / Khetawas', 'कुडला / Kurla', 'मंगने की ढाणी / Mangni ki Dhani', 'मातासर / Matasar', 'मातियोणियों का तला / Motiyoniyon ka Tala', 'पाण्डूसर / Pandusar', 'प्रेमसागर / Premsagar', 'राईको की ढाणी / Raiko ki Dhani', 'रामसर का कुआ / Ramsar ka Kuaa', 'रावतसर / Rawatsar', 'सांजटा / Sanjata', 'सरली / Sarli', 'सरणू भीमजी / Sarnu Bhimji', 'सरनू चिमनजी / Sarnu Chimanji', 'सरनू पनजी / Sarnu Panji', 'शिवकर / Shivkar'] } },
    'ब्यावर': { english: 'Beawar', samitis: {} }, 'भरतपुर': { english: 'Bharatpur', samitis: {} }, 'बीकानेर': { english: 'Bikaner', samitis: {} }, 'बूंदी': { english: 'Bundi', samitis: {} }, 'चित्तौड़गढ़': { english: 'Chittorgarh', samitis: {} }, 'चूरू': { english: 'Churu', samitis: {} }, 'दौसा': { english: 'Dausa', samitis: {} }, 'डीग': { english: 'Deeg', samitis: {} }, 'धौलपुर': { english: 'Dholpur', samitis: {} }, 'डीडवाना-कुचामन': { english: 'Didwana-Kuchaman', samitis: {} }, 'डूंगरपुर': { english: 'Dungarpur', samitis: {} }, 'हनुमानगढ़': { english: 'Hanumangarh', samitis: {} }, 'जयपुर': { english: 'Jaipur', samitis: {} }, 'जैसलमेर': { english: 'Jaisalmer', samitis: {} }, 'जालोर': { english: 'Jalore', samitis: {} }, 'झालावाड़': { english: 'Jhalawar', samitis: {} }, 'झुंझुनूं': { english: 'Jhunjhunu', samitis: {} }, 'जोधपुर': { english: 'Jodhpur', samitis: {} }, 'करौली': { english: 'Karauli', samitis: {} }, 'खैरथल-तिजारा': { english: 'Khairthal-Tijara', samitis: {} }, 'कोटा': { english: 'Kota', samitis: {} }, 'कोटपूतली-बहरोड़': { english: 'Kotputli-Behror', samitis: {} }, 'नागौर': { english: 'Nagaur', samitis: {} }, 'पाली': { english: 'Pali', samitis: {} }, 'फलोदी': { english: 'Phalodi', samitis: {} }, 'प्रतापगढ़': { english: 'Pratapgarh', samitis: {} }, 'राजसमंद': { english: 'Rajsamand', samitis: {} }, 'सलूम्बर': { english: 'Salumbar', samitis: {} }, 'सवाई माधोपुर': { english: 'Sawai Madhopur', samitis: {} }, 'सीकर': { english: 'Sikar', samitis: {} }, 'सिरोही': { english: 'Sirohi', samitis: {} }, 'श्रीगंगानगर': { english: 'Sri Ganganagar', samitis: {} }, 'टोंक': { english: 'Tonk', samitis: {} }, 'उदयपुर': { english: 'Udaipur', samitis: {} },
  } },
} as const

export default function Home() {
  const { language, setLanguage } = useSiteLanguage()
  const [trade, setTrade] = useState('')
  const [state, setState] = useState('')
  const [searchMessage, setSearchMessage] = useState('')
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(false)
  const [areaResults, setAreaResults] = useState<PublicWorkerProfile[]>([])
  const [profileSearch, setProfileSearch] = useState('')
  const [nameResults, setNameResults] = useState<PublicWorkerProfile[]>([])
  const [nameSearching, setNameSearching] = useState(false)
  const [nameSearchError, setNameSearchError] = useState('')
  const [selectedDistrict, setSelectedDistrict] = useState('')
  const [selectedSamiti, setSelectedSamiti] = useState('')
  const [selectedGramPanchayat, setSelectedGramPanchayat] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const hi = language === 'hi'
  const districts = Object.keys(locations[state as keyof typeof locations]?.districts ?? {})
  const samitis = (locations[state as keyof typeof locations]?.districts as Record<string, { samitis: Record<string, readonly string[]> }> | undefined)?.[selectedDistrict]?.samitis ?? {}
  const barmerSamitis = (selectedDistrict === 'बाड़मेर' ? barmerPanchayatSamitis : {}) as Record<string, readonly string[]>
  const availableSamitis = { ...samitis, ...barmerSamitis }
  const gramPanchayats = availableSamitis[selectedSamiti] ?? []

  useEffect(() => {
    const term = profileSearch.trim().toLocaleLowerCase()
    if (term.length < 2) {
      setNameResults([])
      setNameSearchError('')
      setNameSearching(false)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setNameSearching(true)
      setNameSearchError('')
      try {
        const q = query(
          collection(db, 'workers'),
          orderBy('nameLower'),
          startAt(term),
          endAt(`${term}\uf8ff`),
          limit(10),
        )
        const snapshot = await getDocs(q)
        if (!cancelled) {
          setNameResults(snapshot.docs.map(item => item.data() as PublicWorkerProfile))
        }
      } catch (error) {
        if (!cancelled) {
          setNameResults([])
          setNameSearchError(getFirebaseErrorMessage(error, hi))
        }
      } finally {
        if (!cancelled) setNameSearching(false)
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [profileSearch, hi])

  async function handleAreaSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchError('')
    setSearchMessage('')
    setAreaResults([])
    if (!trade || !state || !selectedDistrict || !selectedSamiti || !selectedGramPanchayat) {
      setSearchError(hi ? 'खोज से पहले सभी चरण पूरे करें।' : 'Complete every step before searching.')
      return
    }
    const normalizedSamiti = normalizeLocationKey(selectedSamiti)
    const normalizedGram = normalizeLocationKey(selectedGramPanchayat)
    setSearching(true)
    try {
      const q = query(
        collection(db, 'workers'),
        where('trade', '==', trade),
        where('state', '==', state),
        where('district', '==', selectedDistrict),
        where('panchayatSamiti', '==', normalizedSamiti),
        where('gramPanchayat', '==', normalizedGram),
        limit(25),
      )
      const snapshot = await getDocs(q)
      const workers = snapshot.docs.map(item => item.data() as PublicWorkerProfile)
      setAreaResults(workers)
      if (!workers.length) {
        setSearchMessage(
          hi
            ? `${selectedGramPanchayat} में ${getTradeLabel(trade, true)} का अभी कोई पंजीकृत कामगार नहीं मिला। पहले कामगार पंजीकरण करें।`
            : `No registered ${getTradeLabel(trade, false)} workers found in ${selectedGramPanchayat} yet.`,
        )
      } else {
        setSearchMessage(
          hi
            ? `${workers.length} कामगार मिले:`
            : `Found ${workers.length} worker${workers.length === 1 ? '' : 's'}:`,
        )
      }
    } catch (error) {
      setSearchError(getFirebaseErrorMessage(error, hi))
    } finally {
      setSearching(false)
    }
  }

  return <div className="home-page">
    <header className="site-header">
      <Link to="/" aria-label={hi ? 'Mason & Helper का होम पेज' : 'Mason & Helper home'}><Brand /></Link>
      <button className="menu-toggle" aria-label={menuOpen ? (hi ? 'मेन्यू बंद करें' : 'Close menu') : (hi ? 'मेन्यू खोलें' : 'Open menu')} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? 'header-nav open' : 'header-nav'} aria-label={hi ? 'मुख्य नेविगेशन' : 'Main navigation'}>
        <Link to="/sign-in?mode=login" className="auth-pill text-[var(--auth-highlight)]">{hi ? 'लॉगिन' : 'Login'}</Link>
        <Link to="/sign-in?mode=register" className="register-now-link auth-pill text-[var(--auth-highlight)]">{hi ? 'पंजीकरण करें' : 'Register'}</Link>
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium"><span>{hi ? 'भाषा' : 'Language'}</span><select aria-label={hi ? 'भाषा चुनें' : 'Choose language'} value={language} onChange={event => setLanguage(event.target.value as 'hi' | 'en')} className="min-h-11 rounded-md border border-input bg-background px-3"><option value="hi">हिंदी</option><option value="en">English</option></select></label>
      </nav>
    </header>
    <main>
    <section className="hero">
        <div className="hero-copy"><p className="eyebrow">{hi ? 'काम के लिए, अपने लोग' : 'Local people for the work'}</p><h1 className="font-bold">{hi ? 'अपने पास चुनाई मिस्त्री, टाइल मिस्त्री, वेलदार और ठेकेदार खोजें।' : 'Find brick and tile masons, labourers and contractors nearby.'}</h1><p>{hi ? 'चुनाई, टाइल, प्लंबिंग और दूसरे निर्माण कामों के लिए स्थानीय हुनर खोजें।' : 'Find local skills for brickwork, tiling, plumbing and more.'}</p><a className="button button-light" href="#search" onClick={() => window.setTimeout(() => document.getElementById('trade-select')?.focus(), 0)}>{hi ? 'खोजें' : 'Find workers'} <ArrowRight size={18} /></a></div>
        <div className="hero-photo"><img src="/images/hero-bricklaying.webp" width="1200" height="800" alt={hi ? 'राजमिस्त्री ईंट की दीवार बना रहा है' : 'A mason carefully laying a brick wall'} /></div>
      </section>
      <section className="search-section bg-[var(--samiti-section-bg)] text-foreground" aria-labelledby="samiti-heading" id="search">
        <div className="search-intro"><h2 id="samiti-heading" className="text-left text-foreground">{hi ? 'अपने पास के निर्माण कामगार खोजें।' : 'Find construction workers near you.'}</h2><p className="text-left text-sm text-foreground">{hi ? 'काम के बाद राज्य, ज़िला, पंचायत समिति और ग्राम पंचायत चुनें।' : 'After choosing a trade, select state, district, panchayat samiti and gram panchayat.'}</p></div>
        <form className="search-form" onSubmit={handleAreaSearch}>
          <div className="search-field"><Label htmlFor="trade-select" className="font-bold">{hi ? 'काम चुनें' : 'Choose work'}</Label>
          <Select value={trade} onValueChange={value => { setTrade(value); setState(''); setSelectedDistrict(''); setSelectedSamiti(''); setSelectedGramPanchayat(''); setSearchMessage(''); setSearchError(''); setAreaResults([]) }}>
            <SelectTrigger id="trade-select" className="min-h-11 w-full"><SelectValue placeholder={hi ? 'काम चुनें' : 'Choose a trade'} /></SelectTrigger><SelectContent>{workCategories.map((item, index) => <SelectItem key={item.english} value={item.english} className="font-bold">{index + 1}. {item.hindi} / {item.english}</SelectItem>)}</SelectContent>
          </Select></div>
          <div className="search-field"><Label htmlFor="state-select">{hi ? 'राज्य' : 'State'}</Label>
          <Select value={state} disabled={!trade} onValueChange={value => { setState(value); setSelectedDistrict(''); setSelectedSamiti(''); setSelectedGramPanchayat(''); setSearchMessage(''); setSearchError(''); setAreaResults([]) }}>
            <SelectTrigger id="state-select" className="min-h-11 w-full"><SelectValue placeholder={hi ? 'राज्य चुनें' : 'Choose a state'} /></SelectTrigger><SelectContent>{states.map(item => <SelectItem key={item.en} value={item.hi} disabled={item.hi !== 'राजस्थान'}>{hi ? item.hi : item.en}{item.hi !== 'राजस्थान' ? (hi ? ' — जल्द उपलब्ध' : ' — coming soon') : ''}</SelectItem>)}</SelectContent>
          </Select></div>
          <div className="search-field"><Label htmlFor="district-select">{hi ? 'ज़िला' : 'District'}</Label>
          <Select value={selectedDistrict} disabled={!state} onValueChange={value => { setSelectedDistrict(value); setSelectedSamiti(''); setSelectedGramPanchayat(''); setSearchMessage(''); setSearchError(''); setAreaResults([]) }}>
            <SelectTrigger id="district-select" className="min-h-11 w-full"><SelectValue placeholder={hi ? 'ज़िला चुनें' : 'Choose a district'} /></SelectTrigger><SelectContent>{districts.map(item => <SelectItem key={item} value={item}>{hi ? item : (locations[state as keyof typeof locations].districts as Record<string, { english: string }>)[item].english}</SelectItem>)}</SelectContent>
          </Select></div>
          <div className="search-field"><Label htmlFor="samiti-select">{hi ? 'पंचायत समिति' : 'Panchayat Samiti'}</Label>
          <Select value={selectedSamiti} disabled={!selectedDistrict || !Object.keys(availableSamitis).length} onValueChange={value => { setSelectedSamiti(value); setSelectedGramPanchayat(''); setSearchMessage(''); setSearchError(''); setAreaResults([]) }}>
            <SelectTrigger id="samiti-select" className="min-h-11 w-full"><SelectValue placeholder={hi ? 'पंचायत समिति चुनें' : 'Choose a panchayat samiti'} /></SelectTrigger><SelectContent>{Object.keys(availableSamitis).map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
          </Select></div>
          <div className="search-field"><Label htmlFor="gram-select">{hi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</Label>
          <Select value={selectedGramPanchayat} disabled={!selectedSamiti || !gramPanchayats.length} onValueChange={value => { setSelectedGramPanchayat(value); setSearchMessage(''); setSearchError(''); setAreaResults([]) }}>
            <SelectTrigger id="gram-select" className="min-h-11 w-full"><SelectValue placeholder={hi ? 'ग्राम पंचायत चुनें' : 'Choose a gram panchayat'} /></SelectTrigger><SelectContent>{gramPanchayats.map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
          </Select></div>
          <button className="button search-submit" type="submit" disabled={searching || !trade || !state || !selectedDistrict || !selectedSamiti || !selectedGramPanchayat}>{searching ? (hi ? 'खोज रहे हैं…' : 'Searching…') : (hi ? 'खोज' : 'Search')} <ArrowRight size={18} /></button>
        </form>
        {areaResults.length > 0 && (
          <div className="mt-5 grid gap-3">
            {areaResults.map(worker => (
              <Link key={worker.uid} to={`/profile/${worker.uid}`} className="flex min-h-16 items-center gap-3 rounded-panel bg-card p-3 text-foreground shadow-raised hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground" aria-hidden="true">{worker.name.slice(0, 2).toUpperCase()}</span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{worker.name}</span>
                  <span className="block text-sm text-muted-foreground">{getTradeLabel(worker.trade, hi)} · {worker.gramPanchayat}, {worker.district}</span>
                </span>
                <ArrowRight className="ml-auto size-5 shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>
        )}
        <div className="mt-8 border-t border-border pt-6">
          <Label htmlFor="profile-search" className="text-base font-semibold text-foreground">{hi ? 'कारीगर का नाम खोजें' : 'Search a worker by name'}</Label>
          <input id="profile-search" type="search" value={profileSearch} onChange={event => setProfileSearch(event.target.value)} placeholder={hi ? 'नाम लिखें, जैसे Ravi Kumar' : 'Enter a name, e.g. Ravi Kumar'} className="mt-2 min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
          {nameSearching && <p className="mt-3 text-sm text-muted-foreground" role="status">{hi ? 'Firebase में खोज रहे हैं…' : 'Searching Firebase…'}</p>}
          {nameSearchError && <p className="mt-3 text-sm text-destructive" role="alert">{nameSearchError}</p>}
          {nameResults.length > 0 && (
            <div className="mt-3 grid gap-2">
              {nameResults.map(worker => (
                <Link key={worker.uid} to={`/profile/${worker.uid}`} className="flex min-h-16 items-center gap-3 rounded-panel bg-card p-3 text-foreground shadow-raised hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground" aria-hidden="true">{worker.name.slice(0, 2).toUpperCase()}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{worker.name}</span>
                    <span className="block text-sm text-muted-foreground">{getTradeLabel(worker.trade, hi)} · {worker.district}</span>
                  </span>
                  <ArrowRight className="ml-auto size-5 shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
          {profileSearch.trim() && ['ravi kumar', 'ravi'].some(term => 'ravi kumar'.includes(profileSearch.trim().toLocaleLowerCase()) || profileSearch.trim().toLocaleLowerCase().includes(term)) ? <Link to="/profile/ravi-kumar" className="mt-3 flex min-h-16 items-center gap-3 rounded-panel bg-card p-3 text-foreground shadow-raised hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary font-display text-xl font-bold text-primary-foreground" aria-hidden="true">RK</span><span><span className="block font-semibold">Ravi Kumar</span><span className="text-sm text-muted-foreground">{hi ? 'राजमिस्त्री · नमूना प्रोफ़ाइल' : 'Mason · Demo profile'}</span></span><ArrowRight className="ml-auto size-5" aria-hidden="true" /></Link> : !nameSearching && !nameResults.length && profileSearch.trim() ? <p className="mt-3 text-sm text-foreground" role="status">{hi ? 'इस नाम से कोई प्रोफ़ाइल नहीं मिली। “Ravi Kumar” खोजें या नया कामगार पंजीकरण करें।' : 'No profile found for that name. Try “Ravi Kumar” or register a new worker.'}</p> : !profileSearch.trim() ? <p className="mt-2 text-sm text-muted-foreground">{hi ? 'पंजीकृत कारीगर खोजें या डेमो के लिए Ravi Kumar लिखें।' : 'Search registered workers or type Ravi Kumar for the demo profile.'}</p> : null}
        </div>
        {searchError && <p className="empty-state" role="alert">{searchError}</p>}
        {searchMessage && <p className="empty-state" role="status">{searchMessage}</p>}
        {selectedSamiti && !gramPanchayats.length && <p className="empty-state" role="status">{hi ? 'इस पंचायत समिति के लिए ग्राम पंचायतों की सूची उपलब्ध नहीं है। कृपया दूसरी पंचायत समिति चुनें।' : 'No gram panchayat list is available for this samiti. Please choose another samiti.'}</p>}
      </section>
      <section className="trades-section"><div className="trades-heading"><h2>{hi ? 'काम चुनें' : 'Choose a trade'}</h2><p>{hi ? 'काम पर टैप करें—वह खोज फ़ॉर्म में अपने आप चुन जाएगा।' : 'Tap a trade to select it in the search form.'}</p></div><div className="trade-grid">{workCategories.map((item, index) => <button type="button" className="trade-card min-h-11 text-left" key={item.english} onClick={() => { setTrade(item.english); setState(''); setSelectedDistrict(''); setSelectedSamiti(''); setSelectedGramPanchayat(''); setSearchMessage(''); setSearchError(''); setAreaResults([]); document.getElementById('search')?.scrollIntoView({ behavior: 'smooth' }); window.setTimeout(() => document.getElementById('trade-select')?.focus(), 250) }}><img src={item.image} width="1200" height="800" alt={hi ? (item.alt ?? `${item.hindi} के काम का दृश्य`) : (item.alt ? item.english : `${item.english} work in progress`)} loading="lazy" /><div><span className="font-bold">{index + 1}. {item.hindi}</span><h3 className="font-bold">{item.english}</h3><span className="trade-link text-center">{hi ? 'काम चुनें' : 'Select this trade'} <ArrowRight size={16} /></span></div></button>)}</div></section>
    </main>
    <footer className="site-footer"><Brand /><div className="footer-links"><Link className="auth-pill footer-auth-pill" to="/sign-in">{hi ? 'लॉगिन' : 'Login'}</Link><Link className="auth-pill footer-auth-pill" to="/sign-in">{hi ? 'अभी पंजीकरण करें' : 'Register Now'}</Link></div><nav aria-label={hi ? 'सोशल मीडिया लिंक' : 'Social media links'} className="flex items-center gap-3"><a href="#facebook-link-to-be-added" aria-label="Facebook (link to be added)" title="Facebook link to be added" className="grid size-11 place-items-center rounded-md border border-border text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><img src="/images/facebook-footer.webp" width="2048" height="2048" alt="Facebook logo" className="size-5 object-contain" /></a><a href="#instagram-link-to-be-added" aria-label="Instagram (link to be added)" title="Instagram link to be added" className="grid size-11 place-items-center rounded-md border border-border text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><img src="/images/instagram-footer.webp" width="1331" height="1330" alt="Instagram logo" className="size-5 object-contain" /></a><a href="#x-link-to-be-added" aria-label="X (link to be added)" title="X link to be added" className="grid size-11 place-items-center rounded-md border border-border text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><XMark className="size-5" aria-label="X" /></a></nav><p className="text-left text-sm font-bold">© 2026 Mason &amp; Helper.</p>
    <div className="photo-credits-bar"><PhotoCredits /></div>
    </footer>
  </div>
}
