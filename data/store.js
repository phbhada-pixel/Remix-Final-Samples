// in-memory data store for PHC Bhada National Vector Borne Disease Control Programme
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseIndianDate, formatIndianDateStr, validateDateDdMmYyyy } from './dateParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'db.json');

export const masterData = [
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती पुनम रावसाहेब काळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F6V3",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती शिल्पा पुनम थोरात",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F6V5",
    "villageList": [
      "उंबडगा बू"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती राधा सुरेष पांचळ",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F6V4",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती मनोरमा प्रल्हाद सुवर्णकार",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F6V2",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती आनिता राजाराम बनसोडे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F6V6",
    "villageList": [
      "उंबडगा खू"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती दैवशाला गोविंद शिरसाट",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F6V1",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्रीमती जावंडरे एस.डी.",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F6A",
    "villageList": [
      "आलमला",
      "आलमला तांडा",
      "उंबडगा बू",
      "उंबडगा खू"
    ]
  },
  {
    "upkendra": "आलमला",
    "employeeName": "श्री सगर आभिजीत",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S6",
    "villageList": [
      "आलमला",
      "आलमला तांडा",
      "उंबडगा बू",
      "उंबडगा खू"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती कैसल्या विष्णू ढोक",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V4",
    "villageList": [
      "समदर्गा"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती छाया हेमाद्रीपंत काळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V3",
    "villageList": [
      "समदर्गा"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती नजमुन अल्लाबक्श दरोगे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V1",
    "villageList": [
      "कोरंगळा"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती दुर्गा वैजीनाथ चांडसुरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V5",
    "villageList": [
      "येल्लोरी"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती सविता गोपाळ रिंगनकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V6",
    "villageList": [
      "येल्लोरी"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती सुनिता शहाजी घाडगे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V7",
    "villageList": [
      "येल्लोरी वाडी"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती मंगल हिरामन चव्हाण",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V8",
    "villageList": [
      "औसा तांडा"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती विमल श्रीहरी जंगाले",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F5V2",
    "villageList": [
      "कोरंगळा"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती नागमोडे बी.डी.",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F5A",
    "villageList": [
      "कोरंगळा",
      "औसा तांडा",
      "येल्लोरी वाडी",
      "येल्लोरी",
      "समदर्गा"
    ]
  },
  {
    "upkendra": "कोरंगळा",
    "employeeName": "श्री विश्वंभर शिंदे",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S5",
    "villageList": [
      "कोरंगळा",
      "औसा तांडा",
      "येल्लोरी वाडी",
      "येल्लोरी",
      "समदर्गा"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती सारीका बब्रुवान गजनेत्री",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F2V3",
    "villageList": [
      "काळमाथा"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती ललिता बालाजी साळुंके",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F2V2",
    "villageList": [
      "बोरगांव"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती उमा दयानंद डामगीरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F2V1",
    "villageList": [
      "बोरगांव"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती तस्लीम सय्यद फकीर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F2V3",
    "villageList": [
      "काळमाथा"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती आर्चना दगडु गोरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F2V5",
    "villageList": [
      "कवठा",
      "कवठा तांडा"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती वंदना तीर्थोबा कांबळे",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F2",
    "villageList": [
      "बोरगांव",
      "कवठा",
      "कवठा तांडा",
      "काळमाथा"
    ]
  },
  {
    "upkendra": "बोरगाव",
    "employeeName": "श्री युनुस शेख",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S2",
    "villageList": [
      "बोरगांव",
      "कवठा",
      "कवठा तांडा",
      "काळमाथा"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती शिवकन्या शंकर कुर्डे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V7",
    "villageList": [
      "हाळदुर्ग"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती महादेवी सुखदेव वाडकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V1",
    "villageList": [
      "भादा"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती उषा शिवहरी कुंजीर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V5",
    "villageList": [
      "भादा"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती जयश्री नंदकुमार बुरबुरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V2",
    "villageList": [
      "भादा"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती रेखा मोहन ढवळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V3",
    "villageList": [
      "भादा"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती सुवर्णमाला जगन्नाथ राउत",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V4",
    "villageList": [
      "भादा"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती रुक्मीन किसन गव्हाणे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V6",
    "villageList": [
      "शिंदेवाडी"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती सिंधू बापू तुंदारे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F1V8",
    "villageList": [
      "ब-हाणपूर"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्रीमती शिंदे पी एस",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F1",
    "villageList": [
      "भादा",
      "ब-हाणपूर",
      "हाळदुर्ग",
      "शिंदेवाडी"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्री रवी लिपारे",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S1A1",
    "villageList": [
      "भादा",
      "ब-हाणपूर",
      "हाळदुर्ग",
      "शिंदेवाडी"
    ]
  },
  {
    "upkendra": "भादा",
    "employeeName": "श्री शिरीष रामहरी शिंदे",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S1A2",
    "villageList": [
      "भादा",
      "ब-हाणपूर",
      "हाळदुर्ग",
      "शिंदेवाडी"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती पठाण फरीदा अहेमद",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F3V4",
    "villageList": [
      "आंदोरा"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती गोसीया गैबी पठाण",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F3V5",
    "villageList": [
      "आंदोरा"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती शालू रंगराव वानवडे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F3V2",
    "villageList": [
      "भेटा",
      "नाव्होली"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती पिंपरे चंद्रकला शंकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F3V6",
    "villageList": [
      "भेटा"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती गंगणे कविता सुरेष",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F3V3",
    "villageList": [
      "भेटा"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती चंद्रकला राजेंद्र पुरी",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F3V6",
    "villageList": [
      "वडजी"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्रीमती जाधव आर सी",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F3",
    "villageList": [
      "भेटा",
      "आंदोरा",
      "वडजी",
      "नाव्होली"
    ]
  },
  {
    "upkendra": "भेटा",
    "employeeName": "श्री परमेश्वर काळे",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S3",
    "villageList": [
      "भेटा",
      "आंदोरा",
      "वडजी",
      "नाव्होली"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती ललिता जनार्धन आडे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V3",
    "villageList": [
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती मनिषा सिद्धाप्पा कवटे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V4",
    "villageList": [
      "सत्तधरवाडी"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती माधुरी पोफळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V7",
    "villageList": [
      "उटी बु."
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती रिहाना महताब शेख",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V2",
    "villageList": [
      "उटी बु."
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती संगीता प्रेमसिंग राठोड",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V5",
    "villageList": [
      "सोनपट्टी तांडा"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती माया लिंबाजी वाघमारे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V1",
    "villageList": [
      "लखनगांव"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती ज्योती परशुराम इटकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F7V6",
    "villageList": [
      "लखनगांव"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती जगताप ए टी",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F7",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्री वनराज जाधव",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S7",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्री उजळंबे राजेंद्र सुभाष",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S7A1",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "upkendra": "लखनगाव",
    "employeeName": "श्री रवी लिपारे",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S7",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती रईसा आब्दूल तांबोळी",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V2",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती उर्मीला मधुकर नागरसोगे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V4",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती तारामती चंद्रकांत फुटाणे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V3",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती जयश्री हरिश्चंद्र जाधव",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V5",
    "villageList": [
      "वरवडा"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती पल्लवी किशोर कदम",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V7",
    "villageList": [
      "वरवडा"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती माया बाबुराव माने",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V6",
    "villageList": [
      "जायफळ"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती आशा राजाराम पावले",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "bsCode": "54F4V1",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्रीमती पंचशीला गोरख भांगे",
    "designation": "आरोग्य सेविका (ANM)",
    "bsCode": "54F4",
    "villageList": [
      "शिवली",
      "वरवडा",
      "जायफळ"
    ]
  },
  {
    "upkendra": "शिवली",
    "employeeName": "श्री अनिल एकनाथ भराडे",
    "designation": "आरोग्य सेवक (MPW)",
    "bsCode": "54S4",
    "villageList": [
      "शिवली",
      "वरवडा",
      "जायफळ"
    ]
  },
  {
    "upkendra": "प्रा.आ.केंद्र",
    "employeeName": "बाह्य रुग्ण विभाग",
    "designation": "वैद्यकीय अधिकारी (OPD)",
    "bsCode": "54P",
    "villageList": [
      "Phc भादा"
    ]
  }
];

// ================= SUBCENTER MASTER =================
export const subcenterMaster = [
  {
    "id": "SC_ALMALA",
    "name": "आलमला",
    "headquarter": "आलमला",
    "contactPerson": "श्रीमती जावंडरे एस.डी. (ANM) / श्री सगर आभिजीत (MPW)",
    "population": 5200,
    "houses": 1040,
    "contactPhone": "",
    "villages": [
      "आलमला",
      "उंबडगा बू",
      "उंबडगा खू",
      "आलमला तांडा"
    ]
  },
  {
    "id": "SC_KORANGALA",
    "name": "कोरंगळा",
    "headquarter": "कोरंगळा",
    "contactPerson": "श्रीमती नागमोडे बी.डी. (ANM) / श्री विश्वंभर शिंदे (MPW)",
    "population": 6400,
    "houses": 1280,
    "contactPhone": "",
    "villages": [
      "समदर्गा",
      "कोरंगळा",
      "येल्लोरी",
      "येल्लोरी वाडी",
      "औसा तांडा"
    ]
  },
  {
    "id": "SC_BORGAON",
    "name": "बोरगाव",
    "headquarter": "बोरगांव",
    "contactPerson": "श्रीमती वंदना तीर्थोबा कांबळे (ANM) / श्री युनुस शेख (MPW)",
    "population": 4900,
    "houses": 980,
    "contactPhone": "",
    "villages": [
      "काळमाथा",
      "बोरगांव",
      "कवठा",
      "कवठा तांडा"
    ]
  },
  {
    "id": "SC_BHADA",
    "name": "भादा",
    "headquarter": "भादा",
    "contactPerson": "श्रीमती शिंदे पी एस (ANM) / श्री रवी लिपारे, श्री शिरीष शिंदे (MPW)",
    "population": 7500,
    "houses": 1500,
    "contactPhone": "",
    "villages": [
      "हाळदुर्ग",
      "भादा",
      "शिंदेवाडी",
      "ब-हाणपूर"
    ]
  },
  {
    "id": "SC_BHETA",
    "name": "भेटा",
    "headquarter": "भेटा",
    "contactPerson": "श्रीमती जाधव आर सी (ANM) / श्री परमेश्वर काळे (MPW)",
    "population": 5100,
    "houses": 1020,
    "contactPhone": "",
    "villages": [
      "आंदोरा",
      "भेटा",
      "नाव्होली",
      "वडजी"
    ]
  },
  {
    "id": "SC_LAKHANGAON",
    "name": "लखनगाव",
    "headquarter": "लखनगांव",
    "contactPerson": "श्रीमती जगताप ए टी (ANM) / श्री वनराज जाधव, श्री उजळंबे राजेंद्र सुभाष, श्री रवी लिपारे (MPW)",
    "population": 5800,
    "houses": 1160,
    "contactPhone": "",
    "villages": [
      "सत्तधरवाडी",
      "कुलकर्णी तांडा",
      "उटी बु.",
      "सोनपट्टी तांडा",
      "लखनगांव"
    ]
  },
  {
    "id": "SC_SHIVLI",
    "name": "शिवली",
    "headquarter": "शिवली",
    "contactPerson": "श्रीमती पंचशीला गोरख भांगे (ANM) / श्री अनिल एकनाथ भराडे (MPW)",
    "population": 4800,
    "houses": 960,
    "contactPhone": "",
    "villages": [
      "शिवली",
      "वरवडा",
      "जायफळ"
    ]
  },
  {
    "id": "SC_PHC_OPD",
    "name": "प्रा.आ.केंद्र",
    "headquarter": "प्राथमिक आरोग्य केंद्र भादा",
    "contactPerson": "वैद्यकीय अधिकारी (OPD)",
    "population": 39700,
    "houses": 7940,
    "contactPhone": "",
    "villages": [
      "Phc भादा"
    ]
  }
];

// ================= VILLAGES MASTER (with Population and No. of Houses) =================
export const villagesMaster = [
  {
    "id": "VIL_01",
    "villageName": "आलमला",
    "subcenter": "आलमला",
    "population": 1300,
    "houses": 260,
    "annualSmearTarget": 130,
    "ashaName": "श्रीमती पुनम रावसाहेब काळे, श्रीमती राधा सुरेष पांचळ, श्रीमती मनोरमा प्रल्हाद सुवर्णकार, श्रीमती दैवशाला गोविंद शिरसाट",
    "assignedEmployees": [
      "श्रीमती पुनम रावसाहेब काळे (ASHA)",
      "श्रीमती राधा सुरेष पांचळ (ASHA)",
      "श्रीमती मनोरमा प्रल्हाद सुवर्णकार (ASHA)",
      "श्रीमती दैवशाला गोविंद शिरसाट (ASHA)",
      "श्रीमती जावंडरे एस.डी. (ANM)",
      "श्री सगर आभिजीत (MPW)"
    ]
  },
  {
    "id": "VIL_02",
    "villageName": "उंबडगा बू",
    "subcenter": "आलमला",
    "population": 1300,
    "houses": 260,
    "annualSmearTarget": 130,
    "ashaName": "श्रीमती शिल्पा पुनम थोरात",
    "assignedEmployees": [
      "श्रीमती शिल्पा पुनम थोरात (ASHA)",
      "श्रीमती जावंडरे एस.डी. (ANM)",
      "श्री सगर आभिजीत (MPW)"
    ]
  },
  {
    "id": "VIL_03",
    "villageName": "उंबडगा खू",
    "subcenter": "आलमला",
    "population": 1300,
    "houses": 260,
    "annualSmearTarget": 130,
    "ashaName": "श्रीमती आनिता राजाराम बनसोडे",
    "assignedEmployees": [
      "श्रीमती आनिता राजाराम बनसोडे (ASHA)",
      "श्रीमती जावंडरे एस.डी. (ANM)",
      "श्री सगर आभिजीत (MPW)"
    ]
  },
  {
    "id": "VIL_04",
    "villageName": "आलमला तांडा",
    "subcenter": "आलमला",
    "population": 1300,
    "houses": 260,
    "annualSmearTarget": 130,
    "ashaName": "",
    "assignedEmployees": [
      "श्रीमती जावंडरे एस.डी. (ANM)",
      "श्री सगर आभिजीत (MPW)"
    ]
  },
  {
    "id": "VIL_05",
    "villageName": "समदर्गा",
    "subcenter": "कोरंगळा",
    "population": 1280,
    "houses": 256,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती कैसल्या विष्णू ढोक, श्रीमती छाया हेमाद्रीपंत काळे",
    "assignedEmployees": [
      "श्रीमती कैसल्या विष्णू ढोक (ASHA)",
      "श्रीमती छाया हेमाद्रीपंत काळे (ASHA)",
      "श्रीमती नागमोडे बी.डी. (ANM)",
      "श्री विश्वंभर शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_06",
    "villageName": "कोरंगळा",
    "subcenter": "कोरंगळा",
    "population": 1280,
    "houses": 256,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती नजमुन अल्लाबक्श दरोगे, श्रीमती विमल श्रीहरी जंगाले",
    "assignedEmployees": [
      "श्रीमती नजमुन अल्लाबक्श दरोगे (ASHA)",
      "श्रीमती विमल श्रीहरी जंगाले (ASHA)",
      "श्रीमती नागमोडे बी.डी. (ANM)",
      "श्री विश्वंभर शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_07",
    "villageName": "येल्लोरी",
    "subcenter": "कोरंगळा",
    "population": 1280,
    "houses": 256,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती दुर्गा वैजीनाथ चांडसुरे, श्रीमती सविता गोपाळ रिंगनकर",
    "assignedEmployees": [
      "श्रीमती दुर्गा वैजीनाथ चांडसुरे (ASHA)",
      "श्रीमती सविता गोपाळ रिंगनकर (ASHA)",
      "श्रीमती नागमोडे बी.डी. (ANM)",
      "श्री विश्वंभर शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_08",
    "villageName": "येल्लोरी वाडी",
    "subcenter": "कोरंगळा",
    "population": 1280,
    "houses": 256,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती सुनिता शहाजी घाडगे",
    "assignedEmployees": [
      "श्रीमती सुनिता शहाजी घाडगे (ASHA)",
      "श्रीमती नागमोडे बी.डी. (ANM)",
      "श्री विश्वंभर शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_09",
    "villageName": "औसा तांडा",
    "subcenter": "कोरंगळा",
    "population": 1280,
    "houses": 256,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती मंगल हिरामन चव्हाण",
    "assignedEmployees": [
      "श्रीमती मंगल हिरामन चव्हाण (ASHA)",
      "श्रीमती नागमोडे बी.डी. (ANM)",
      "श्री विश्वंभर शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_10",
    "villageName": "काळमाथा",
    "subcenter": "बोरगाव",
    "population": 1225,
    "houses": 245,
    "annualSmearTarget": 123,
    "ashaName": "श्रीमती सारीका बब्रुवान गजनेत्री, श्रीमती तस्लीम सय्यद फकीर",
    "assignedEmployees": [
      "श्रीमती सारीका बब्रुवान गजनेत्री (ASHA)",
      "श्रीमती तस्लीम सय्यद फकीर (ASHA)",
      "श्रीमती वंदना तीर्थोबा कांबळे (ANM)",
      "श्री युनुस शेख (MPW)"
    ]
  },
  {
    "id": "VIL_11",
    "villageName": "बोरगांव",
    "subcenter": "बोरगाव",
    "population": 1225,
    "houses": 245,
    "annualSmearTarget": 123,
    "ashaName": "श्रीमती ललिता बालाजी साळुंके, श्रीमती उमा दयानंद डामगीरे",
    "assignedEmployees": [
      "श्रीमती ललिता बालाजी साळुंके (ASHA)",
      "श्रीमती उमा दयानंद डामगीरे (ASHA)",
      "श्रीमती वंदना तीर्थोबा कांबळे (ANM)",
      "श्री युनुस शेख (MPW)"
    ]
  },
  {
    "id": "VIL_12",
    "villageName": "कवठा",
    "subcenter": "बोरगाव",
    "population": 1225,
    "houses": 245,
    "annualSmearTarget": 123,
    "ashaName": "श्रीमती आर्चना दगडु गोरे",
    "assignedEmployees": [
      "श्रीमती आर्चना दगडु गोरे (ASHA)",
      "श्रीमती वंदना तीर्थोबा कांबळे (ANM)",
      "श्री युनुस शेख (MPW)"
    ]
  },
  {
    "id": "VIL_13",
    "villageName": "कवठा तांडा",
    "subcenter": "बोरगाव",
    "population": 1225,
    "houses": 245,
    "annualSmearTarget": 123,
    "ashaName": "श्रीमती आर्चना दगडु गोरे",
    "assignedEmployees": [
      "श्रीमती आर्चना दगडु गोरे (ASHA)",
      "श्रीमती वंदना तीर्थोबा कांबळे (ANM)",
      "श्री युनुस शेख (MPW)"
    ]
  },
  {
    "id": "VIL_14",
    "villageName": "हाळदुर्ग",
    "subcenter": "भादा",
    "population": 1875,
    "houses": 375,
    "annualSmearTarget": 188,
    "ashaName": "श्रीमती शिवकन्या शंकर कुर्डे",
    "assignedEmployees": [
      "श्रीमती शिवकन्या शंकर कुर्डे (ASHA)",
      "श्रीमती शिंदे पी एस (ANM)",
      "श्री रवी लिपारे (MPW)",
      "श्री शिरीष रामहरी शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_15",
    "villageName": "भादा",
    "subcenter": "भादा",
    "population": 1875,
    "houses": 375,
    "annualSmearTarget": 188,
    "ashaName": "श्रीमती महादेवी सुखदेव वाडकर, श्रीमती उषा शिवहरी कुंजीर, श्रीमती जयश्री नंदकुमार बुरबुरे, श्रीमती रेखा मोहन ढवळे, श्रीमती सुवर्णमाला जगन्नाथ राउत",
    "assignedEmployees": [
      "श्रीमती महादेवी सुखदेव वाडकर (ASHA)",
      "श्रीमती उषा शिवहरी कुंजीर (ASHA)",
      "श्रीमती जयश्री नंदकुमार बुरबुरे (ASHA)",
      "श्रीमती रेखा मोहन ढवळे (ASHA)",
      "श्रीमती सुवर्णमाला जगन्नाथ राउत (ASHA)",
      "श्रीमती शिंदे पी एस (ANM)",
      "श्री रवी लिपारे (MPW)",
      "श्री शिरीष रामहरी शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_16",
    "villageName": "शिंदेवाडी",
    "subcenter": "भादा",
    "population": 1875,
    "houses": 375,
    "annualSmearTarget": 188,
    "ashaName": "श्रीमती रुक्मीन किसन गव्हाणे",
    "assignedEmployees": [
      "श्रीमती रुक्मीन किसन गव्हाणे (ASHA)",
      "श्रीमती शिंदे पी एस (ANM)",
      "श्री रवी लिपारे (MPW)",
      "श्री शिरीष रामहरी शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_17",
    "villageName": "ब-हाणपूर",
    "subcenter": "भादा",
    "population": 1875,
    "houses": 375,
    "annualSmearTarget": 188,
    "ashaName": "श्रीमती सिंधू बापू तुंदारे",
    "assignedEmployees": [
      "श्रीमती सिंधू बापू तुंदारे (ASHA)",
      "श्रीमती शिंदे पी एस (ANM)",
      "श्री रवी लिपारे (MPW)",
      "श्री शिरीष रामहरी शिंदे (MPW)"
    ]
  },
  {
    "id": "VIL_18",
    "villageName": "आंदोरा",
    "subcenter": "भेटा",
    "population": 1275,
    "houses": 255,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती पठाण फरीदा अहेमद, श्रीमती गोसीया गैबी पठाण",
    "assignedEmployees": [
      "श्रीमती पठाण फरीदा अहेमद (ASHA)",
      "श्रीमती गोसीया गैबी पठाण (ASHA)",
      "श्रीमती जाधव आर सी (ANM)",
      "श्री परमेश्वर काळे (MPW)"
    ]
  },
  {
    "id": "VIL_19",
    "villageName": "भेटा",
    "subcenter": "भेटा",
    "population": 1275,
    "houses": 255,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती शालू रंगराव वानवडे, श्रीमती पिंपरे चंद्रकला शंकर, श्रीमती गंगणे कविता सुरेष",
    "assignedEmployees": [
      "श्रीमती शालू रंगराव वानवडे (ASHA)",
      "श्रीमती पिंपरे चंद्रकला शंकर (ASHA)",
      "श्रीमती गंगणे कविता सुरेष (ASHA)",
      "श्रीमती जाधव आर सी (ANM)",
      "श्री परमेश्वर काळे (MPW)"
    ]
  },
  {
    "id": "VIL_20",
    "villageName": "नाव्होली",
    "subcenter": "भेटा",
    "population": 1275,
    "houses": 255,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती शालू रंगराव वानवडे",
    "assignedEmployees": [
      "श्रीमती शालू रंगराव वानवडे (ASHA)",
      "श्रीमती जाधव आर सी (ANM)",
      "श्री परमेश्वर काळे (MPW)"
    ]
  },
  {
    "id": "VIL_21",
    "villageName": "वडजी",
    "subcenter": "भेटा",
    "population": 1275,
    "houses": 255,
    "annualSmearTarget": 128,
    "ashaName": "श्रीमती चंद्रकला राजेंद्र पुरी",
    "assignedEmployees": [
      "श्रीमती चंद्रकला राजेंद्र पुरी (ASHA)",
      "श्रीमती जाधव आर सी (ANM)",
      "श्री परमेश्वर काळे (MPW)"
    ]
  },
  {
    "id": "VIL_22",
    "villageName": "सत्तधरवाडी",
    "subcenter": "लखनगाव",
    "population": 1160,
    "houses": 232,
    "annualSmearTarget": 116,
    "ashaName": "श्रीमती ललिता जनार्धन आडे, श्रीमती मनिषा सिद्धाप्पा कवटे",
    "assignedEmployees": [
      "श्रीमती ललिता जनार्धन आडे (ASHA)",
      "श्रीमती मनिषा सिद्धाप्पा कवटे (ASHA)",
      "श्रीमती जगताप ए टी (ANM)",
      "श्री वनराज जाधव (MPW)",
      "श्री उजळंबे राजेंद्र सुभाष (MPW)",
      "श्री रवी लिपारे (MPW)"
    ]
  },
  {
    "id": "VIL_23",
    "villageName": "कुलकर्णी तांडा",
    "subcenter": "लखनगाव",
    "population": 1160,
    "houses": 232,
    "annualSmearTarget": 116,
    "ashaName": "श्रीमती ललिता जनार्धन आडे",
    "assignedEmployees": [
      "श्रीमती ललिता जनार्धन आडे (ASHA)",
      "श्रीमती जगताप ए टी (ANM)",
      "श्री वनराज जाधव (MPW)",
      "श्री उजळंबे राजेंद्र सुभाष (MPW)",
      "श्री रवी लिपारे (MPW)"
    ]
  },
  {
    "id": "VIL_24",
    "villageName": "उटी बु.",
    "subcenter": "लखनगाव",
    "population": 1160,
    "houses": 232,
    "annualSmearTarget": 116,
    "ashaName": "श्रीमती माधुरी पोफळे, श्रीमती रिहाना महताब शेख",
    "assignedEmployees": [
      "श्रीमती माधुरी पोफळे (ASHA)",
      "श्रीमती रिहाना महताब शेख (ASHA)",
      "श्रीमती जगताप ए टी (ANM)",
      "श्री वनराज जाधव (MPW)",
      "श्री उजळंबे राजेंद्र सुभाष (MPW)",
      "श्री रवी लिपारे (MPW)"
    ]
  },
  {
    "id": "VIL_25",
    "villageName": "सोनपट्टी तांडा",
    "subcenter": "लखनगाव",
    "population": 1160,
    "houses": 232,
    "annualSmearTarget": 116,
    "ashaName": "श्रीमती संगीता प्रेमसिंग राठोड",
    "assignedEmployees": [
      "श्रीमती संगीता प्रेमसिंग राठोड (ASHA)",
      "श्रीमती जगताप ए टी (ANM)",
      "श्री वनराज जाधव (MPW)",
      "श्री उजळंबे राजेंद्र सुभाष (MPW)",
      "श्री रवी लिपारे (MPW)"
    ]
  },
  {
    "id": "VIL_26",
    "villageName": "लखनगांव",
    "subcenter": "लखनगाव",
    "population": 1160,
    "houses": 232,
    "annualSmearTarget": 116,
    "ashaName": "श्रीमती माया लिंबाजी वाघमारे, श्रीमती ज्योती परशुराम इटकर",
    "assignedEmployees": [
      "श्रीमती माया लिंबाजी वाघमारे (ASHA)",
      "श्रीमती ज्योती परशुराम इटकर (ASHA)",
      "श्रीमती जगताप ए टी (ANM)",
      "श्री वनराज जाधव (MPW)",
      "श्री उजळंबे राजेंद्र सुभाष (MPW)",
      "श्री रवी लिपारे (MPW)"
    ]
  },
  {
    "id": "VIL_27",
    "villageName": "शिवली",
    "subcenter": "शिवली",
    "population": 1600,
    "houses": 320,
    "annualSmearTarget": 160,
    "ashaName": "श्रीमती रईसा आब्दूल तांबोळी, श्रीमती उर्मीला मधुकर नागरसोगे, श्रीमती तारामती चंद्रकांत फुटाणे, श्रीमती आशा राजाराम पावले",
    "assignedEmployees": [
      "श्रीमती रईसा आब्दूल तांबोळी (ASHA)",
      "श्रीमती उर्मीला मधुकर नागरसोगे (ASHA)",
      "श्रीमती तारामती चंद्रकांत फुटाणे (ASHA)",
      "श्रीमती आशा राजाराम पावले (ASHA)",
      "श्रीमती पंचशीला गोरख भांगे (ANM)",
      "श्री अनिल एकनाथ भराडे (MPW)"
    ]
  },
  {
    "id": "VIL_28",
    "villageName": "वरवडा",
    "subcenter": "शिवली",
    "population": 1600,
    "houses": 320,
    "annualSmearTarget": 160,
    "ashaName": "श्रीमती जयश्री हरिश्चंद्र जाधव, श्रीमती पल्लवी किशोर कदम",
    "assignedEmployees": [
      "श्रीमती जयश्री हरिश्चंद्र जाधव (ASHA)",
      "श्रीमती पल्लवी किशोर कदम (ASHA)",
      "श्रीमती पंचशीला गोरख भांगे (ANM)",
      "श्री अनिल एकनाथ भराडे (MPW)"
    ]
  },
  {
    "id": "VIL_29",
    "villageName": "जायफळ",
    "subcenter": "शिवली",
    "population": 1600,
    "houses": 320,
    "annualSmearTarget": 160,
    "ashaName": "श्रीमती माया बाबुराव माने",
    "assignedEmployees": [
      "श्रीमती माया बाबुराव माने (ASHA)",
      "श्रीमती पंचशीला गोरख भांगे (ANM)",
      "श्री अनिल एकनाथ भराडे (MPW)"
    ]
  },
  {
    "id": "VIL_30",
    "villageName": "Phc भादा",
    "subcenter": "प्रा.आ.केंद्र",
    "population": 5000,
    "houses": 1000,
    "annualSmearTarget": 500,
    "ashaName": "",
    "assignedEmployees": [
      "बाह्य रुग्ण विभाग (MO)"
    ]
  }
];

// ================= SUBCENTER-WISE EMPLOYEE MASTER (ANM, MPW, ASHA, MO) =================
export const employeeMaster = [
  {
    "id": "EMP_001",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती पुनम रावसाहेब काळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F6V3",
    "mobile": "",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "id": "EMP_002",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती शिल्पा पुनम थोरात",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F6V5",
    "mobile": "",
    "villageList": [
      "उंबडगा बू"
    ]
  },
  {
    "id": "EMP_003",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती राधा सुरेष पांचळ",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F6V4",
    "mobile": "",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "id": "EMP_004",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती मनोरमा प्रल्हाद सुवर्णकार",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F6V2",
    "mobile": "",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "id": "EMP_005",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती आनिता राजाराम बनसोडे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F6V6",
    "mobile": "",
    "villageList": [
      "उंबडगा खू"
    ]
  },
  {
    "id": "EMP_006",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती दैवशाला गोविंद शिरसाट",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F6V1",
    "mobile": "",
    "villageList": [
      "आलमला"
    ]
  },
  {
    "id": "EMP_007",
    "upkendra": "आलमला",
    "employeeName": "श्रीमती जावंडरे एस.डी.",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F6A",
    "mobile": "",
    "villageList": [
      "आलमला",
      "आलमला तांडा",
      "उंबडगा बू",
      "उंबडगा खू"
    ]
  },
  {
    "id": "EMP_008",
    "upkendra": "आलमला",
    "employeeName": "श्री सगर आभिजीत",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S6",
    "mobile": "",
    "villageList": [
      "आलमला",
      "आलमला तांडा",
      "उंबडगा बू",
      "उंबडगा खू"
    ]
  },
  {
    "id": "EMP_009",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती कैसल्या विष्णू ढोक",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V4",
    "mobile": "",
    "villageList": [
      "समदर्गा"
    ]
  },
  {
    "id": "EMP_010",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती छाया हेमाद्रीपंत काळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V3",
    "mobile": "",
    "villageList": [
      "समदर्गा"
    ]
  },
  {
    "id": "EMP_011",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती नजमुन अल्लाबक्श दरोगे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V1",
    "mobile": "",
    "villageList": [
      "कोरंगळा"
    ]
  },
  {
    "id": "EMP_012",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती दुर्गा वैजीनाथ चांडसुरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V5",
    "mobile": "",
    "villageList": [
      "येल्लोरी"
    ]
  },
  {
    "id": "EMP_013",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती सविता गोपाळ रिंगनकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V6",
    "mobile": "",
    "villageList": [
      "येल्लोरी"
    ]
  },
  {
    "id": "EMP_014",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती सुनिता शहाजी घाडगे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V7",
    "mobile": "",
    "villageList": [
      "येल्लोरी वाडी"
    ]
  },
  {
    "id": "EMP_015",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती मंगल हिरामन चव्हाण",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V8",
    "mobile": "",
    "villageList": [
      "औसा तांडा"
    ]
  },
  {
    "id": "EMP_016",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती विमल श्रीहरी जंगाले",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F5V2",
    "mobile": "",
    "villageList": [
      "कोरंगळा"
    ]
  },
  {
    "id": "EMP_017",
    "upkendra": "कोरंगळा",
    "employeeName": "श्रीमती नागमोडे बी.डी.",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F5A",
    "mobile": "",
    "villageList": [
      "कोरंगळा",
      "औसा तांडा",
      "येल्लोरी वाडी",
      "येल्लोरी",
      "समदर्गा"
    ]
  },
  {
    "id": "EMP_018",
    "upkendra": "कोरंगळा",
    "employeeName": "श्री विश्वंभर शिंदे",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S5",
    "mobile": "",
    "villageList": [
      "कोरंगळा",
      "औसा तांडा",
      "येल्लोरी वाडी",
      "येल्लोरी",
      "समदर्गा"
    ]
  },
  {
    "id": "EMP_019",
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती सारीका बब्रुवान गजनेत्री",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F2V3",
    "mobile": "",
    "villageList": [
      "काळमाथा"
    ]
  },
  {
    "id": "EMP_020",
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती ललिता बालाजी साळुंके",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F2V2",
    "mobile": "",
    "villageList": [
      "बोरगांव"
    ]
  },
  {
    "id": "EMP_021",
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती उमा दयानंद डामगीरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F2V1",
    "mobile": "",
    "villageList": [
      "बोरगांव"
    ]
  },
  {
    "id": "EMP_022",
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती तस्लीम सय्यद फकीर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F2V3",
    "mobile": "",
    "villageList": [
      "काळमाथा"
    ]
  },
  {
    "id": "EMP_023",
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती आर्चना दगडु गोरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F2V5",
    "mobile": "",
    "villageList": [
      "कवठा",
      "कवठा तांडा"
    ]
  },
  {
    "id": "EMP_024",
    "upkendra": "बोरगाव",
    "employeeName": "श्रीमती वंदना तीर्थोबा कांबळे",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F2",
    "mobile": "",
    "villageList": [
      "बोरगांव",
      "कवठा",
      "कवठा तांडा",
      "काळमाथा"
    ]
  },
  {
    "id": "EMP_025",
    "upkendra": "बोरगाव",
    "employeeName": "श्री युनुस शेख",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S2",
    "mobile": "",
    "villageList": [
      "बोरगांव",
      "कवठा",
      "कवठा तांडा",
      "काळमाथा"
    ]
  },
  {
    "id": "EMP_026",
    "upkendra": "भादा",
    "employeeName": "श्रीमती शिवकन्या शंकर कुर्डे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V7",
    "mobile": "",
    "villageList": [
      "हाळदुर्ग"
    ]
  },
  {
    "id": "EMP_027",
    "upkendra": "भादा",
    "employeeName": "श्रीमती महादेवी सुखदेव वाडकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V1",
    "mobile": "",
    "villageList": [
      "भादा"
    ]
  },
  {
    "id": "EMP_028",
    "upkendra": "भादा",
    "employeeName": "श्रीमती उषा शिवहरी कुंजीर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V5",
    "mobile": "",
    "villageList": [
      "भादा"
    ]
  },
  {
    "id": "EMP_029",
    "upkendra": "भादा",
    "employeeName": "श्रीमती जयश्री नंदकुमार बुरबुरे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V2",
    "mobile": "",
    "villageList": [
      "भादा"
    ]
  },
  {
    "id": "EMP_030",
    "upkendra": "भादा",
    "employeeName": "श्रीमती रेखा मोहन ढवळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V3",
    "mobile": "",
    "villageList": [
      "भादा"
    ]
  },
  {
    "id": "EMP_031",
    "upkendra": "भादा",
    "employeeName": "श्रीमती सुवर्णमाला जगन्नाथ राउत",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V4",
    "mobile": "",
    "villageList": [
      "भादा"
    ]
  },
  {
    "id": "EMP_032",
    "upkendra": "भादा",
    "employeeName": "श्रीमती रुक्मीन किसन गव्हाणे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V6",
    "mobile": "",
    "villageList": [
      "शिंदेवाडी"
    ]
  },
  {
    "id": "EMP_033",
    "upkendra": "भादा",
    "employeeName": "श्रीमती सिंधू बापू तुंदारे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F1V8",
    "mobile": "",
    "villageList": [
      "ब-हाणपूर"
    ]
  },
  {
    "id": "EMP_034",
    "upkendra": "भादा",
    "employeeName": "श्रीमती शिंदे पी एस",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F1",
    "mobile": "",
    "villageList": [
      "भादा",
      "ब-हाणपूर",
      "हाळदुर्ग",
      "शिंदेवाडी"
    ]
  },
  {
    "id": "EMP_035",
    "upkendra": "भादा",
    "employeeName": "श्री रवी लिपारे",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S1A1",
    "mobile": "",
    "villageList": [
      "भादा",
      "ब-हाणपूर",
      "हाळदुर्ग",
      "शिंदेवाडी"
    ]
  },
  {
    "id": "EMP_036",
    "upkendra": "भादा",
    "employeeName": "श्री शिरीष रामहरी शिंदे",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S1A2",
    "mobile": "",
    "villageList": [
      "भादा",
      "ब-हाणपूर",
      "हाळदुर्ग",
      "शिंदेवाडी"
    ]
  },
  {
    "id": "EMP_037",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती पठाण फरीदा अहेमद",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F3V4",
    "mobile": "",
    "villageList": [
      "आंदोरा"
    ]
  },
  {
    "id": "EMP_038",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती गोसीया गैबी पठाण",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F3V5",
    "mobile": "",
    "villageList": [
      "आंदोरा"
    ]
  },
  {
    "id": "EMP_039",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती शालू रंगराव वानवडे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F3V2",
    "mobile": "",
    "villageList": [
      "भेटा",
      "नाव्होली"
    ]
  },
  {
    "id": "EMP_040",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती पिंपरे चंद्रकला शंकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F3V6",
    "mobile": "",
    "villageList": [
      "भेटा"
    ]
  },
  {
    "id": "EMP_041",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती गंगणे कविता सुरेष",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F3V3",
    "mobile": "",
    "villageList": [
      "भेटा"
    ]
  },
  {
    "id": "EMP_042",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती चंद्रकला राजेंद्र पुरी",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F3V6",
    "mobile": "",
    "villageList": [
      "वडजी"
    ]
  },
  {
    "id": "EMP_043",
    "upkendra": "भेटा",
    "employeeName": "श्रीमती जाधव आर सी",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F3",
    "mobile": "",
    "villageList": [
      "भेटा",
      "आंदोरा",
      "वडजी",
      "नाव्होली"
    ]
  },
  {
    "id": "EMP_044",
    "upkendra": "भेटा",
    "employeeName": "श्री परमेश्वर काळे",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S3",
    "mobile": "",
    "villageList": [
      "भेटा",
      "आंदोरा",
      "वडजी",
      "नाव्होली"
    ]
  },
  {
    "id": "EMP_045",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती ललिता जनार्धन आडे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V3",
    "mobile": "",
    "villageList": [
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "id": "EMP_046",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती मनिषा सिद्धाप्पा कवटे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V4",
    "mobile": "",
    "villageList": [
      "सत्तधरवाडी"
    ]
  },
  {
    "id": "EMP_047",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती माधुरी पोफळे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V7",
    "mobile": "",
    "villageList": [
      "उटी बु."
    ]
  },
  {
    "id": "EMP_048",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती रिहाना महताब शेख",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V2",
    "mobile": "",
    "villageList": [
      "उटी बु."
    ]
  },
  {
    "id": "EMP_049",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती संगीता प्रेमसिंग राठोड",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V5",
    "mobile": "",
    "villageList": [
      "सोनपट्टी तांडा"
    ]
  },
  {
    "id": "EMP_050",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती माया लिंबाजी वाघमारे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V1",
    "mobile": "",
    "villageList": [
      "लखनगांव"
    ]
  },
  {
    "id": "EMP_051",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती ज्योती परशुराम इटकर",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F7V6",
    "mobile": "",
    "villageList": [
      "लखनगांव"
    ]
  },
  {
    "id": "EMP_052",
    "upkendra": "लखनगाव",
    "employeeName": "श्रीमती जगताप ए टी",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F7",
    "mobile": "",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "id": "EMP_053",
    "upkendra": "लखनगाव",
    "employeeName": "श्री वनराज जाधव",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S7",
    "mobile": "",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "id": "EMP_053A",
    "upkendra": "लखनगाव",
    "employeeName": "श्री उजळंबे राजेंद्र सुभाष",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S7A1",
    "mobile": "",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "id": "EMP_053B",
    "upkendra": "लखनगाव",
    "employeeName": "श्री रवी लिपारे",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S7",
    "mobile": "",
    "villageList": [
      "लखनगांव",
      "सोनपट्टी तांडा",
      "उटी बु.",
      "सत्तधरवाडी",
      "कुलकर्णी तांडा"
    ]
  },
  {
    "id": "EMP_054",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती रईसा आब्दूल तांबोळी",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V2",
    "mobile": "",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "id": "EMP_055",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती उर्मीला मधुकर नागरसोगे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V4",
    "mobile": "",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "id": "EMP_056",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती तारामती चंद्रकांत फुटाणे",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V3",
    "mobile": "",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "id": "EMP_057",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती जयश्री हरिश्चंद्र जाधव",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V5",
    "mobile": "",
    "villageList": [
      "वरवडा"
    ]
  },
  {
    "id": "EMP_058",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती पल्लवी किशोर कदम",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V7",
    "mobile": "",
    "villageList": [
      "वरवडा"
    ]
  },
  {
    "id": "EMP_059",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती माया बाबुराव माने",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V6",
    "mobile": "",
    "villageList": [
      "जायफळ"
    ]
  },
  {
    "id": "EMP_060",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती आशा राजाराम पावले",
    "designation": "आशा स्वयंसेविका (ASHA)",
    "category": "ASHA",
    "bsCode": "54F4V1",
    "mobile": "",
    "villageList": [
      "शिवली"
    ]
  },
  {
    "id": "EMP_061",
    "upkendra": "शिवली",
    "employeeName": "श्रीमती पंचशीला गोरख भांगे",
    "designation": "आरोग्य सेविका (ANM)",
    "category": "ANM",
    "bsCode": "54F4",
    "mobile": "",
    "villageList": [
      "शिवली",
      "वरवडा",
      "जायफळ"
    ]
  },
  {
    "id": "EMP_062",
    "upkendra": "शिवली",
    "employeeName": "श्री अनिल एकनाथ भराडे",
    "designation": "आरोग्य सेवक (MPW)",
    "category": "MPW",
    "bsCode": "54S4",
    "mobile": "",
    "villageList": [
      "शिवली",
      "वरवडा",
      "जायफळ"
    ]
  },
  {
    "id": "EMP_063",
    "upkendra": "प्रा.आ.केंद्र",
    "employeeName": "बाह्य रुग्ण विभाग",
    "designation": "वैद्यकीय अधिकारी (OPD)",
    "category": "MO",
    "bsCode": "54P",
    "mobile": "",
    "villageList": [
      "Phc भादा"
    ]
  }
];

// ================= TRANSFER FACILITY HISTORY =================
export const transferHistory = [];

// Synchronize masterData whenever employeeMaster changes
export function syncMasterData() {
  masterData.length = 0;
  employeeMaster.forEach(e => {
    masterData.push({
      id: e.id || '',
      upkendra: e.upkendra,
      employeeName: e.employeeName,
      designation: e.designation,
      category: e.category || '',
      bsCode: e.bsCode,
      mobile: e.mobile || '',
      startDate: e.startDate || '',
      villageList: Array.isArray(e.villageList) ? [...e.villageList] : []
    });
  });
}

// Transfer an employee to another village / subcenter and update all linked records
export function transferEmployee(empIdOrObj, targetUpkendra, newVillages, newBsCode, reason, orderNo, transferType, transferDate, destinationName) {
  let empId = empIdOrObj;
  if (typeof empIdOrObj === 'object' && empIdOrObj !== null) {
    empId = empIdOrObj.employeeId || empIdOrObj.id;
    targetUpkendra = empIdOrObj.toSubcenter || empIdOrObj.targetUpkendra || empIdOrObj.subcenter;
    newVillages = empIdOrObj.appliedVillages || empIdOrObj.newVillages || empIdOrObj.villageList || empIdOrObj.targetVillages || empIdOrObj.targetVillage;
    newBsCode = empIdOrObj.newBsCode || empIdOrObj.bsCode;
    reason = empIdOrObj.reason;
    orderNo = empIdOrObj.orderNumber || empIdOrObj.orderNo;
    transferType = empIdOrObj.transferType || '';
    transferDate = empIdOrObj.transferDate || empIdOrObj.date || '';
    destinationName = empIdOrObj.destinationName || empIdOrObj.outOfPhcDestination || '';
  }

  // Normalize newVillages to array
  if (typeof newVillages === 'string') {
    newVillages = newVillages.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (!Array.isArray(newVillages)) {
    newVillages = [];
  }

  const emp = employeeMaster.find(e => e.id === empId || e.employeeName === empId);
  if (!emp) return { success: false, message: `कर्मचारी '${empId}' सापडला नाही.` };

  const prevUpkendra = emp.upkendra || "भादा";
  const oldBsCode = emp.bsCode || "";
  const prevVillages = [...(emp.villageList || [])];

  const isOutPhcLabel = (val) => {
    const s = String(val || '').trim();
    const low = s.toLowerCase();
    return s.includes('प्रा.आ.केंद्राबाहेर') || low.includes('out of phc') || low.includes('outofphc') || low.includes('out_of_phc');
  };
  const isOutOfPhc = String(transferType || '').toUpperCase() === 'OUT_OF_PHC' || isOutPhcLabel(targetUpkendra);

  const pad = n => String(n).padStart(2, '0');
  let tfDateObj = new Date();
  if (transferDate) {
    const mIso = String(transferDate).trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    const mDmy = String(transferDate).trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (mIso) tfDateObj = new Date(parseInt(mIso[1]), parseInt(mIso[2]) - 1, parseInt(mIso[3]), 12, 0, 0);
    else if (mDmy) tfDateObj = new Date(parseInt(mDmy[3]), parseInt(mDmy[2]) - 1, parseInt(mDmy[1]), 12, 0, 0);
    else {
      const p = new Date(transferDate);
      if (!isNaN(p.getTime())) tfDateObj = p;
    }
  }
  const transferDateIso = `${tfDateObj.getFullYear()}-${pad(tfDateObj.getMonth() + 1)}-${pad(tfDateObj.getDate())}T12:00:00.000Z`;
  const dateFormatted = `${pad(tfDateObj.getDate())}/${pad(tfDateObj.getMonth() + 1)}/${tfDateObj.getFullYear()}`;

  if (isOutOfPhc) {
    const rawDest = String(destinationName || (isOutPhcLabel(targetUpkendra) ? targetUpkendra : ''))
      .replace(/^प्रा\.आ\.केंद्राबाहेर\s*बदली\s*/i, '')
      .replace(/^\((.*)\)$/, '$1')
      .trim();
    targetUpkendra = rawDest ? `प्रा.आ.केंद्राबाहेर बदली (${rawDest})` : 'प्रा.आ.केंद्राबाहेर बदली';
    newVillages = [];
  } else {
    // If targetUpkendra is not specified, automatically deduce it from the first selected target village
    if (!targetUpkendra && newVillages.length > 0) {
      const vMatch = villagesMaster.find(v => v.villageName === newVillages[0]);
      if (vMatch && vMatch.subcenter) {
        targetUpkendra = vMatch.subcenter;
      } else {
        targetUpkendra = prevUpkendra;
      }
    }
    if (!targetUpkendra) {
      targetUpkendra = prevUpkendra;
    }
  }

  // 1. UPDATE EMPLOYEE MASTER
  emp.upkendra = targetUpkendra.trim();
  emp.villageList = [...newVillages];
  if (newBsCode && String(newBsCode).trim()) {
    emp.bsCode = String(newBsCode).trim();
  }

  // 2. UPDATE LINKED RECORDS IN villagesMaster
  const affectedVillages = [];
  prevVillages.forEach(pVilName => {
    if (!newVillages.includes(pVilName)) {
      const vRec = villagesMaster.find(v => v.villageName === pVilName);
      if (vRec) {
        let changed = false;
        if (Array.isArray(vRec.assignedEmployees)) {
          const beforeLen = vRec.assignedEmployees.length;
          vRec.assignedEmployees = vRec.assignedEmployees.filter(en => {
            if (en === emp.employeeName) return false;
            if (en.startsWith(emp.employeeName + ' ') || en.startsWith(emp.employeeName + '(')) return false;
            return true;
          });
          if (vRec.assignedEmployees.length !== beforeLen) changed = true;
        }
        if (vRec.ashaName && (vRec.ashaName === emp.employeeName || vRec.ashaName.startsWith(emp.employeeName))) {
          vRec.ashaName = "";
          changed = true;
        }
        if (changed) affectedVillages.push(vRec);
      }
    }
  });

  if (!isOutOfPhc) {
    newVillages.forEach(nVilName => {
      let vRec = villagesMaster.find(v => v.villageName === nVilName);
      if (vRec) {
        if (!Array.isArray(vRec.assignedEmployees)) {
          vRec.assignedEmployees = [];
        }
        let changed = false;
        if (!vRec.assignedEmployees.includes(emp.employeeName)) {
          vRec.assignedEmployees.push(emp.employeeName);
          changed = true;
        }
        if (emp.category === 'ASHA' || (emp.designation && emp.designation.includes('आशा'))) {
          if (vRec.ashaName !== emp.employeeName) {
            vRec.ashaName = emp.employeeName;
            changed = true;
          }
        }
        if (changed && !affectedVillages.includes(vRec)) affectedVillages.push(vRec);
      } else {
        const created = {
          id: `VIL_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          villageName: nVilName,
          subcenter: emp.upkendra,
          population: 0,
          houses: 0,
          annualSmearTarget: 0,
          ashaName: (emp.category === 'ASHA' ? emp.employeeName : ''),
          assignedEmployees: [emp.employeeName]
        };
        villagesMaster.push(created);
        affectedVillages.push(created);
      }
    });

    // 3. UPDATE LINKED RECORDS IN subcenterMaster
    if (emp.upkendra) {
      let sc = subcenterMaster.find(s => s.name === emp.upkendra);
      if (sc) {
        if (!Array.isArray(sc.villages)) sc.villages = [];
        newVillages.forEach(vName => {
          if (!sc.villages.includes(vName)) sc.villages.push(vName);
        });
      }
    }
  }

  // 4. RECORD AUDIT LOG IN transferHistory (strictly schema-compatible fields)
  const logEntry = {
    id: `TR_${Date.now()}`,
    date: transferDateIso,
    timestamp: transferDateIso,
    dateFormatted,
    employeeId: emp.id,
    employeeName: emp.employeeName,
    designation: emp.designation,
    fromUpkendra: prevUpkendra,
    toUpkendra: emp.upkendra,
    previousVillages: prevVillages,
    newVillages: [...(emp.villageList || [])],
    oldBsCode,
    bsCode: emp.bsCode,
    reason: reason || (isOutOfPhc ? "प्रा.आ.केंद्राबाहेर बदली (Transfer Out of PHC)" : "प्रशासकीय बदली व कार्यक्षेत्र गाव वाटप"),
    orderNo: orderNo || `PHC/बदली/${Date.now().toString().slice(-4)}`,
    transferredBy: "वैद्यकीय अधिकारी, प्रा.आ.केंद्र भादा"
  };
  transferHistory.unshift(logEntry);

  // 5. SYNCHRONIZE WITH masterData FOR LEGACY REGISTERS & REPORTS
  syncMasterData();
  saveDbToDisk();

  return {
    success: true,
    message: isOutOfPhc
      ? `${emp.employeeName} (${emp.designation}) यांची ${prevUpkendra} मधून ${emp.upkendra} नोंद यशस्वीरित्या झाली (दि. ${dateFormatted})! पूर्वीचे काम ${prevUpkendra} उपकेंद्रात कायम राहील.`
      : `${emp.employeeName} (${emp.designation}) यांची नवीन गाव(वे) [${emp.villageList.join(', ') || 'गावे नाही'}] व उपकेंद्र ${emp.upkendra} येथे नियुक्ती यशस्वीरित्या झाली असून सर्व संबंधित रेकॉर्ड्स अद्ययावत केले आहेत!`,
    employee: emp,
    transferLog: logEntry,
    transferRecord: logEntry,
    affectedVillages,
    isOutOfPhc,
    linkedRecordsUpdated: {
      employeeMaster: true,
      villagesMaster: true,
      subcenterMaster: !isOutOfPhc,
      masterData: true,
      transferHistory: true
    }
  };
}

// Update villages applied for an employee and sync linked records
export function updateEmployeeVillages(empId, villageList) {
  const emp = employeeMaster.find(e => e.id === empId || e.employeeName === empId);
  if (!emp) return { success: false, message: `कर्मचारी '${empId}' सापडला नाही.` };

  const prevVillages = [...(emp.villageList || [])];
  const newVillages = Array.isArray(villageList) ? [...villageList] : [];
  emp.villageList = newVillages;

  // Sync villagesMaster assignedEmployees
  prevVillages.forEach(pVilName => {
    if (!newVillages.includes(pVilName)) {
      const vRec = villagesMaster.find(v => v.villageName === pVilName);
      if (vRec && Array.isArray(vRec.assignedEmployees)) {
        vRec.assignedEmployees = vRec.assignedEmployees.filter(en => {
          if (en === emp.employeeName) return false;
          if (en.startsWith(emp.employeeName + ' ') || en.startsWith(emp.employeeName + '(')) return false;
          return true;
        });
      }
      if (vRec && vRec.ashaName && (vRec.ashaName === emp.employeeName || vRec.ashaName.startsWith(emp.employeeName))) {
        vRec.ashaName = "";
      }
    }
  });

  newVillages.forEach(nVilName => {
    let vRec = villagesMaster.find(v => v.villageName === nVilName);
    if (vRec) {
      if (!Array.isArray(vRec.assignedEmployees)) vRec.assignedEmployees = [];
      if (!vRec.assignedEmployees.includes(emp.employeeName)) {
        vRec.assignedEmployees.push(emp.employeeName);
      }
      if (emp.category === 'ASHA' || (emp.designation && emp.designation.includes('आशा'))) {
        vRec.ashaName = emp.employeeName;
      }
    }
  });

  syncMasterData();
  saveDbToDisk();
  return {
    success: true,
    message: `${emp.employeeName} यांच्या कार्यक्षेत्र गावांची यादी व लिंक्ड रेकॉर्ड्स अद्ययावत झाली!`,
    employee: emp
  };
}

// Save or add employee
export function saveEmployee(data) {
  if (!data) return { success: false, message: "डेटा आवश्यक आहे." };
  const empName = (data.employeeName || data.name || "").trim();
  if (!empName) return { success: false, message: "कर्मचारी नाव आवश्यक आहे." };
  data.employeeName = empName;
  if (data.appliedVillages && !data.villageList) data.villageList = data.appliedVillages;

  let emp = employeeMaster.find(e => e.id === data.id);
  if (!emp && data.id) {
    emp = employeeMaster.find(e => e.employeeName === data.employeeName && e.upkendra === data.upkendra);
  }

  const category = data.category || (
    data.designation?.includes("सेविका") || data.designation?.includes("ANM") ? "ANM" :
    data.designation?.includes("आशा") || data.designation?.includes("ASHA") ? "ASHA" :
    data.designation?.includes("वैद्यकीय") || data.designation?.includes("MO") ? "MO" : "MPW"
  );

  const hasStartDate = Object.prototype.hasOwnProperty.call(data, 'startDate');
  const normStartIso = (hasStartDate && data.startDate) ? String(data.startDate).trim().slice(0, 10) : '';
  const validStartIso = /^\d{4}-\d{2}-\d{2}$/.test(normStartIso) ? normStartIso : '';

  if (emp) {
    emp.employeeName = data.employeeName.trim();
    if (data.upkendra) emp.upkendra = data.upkendra.trim();
    if (data.designation) emp.designation = data.designation.trim();
    emp.category = category;
    if (data.bsCode) emp.bsCode = data.bsCode.trim();
    if (Object.prototype.hasOwnProperty.call(data, 'mobile')) emp.mobile = String(data.mobile || '').trim();
    if (hasStartDate) emp.startDate = validStartIso;
    if (Array.isArray(data.villageList)) emp.villageList = [...data.villageList];
  } else {
    const newId = data.id || `EMP_${Date.now()}`;
    emp = {
      id: newId,
      upkendra: data.upkendra || "भादा",
      employeeName: data.employeeName.trim(),
      designation: data.designation || (category === 'ANM' ? 'आरोग्य सेविका (ANM)' : category === 'ASHA' ? 'आशा स्वयंसेविका (ASHA)' : 'आरोग्य सेवक (MPW)'),
      category: category,
      bsCode: data.bsCode || String(100 + employeeMaster.length + 1),
      mobile: data.mobile || "",
      startDate: validStartIso,
      villageList: Array.isArray(data.villageList) ? [...data.villageList] : []
    };
    employeeMaster.push(emp);
  }

  let joiningRecord = null;
  let removeJoiningId = null;
  if (hasStartDate) {
    const joinId = `JOIN_${emp.id}`;
    if (emp.startDate) {
      const [yy, mm, dd] = emp.startDate.split('-');
      joiningRecord = {
        id: joinId,
        employeeId: emp.id,
        employeeName: emp.employeeName,
        designation: emp.designation,
        fromUpkendra: '',
        toUpkendra: emp.upkendra,
        previousVillages: [],
        newVillages: Array.isArray(emp.villageList) ? [...emp.villageList] : [],
        oldBsCode: '',
        bsCode: emp.bsCode || '',
        orderNo: 'JOINING',
        orderNumber: 'JOINING',
        reason: 'रुजू दिनांक (Joining / Start Date)',
        date: `${emp.startDate}T12:00:00.000Z`,
        timestamp: `${emp.startDate}T12:00:00.000Z`,
        dateFormatted: `${dd}/${mm}/${yy}`,
        startDate: emp.startDate
      };
      const existingIdx = transferHistory.findIndex(t => t && (t.id === joinId || (String(t.orderNo || '').toUpperCase() === 'JOINING' && String(t.employeeId || '') === String(emp.id))));
      if (existingIdx >= 0) transferHistory[existingIdx] = joiningRecord;
      else transferHistory.push(joiningRecord);
    } else {
      removeJoiningId = joinId;
      for (let i = transferHistory.length - 1; i >= 0; i--) {
        const t = transferHistory[i];
        if (t && (t.id === joinId || (String(t.orderNo || '').toUpperCase() === 'JOINING' && String(t.employeeId || '') === String(emp.id)))) {
          transferHistory.splice(i, 1);
        }
      }
    }
  }

  syncMasterData();
  saveDbToDisk();
  return {
    success: true,
    message: `कर्मचारी '${emp.employeeName}' यशस्वीरित्या जतन झाले!`,
    employee: emp,
    joiningRecord,
    removeJoiningId
  };
}

// Delete employee
export function deleteEmployee(empId) {
  const idx = employeeMaster.findIndex(e => e.id === empId || e.employeeName === empId);
  if (idx === -1) return { success: false, message: "कर्मचारी सापडला नाही." };
  const removed = employeeMaster.splice(idx, 1)[0];
  syncMasterData();
  saveDbToDisk();
  return { success: true, message: `कर्मचारी '${removed.employeeName}' हटवण्यात आले.`, employee: removed };
}

// Save or add subcenter
export function saveSubcenter(data) {
  if (!data || !data.name) return { success: false, message: "उपकेंद्र नाव आवश्यक आहे." };
  let sc = subcenterMaster.find(s => s.id === data.id || s.name === data.name);
  if (sc) {
    sc.name = data.name.trim();
    if (data.headquarter) sc.headquarter = data.headquarter.trim();
    if (data.contactPerson) sc.contactPerson = data.contactPerson.trim();
    if (data.contactPhone) sc.contactPhone = data.contactPhone.trim();
    if (data.population != null) sc.population = parseInt(data.population) || 0;
    if (data.houses != null) sc.houses = parseInt(data.houses) || 0;
    if (Array.isArray(data.villages)) sc.villages = [...data.villages];
  } else {
    sc = {
      id: data.id || `SC_${Date.now()}`,
      name: data.name.trim(),
      headquarter: data.headquarter || data.name.trim(),
      contactPerson: data.contactPerson || "",
      contactPhone: data.contactPhone || "",
      population: parseInt(data.population) || 0,
      houses: parseInt(data.houses) || 0,
      villages: Array.isArray(data.villages) ? [...data.villages] : []
    };
    subcenterMaster.push(sc);
  }
  saveDbToDisk();
  return { success: true, message: `उपकेंद्र '${sc.name}' यशस्वीरित्या जतन झाले!`, subcenter: sc };
}

// Delete subcenter
export function deleteSubcenter(scId) {
  const idx = subcenterMaster.findIndex(s => s.id === scId || s.name === scId);
  if (idx === -1) return { success: false, message: "उपकेंद्र सापडले नाही." };
  const removed = subcenterMaster.splice(idx, 1)[0];
  saveDbToDisk();
  return { success: true, message: `उपकेंद्र '${removed.name}' हटवण्यात आले.`, subcenter: removed };
}

// Save or add village
export function saveVillage(data) {
  if (!data) return { success: false, message: "डेटा आवश्यक आहे." };
  const vilName = (data.villageName || data.name || "").trim();
  if (!vilName) return { success: false, message: "गावाचे नाव आवश्यक आहे." };
  data.villageName = vilName;
  if (data.upkendra && !data.subcenter) data.subcenter = data.upkendra;
  if (data.target != null && data.annualSmearTarget == null) data.annualSmearTarget = data.target;
  if (data.ashaWorker && !data.ashaName) data.ashaName = data.ashaWorker;
  const hasGramPanchayat = data.gramPanchayat !== undefined || data.grampanchayat !== undefined || data.gram_panchayat !== undefined;
  const gpRaw = data.gramPanchayat !== undefined ? data.gramPanchayat : (data.grampanchayat !== undefined ? data.grampanchayat : data.gram_panchayat);
  const gramPanchayatVal = hasGramPanchayat ? String(gpRaw || "").trim() : "";

  const popVal = parseInt(data.population) || 0;
  let housesVal = parseInt(data.houses != null ? data.houses : data.households);
  if (isNaN(housesVal) || housesVal <= 0) {
    housesVal = popVal > 0 ? Math.round(popVal / 5) : 0;
  }
  const targetVal = parseInt(data.annualSmearTarget != null ? data.annualSmearTarget : data.target) || Math.round(popVal * 0.1);

  let vil = villagesMaster.find(v => v.id === data.id || (v.villageName === data.villageName && v.subcenter === data.subcenter) || v.villageName === data.villageName);
  if (vil) {
    vil.villageName = data.villageName.trim();
    if (data.subcenter) vil.subcenter = data.subcenter.trim();
    if (hasGramPanchayat) {
      vil.gramPanchayat = gramPanchayatVal;
    } else if (vil.gramPanchayat === undefined) {
      vil.gramPanchayat = "";
    }
    vil.population = popVal;
    vil.houses = housesVal;
    vil.households = housesVal;
    vil.annualSmearTarget = targetVal;
    if (data.ashaName) vil.ashaName = data.ashaName.trim();
    if (Array.isArray(data.assignedEmployees)) vil.assignedEmployees = [...data.assignedEmployees];
  } else {
    vil = {
      id: data.id || `VIL_${Date.now()}`,
      villageName: data.villageName.trim(),
      subcenter: data.subcenter || "भादा",
      gramPanchayat: gramPanchayatVal,
      population: popVal,
      houses: housesVal,
      households: housesVal,
      annualSmearTarget: targetVal,
      ashaName: data.ashaName || "",
      assignedEmployees: Array.isArray(data.assignedEmployees) ? [...data.assignedEmployees] : []
    };
    villagesMaster.push(vil);
  }
  saveDbToDisk();
  return { success: true, message: `गाव '${vil.villageName}' ची माहिती व घर संख्या (${vil.houses}) यशस्वीरित्या जतन झाली!`, village: vil };
}

// Delete village
export function deleteVillage(vilId) {
  const idx = villagesMaster.findIndex(v => v.id === vilId || v.villageName === vilId);
  if (idx === -1) return { success: false, message: "गाव सापडले नाही." };
  const removed = villagesMaster.splice(idx, 1)[0];
  saveDbToDisk();
  return { success: true, message: `गाव '${removed.villageName}' हटवण्यात आले.`, village: removed };
}

// Import CSV / Master Data Records
export function importMasterDataFromCsv(csvText) {
  if (!csvText || typeof csvText !== 'string') {
    return { success: false, message: "CSV डेटा रिकामा आहे." };
  }

  const lines = csvText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) {
    return { success: false, message: "CSV मध्ये किमान एक डेटा ओळ असणे आवश्यक आहे." };
  }

  function parseCsvLine(line) {
    let inQuotes = false;
    let token = "";
    const cols = [];
    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      if (c === '"') inQuotes = !inQuotes;
      else if (c === ',' && !inQuotes) {
        cols.push(token.trim());
        token = "";
      } else {
        token += c;
      }
    }
    cols.push(token.trim());
    return cols;
  }

  const headerCols = parseCsvLine(lines[0]).map(c => c.replace(/^"|"$/g, '').trim().toLowerCase());
  let upkendraIdx = headerCols.findIndex(c => c.includes('उपकेंद्र') || c.includes('subcenter'));
  let nameIdx = headerCols.findIndex(c => c.includes('कर्मचारी') || c.includes('name'));
  let desigIdx = headerCols.findIndex(c => c.includes('पदनाम') || c.includes('designation'));
  let codeIdx = headerCols.findIndex(c => c.includes('code') || c.includes('कोड'));
  let vilIdx = headerCols.findIndex(c => c.includes('गाव') || c.includes('village'));

  if (upkendraIdx === -1) upkendraIdx = 0;
  if (nameIdx === -1) nameIdx = 1;
  if (desigIdx === -1) desigIdx = 2;
  if (codeIdx === -1) codeIdx = 3;
  if (vilIdx === -1) vilIdx = 4;

  let addedCount = 0;
  let updatedCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]).map(c => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 2 || !cols[nameIdx]) continue;

    const upkendra = cols[upkendraIdx] || "भादा";
    const employeeName = cols[nameIdx];
    const rawDesig = cols[desigIdx] || "";
    const bsCode = cols[codeIdx] || "";
    const villagesRaw = cols[vilIdx] || "";
    const villageList = villagesRaw.split(',').map(v => v.trim()).filter(Boolean);

    let category = "MPW";
    let designation = "आरोग्य सेवक (MPW)";
    if (rawDesig.includes("आशा") || rawDesig.toLowerCase().includes("asha")) {
      category = "ASHA";
      designation = "आशा स्वयंसेविका (ASHA)";
    } else if (rawDesig.includes("सेविका") || rawDesig.toLowerCase().includes("anm")) {
      category = "ANM";
      designation = "आरोग्य सेविका (ANM)";
    } else if (rawDesig.includes("वैद्यकीय") || rawDesig.includes("प्रा.आ.केंद्र") || rawDesig.toLowerCase().includes("mo") || rawDesig.includes("रुग्ण")) {
      category = "MO";
      designation = "वैद्यकीय अधिकारी (OPD)";
    }

    let emp = employeeMaster.find(e => e.employeeName.trim() === employeeName && e.upkendra.trim() === upkendra);
    if (!emp) {
      emp = employeeMaster.find(e => e.employeeName.trim() === employeeName);
    }

    if (emp) {
      emp.upkendra = upkendra;
      emp.employeeName = employeeName;
      emp.designation = designation;
      emp.category = category;
      if (bsCode) emp.bsCode = bsCode;
      if (villageList.length > 0) emp.villageList = villageList;
      updatedCount++;
    } else {
      emp = {
        id: `EMP_${String(employeeMaster.length + 1).padStart(3, '0')}`,
        upkendra: upkendra,
        employeeName: employeeName,
        designation: designation,
        category: category,
        bsCode: bsCode || String(100 + employeeMaster.length + 1),
        mobile: "",
        villageList: villageList
      };
      employeeMaster.push(emp);
      addedCount++;
    }

    // Sync into villagesMaster
    villageList.forEach(vName => {
      let vRec = villagesMaster.find(v => v.villageName === vName);
      if (!vRec) {
        vRec = {
          id: `VIL_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          villageName: vName,
          subcenter: upkendra,
          population: 0,
          houses: 0,
          annualSmearTarget: 0,
          ashaName: category === 'ASHA' ? employeeName : "",
          assignedEmployees: [`${employeeName} (${category})`]
        };
        villagesMaster.push(vRec);
      } else {
        if (!Array.isArray(vRec.assignedEmployees)) vRec.assignedEmployees = [];
        const label = `${employeeName} (${category})`;
        if (!vRec.assignedEmployees.includes(label) && !vRec.assignedEmployees.includes(employeeName)) {
          vRec.assignedEmployees.push(label);
        }
        if (category === 'ASHA' && !vRec.ashaName) {
          vRec.ashaName = employeeName;
        }
      }
    });
  }

  syncMasterData();
  saveDbToDisk();

  return {
    success: true,
    totalProcessed: lines.length - 1,
    added: addedCount,
    updated: updatedCount,
    totalEmployees: employeeMaster.length,
    message: `गुगल शीट डेटा यशस्वीरित्या इम्पोर्ट झाला! (एकूण ${lines.length - 1} नोंदी: ${addedCount} नवीन जोडले, ${updatedCount} अद्ययावत केले, एकूण कर्मचारी: ${employeeMaster.length})`
  };
}


const MONTH_SPECS_2026 = [
  { name: "जानेवारी २०२६", days: 31, f1EndDay: 15 },
  { name: "फेब्रुवारी २०२६", days: 28, f1EndDay: 14 },
  { name: "मार्च २०२६", days: 31, f1EndDay: 15 },
  { name: "एप्रिल २०२६", days: 30, f1EndDay: 15 },
  { name: "मे २०२६", days: 31, f1EndDay: 15 },
  { name: "जून २०२६", days: 30, f1EndDay: 15 },
  { name: "जुलै २०२६", days: 31, f1EndDay: 15 },
  { name: "ऑगस्ट २०२६", days: 31, f1EndDay: 15 },
  { name: "सप्टेंबर २०२६", days: 30, f1EndDay: 15 },
  { name: "ऑक्टोबर २०२६", days: 31, f1EndDay: 15 },
  { name: "नोव्हेंबर २०२६", days: 30, f1EndDay: 15 },
  { name: "डिसेंबर २०२६", days: 31, f1EndDay: 15 }
];

const MONTH_SPECS_2027 = [
  { name: "जानेवारी २०२७", days: 31, f1EndDay: 15 },
  { name: "फेब्रुवारी २०२७", days: 28, f1EndDay: 14 },
  { name: "मार्च २०२७", days: 31, f1EndDay: 15 },
  { name: "एप्रिल २०२७", days: 30, f1EndDay: 15 },
  { name: "मे २०२७", days: 31, f1EndDay: 15 },
  { name: "जून २०२७", days: 30, f1EndDay: 15 },
  { name: "जुलै २०२७", days: 31, f1EndDay: 15 },
  { name: "ऑगस्ट २०२७", days: 31, f1EndDay: 15 },
  { name: "सप्टेंबर २०२७", days: 30, f1EndDay: 15 },
  { name: "ऑक्टोबर २०२७", days: 31, f1EndDay: 15 },
  { name: "नोव्हेंबर २०२७", days: 30, f1EndDay: 15 },
  { name: "डिसेंबर २०२७", days: 31, f1EndDay: 15 }
];

function createMonthRecord(year, idx, m) {
  return {
    name: m.name,
    f1Start: new Date(year, idx, 1),
    f1End: new Date(year, idx, m.f1EndDay),
    f2Start: new Date(year, idx, m.f1EndDay + 1),
    f2End: new Date(year, idx, m.days, 23, 59, 59),
    newOpd: 0,
    progNewOpd: 0,
    mpwFn1: 0,
    mpwFn2: 0,
    mpwHomeVisits: 0,
    progMpwFn1: 0,
    progMpwFn2: 0,
    progMpwHomeVisits: 0,
    anmFn1: 0,
    anmFn2: 0,
    anmHomeVisits: 0,
    progAnmFn1: 0,
    progAnmFn2: 0,
    progAnmHomeVisits: 0,
    ashaHomeVisits: 0,
    progAshaHomeVisits: 0,
    feverCases: 0,
    progFeverCases: 0,
    bloodSmears: 0,
    progBloodSmears: 0,
    treatedCases: 0,
    progTreatedCases: 0,
    chloroquineSpent: 0,
    progChloroquineSpent: 0
  };
}

export const monthMaster = [
  ...MONTH_SPECS_2026.map((m, idx) => createMonthRecord(2026, idx, m)),
  ...MONTH_SPECS_2027.map((m, idx) => createMonthRecord(2027, idx, m))
];

export function resolveMonthEntry(selectedMonthDisplay) {
  const MARATHI_MONTHS = [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
  ];
  const ENG_KEYS = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
    may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
    sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
  };
  const toAscii = s => String(s || '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)));
  const toDev = v => String(v == null ? '' : v).replace(/[0-9]/g, d => '०१२३४५६७८९'[parseInt(d, 10)] || d);
  const parseDateObj = (val) => {
    if (!val) return null;
    if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
    const str = String(val).trim();
    const mIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (mIso) return new Date(parseInt(mIso[1], 10), parseInt(mIso[2], 10) - 1, parseInt(mIso[3], 10), 12, 0, 0);
    const mDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (mDmy) return new Date(parseInt(mDmy[3], 10), parseInt(mDmy[2], 10) - 1, parseInt(mDmy[1], 10), 12, 0, 0);
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  };
  const parseLabel = (inp) => {
    if (!inp) return null;
    if (typeof inp === 'object' && !(inp instanceof Date)) {
      const yNum = parseInt(toAscii(inp.year), 10);
      return parseLabel(`${inp.month || inp.name || ''} ${!isNaN(yNum) ? yNum : ''}`.trim());
    }
    const raw = toAscii(String(inp).trim());
    if (!raw) return null;
    const isoM = raw.match(/^(20\d{2})[-/](\d{1,2})$/);
    if (isoM) {
      const yr = parseInt(isoM[1], 10);
      const mi = parseInt(isoM[2], 10) - 1;
      if (mi >= 0 && mi <= 11) return { monthIndex: mi, year: yr, name: `${MARATHI_MONTHS[mi]} ${toDev(yr)}` };
    }
    const ym = raw.match(/\b(20\d{2})\b/);
    const year = ym ? parseInt(ym[1], 10) : 2026;
    let monthIndex = MARATHI_MONTHS.findIndex(mn => raw.includes(mn));
    if (monthIndex === -1) {
      const low = raw.toLowerCase();
      for (const [k, idx] of Object.entries(ENG_KEYS)) {
        if (low.includes(k)) { monthIndex = idx; break; }
      }
    }
    if (monthIndex === -1) return null;
    return { monthIndex, year, name: `${MARATHI_MONTHS[monthIndex]} ${toDev(year)}` };
  };
  const normExact = s => toAscii(String(s || '')).replace(/\s+/g, '').toLowerCase().trim();
  const parsed = parseLabel(selectedMonthDisplay);

  let matched = monthMaster.find(m => m && normExact(m.name) === normExact(selectedMonthDisplay));
  if (!matched && parsed) {
    matched = monthMaster.find(m => {
      const pm = parseLabel(m && m.name);
      return pm && pm.year === parsed.year && pm.monthIndex === parsed.monthIndex;
    });
  }

  if (matched) {
    const pm = parseLabel(matched.name) || parsed || { year: 2026, monthIndex: 0, name: matched.name };
    const sRaw = parseDateObj(matched.f1Start) || new Date(pm.year, pm.monthIndex, 1);
    const eRaw = parseDateObj(matched.f2End) || new Date(pm.year, pm.monthIndex + 1, 0);
    const startDate = new Date(sRaw.getFullYear(), sRaw.getMonth(), sRaw.getDate(), 0, 0, 0, 0);
    const endDate = new Date(eRaw.getFullYear(), eRaw.getMonth(), eRaw.getDate(), 23, 59, 59, 999);
    const yearStart = new Date(pm.year, 0, 1, 0, 0, 0, 0);
    const priorMonths = monthMaster.filter(m => {
      const p = parseLabel(m && m.name);
      return p && p.year === pm.year && p.monthIndex < pm.monthIndex;
    }).sort((a, b) => (parseLabel(a.name)?.monthIndex || 0) - (parseLabel(b.name)?.monthIndex || 0));
    return { monthObj: matched, year: pm.year, monthIndex: pm.monthIndex, startDate, endDate, yearStart, priorMonths, isSynthetic: false };
  }

  if (!parsed) return null;
  const { year, monthIndex, name } = parsed;
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  const f1EndDay = monthIndex === 1 ? (isLeap ? 15 : 14) : 15;
  const startDate = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const f1End = new Date(year, monthIndex, f1EndDay, 23, 59, 59, 999);
  const f2Start = new Date(year, monthIndex, f1EndDay + 1, 0, 0, 0, 0);
  const endDate = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
  const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);
  const synthetic = {
    name,
    sortOrder: monthIndex + 1,
    f1Start: startDate,
    f1End,
    f2Start,
    f2End: endDate,
    newOpd: 0, progNewOpd: 0,
    mpwFn1: 0, mpwFn2: 0, mpwHomeVisits: 0, progMpwFn1: 0, progMpwFn2: 0,
    anmFn1: 0, anmFn2: 0, anmHomeVisits: 0, progAnmFn1: 0, progAnmFn2: 0,
    ashaHomeVisits: 0,
    feverCases: 0, progFeverCases: 0,
    bloodSmears: 0, progBloodSmears: 0,
    treatedCases: 0, progTreatedCases: 0,
    chloroquineSpent: 0, progChloroquineSpent: 0,
    isSynthetic: true
  };
  const priorMonths = monthMaster.filter(m => {
    const p = parseLabel(m && m.name);
    return p && p.year === year && p.monthIndex < monthIndex;
  }).sort((a, b) => (parseLabel(a.name)?.monthIndex || 0) - (parseLabel(b.name)?.monthIndex || 0));
  return { monthObj: synthetic, year, monthIndex, startDate, endDate, yearStart, priorMonths, isSynthetic: true };
}

export function getOpdBsVillagewiseSummary(monthName) {
  const _now = new Date();
  const _currIso = `${_now.getFullYear()}-${_now.getMonth() + 1}`;
  const resolved = resolveMonthEntry(monthName) || resolveMonthEntry(_currIso) || resolveMonthEntry(monthMaster[0]?.name);
  const monthObj = resolved.monthObj;
  const startDate = resolved.startDate;
  const endDate = resolved.endDate;
  const yearStart = resolved.yearStart;
  const parseRowDate = (val) => {
    if (!val) return null;
    if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
    const str = String(val).trim();
    const mIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (mIso) return new Date(parseInt(mIso[1], 10), parseInt(mIso[2], 10) - 1, parseInt(mIso[3], 10), 12, 0, 0);
    const mDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (mDmy) return new Date(parseInt(mDmy[3], 10), parseInt(mDmy[2], 10) - 1, parseInt(mDmy[1], 10), 12, 0, 0);
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  };

  function isOpdEntry(upkendra, employeeName, designation, bsCode) {
    const code = String(bsCode || '').toUpperCase().trim();
    const up = String(upkendra || '').toLowerCase();
    const emp = String(employeeName || '').toLowerCase();
    const des = String(designation || '').toLowerCase();
    return (
      code === '54P' ||
      code.startsWith('54P') ||
      code.includes('54P') ||
      up.includes('opd') || up.includes('दवाखाना') || up.includes('बाह्य') || up.includes('प्रा.आ.केंद्र') ||
      emp.includes('opd') || emp.includes('ओपीडी') || emp.includes('वैद्यकीय') || emp.includes('mo') || emp.includes('बाह्य') ||
      des.includes('वैद्यकीय') || des.includes('mo') || des.includes('opd') || des.includes('ओपीडी') || des.includes('बाह्य') || des.includes('प्रा.आ.केंद्र')
    );
  }

  // Filter villageDetails for current month and YTD
  const monthVillageRows = villageDetails.filter(v => {
    const d = parseRowDate(v[2]);
    return d && d >= startDate && d <= endDate;
  });

  const ytdVillageRows = villageDetails.filter(v => {
    const d = parseRowDate(v[2]);
    return d && d >= yearStart && d <= endDate;
  });

  // Filter bsDataEntry for current month and YTD
  const monthBsRows = bsDataEntry.filter(r => {
    const d = parseRowDate(r[1]);
    return d && d >= startDate && d <= endDate;
  });

  const ytdBsRows = bsDataEntry.filter(r => {
    const d = parseRowDate(r[1]);
    return d && d >= yearStart && d <= endDate;
  });

  function extractBsCodeFromId(uniqueId) {
    const parts = String(uniqueId || '').split('_');
    if (parts.length >= 3 && parts[0] === 'BS') {
      return parts[2];
    }
    return '';
  }

  let monthlyTotal = 0;
  let monthlyMale = 0;
  let monthlyFemale = 0;
  const monthlyVillagesMap = {};

  const addMonthlyOpdVillage = (vNameRaw, upkRaw, count, male, female) => {
    const vName = vNameRaw || 'Phc भादा';
    const upk = upkRaw || 'प्रा.आ.केंद्र';
    monthlyTotal += count;
    monthlyMale += male;
    monthlyFemale += female;

    if (!monthlyVillagesMap[vName]) {
      monthlyVillagesMap[vName] = {
        name: vName,
        villageName: vName,
        count: 0,
        total: 0,
        smears: 0,
        monthlyTotal: 0,
        male: 0,
        monthlyMale: 0,
        female: 0,
        monthlyFemale: 0,
        upkendra: upk
      };
    }
    monthlyVillagesMap[vName].count += count;
    monthlyVillagesMap[vName].total += count;
    monthlyVillagesMap[vName].smears += count;
    monthlyVillagesMap[vName].monthlyTotal += count;
    monthlyVillagesMap[vName].male += male;
    monthlyVillagesMap[vName].monthlyMale += male;
    monthlyVillagesMap[vName].female += female;
    monthlyVillagesMap[vName].monthlyFemale += female;
  };

  // Primary calculation directly from villageDetails (Single Source of Truth)
  let foundMonthlyOpdInVillageDetails = false;
  monthVillageRows.forEach(v => {
    const bsRow = monthBsRows.find(r => r[0] === v[0]);
    const code = (bsRow && bsRow[5]) || extractBsCodeFromId(v[0]);
    const desig = (bsRow && bsRow[4]) || '';
    const upk = v[7] || (bsRow && bsRow[2]) || '';
    const vName = String(v[3] || '').trim();
    const isPhcVillage = vName.toLowerCase().includes('phc') || vName.includes('प्रा.आ.केंद्र');

    if (!isOpdEntry(upk, v[1], desig, code) && !isPhcVillage) return;

    const vM = parseInt(v[5]) || 0;
    const vF = parseInt(v[6]) || 0;
    const count = parseInt(v[4]) || (vM + vF);
    if (count <= 0) return;

    foundMonthlyOpdInVillageDetails = true;
    let male = vM;
    let female = vF;
    if (male + female !== count) {
      if (male + female > 0) {
        male = Math.round((vM / (vM + vF)) * count);
        female = count - male;
      } else {
        male = Math.floor(count * 0.52);
        female = count - male;
      }
    }

    addMonthlyOpdVillage(vName || 'Phc भादा', upk || 'प्रा.आ.केंद्र', count, male, female);
  });

  // Fallback to bsDataEntry only if no OPD rows exist in monthVillageRows
  if (!foundMonthlyOpdInVillageDetails) {
    monthBsRows.forEach(r => {
      if (!isOpdEntry(r[2], r[3], r[4], r[5])) return;
      const count = parseInt(r[9]) || 0;
      if (count <= 0) return;
      const male = Math.floor(count * 0.52);
      const female = count - male;
      addMonthlyOpdVillage('Phc भादा', r[2] || 'प्रा.आ.केंद्र', count, male, female);
    });
  }

  // Calculate YTD totals from Jan 1 up to end of selected month directly from villageDetails
  let ytdTotal = 0;
  let ytdMale = 0;
  let ytdFemale = 0;
  const ytdVillageIds = new Set();

  ytdVillageRows.forEach(v => {
    const bsRow = ytdBsRows.find(r => r[0] === v[0]);
    const code = (bsRow && bsRow[5]) || extractBsCodeFromId(v[0]);
    const desig = (bsRow && bsRow[4]) || '';
    const upk = v[7] || (bsRow && bsRow[2]) || '';
    const vName = String(v[3] || '').trim();
    const isPhcVillage = vName.toLowerCase().includes('phc') || vName.includes('प्रा.आ.केंद्र');

    if (!isOpdEntry(upk, v[1], desig, code) && !isPhcVillage) return;

    const vM = parseInt(v[5]) || 0;
    const vF = parseInt(v[6]) || 0;
    const count = parseInt(v[4]) || (vM + vF);
    if (count <= 0) return;

    if (v[0]) ytdVillageIds.add(v[0]);
    let male = vM;
    let female = vF;
    if (male + female !== count) {
      if (male + female > 0) {
        male = Math.round((vM / (vM + vF)) * count);
        female = count - male;
      } else {
        male = Math.floor(count * 0.52);
        female = count - male;
      }
    }

    ytdTotal += count;
    ytdMale += male;
    ytdFemale += female;
  });

  ytdBsRows.forEach(r => {
    if (r[0] && ytdVillageIds.has(r[0])) return;
    if (!isOpdEntry(r[2], r[3], r[4], r[5])) return;
    const count = parseInt(r[9]) || 0;
    if (count <= 0) return;
    const male = Math.floor(count * 0.52);
    const female = count - male;
    ytdTotal += count;
    ytdMale += male;
    ytdFemale += female;
  });

  const priorTotal = Math.max(0, ytdTotal - monthlyTotal);

  return {
    monthName: monthObj.name,
    monthlyTotal,
    monthlyMale,
    monthlyFemale,
    ytdTotal,
    ytdMale,
    ytdFemale,
    priorTotal,
    villages: Object.values(monthlyVillagesMap)
  };
}

// Initial pre-seeded Blood Slide Entries (BsDataEntry)
// [uniqueId, dateObj, upkendra, employeeName, designation, bsCode, bundleNumber, pasun, paraynt, total]
export const bsDataEntry = [];

// Initial pre-seeded Village Details (VillageDetails)
// [uniqueId, employeeName, dateObj, villageName, sampleCount, maleCount, femaleCount, upkendra]
export const villageDetails = [];

// ================= DENGUE & CHIKUNGUNYA SAMPLE ENTRIES =================
export const dengueChikungunyaEntries = [];

// ================= FIRESTORE-ONLY ARCHITECTURE (NO LOCAL QUEUE) =================
export const pendingSyncQueue = [];
export function addToPendingQueue() {}
export function getPendingSyncQueue() { return []; }
export function removePendingQueueItem() {}
export function markDengueEntrySyncStatus() {}
export function getPendingDengueEntries() { return []; }

export function saveDengueEntry(entryData) {
  try {
    if (!entryData || !entryData.patientName) {
      return { success: false, message: "रुग्णाचे नाव आवश्यक आहे (Patient name is required)." };
    }
    const cleanName = String(entryData.patientName).trim().toUpperCase();
    const cleanRegNo = entryData.patientRegNo ? String(entryData.patientRegNo).trim() : "";
    const cleanDate = entryData.dateCollection ? String(entryData.dateCollection).trim() : new Date().toISOString().slice(0, 10);
    const id = entryData.id || `DENGUE_${cleanDate.replace(/-/g, "")}_${cleanRegNo || Math.floor(1000 + Math.random() * 9000)}`;

    const newRecord = {
      id,
      patientName: cleanName,
      mobile: entryData.mobile ? String(entryData.mobile).trim() : "-",
      subcenter: entryData.subcenter ? String(entryData.subcenter).trim() : "",
      otherVillage: entryData.otherVillage ? String(entryData.otherVillage).trim() : "",
      village: entryData.village ? String(entryData.village).trim() : "भादा",
      houseNo: entryData.houseNo ? String(entryData.houseNo).trim() : "-",
      taluka: entryData.taluka ? String(entryData.taluka).trim() : "AUSA",
      district: entryData.district ? String(entryData.district).trim() : "LATUR",
      hospitalAddress: entryData.hospitalAddress ? String(entryData.hospitalAddress).trim() : "प्राथमिक आरोग्य केंद्र भादा",
      patientRegNo: cleanRegNo || "-",
      wardNo: entryData.wardNo ? String(entryData.wardNo).trim() : "--",
      bedNo: entryData.bedNo ? String(entryData.bedNo).trim() : "--",
      age: parseInt(entryData.age) || 0,
      sex: entryData.sex ? String(entryData.sex).trim().toUpperCase() : "FEMALE",
      dateOnset: entryData.dateOnset ? String(entryData.dateOnset).trim() : cleanDate,
      sampleNature: entryData.sampleNature ? String(entryData.sampleNature).trim() : "Serum",
      dateCollection: cleanDate,
      clinicalFever: parseInt(entryData.clinicalFever) ?? 1,
      clinicalHeadache: parseInt(entryData.clinicalHeadache) ?? 0,
      clinicalBodyache: parseInt(entryData.clinicalBodyache) ?? 0,
      clinicalJointPain: parseInt(entryData.clinicalJointPain) ?? 0,
      clinicalRetroOrbitalPain: parseInt(entryData.clinicalRetroOrbitalPain) ?? 0,
      clinicalRash: parseInt(entryData.clinicalRash) ?? 0,
      haemorrhagic: entryData.haemorrhagic ? String(entryData.haemorrhagic).trim() : "No",
      haemHematemesis: entryData.haemHematemesis ? String(entryData.haemHematemesis).trim() : "",
      haemEpistaxis: entryData.haemEpistaxis ? String(entryData.haemEpistaxis).trim() : "",
      haemMelena: entryData.haemMelena ? String(entryData.haemMelena).trim() : "",
      haemOther: entryData.haemOther ? String(entryData.haemOther).trim() : "",
      doctorName: entryData.doctorName ? String(entryData.doctorName).trim() : "Dr. Patil S.S.",
      doctorMobile: entryData.doctorMobile ? String(entryData.doctorMobile).trim() : "9689686901",
      outwardNo: entryData.outwardNo ? String(entryData.outwardNo).trim() : "",
      testResult: entryData.testResult ? String(entryData.testResult).trim() : "Pending",
      // Dengue Lab Report Details
      dengueResult: entryData.dengueResult ? String(entryData.dengueResult).trim() : (entryData.testResult || "Pending"),
      dengueReportRef: entryData.dengueReportRef ? String(entryData.dengueReportRef).trim() : "",
      dengueReportDate: entryData.dengueReportDate ? String(entryData.dengueReportDate).trim() : "",
      dengueTestType: entryData.dengueTestType ? String(entryData.dengueTestType).trim() : "NS1 Ag & IgM ELISA",
      dengueReportFile: entryData.dengueReportFile || "",
      dengueReportFileName: entryData.dengueReportFileName || "",
      dengueRemarks: entryData.dengueRemarks || "",
      // Chikungunya Lab Report Details
      chikungunyaResult: entryData.chikungunyaResult ? String(entryData.chikungunyaResult).trim() : "Pending",
      chikungunyaReportRef: entryData.chikungunyaReportRef ? String(entryData.chikungunyaReportRef).trim() : "",
      chikungunyaReportDate: entryData.chikungunyaReportDate ? String(entryData.chikungunyaReportDate).trim() : "",
      chikungunyaTestType: entryData.chikungunyaTestType ? String(entryData.chikungunyaTestType).trim() : "Chikungunya IgM ELISA",
      chikungunyaReportFile: entryData.chikungunyaReportFile || "",
      chikungunyaReportFileName: entryData.chikungunyaReportFileName || "",
      chikungunyaRemarks: entryData.chikungunyaRemarks || "",
      syncStatus: entryData.syncStatus || "SYNCED",
      lastSyncAttempt: entryData.lastSyncAttempt || null,
      syncError: entryData.syncError || null,
      createdAt: entryData.createdAt || new Date().toISOString()
    };

    // Calculate summarized testResult if needed
    const dRes = newRecord.dengueResult;
    const cRes = newRecord.chikungunyaResult;
    if (dRes === "Positive" || cRes === "Positive") {
      newRecord.testResult = `Positive (${dRes === "Positive" ? "Dengue" : ""}${dRes === "Positive" && cRes === "Positive" ? " + " : ""}${cRes === "Positive" ? "Chikungunya" : ""})`;
    } else if (dRes === "Equivocal" || cRes === "Equivocal") {
      newRecord.testResult = "Equivocal";
    } else if (dRes === "Negative" && cRes === "Negative") {
      newRecord.testResult = "Negative";
    } else if (dRes !== "Pending" || cRes !== "Pending") {
      newRecord.testResult = `D:${dRes} | C:${cRes}`;
    } else {
      newRecord.testResult = "Pending";
    }

    const existingIdx = dengueChikungunyaEntries.findIndex(e => e.id === id);
    if (existingIdx !== -1) {
      dengueChikungunyaEntries[existingIdx] = newRecord;
    } else {
      dengueChikungunyaEntries.push(newRecord);
    }

    saveDbToDisk();
    return { success: true, message: `रुग्ण ${newRecord.patientName} ची डेंगी/चिकनगुनिया सिरम नोंद यशस्वीरित्या जतन केली.`, id: newRecord.id, record: newRecord };
  } catch (err) {
    console.error("[Store] Error saving dengue entry:", err);
    return { success: false, message: `नोंद जतन करताना त्रुटी: ${err.message}` };
  }
}

export function updateDengueLabReport(data) {
  try {
    if (!data || !data.id) {
      return { success: false, message: "रुग्ण आयडी (ID) आवश्यक आहे." };
    }
    const idx = dengueChikungunyaEntries.findIndex(e => e.id === data.id);
    if (idx === -1) {
      return { success: false, message: "रुग्ण नोंद सापडली नाही." };
    }
    const rec = dengueChikungunyaEntries[idx];
    const disease = data.targetDisease || "both"; // "dengue", "chikungunya", "both"

    // Update Dengue results
    if (disease === "dengue" || disease === "both") {
      if (data.dengueResult) rec.dengueResult = String(data.dengueResult).trim();
      if (data.dengueReportRef !== undefined) rec.dengueReportRef = String(data.dengueReportRef).trim();
      if (data.dengueReportDate !== undefined) rec.dengueReportDate = String(data.dengueReportDate).trim();
      if (data.dengueTestType !== undefined) rec.dengueTestType = String(data.dengueTestType).trim();
      if (data.dengueReportFile !== undefined) rec.dengueReportFile = data.dengueReportFile;
      if (data.dengueReportFileName !== undefined) rec.dengueReportFileName = data.dengueReportFileName;
      if (data.dengueRemarks !== undefined) rec.dengueRemarks = String(data.dengueRemarks).trim();
    }

    // Update Chikungunya results
    if (disease === "chikungunya" || disease === "both") {
      if (data.chikungunyaResult) rec.chikungunyaResult = String(data.chikungunyaResult).trim();
      if (data.chikungunyaReportRef !== undefined) rec.chikungunyaReportRef = String(data.chikungunyaReportRef).trim();
      if (data.chikungunyaReportDate !== undefined) rec.chikungunyaReportDate = String(data.chikungunyaReportDate).trim();
      if (data.chikungunyaTestType !== undefined) rec.chikungunyaTestType = String(data.chikungunyaTestType).trim();
      if (data.chikungunyaReportFile !== undefined) rec.chikungunyaReportFile = data.chikungunyaReportFile;
      if (data.chikungunyaReportFileName !== undefined) rec.chikungunyaReportFileName = data.chikungunyaReportFileName;
      if (data.chikungunyaRemarks !== undefined) rec.chikungunyaRemarks = String(data.chikungunyaRemarks).trim();
    }

    // Calculate summarized testResult
    const dRes = rec.dengueResult || "Pending";
    const cRes = rec.chikungunyaResult || "Pending";
    if (dRes === "Positive" || cRes === "Positive") {
      rec.testResult = `Positive (${dRes === "Positive" ? "Dengue" : ""}${dRes === "Positive" && cRes === "Positive" ? " + " : ""}${cRes === "Positive" ? "Chikungunya" : ""})`;
    } else if (dRes === "Equivocal" || cRes === "Equivocal") {
      rec.testResult = "Equivocal";
    } else if (dRes === "Negative" && cRes === "Negative") {
      rec.testResult = "Negative";
    } else if (dRes !== "Pending" || cRes !== "Pending") {
      rec.testResult = `D:${dRes} | C:${cRes}`;
    } else {
      rec.testResult = "Pending";
    }

    rec.updatedAt = new Date().toISOString();
    saveDbToDisk();
    return {
      success: true,
      message: `रुग्ण ${rec.patientName} चा ${disease === "dengue" ? "डेंगी" : disease === "chikungunya" ? "चिकनगुनिया" : "डेंगी व चिकनगुनिया"} प्रयोगशाळा अहवाल यशस्वीरित्या अपडेट केला!`,
      record: rec
    };
  } catch (err) {
    console.error("[Store] Error updating dengue lab report:", err);
    return { success: false, message: "अहवाल अपडेट करताना त्रुटी: " + err.message };
  }
}

export function saveDengueBatchLabReport(batchData) {
  try {
    if (!batchData || !Array.isArray(batchData.patientResults) || batchData.patientResults.length === 0) {
      return { success: false, message: "कोणत्याही रुग्णाचा अहवाल डेटा आढळला नाही (No patient results provided)." };
    }

    const {
      dateCollection,
      targetDisease = "both",
      reportRefNo = "",
      reportReceivedDate = "",
      testType = "",
      reportFile = "",
      reportFileName = "",
      commonRemarks = "",
      patientResults = []
    } = batchData;

    let updatedCount = 0;

    patientResults.forEach(item => {
      const idx = dengueChikungunyaEntries.findIndex(e => e.id === item.id);
      if (idx === -1) return;
      const rec = dengueChikungunyaEntries[idx];

      // Update Dengue
      if (targetDisease === "dengue" || targetDisease === "both") {
        if (item.dengueResult) rec.dengueResult = String(item.dengueResult).trim();
        if (reportRefNo) rec.dengueReportRef = String(reportRefNo).trim();
        if (reportReceivedDate) rec.dengueReportDate = String(reportReceivedDate).trim();
        if (testType) rec.dengueTestType = String(testType).trim();
        if (reportFile) {
          rec.dengueReportFile = reportFile;
          rec.dengueReportFileName = reportFileName || `GMC_Dengue_Batch_${dateCollection || "Report"}.pdf`;
        }
        if (item.remarks || commonRemarks) {
          rec.dengueRemarks = [item.remarks, commonRemarks].filter(Boolean).join(" | ");
        }
      }

      // Update Chikungunya
      if (targetDisease === "chikungunya" || targetDisease === "both") {
        if (item.chikungunyaResult) rec.chikungunyaResult = String(item.chikungunyaResult).trim();
        if (reportRefNo) rec.chikungunyaReportRef = String(reportRefNo).trim();
        if (reportReceivedDate) rec.chikungunyaReportDate = String(reportReceivedDate).trim();
        if (testType) rec.chikungunyaTestType = String(testType).trim();
        if (reportFile) {
          rec.chikungunyaReportFile = reportFile;
          rec.chikungunyaReportFileName = reportFileName || `GMC_Chik_Batch_${dateCollection || "Report"}.pdf`;
        }
        if (item.remarks || commonRemarks) {
          rec.chikungunyaRemarks = [item.remarks, commonRemarks].filter(Boolean).join(" | ");
        }
      }

      // Recalculate combined testResult
      const dRes = rec.dengueResult || "Pending";
      const cRes = rec.chikungunyaResult || "Pending";
      if (dRes === "Positive" || cRes === "Positive") {
        rec.testResult = `Positive (${dRes === "Positive" ? "Dengue" : ""}${dRes === "Positive" && cRes === "Positive" ? " + " : ""}${cRes === "Positive" ? "Chikungunya" : ""})`;
      } else if (dRes === "Equivocal" || cRes === "Equivocal") {
        rec.testResult = "Equivocal";
      } else if (dRes === "Negative" && cRes === "Negative") {
        rec.testResult = "Negative";
      } else if (dRes !== "Pending" || cRes !== "Pending") {
        rec.testResult = `D:${dRes} | C:${cRes}`;
      } else {
        rec.testResult = "Pending";
      }

      rec.updatedAt = new Date().toISOString();
      updatedCount++;
    });

    saveDbToDisk();
    const diseaseName = targetDisease === "dengue" ? "डेंगी" : targetDisease === "chikungunya" ? "चिकनगुनिया" : "डेंगी व चिकनगुनिया";
    return {
      success: true,
      count: updatedCount,
      message: `दिनांक ${dateCollection ? dateCollection.split("-").reverse().join("-") : ""} च्या एकूण ${updatedCount} रुग्णांचा ${diseaseName} GMC एकत्रित अहवाल यशस्वीरित्या सेव्ह झाला!`
    };
  } catch (err) {
    console.error("[Store] Error saving batch lab report:", err);
    return { success: false, message: "बॅच अहवाल जतन करताना त्रुटी: " + err.message };
  }
}

export function importDengueOldDataCsv(csvText, replace = false) {
  try {
    if (!csvText || typeof csvText !== 'string' || !csvText.trim()) {
      return { success: false, message: "CSV किंवा Excel फाईल रिकामा आहे (File/Content is empty)." };
    }

    // Convert Devanagari numerals (०-९) to standard numerals (0-9)
    function toAsciiDigits(str) {
      if (!str) return '';
      const devanagari = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
      return String(str).replace(/[०-९]/g, d => devanagari.indexOf(d));
    }

    function parseSpreadsheetRows(content) {
      if (!content || !content.trim()) return [];
      const trimmed = content.trim();

      // 1. Check if content is HTML Table (from .xls or pasted HTML)
      if (trimmed.includes('<table') || trimmed.includes('<tr')) {
        const rows = [];
        const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
        let trMatch;
        while ((trMatch = trRegex.exec(trimmed)) !== null) {
          const rowContent = trMatch[1];
          const cells = [];
          const cellRegex = /<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
          let cellMatch;
          while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
            let text = cellMatch[1].replace(/<[^>]+>/g, '').trim();
            text = text.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>');
            cells.push(toAsciiDigits(text));
          }
          if (cells.length > 0) rows.push(cells);
        }
        if (rows.length > 0) return rows;
      }

      // 2. Text lines (CSV / TSV / Semicolon)
      const lines = trimmed.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length === 0) return [];

      const firstLine = lines[0];
      let delimiter = ',';
      const tabCount = (firstLine.match(/\t/g) || []).length;
      const semiCount = (firstLine.match(/;/g) || []).length;
      const commaCount = (firstLine.match(/,/g) || []).length;

      if (tabCount > commaCount && tabCount >= semiCount) delimiter = '\t';
      else if (semiCount > commaCount) delimiter = ';';

      return lines.map(line => {
        let inQuotes = false;
        let token = "";
        const cols = [];
        for (let j = 0; j < line.length; j++) {
          const c = line[j];
          if (c === '"') inQuotes = !inQuotes;
          else if (c === delimiter && !inQuotes) {
            cols.push(toAsciiDigits(token.replace(/^"|"$/g, '').trim()));
            token = "";
          } else {
            token += c;
          }
        }
        cols.push(toAsciiDigits(token.replace(/^"|"$/g, '').trim()));
        return cols;
      });
    }

    const rows = parseSpreadsheetRows(csvText);
    if (!rows || rows.length === 0) {
      return { success: false, message: "डेटा ओळी वाचता आल्या नाहीत. कृपया फाईल तपासा." };
    }

    function cleanVal(v) {
      if (!v) return "";
      return String(v).replace(/^"|"$/g, '').trim();
    }

    function normalizeDate(raw) {
      if (!raw) return "";
      const s = String(raw).trim().replace(/^"|"$/g, '');
      if (!s || s === '-') return "";

      // Excel numeric date (e.g. 45567)
      if (/^\d{5}$/.test(s)) {
        const serial = parseInt(s);
        const utcDays = serial - 25569;
        const d = new Date(utcDays * 86400 * 1000);
        if (!isNaN(d.getTime())) {
          return d.toISOString().slice(0, 10);
        }
      }

      const dmY = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
      if (dmY) {
        const day = dmY[1].padStart(2, '0');
        const month = dmY[2].padStart(2, '0');
        let year = dmY[3];
        if (year.length === 2) year = '20' + year;
        return `${year}-${month}-${day}`;
      }
      const yMd = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
      if (yMd) {
        const year = yMd[1];
        const month = yMd[2].padStart(2, '0');
        const day = yMd[3].padStart(2, '0');
        return `${year}-${month}-${day}`;
      }

      // Check month names (e.g. 10-Oct-2025 or 10 ऑक्टोबर 2025)
      const monthsMap = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
        'जानेवारी': '01', 'जाने': '01', 'फेब्रुवारी': '02', 'फेब्रु': '02',
        'मार्च': '03', 'एप्रिल': '04', 'मे': '05', 'जून': '06',
        'जुलै': '07', 'ऑगस्ट': '08', 'ऑग': '08', 'सप्टेंबर': '09', 'सप्टें': '09',
        'ऑक्टोबर': '10', 'ऑक्टो': '10', 'नोव्हेंबर': '11', 'नोव्हें': '11', 'डिसेंबर': '12', 'डिसें': '12'
      };
      const textDateMatch = s.match(/^(\d{1,2})[\s\-_/]+([a-zA-Z\u0900-\u097F]{3,12})[\s\-_/]+(\d{2,4})$/);
      if (textDateMatch) {
        const day = textDateMatch[1].padStart(2, '0');
        const mKey = textDateMatch[2].toLowerCase().trim();
        let year = textDateMatch[3];
        if (year.length === 2) year = '20' + year;
        const mShort = mKey.slice(0, 3);
        const resolvedMonth = monthsMap[mKey] || monthsMap[mShort];
        if (resolvedMonth) {
          return `${year}-${resolvedMonth}-${day}`;
        }
      }

      return s;
    }

    function normalizeSex(raw, fallback = 'FEMALE') {
      const s = String(raw || '').trim().toUpperCase();
      if (s === 'M' || s.startsWith('MALE') || s.includes('पुरुष') || s.includes('M')) return 'MALE';
      if (s === 'F' || s.startsWith('FEM') || s.includes('स्त्री') || s.includes('F')) return 'FEMALE';
      return fallback;
    }

    function normalizeResult(raw) {
      if (!raw) return "Pending";
      const s = String(raw).trim().toLowerCase();
      if (s.includes('pos') || s.includes('पॉझि') || s.includes('होकार') || s.includes('+') || s.includes('detect') || s.includes('reactive') && !s.includes('non')) return 'Positive';
      if (s.includes('neg') || s.includes('निगे') || s.includes('नकार') || s.includes('-') || s.includes('non') || s.includes('not')) return 'Negative';
      if (s.includes('equiv') || s.includes('संशय') || s.includes('border') || s.includes('eq')) return 'Equivocal';
      if (s.includes('pend') || s.includes('प्रती') || s.includes('अपेक्षित') || s === '-' || !s) return 'Pending';
      return cleanVal(raw);
    }

    // Identify header row (scan rows 0 to 8 to find the row with best keyword matches)
    let bestHeaderRowIdx = 0;
    let maxMatches = 0;
    const keyWords = ['नाव', 'name', 'patient', 'वय', 'age', 'लिंग', 'sex', 'gender', 'गाव', 'village', 'नोंदणी', 'reg', 'दिनांक', 'date', 'डेंगी', 'dengue', 'चिकनगुनिया', 'chikungunya', 'निकाल', 'result', 'अ.क्र', 'id', 'sr'];

    for (let r = 0; r < Math.min(rows.length, 8); r++) {
      const rowText = rows[r].map(c => cleanVal(c).toLowerCase()).join(' ');
      let matches = 0;
      keyWords.forEach(kw => {
        if (rowText.includes(kw)) matches++;
      });
      if (matches > maxMatches) {
        maxMatches = matches;
        bestHeaderRowIdx = r;
      }
    }

    // Fallback: if row 0 has only 1 cell and row 1 has multiple cells, row 1 is header
    if (bestHeaderRowIdx === 0 && rows.length > 1 && rows[0].length === 1 && rows[1].length > 1) {
      bestHeaderRowIdx = 1;
    }

    const header = rows[bestHeaderRowIdx].map(c => cleanVal(c).toLowerCase());

    const idIdx = header.findIndex(c => c.includes('आयडी') || c === 'id' || c.includes('अ.क्र') || c.includes('sr') || c === 'sr no' || c === 'sr.no');
    let nameIdx = header.findIndex(c => 
      c.includes('नाव') || c.includes('patient name') || c.includes('patient_name') || c.includes('patient') || 
      c.includes('pname') || c.includes('रुग्ण') || c.includes('fullname') || c.includes('à¤¨à¤¾à¤µ') || c === 'name' || c.includes('रोगी')
    );
    const mobileIdx = header.findIndex(c => c.includes('मोबाईल') || c.includes('mobile') || c.includes('phone') || c.includes('contact') || c.includes('संपर्क'));
    const houseIdx = header.findIndex(c => c.includes('घर') || c.includes('house') || c.includes('ह.नं'));
    const villageIdx = header.findIndex(c => c.includes('गाव') || c.includes('village') || c.includes('पत्ता') || c.includes('address') || c.includes('उपकेंद्र') || c.includes('subcenter'));
    const talukaIdx = header.findIndex(c => c.includes('तालुका') || c.includes('taluka'));
    const distIdx = header.findIndex(c => c.includes('जिल्हा') || c.includes('district'));
    const hospIdx = header.findIndex(c => c.includes('रुग्णालय') || c.includes('hospital') || c.includes('संस्था'));
    const regIdx = header.findIndex(c => c.includes('नोंदणी') || c.includes('reg') || c.includes('opd') || c.includes('cr') || c.includes('ipd') || c.includes('केस'));
    const wardIdx = header.findIndex(c => c.includes('वार्ड') || c.includes('ward'));
    const bedIdx = header.findIndex(c => c.includes('बेड') || c.includes('bed'));
    const ageIdx = header.findIndex(c => c.includes('वय') || c.includes('age'));
    const sexIdx = header.findIndex(c => c.includes('लिंग') || c.includes('sex') || c.includes('gender'));
    const onsetIdx = header.findIndex(c => c.includes('लक्षणे सुरू') || c.includes('onset') || c.includes('लक्षणे'));
    const natureIdx = header.findIndex(c => c.includes('नमुना प्रकार') || c.includes('nature') || c.includes('sample type'));
    const collDateIdx = header.findIndex(c => c.includes('नमुना घेतल्याचा') || c.includes('नमुना दिनांक') || c.includes('collection') || c.includes('date') || c.includes('तारीख') || c.includes('दिनांक'));
    const feverIdx = header.findIndex(c => c.includes('ताप') || c.includes('fever'));
    const headacheIdx = header.findIndex(c => c.includes('डोके') || c.includes('headache'));
    const bodyacheIdx = header.findIndex(c => c.includes('अंग') || c.includes('bodyache'));
    const jointIdx = header.findIndex(c => c.includes('सांधे') || c.includes('joint'));
    const retroIdx = header.findIndex(c => c.includes('डोळे') || c.includes('retro'));
    const rashIdx = header.findIndex(c => c.includes('पुरळ') || c.includes('rash'));
    const haemIdx = header.findIndex(c => c.includes('रक्तस्राव') || c.includes('haem'));
    const docNameIdx = header.findIndex(c => c.includes('डॉक्टर नाव') || c.includes('doctor name') || c.includes('वैद्यकीय अधिकारी'));
    const docMobIdx = header.findIndex(c => c.includes('डॉक्टर मोबाईल') || c.includes('doctor mobile'));
    const dResIdx = header.findIndex(c => c.includes('डेंगी निष्कर्ष') || c.includes('डेंगी निकाल') || c.includes('dengue result') || c.includes('dengue_result') || c.includes('dengue') || c.includes('डेंगी'));
    const dTestIdx = header.findIndex(c => c.includes('डेंगी चाचणी') || c.includes('dengue test'));
    const dRefIdx = header.findIndex(c => c.includes('डेंगी लॅब संदर्भ') || c.includes('डेंगी संदर्भ') || c.includes('dengue report ref') || c.includes('dengue ref'));
    const dDateIdx = header.findIndex(c => c.includes('डेंगी अहवाल दिनांक') || c.includes('dengue report date') || c.includes('dengue date'));
    const cResIdx = header.findIndex(c => c.includes('चिकनगुनिया निष्कर्ष') || c.includes('चिकनगुनिया निकाल') || c.includes('chikungunya result') || c.includes('chik_result') || c.includes('chikungunya') || c.includes('चिकनगुनिया'));
    const cTestIdx = header.findIndex(c => c.includes('चिकनगुनिया चाचणी') || c.includes('chikungunya test'));
    const cRefIdx = header.findIndex(c => c.includes('चिकनगुनिया लॅब संदर्भ') || c.includes('चिकनगुनिया संदर्भ') || c.includes('chikungunya report ref'));
    const cDateIdx = header.findIndex(c => c.includes('चिकनगुनिया अहवाल दिनांक') || c.includes('chikungunya report date'));
    const testResIdx = header.findIndex(c => c.includes('एकूण स्थिती') || c.includes('चाचणी अहवाल') || c.includes('overall status') || c.includes('test result') || c.includes('निष्कर्ष') || c.includes('निकाल'));

    // Smart fallback if nameIdx is still -1
    if (nameIdx === -1 && header.length >= 1) {
      if (header.length === 1) nameIdx = 0;
      else if (header[0].includes('reg') || header[0].includes('no') || header[0].includes('id') || header[0].includes('नोंदणी') || header[0].includes('क्र') || header[0].includes('sr')) {
        nameIdx = 1;
      } else {
        nameIdx = 0;
      }
    }

    if (replace) {
      dengueChikungunyaEntries.length = 0;
    }

    let addedCount = 0;
    const importedEntriesList = [];
    const nowIso = new Date().toISOString();

    for (let i = bestHeaderRowIdx + 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || cols.length === 0) continue;
      const rawName = nameIdx !== -1 && cols[nameIdx] ? cleanVal(cols[nameIdx]) : (cols[0] ? cleanVal(cols[0]) : "");
      if (!rawName || rawName === '-' || rawName.toLowerCase() === 'name' || rawName.includes('नाव') || rawName.toLowerCase() === 'patient name') continue;

      const pName = rawName.toUpperCase();
      const rawCollDate = collDateIdx !== -1 && cols[collDateIdx] ? cleanVal(cols[collDateIdx]) : "";
      const dateCollection = normalizeDate(rawCollDate) || nowIso.slice(0, 10);
      const regNo = regIdx !== -1 && cols[regIdx] ? cleanVal(cols[regIdx]) : "-";

      const existingId = idIdx !== -1 && cols[idIdx] ? cleanVal(cols[idIdx]) : "";
      const id = existingId || `DENGUE_${dateCollection.replace(/-/g, "")}_${regNo !== '-' ? regNo.replace(/[^a-zA-Z0-9]/g, '_') : Math.floor(1000 + Math.random() * 9000)}`;

      const rawDRes = dResIdx !== -1 && cols[dResIdx] ? cleanVal(cols[dResIdx]) : (testResIdx !== -1 && cols[testResIdx] ? cleanVal(cols[testResIdx]) : "Pending");
      const rawCRes = cResIdx !== -1 && cols[cResIdx] ? cleanVal(cols[cResIdx]) : "Pending";
      const dRes = normalizeResult(rawDRes);
      const cRes = normalizeResult(rawCRes);

      // Handle combined age/sex like "25/F" or "40/M"
      let ageVal = 0;
      let sexVal = "FEMALE";
      if (ageIdx !== -1 && cols[ageIdx]) {
        const rawAgeStr = cleanVal(cols[ageIdx]);
        const numMatch = rawAgeStr.match(/\d+/);
        if (numMatch) ageVal = parseInt(numMatch[0]) || 0;
        if (rawAgeStr.toUpperCase().includes('/M') || rawAgeStr.toUpperCase().includes('MALE') || rawAgeStr.includes('पुरुष')) {
          sexVal = "MALE";
        } else if (rawAgeStr.toUpperCase().includes('/F') || rawAgeStr.toUpperCase().includes('FEMALE') || rawAgeStr.includes('स्त्री')) {
          sexVal = "FEMALE";
        }
      }
      if (sexIdx !== -1 && cols[sexIdx]) {
        sexVal = normalizeSex(cols[sexIdx], sexVal);
      }

      const rec = {
        id,
        patientName: pName,
        mobile: mobileIdx !== -1 && cols[mobileIdx] ? cleanVal(cols[mobileIdx]) : "-",
        houseNo: houseIdx !== -1 && cols[houseIdx] ? cleanVal(cols[houseIdx]) : "-",
        village: villageIdx !== -1 && cols[villageIdx] ? cleanVal(cols[villageIdx]) : "भादा",
        taluka: talukaIdx !== -1 && cols[talukaIdx] ? cleanVal(cols[talukaIdx]) : "AUSA",
        district: distIdx !== -1 && cols[distIdx] ? cleanVal(cols[distIdx]) : "LATUR",
        hospitalAddress: hospIdx !== -1 && cols[hospIdx] ? cleanVal(cols[hospIdx]) : "प्राथमिक आरोग्य केंद्र भादा",
        patientRegNo: regNo,
        wardNo: wardIdx !== -1 && cols[wardIdx] ? cleanVal(cols[wardIdx]) : "--",
        bedNo: bedIdx !== -1 && cols[bedIdx] ? cleanVal(cols[bedIdx]) : "--",
        age: ageVal,
        sex: sexVal,
        dateOnset: onsetIdx !== -1 && cols[onsetIdx] ? normalizeDate(cols[onsetIdx]) : dateCollection,
        sampleNature: natureIdx !== -1 && cols[natureIdx] ? cleanVal(cols[natureIdx]) : "Serum",
        dateCollection,
        clinicalFever: feverIdx !== -1 && cols[feverIdx] ? (parseInt(cleanVal(cols[feverIdx])) || 1) : 1,
        clinicalHeadache: headacheIdx !== -1 && cols[headacheIdx] ? (parseInt(cleanVal(cols[headacheIdx])) || 0) : 0,
        clinicalBodyache: bodyacheIdx !== -1 && cols[bodyacheIdx] ? (parseInt(cleanVal(cols[bodyacheIdx])) || 0) : 0,
        clinicalJointPain: jointIdx !== -1 && cols[jointIdx] ? (parseInt(cleanVal(cols[jointIdx])) || 0) : 0,
        clinicalRetroOrbitalPain: retroIdx !== -1 && cols[retroIdx] ? (parseInt(cleanVal(cols[retroIdx])) || 0) : 0,
        clinicalRash: rashIdx !== -1 && cols[rashIdx] ? (parseInt(cleanVal(cols[rashIdx])) || 0) : 0,
        haemorrhagic: haemIdx !== -1 && cols[haemIdx] ? cleanVal(cols[haemIdx]) : "No",
        doctorName: docNameIdx !== -1 && cols[docNameIdx] ? cleanVal(cols[docNameIdx]) : "Dr. Patil S.S.",
        doctorMobile: docMobIdx !== -1 && cols[docMobIdx] ? cleanVal(cols[docMobIdx]) : "9689686901",
        outwardNo: "",
        dengueResult: dRes || "Pending",
        dengueTestType: dTestIdx !== -1 && cols[dTestIdx] ? cleanVal(cols[dTestIdx]) : "NS1 Ag & IgM ELISA",
        dengueReportRef: dRefIdx !== -1 && cols[dRefIdx] ? cleanVal(cols[dRefIdx]) : "",
        dengueReportDate: dDateIdx !== -1 && cols[dDateIdx] ? normalizeDate(cols[dDateIdx]) : "",
        dengueReportFile: "",
        dengueReportFileName: "",
        dengueRemarks: "",
        chikungunyaResult: cRes || "Pending",
        chikungunyaTestType: cTestIdx !== -1 && cols[cTestIdx] ? cleanVal(cols[cTestIdx]) : "Chikungunya IgM ELISA",
        chikungunyaReportRef: cRefIdx !== -1 && cols[cRefIdx] ? cleanVal(cols[cRefIdx]) : "",
        chikungunyaReportDate: cDateIdx !== -1 && cols[cDateIdx] ? normalizeDate(cols[cDateIdx]) : "",
        chikungunyaReportFile: "",
        chikungunyaReportFileName: "",
        chikungunyaRemarks: "",
        testResult: (testResIdx !== -1 && cols[testResIdx]) ? cleanVal(cols[testResIdx]) : (dRes === 'Positive' || cRes === 'Positive' ? `Positive (${dRes === 'Positive' ? 'Dengue' : ''}${cRes === 'Positive' ? ' Chik' : ''})` : dRes),
        createdAt: nowIso
      };

      const exIdx = dengueChikungunyaEntries.findIndex(e => e.id === id || (e.patientName === pName && e.dateCollection === dateCollection));
      if (exIdx !== -1) {
        dengueChikungunyaEntries[exIdx] = { ...dengueChikungunyaEntries[exIdx], ...rec, id: dengueChikungunyaEntries[exIdx].id };
        importedEntriesList.push(dengueChikungunyaEntries[exIdx]);
      } else {
        dengueChikungunyaEntries.push(rec);
        importedEntriesList.push(rec);
      }
      addedCount++;
    }

    if (addedCount === 0) {
      return {
        success: false,
        message: "फाईलमध्ये वैध रुग्णांचे नाव किंवा डेटा आढळला नाही. कृपया फाईलचे स्वरूप तपासा."
      };
    }

    saveDbToDisk();
    return {
      success: true,
      count: addedCount,
      entries: importedEntriesList,
      message: `एकूण ${addedCount} डेंगी व चिकनगुनिया जुन्या रुग्णांच्या नोंदी यशस्वीरित्या आयात व जतन करण्यात आल्या!`
    };
  } catch (err) {
    console.error("[Store] Error importing dengue old data:", err);
    return { success: false, message: "डेटा आयात करताना त्रुटी: " + err.message };
  }
}

export function deleteDengueEntry(id) {
  try {
    if (!id) return { success: false, message: "अवैध आयडी (Invalid ID)." };
    const cleanId = String(id).trim().toLowerCase();
    const idx = dengueChikungunyaEntries.findIndex(e => {
      if (!e) return false;
      const eid = String(e.id || '').trim().toLowerCase();
      const reg = (e.patientRegNo && e.patientRegNo !== '-') ? String(e.patientRegNo).trim().toLowerCase() : '';
      return eid === cleanId || (reg && reg === cleanId);
    });

    if (idx === -1) {
      return { success: false, message: "नोंद सापडली नाही (Record not found)." };
    }
    const removed = dengueChikungunyaEntries.splice(idx, 1)[0];
    saveDbToDisk();
    return { success: true, message: `रुग्ण ${removed.patientName || 'निवडलेला'} ची नोंद यशस्वीरित्या हटवली.` };
  } catch (err) {
    return { success: false, message: `हटवताना त्रुटी: ${err.message}` };
  }
}

export function deleteBatchDengueEntries(idsArray) {
  if (!Array.isArray(idsArray) || idsArray.length === 0) {
    return { success: false, message: "हटवण्यासाठी कोणत्याही नोंदींची निवड केली नाही." };
  }
  try {
    let deletedCount = 0;
    idsArray.forEach(id => {
      if (!id) return;
      const cleanId = String(id).trim().toLowerCase();
      const idx = dengueChikungunyaEntries.findIndex(e => {
        if (!e) return false;
        const eid = String(e.id || '').trim().toLowerCase();
        const reg = (e.patientRegNo && e.patientRegNo !== '-') ? String(e.patientRegNo).trim().toLowerCase() : '';
        return eid === cleanId || (reg && reg === cleanId);
      });
      if (idx !== -1) {
        dengueChikungunyaEntries.splice(idx, 1);
        deletedCount++;
      }
    });
    saveDbToDisk();
    return {
      success: true,
      count: deletedCount,
      message: `निवडलेल्या एकूण ${deletedCount} डेंगी/चिकनगुनिया नोंदी यशस्वीरित्या हटवण्यात आल्या 🗑️`
    };
  } catch (err) {
    return { success: false, message: `बॅच डिलीट करताना त्रुटी: ${err.message}` };
  }
}

export function clearDengueEntries() {
  try {
    const prevCount = dengueChikungunyaEntries.length;
    dengueChikungunyaEntries.length = 0;
    saveDbToDisk();
    return {
      success: true,
      message: `एकूण ${prevCount} डमी / चाचणी नोंदी यशस्वीरित्या हटवण्यात आल्या. नोंदवही पूर्णपणे स्वच्छ झाली आहे.`
    };
  } catch (err) {
    return { success: false, message: `डेटा साफ करताना त्रुटी: ${err.message}` };
  }
}

export function getDengueEntries(filterDate, filterVillage) {
  let list = [...dengueChikungunyaEntries];
  if (filterDate && filterDate !== "All") {
    list = list.filter(e => e.dateCollection === filterDate);
  }
  if (filterVillage && filterVillage !== "All") {
    list = list.filter(e => e.village === filterVillage);
  }
  // Sort descending by collection date, then patient name
  list.sort((a, b) => {
    if (b.dateCollection !== a.dateCollection) return b.dateCollection.localeCompare(a.dateCollection);
    return a.patientName.localeCompare(b.patientName);
  });
  return list;
}

// Dummy data seeding removed - system starts with clean empty datasets and syncs with real-time data
export function seedInitialMalariaData() {
  console.log('[Store] seedInitialMalariaData called: Real-time mode active. No dummy data seeded.');
  return;
}

export function clearAllTransactionData() {
  bsDataEntry.length = 0;
  villageDetails.length = 0;
  transferHistory.length = 0;
  monthMaster.forEach(m => {
    m.newOpd = 0;
    m.progNewOpd = 0;
    m.mpwFn1 = 0;
    m.mpwFn2 = 0;
    m.mpwHomeVisits = 0;
    m.progMpwFn1 = 0;
    m.progMpwFn2 = 0;
    m.progMpwHomeVisits = 0;
    m.anmFn1 = 0;
    m.anmFn2 = 0;
    m.anmHomeVisits = 0;
    m.progAnmFn1 = 0;
    m.progAnmFn2 = 0;
    m.progAnmHomeVisits = 0;
    m.ashaHomeVisits = 0;
    m.progAshaHomeVisits = 0;
    m.feverCases = 0;
    m.progFeverCases = 0;
    m.bloodSmears = 0;
    m.progBloodSmears = 0;
    m.treatedCases = 0;
    m.progTreatedCases = 0;
    m.chloroquineSpent = 0;
    m.progChloroquineSpent = 0;
  });
  saveDbToDisk();
  return { success: true, message: "सर्व तात्पुरता/नमुना डेटा यशस्वीरित्या काढून टाकण्यात आला. प्रणाली रिअल-टाईम नोंदींसाठी सज्ज आहे." };
}

// ================= CSV BULK IMPORT HANDLERS =================

// 1. Import BsDataEntry CSV (कर्मचारीनिहाय रक्त नमुना डेटा)
export function importBsDataEntryCsv(csvText, replace = false) {
  if (!csvText || typeof csvText !== 'string') {
    return { success: false, message: "CSV मजकूर रिकामा आहे." };
  }

  const lines = csvText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) {
    return { success: false, message: "किमान एक डेटा ओळ आवश्यक आहे." };
  }

  function parseLine(line) {
    let inQuotes = false;
    let token = "";
    const cols = [];
    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      if (c === '"') inQuotes = !inQuotes;
      else if (c === ',' && !inQuotes) {
        cols.push(token.trim());
        token = "";
      } else {
        token += c;
      }
    }
    cols.push(token.trim());
    return cols;
  }

  if (replace) {
    bsDataEntry.length = 0;
  }

  const header = parseLine(lines[0]).map(c => c.replace(/^"|"$/g, '').trim().toLowerCase());
  let idIdx = header.findIndex(c => c.includes('id') || c.includes('क्रमांक') || c.includes('अ.क्र.'));
  let dateIdx = header.findIndex(c => c.includes('date') || c.includes('तारीख') || c.includes('दिनांक'));
  let upkendraIdx = header.findIndex(c => c.includes('upkendra') || c.includes('उपकेंद्र'));
  let nameIdx = header.findIndex(c => c.includes('name') || c.includes('कर्मचारी') || c.includes('नाव'));
  let desigIdx = header.findIndex(c => c.includes('designation') || c.includes('पद') || c.includes('पदनाम'));
  let codeIdx = header.findIndex(c => c.includes('code') || c.includes('कोड') || c.includes('bs code'));
  let bundleIdx = header.findIndex(c => c.includes('bundle') || c.includes('बंडल'));
  let pasunIdx = header.findIndex(c => c.includes('pasun') || c.includes('पासून') || c.includes('from'));
  let parayntIdx = header.findIndex(c => c.includes('paraynt') || c.includes('पर्यंत') || c.includes('to'));
  let totalIdx = header.findIndex(c => c.includes('total') || c.includes('एकूण') || c.includes('नमुने'));

  if (dateIdx === -1) dateIdx = 1;
  if (upkendraIdx === -1) upkendraIdx = 2;
  if (nameIdx === -1) nameIdx = 3;
  if (desigIdx === -1) desigIdx = 4;
  if (codeIdx === -1) codeIdx = 5;
  if (bundleIdx === -1) bundleIdx = 6;
  if (pasunIdx === -1) pasunIdx = 7;
  if (parayntIdx === -1) parayntIdx = 8;
  if (totalIdx === -1) totalIdx = 9;

  let added = 0;
  let validDateCount = 0;
  let autoNormalizedCount = 0;
  let invalidDateCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseLine(lines[i]).map(c => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 4 || !cols[nameIdx]) continue;

    const empName = cols[nameIdx];
    const upkendra = cols[upkendraIdx] || "भादा";
    const rawDate = cols[dateIdx];
    const uniqueId = (idIdx !== -1 && cols[idIdx] && cols[idIdx].startsWith('BS_')) ? cols[idIdx] : '';
    
    // Parse date safely supporting dd-mm-yyyy, dd-mm-yy, dd/mm/yyyy, d/m/yyyy, and entryId fallback
    const dateCheck = validateDateDdMmYyyy(rawDate, uniqueId);
    if (dateCheck.isStrictDdMmYyyy) validDateCount++;
    else if (dateCheck.isAutoNormalized) autoNormalizedCount++;
    else invalidDateCount++;

    const dateObj = dateCheck.isValid ? dateCheck.parsedDate : parseIndianDate(rawDate, uniqueId);

    const designation = cols[desigIdx] || "आरोग्य सेवक (MPW)";
    const bsCode = cols[codeIdx] || "54";
    const bundleNumber = cols[bundleIdx] || `B_2026_${bsDataEntry.length + 1}`;
    const pasun = parseInt(cols[pasunIdx]) || 1;
    const paraynt = parseInt(cols[parayntIdx]) || pasun;
    const total = cols[totalIdx] ? parseInt(cols[totalIdx]) : (paraynt - pasun + 1);
    const finalId = uniqueId || `BS_${dateObj.getFullYear()}${String(dateObj.getMonth() + 1).padStart(2, '0')}${String(dateObj.getDate()).padStart(2, '0')}_${bsCode}_${bsDataEntry.length + 1}`;

    bsDataEntry.push([
      finalId,
      dateObj,
      upkendra,
      empName,
      designation,
      bsCode,
      bundleNumber,
      pasun,
      paraynt,
      Math.max(1, total)
    ]);
    added++;
  }

  saveDbToDisk();

  return {
    success: true,
    added,
    totalRecords: bsDataEntry.length,
    dateStats: {
      validDateCount,
      autoNormalizedCount,
      invalidDateCount
    },
    message: `BsDataEntry मध्ये ${added} रक्त नमुना नोंदी यशस्वीरित्या अपलोड व सिंक झाल्या! (वैध dd-mm-yyyy: ${validDateCount}, ऑटो-फॉर्मेट: ${autoNormalizedCount})`
  };
}

// 2. Import VillageDetails CSV (गावनिहाय रक्त नमुना डेटा)
export function importVillageDetailsCsv(csvText, replace = false) {
  if (!csvText || typeof csvText !== 'string') {
    return { success: false, message: "CSV मजकूर रिकामा आहे." };
  }

  const lines = csvText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) {
    return { success: false, message: "किमान एक डेटा ओळ आवश्यक आहे." };
  }

  function parseLine(line) {
    let inQuotes = false;
    let token = "";
    const cols = [];
    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      if (c === '"') inQuotes = !inQuotes;
      else if (c === ',' && !inQuotes) {
        cols.push(token.trim());
        token = "";
      } else {
        token += c;
      }
    }
    cols.push(token.trim());
    return cols;
  }

  if (replace) {
    villageDetails.length = 0;
  }

  const header = parseLine(lines[0]).map(c => c.replace(/^"|"$/g, '').trim().toLowerCase());
  let idIdx = header.findIndex(c => c.includes('id') || c.includes('bs_id') || c.includes('क्रमांक'));
  let nameIdx = header.findIndex(c => c.includes('कर्मचारी') || c.includes('employee') || c.includes('name'));
  let dateIdx = header.findIndex(c => c.includes('date') || c.includes('तारीख') || c.includes('दिनांक'));
  let vilIdx = header.findIndex(c => c.includes('गाव') || c.includes('village'));
  let sampleIdx = header.findIndex(c => c.includes('नमुने') || c.includes('sample') || c.includes('total') || c.includes('एकूण'));
  let maleIdx = header.findIndex(c => c.includes('पुरुष') || c.includes('male'));
  let femaleIdx = header.findIndex(c => c.includes('स्त्री') || c.includes('महिला') || c.includes('female'));
  let upkendraIdx = header.findIndex(c => c.includes('उपकेंद्र') || c.includes('subcenter'));

  if (idIdx === -1) idIdx = 0;
  if (nameIdx === -1) nameIdx = 1;
  if (dateIdx === -1) dateIdx = 2;
  if (vilIdx === -1) vilIdx = 3;
  if (sampleIdx === -1) sampleIdx = 4;
  if (maleIdx === -1) maleIdx = 5;
  if (femaleIdx === -1) femaleIdx = 6;
  if (upkendraIdx === -1) upkendraIdx = 7;

  let added = 0;
  let validDateCount = 0;
  let autoNormalizedCount = 0;
  let invalidDateCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseLine(lines[i]).map(c => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 3) continue;

    const uniqueId = cols[idIdx] || `BS_VIL_${villageDetails.length + 1}`;
    const empName = cols[nameIdx] || "";
    const rawDate = cols[dateIdx];
    
    const dateCheck = validateDateDdMmYyyy(rawDate, uniqueId);
    if (dateCheck.isStrictDdMmYyyy) validDateCount++;
    else if (dateCheck.isAutoNormalized) autoNormalizedCount++;
    else invalidDateCount++;

    const dateObj = dateCheck.isValid ? dateCheck.parsedDate : parseIndianDate(rawDate, uniqueId);

    const villageName = cols[vilIdx] || "भादा";
    const sampleCount = parseInt(cols[sampleIdx]) || 1;
    const maleCount = (maleIdx !== -1 && cols[maleIdx]) ? parseInt(cols[maleIdx]) : Math.ceil(sampleCount * 0.52);
    const femaleCount = (femaleIdx !== -1 && cols[femaleIdx]) ? parseInt(cols[femaleIdx]) : (sampleCount - maleCount);
    const upkendra = cols[upkendraIdx] || "भादा";

    villageDetails.push([
      uniqueId,
      empName,
      dateObj,
      villageName,
      sampleCount,
      maleCount,
      femaleCount,
      upkendra
    ]);
    added++;
  }

  saveDbToDisk();

  return {
    success: true,
    added,
    totalRecords: villageDetails.length,
    dateStats: {
      validDateCount,
      autoNormalizedCount,
      invalidDateCount
    },
    message: `VillageDetails मध्ये ${added} गावनिहाय रक्त नमुना नोंदी यशस्वीरित्या अपलोड झाल्या! (वैध dd-mm-yyyy: ${validDateCount}, ऑटो-फॉर्मेट: ${autoNormalizedCount})`
  };
}

// 3. Import MonthMaster CSV (मासिक व पंधरवडा निर्देशांक मास्टर डेटा)
export function importMonthMasterCsv(csvText) {
  if (!csvText || typeof csvText !== 'string') {
    return { success: false, message: "CSV मजकूर रिकामा आहे." };
  }

  const lines = csvText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) {
    return { success: false, message: "किमान एक डेटा ओळ आवश्यक आहे." };
  }

  function parseLine(line) {
    let inQuotes = false;
    let token = "";
    const cols = [];
    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      if (c === '"') inQuotes = !inQuotes;
      else if (c === ',' && !inQuotes) {
        cols.push(token.trim());
        token = "";
      } else {
        token += c;
      }
    }
    cols.push(token.trim());
    return cols;
  }

  const header = parseLine(lines[0]).map(c => c.replace(/^"|"$/g, '').trim().toLowerCase());
  let nameIdx = header.findIndex(c => c.includes('महिना') || c.includes('month'));
  let opdIdx = header.findIndex(c => c.includes('opd') || c.includes('बाह्यरुग्ण') || c.includes('ओपीडी'));
  let feverIdx = header.findIndex(c => c.includes('तापाचे') || c.includes('fever'));
  let smearIdx = header.findIndex(c => c.includes('नमुणे') || c.includes('स्लाइड') || c.includes('smear') || c.includes('रक्त'));
  let treatedIdx = header.findIndex(c => c.includes('उपचारीत') || c.includes('treated'));
  let cqIdx = header.findIndex(c => c.includes('क्लोरोक्वीन') || c.includes('chloroquine') || c.includes('cq'));
  let mpwIdx = header.findIndex(c => c.includes('mpw') || c.includes('आरोग्य सेवक गृहभेटी') || c.includes('सेवक'));
  let anmIdx = header.findIndex(c => c.includes('anm') || c.includes('आरोग्य सेविका गृहभेटी') || c.includes('सेविका'));
  let ashaIdx = header.findIndex(c => c.includes('asha') || c.includes('आशा गृहभेटी'));

  if (nameIdx === -1) nameIdx = 0;

  let updated = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = parseLine(lines[i]).map(c => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 2 || !cols[nameIdx]) continue;

    const monthName = cols[nameIdx];
    const mObj = monthMaster.find(m => m.name.toLowerCase().includes(monthName.toLowerCase()) || monthName.toLowerCase().includes(m.name.toLowerCase()));
    if (mObj) {
      if (opdIdx !== -1 && cols[opdIdx]) mObj.newOpd = parseInt(cols[opdIdx]) || 0;
      if (feverIdx !== -1 && cols[feverIdx]) mObj.feverCases = parseInt(cols[feverIdx]) || 0;
      if (smearIdx !== -1 && cols[smearIdx]) mObj.bloodSmears = parseInt(cols[smearIdx]) || 0;
      if (treatedIdx !== -1 && cols[treatedIdx]) mObj.treatedCases = parseInt(cols[treatedIdx]) || 0;
      if (cqIdx !== -1 && cols[cqIdx]) mObj.chloroquineSpent = parseInt(cols[cqIdx]) || 0;
      if (mpwIdx !== -1 && cols[mpwIdx]) mObj.mpwHomeVisits = parseInt(cols[mpwIdx]) || 0;
      if (anmIdx !== -1 && cols[anmIdx]) mObj.anmHomeVisits = parseInt(cols[anmIdx]) || 0;
      if (ashaIdx !== -1 && cols[ashaIdx]) mObj.ashaHomeVisits = parseInt(cols[ashaIdx]) || 0;
      updated++;
    }
  }

  saveDbToDisk();

  return {
    success: true,
    updated,
    totalMonths: monthMaster.length,
    message: `MonthMaster मधील ${updated} महिन्यांचे निर्देशांक (OPD, MPW/ANM गृहभेटी, रक्त नमुणे, इत्यादी) यशस्वीरित्या अद्ययावत झाले!`
  };
}

export const importantLinks = [
  {
    name: "GitHub Repository (प्रकल्प सोर्स कोड व दस्तऐवजीकरण)",
    desc: "PHC Bhada NVBDCP Malaria Management System GitHub ओपन सोर्स रिपॉझिटरी, इश्यू ट्रॅकर व रिलीज",
    url: process.env.GITHUB_REPO_URL || "https://github.com/phcbhada/nvbdcp-malaria-management-system",
    icon: "🐙",
    isGithub: true
  },
  {
    name: "NVBDCP Official Portal",
    desc: "राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रम, भारत सरकार अधिकृत पोर्टल",
    url: "https://nvbdcp.gov.in/",
    icon: "🦟"
  },
  {
    name: "सार्वजनिक आरोग्य विभाग, महाराष्ट्र",
    desc: "महाराष्ट्र शासन सार्वजनिक आरोग्य विभागाची अधिकृत वेबसाईट",
    url: "https://arogya.maharashtra.gov.in/",
    icon: "🏛️"
  },
  {
    name: "IHIP - एकात्मिक आरोग्य माहिती मंच",
    desc: "Integrated Health Information Platform (IDSP - ताप व साथीचे रोग सर्व्हेक्षण)",
    url: "https://ihip.nhp.gov.in/",
    icon: "📊"
  },
  {
    name: "आरोग्य संपदा पोर्टल",
    desc: "महाराष्ट्र राज्य औषध व साधनसामग्री व्यवस्थापन पोर्टल",
    url: "https://arogyasampada.maha-arogya.gov.in/",
    icon: "💊"
  },
  {
    name: "जिल्हा परिषद आरोग्य विभाग, धाराशिव / लातूर",
    desc: "जिल्हा हिवताप नियंत्रण अधिकारी व आरोग्य प्रशासन कक्ष",
    url: "https://latur.gov.in/",
    icon: "🏥"
  },
  {
    name: "मलेरिया मार्गदर्शक पुस्तिका २०२६",
    desc: "हिवताप रुग्ण निदान, रक्त नमुना संकलन आणि उपचार प्रोटोकॉल",
    url: "#",
    icon: "📘"
  }
];

export const downloadsData = {
  root: {
    folders: [
      { id: "circulars", name: "शासकीय निर्णय व परिपत्रके (GR & Circulars)" },
      { id: "formats", name: "विहित नमुने व अहवाल फॉर्म्स (Reporting Formats)" },
      { id: "guidelines", name: "मार्गदर्शक सूचना व कार्यपद्धती (Guidelines)" }
    ],
    files: [
      { name: "प्रा.आ.केंद्र भादा - मलेरिया कृती आराखडा २०२६.pdf", url: "#" },
      { name: "रक्त नमुना संकलन व तपासणी दैनिक नोंदवही नमुना.pdf", url: "#" }
    ]
  },
  circulars: {
    folders: [],
    files: [
      { name: "हिवताप दुरीकरण राष्ट्रीय धोरण परिपत्रक २०२६.pdf", url: "#" },
      { name: "आशा कार्यकर्ती मोबदला सुधारित दर पत्रक.pdf", url: "#" },
      { name: "कीटकनाशक फवारणी मार्गदर्शक शासन निर्णय.pdf", url: "#" }
    ]
  },
  formats: {
    folders: [],
    files: [
      { name: "मासिक मलेरिया अहवाल फॉर्म M-1 (MPW / ANM).xlsx", url: "#" },
      { name: "मासिक मलेरिया अहवाल फॉर्म M-2 (PHC Level).xlsx", url: "#" },
      { name: "दैनिक ताप रुग्ण रक्त स्लाइड प्रेषण पत्र नमुना.docx", url: "#" },
      { name: "कारणे दाखवा नोटीस विहित नमुना.docx", url: "#" }
    ]
  },
  guidelines: {
    folders: [],
    files: [
      { name: "रक्त नमुना (Blood Slide) तयार करण्याचे प्रमाणित नियम.pdf", url: "#" },
      { name: "RDT किट तपासणी आणि निकाल नोंदवही मार्गदर्शक.pdf", url: "#" },
      { name: "गप्पी मासे पैदास व वितरण मार्गदर्शिका.pdf", url: "#" }
    ]
  }
};

export const photosData = {
  root: {
    folders: [
      { id: "world_malaria_day", name: "जागतिक मलेरिया दिन २०२६ जनजागृती" },
      { id: "spray_campaign", name: "कीटकनाशक फवारणी व गप्पी मासे मोहीम" }
    ],
    files: [
      {
        name: "रक्त_तपासणी_शिबीर",
        url: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80",
        fullUrl: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=1400&q=80",
        description: "प्राथमिक आरोग्य केंद्र भादा येथे आयोजित विशेष ताप रुग्ण रक्त नमुना तपासणी शिबीर"
      },
      {
        name: "आरोग्य_कर्मचारी_बैठक",
        url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80",
        fullUrl: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1400&q=80",
        description: "उपकेंद्रनिहाय आरोग्य सेवक, सेविका व आशा कार्यकर्त्यांची मासिक आढावा बैठक"
      },
      {
        name: "प्रयोगशाळा_तपासणी",
        url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80",
        fullUrl: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=80",
        description: "रक्त नमुन्यांची सूक्ष्मदर्शक तपासणी व स्लाइड स्ट्रेनिंग प्रक्रिया"
      }
    ]
  },
  world_malaria_day: {
    folders: [],
    files: [
      {
        name: "प्रभातफेरी_रॅली",
        url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80",
        fullUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=80",
        description: "भादा गावात शालेय विद्यार्थी व आशा कार्यकर्त्यांची मलेरिया निर्मूलन जनजागृती रॅली"
      },
      {
        name: "फलक_प्रदर्शन",
        url: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80",
        fullUrl: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=1400&q=80",
        description: "डासांपासून होणाऱ्या आजारांविषयी माहिती फलक व घडीपत्रिकांचे वाटप"
      }
    ]
  },
  spray_campaign: {
    folders: [],
    files: [
      {
        name: "गप्पी_मासे_वितरण",
        url: "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80",
        fullUrl: "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1400&q=80",
        description: "साचलेल्या पाण्याच्या डबक्यांमध्ये व विहिरींमध्ये डास आळी निर्मूलनासाठी गप्पी मासे सोडणे"
      }
    ]
  }
};

export const generatedReports = new Map();

export const googleSheetConfig = {
  githubRepoUrl: process.env.GITHUB_REPO_URL || "https://phbhada-pixel.github.io/Samples01/"
};

export function formatBsEntry(row) {
  const d = new Date(row[1]);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return {
    id: row[0],
    date: row[1],
    dateStr: `${day}-${month}-${year}`,
    slashDateStr: `${day}/${month}/${year}`,
    isoDate: `${year}-${month}-${day}`,
    upkendra: row[2],
    employeeName: row[3],
    designation: row[4],
    bsCode: row[5],
    bundleNumber: row[6],
    pasun: row[7],
    paraynt: row[8],
    total: row[9]
  };
}

export function formatVillageDetail(row) {
  const d = new Date(row[2]);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return {
    id: row[0],
    employeeName: row[1],
    date: row[2],
    dateStr: `${day}-${month}-${year}`,
    slashDateStr: `${day}/${month}/${year}`,
    villageName: row[3],
    sampleCount: row[4],
    maleCount: row[5],
    femaleCount: row[6],
    upkendra: row[7]
  };
}

export function getEmployeeVillageDistributionSummary() {
  // Aggregate village level data
  const villageMap = new Map();
  villagesMaster.forEach(v => {
    villageMap.set(v.villageName.trim(), {
      villageName: v.villageName.trim(),
      subcenter: v.subcenter || '',
      population: v.population || 0,
      houses: v.houses || 0,
      annualSmearTarget: v.annualSmearTarget || 0,
      ashaList: [],
      anmList: [],
      mpwList: [],
      moList: [],
      employeeList: [],
      ashaCount: 0,
      anmCount: 0,
      mpwCount: 0,
      moCount: 0,
      totalEmployees: 0,
      totalSmears: 0,
      maleSmears: 0,
      femaleSmears: 0
    });
  });

  // Map employee assignments
  const employeeStats = [];
  const desigCounts = {
    asha: 0,
    anm: 0,
    mpw: 0,
    mo: 0,
    other: 0
  };

  const subcenterMap = new Map();
  subcenterMaster.forEach(s => {
    subcenterMap.set(s.name.trim(), {
      name: s.name.trim(),
      headquarter: s.headquarter || s.name,
      population: s.population || 0,
      houses: s.houses || 0,
      villageCount: (s.villages || []).length,
      villages: s.villages || [],
      employeeCount: 0,
      ashaCount: 0,
      anmCount: 0,
      mpwCount: 0,
      moCount: 0,
      totalSmears: 0
    });
  });

  // Calculate smears per employee and per village from historical data
  const empSmearMap = new Map();
  const empActivePassiveMap = new Map();
  bsDataEntry.forEach(row => {
    const empName = String(row[3]).trim();
    const count = parseInt(row[9]) || 0;
    const desig = String(row[4] || '');
    empSmearMap.set(empName, (empSmearMap.get(empName) || 0) + count);
    
    if (!empActivePassiveMap.has(empName)) {
      empActivePassiveMap.set(empName, { active: 0, passive: 0 });
    }
    const rec = empActivePassiveMap.get(empName);
    if (desig.includes('OPD') || desig.includes('प्रा.आ.केंद्र')) {
      rec.passive += count;
    } else {
      rec.active += count;
    }
  });

  const villageSmearMap = new Map();
  villageDetails.forEach(row => {
    const vName = String(row[3]).trim();
    const count = parseInt(row[4]) || 0;
    const m = parseInt(row[5]) || 0;
    const f = parseInt(row[6]) || 0;
    if (!villageSmearMap.has(vName)) {
      villageSmearMap.set(vName, { total: 0, male: 0, female: 0 });
    }
    const curr = villageSmearMap.get(vName);
    curr.total += count;
    curr.male += m;
    curr.female += f;
  });

  // Process all employees
  employeeMaster.forEach(emp => {
    const desigStr = emp.designation || '';
    let category = 'other';
    if (desigStr.includes('आशा') || desigStr.includes('ASHA')) {
      category = 'asha';
      desigCounts.asha++;
    } else if (desigStr.includes('आरोग्य सेविका') || desigStr.includes('ANM')) {
      category = 'anm';
      desigCounts.anm++;
    } else if (desigStr.includes('आरोग्य सेवक') || desigStr.includes('MPW')) {
      category = 'mpw';
      desigCounts.mpw++;
    } else if (desigStr.includes('वैद्यकीय') || desigStr.includes('OPD') || desigStr.includes('Phc') || desigStr.includes('प्रा.आ.')) {
      category = 'mo';
      desigCounts.mo++;
    } else {
      desigCounts.other++;
    }

    const vList = emp.villageList || [];
    const empSmears = empSmearMap.get(emp.employeeName.trim()) || 0;
    const ap = empActivePassiveMap.get(emp.employeeName.trim()) || { active: 0, passive: 0 };

    employeeStats.push({
      id: emp.id,
      employeeName: emp.employeeName,
      upkendra: emp.upkendra,
      designation: emp.designation,
      category: category,
      bsCode: emp.bsCode || '',
      villageCount: vList.length,
      villageList: vList,
      totalSmears: empSmears,
      activeSmears: ap.active,
      passiveSmears: ap.passive
    });

    // Link to Subcenter
    const sc = subcenterMap.get(emp.upkendra.trim());
    if (sc) {
      sc.employeeCount++;
      if (category === 'asha') sc.ashaCount++;
      else if (category === 'anm') sc.anmCount++;
      else if (category === 'mpw') sc.mpwCount++;
      else if (category === 'mo') sc.moCount++;
      sc.totalSmears += empSmears;
    }

    // Link to Villages
    vList.forEach(vNameRaw => {
      const vName = vNameRaw.trim();
      let vObj = villageMap.get(vName);
      if (!vObj) {
        vObj = {
          villageName: vName,
          subcenter: emp.upkendra,
          population: 0,
          houses: 0,
          annualSmearTarget: 0,
          ashaList: [],
          anmList: [],
          mpwList: [],
          moList: [],
          employeeList: [],
          ashaCount: 0,
          anmCount: 0,
          mpwCount: 0,
          moCount: 0,
          totalEmployees: 0,
          totalSmears: 0,
          maleSmears: 0,
          femaleSmears: 0
        };
        villageMap.set(vName, vObj);
      }

      vObj.employeeList.push({
        name: emp.employeeName,
        designation: emp.designation,
        bsCode: emp.bsCode,
        category: category
      });
      vObj.totalEmployees++;

      if (category === 'asha') {
        vObj.ashaList.push(emp.employeeName);
        vObj.ashaCount++;
      } else if (category === 'anm') {
        vObj.anmList.push(emp.employeeName);
        vObj.anmCount++;
      } else if (category === 'mpw') {
        vObj.mpwList.push(emp.employeeName);
        vObj.mpwCount++;
      } else if (category === 'mo') {
        vObj.moList.push(emp.employeeName);
        vObj.moCount++;
      }
    });
  });

  // Attach smear metrics to village objects
  const villagesList = Array.from(villageMap.values()).map(v => {
    const sm = villageSmearMap.get(v.villageName) || { total: 0, male: 0, female: 0 };
    v.totalSmears = sm.total;
    v.maleSmears = sm.male;
    v.femaleSmears = sm.female;
    return v;
  });

  // Designation distribution data for Pie Chart
  const designationPieData = [
    { name: 'आशा स्वयंसेविका (ASHA)', count: desigCounts.asha, color: '#805ad5' },
    { name: 'आरोग्य सेविका (ANM)', count: desigCounts.anm, color: '#38a169' },
    { name: 'आरोग्य सेवक (MPW)', count: desigCounts.mpw, color: '#3182ce' },
    { name: 'वैद्यकीय अधिकारी / OPD', count: desigCounts.mo, color: '#dd6b20' }
  ].filter(d => d.count > 0);

  const subcentersList = Array.from(subcenterMap.values());

  const totalSmearsAll = Array.from(empSmearMap.values()).reduce((a, b) => a + b, 0);

  return {
    overallStats: {
      totalEmployees: employeeMaster.length,
      totalVillages: villagesList.length,
      totalSubcenters: subcentersList.length,
      totalSmears: totalSmearsAll,
      avgVillagesPerWorker: employeeMaster.length ? (villagesList.length / employeeMaster.length).toFixed(2) : '0'
    },
    villages: villagesList,
    employees: employeeStats,
    subcenters: subcentersList,
    designationDistribution: designationPieData
  };
}

// ================= LEGACY DISK PERSISTENCE DISABLED (Supabase Only) =================
export function saveDbToDisk() {
  // Intentionally disabled: all data is persisted in Supabase PostgreSQL only.
}

export function loadDbFromDisk() {
  // Intentionally disabled: all data is loaded from Supabase PostgreSQL only.
}

export function backfillBsDataEmployeeNames() {
  if (!Array.isArray(bsDataEntry) || bsDataEntry.length === 0) return 0;
  if (!Array.isArray(employeeMaster)) return 0;

  const codeToEmp = {};
  const nameUpkToEmp = {};
  const nameToEmp = {};

  employeeMaster.forEach(e => {
    if (e.bsCode && String(e.bsCode).trim()) {
      codeToEmp[String(e.bsCode).trim().toUpperCase()] = e;
    }
    if (e.employeeName && String(e.employeeName).trim()) {
      const n = String(e.employeeName).trim();
      const u = String(e.upkendra || '').trim();
      if (u) nameUpkToEmp[`${n}__${u}`] = e;
      if (!nameToEmp[n]) nameToEmp[n] = e;
    }
  });

  let backfilled = 0;
  let addedMissingEmp = false;
  bsDataEntry.forEach(r => {
    if (!Array.isArray(r)) return;
    const rowUpk = String(r[2] || '').trim();
    const empName = String(r[3] || '').trim();
    const bsCode = String(r[5] || '').trim().toUpperCase();

    let matchedEmp = null;
    if (bsCode && codeToEmp[bsCode]) {
      matchedEmp = codeToEmp[bsCode];
    } else if (empName && rowUpk && nameUpkToEmp[`${empName}__${rowUpk}`]) {
      matchedEmp = nameUpkToEmp[`${empName}__${rowUpk}`];
    } else if (empName && nameToEmp[empName]) {
      matchedEmp = nameToEmp[empName];
    }

    if (matchedEmp) {
      if (!r[3] || String(r[3]).trim() === '') {
        r[3] = matchedEmp.employeeName;
        backfilled++;
      }
      if (!r[2] || String(r[2]).trim() === '') {
        r[2] = matchedEmp.upkendra || r[2];
      }
      if (!r[4] || String(r[4]).trim() === '') {
        r[4] = matchedEmp.designation || r[4];
      }
      if (!r[5] || String(r[5]).trim() === '') {
        r[5] = matchedEmp.bsCode || r[5];
      }
    } else if (empName) {
      // Ensure any newly added employee who has BS collection entries is present in employeeMaster & masterData
      const newEmp = {
        id: `EMP_${bsCode || Date.now()}_${employeeMaster.length + 1}`,
        upkendra: String(r[2] || 'भादा').trim(),
        employeeName: empName,
        designation: String(r[4] || 'आरोग्य सेवक (MPW)').trim(),
        bsCode: bsCode || String(100 + employeeMaster.length + 1),
        mobile: '',
        villageList: []
      };
      employeeMaster.push(newEmp);
      nameToEmp[empName] = newEmp;
      if (newEmp.upkendra) nameUpkToEmp[`${empName}__${newEmp.upkendra}`] = newEmp;
      if (newEmp.bsCode) codeToEmp[String(newEmp.bsCode).toUpperCase()] = newEmp;
      addedMissingEmp = true;
    }
  });

  if (addedMissingEmp) {
    syncMasterData();
  }

  if (backfilled > 0) {
    console.log(`[Store] Auto-backfilled employee names for ${backfilled} bsDataEntry records.`);
  }
  return backfilled;
}


export function reconcileVillageDetailsWithBsData() {
  function cleanS(str) {
    if (!str) return '';
    return String(str)
      .replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d))
      .replace(/^(श्रीमती|श्री|डॉ|कु|सौ)\.?/i, '')
      .replace(/\s+/g, '')
      .toLowerCase()
      .trim();
  }
  function normVil(name) {
    const s = String(name || '').trim();
    if (s === 'बोरगाव' || s === 'बोरगांव') return 'बोरगांव';
    if (s === 'लखनगाव' || s === 'लखनगांव') return 'लखनगांव';
    if (s === 'उंबडगा बु' || s === 'उंबडगा बु.' || s === 'उंबडगा बू' || s === 'उंबडगा बू.') return 'उंबडगा बू';
    if (s === 'उंबडगा खु' || s === 'उंबडगा खु.' || s === 'उंबडगा खू' || s === 'उंबडगा खू.') return 'उंबडगा खू';
    if (s === 'उटी बु' || s === 'उटी बु.' || s === 'उटी बू' || s === 'उटी बू.') return 'उटी बु.';
    return s;
  }
  function isOpdR(employeeName, designation, upkendra, villageName, bsCode) {
    const combined = `${employeeName || ''} ${designation || ''} ${upkendra || ''} ${villageName || ''} ${bsCode || ''}`.toLowerCase();
    const code = String(bsCode || '').toUpperCase().trim();
    return (
      code === '54P' || code.startsWith('54P') ||
      combined.includes('बाह्य') || combined.includes('opd') || combined.includes('ओपीडी') ||
      combined.includes('वैद्यकीय अधिकारी') || combined.includes('दवाखाना') || combined.includes('mo') || combined.includes('प्रा.आ.केंद्र')
    );
  }
  function getCodeFromId(id) {
    const parts = String(id || '').split('_');
    return (parts.length >= 3 && parts[0] === 'BS') ? parts[2] : '';
  }
  function toYMD(val) {
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const masterList = employeeMaster || masterData || [];
  const opdDefaults = ['भादा', 'आलमला', 'बोरगांव', 'भेटा', 'शिवली', 'कोरंगळा', 'लखनगांव'];
  function findEmp(empName, bsCode, upkendra) {
    const codeU = String(bsCode || '').trim().toUpperCase();
    const nameC = cleanS(empName);
    const upkC = cleanS(upkendra);
    if (codeU && codeU !== '54P') {
      const byCode = masterList.find(m => String(m.bsCode || '').trim().toUpperCase() === codeU);
      if (byCode) return byCode;
    }
    if (nameC && upkC) {
      const byNameAndUpk = masterList.find(m => cleanS(m.employeeName) === nameC && cleanS(m.upkendra) === upkC);
      if (byNameAndUpk) return byNameAndUpk;
    }
    if (nameC) {
      const byName = masterList.find(m => cleanS(m.employeeName) === nameC);
      if (byName) return byName;
      const byFuzzy = masterList.find(m => {
        const mc = cleanS(m.employeeName);
        return mc && (mc.includes(nameC) || nameC.includes(mc));
      });
      if (byFuzzy) return byFuzzy;
    }
    return null;
  }

  const rawVilRows = [...villageDetails];
  const claimed = new Set();
  const reconciled = [];
  const vilByExactId = new Map();
  rawVilRows.forEach((v, idx) => {
    const id = String(v[0] || '');
    if (!vilByExactId.has(id)) vilByExactId.set(id, []);
    vilByExactId.get(id).push(idx);
  });

  bsDataEntry.forEach((r, rIdx) => {
    const bsId = String(r[0] || '');
    const bsDate = r[1] instanceof Date ? r[1] : new Date(r[1]);
    const bsYMD = toYMD(bsDate);
    const bsYear = bsYMD ? parseInt(bsYMD.slice(0, 4)) : 0;
    const upkendra = String(r[2] || '').trim();
    const empName = String(r[3] || '').trim();
    const designation = String(r[4] || '').trim();
    const bsCode = String(r[5] || getCodeFromId(bsId) || '').trim();
    const targetTotal = Math.max(0, parseInt(r[9]) || 0);
    if (targetTotal <= 0) return;

    let matchedIdxList = [];
    if (vilByExactId.has(bsId)) {
      matchedIdxList = vilByExactId.get(bsId).filter(idx => !claimed.has(idx));
    }
    if (matchedIdxList.length === 0 && bsYMD) {
      const codeUpper = bsCode.toUpperCase();
      const empClean = cleanS(empName);
      rawVilRows.forEach((v, idx) => {
        if (claimed.has(idx)) return;
        if (toYMD(v[2]) !== bsYMD) return;
        const vCode = getCodeFromId(v[0]).toUpperCase();
        const vEmp = cleanS(v[1]);
        if ((codeUpper && vCode && codeUpper === vCode) || (empClean && vEmp && empClean === vEmp)) {
          matchedIdxList.push(idx);
        }
      });
    }
    matchedIdxList.forEach(idx => claimed.add(idx));

    const vilMap = new Map();
    matchedIdxList.forEach(idx => {
      const v = rawVilRows[idx];
      const vName = normVil(v[3] || upkendra || 'भादा');
      const sCount = Math.max(0, parseInt(v[4]) || ((parseInt(v[5]) || 0) + (parseInt(v[6]) || 0)));
      const mCount = Math.max(0, parseInt(v[5]) || 0);
      const fCount = Math.max(0, parseInt(v[6]) || 0);
      if (!vilMap.has(vName)) {
        vilMap.set(vName, { villageName: vName, sampleCount: sCount, maleCount: mCount, femaleCount: fCount, upkendra: v[7] || upkendra || 'भादा' });
      } else {
        const cur = vilMap.get(vName);
        cur.sampleCount += sCount;
        cur.maleCount += mCount;
        cur.femaleCount += fCount;
      }
    });

    const currentVils = Array.from(vilMap.values());
    const currentSum = currentVils.reduce((s, x) => s + x.sampleCount, 0);
    const empMaster = findEmp(empName, bsCode, upkendra);
    const isOpd = isOpdR(empName, designation, upkendra, '', bsCode);
    let candidateVillages = [];
    if (isOpd) {
      candidateVillages = [...opdDefaults];
    } else if (empMaster && Array.isArray(empMaster.villageList) && empMaster.villageList.length > 0) {
      candidateVillages = empMaster.villageList.map(normVil);
    } else {
      masterList.filter(m => m.upkendra === upkendra && Array.isArray(m.villageList)).forEach(m => {
        m.villageList.forEach(v => {
          const nv = normVil(v);
          if (nv && !candidateVillages.includes(nv)) candidateVillages.push(nv);
        });
      });
      if (candidateVillages.length === 0) candidateVillages = [normVil(upkendra || 'भादा')];
    }

    if (currentVils.length === 0) {
      if (bsYear >= 2026) {
        const targets = isOpd ? [candidateVillages[rIdx % candidateVillages.length]] : candidateVillages;
        const share = Math.floor(targetTotal / targets.length);
        let rem = targetTotal % targets.length;
        targets.forEach(vName => {
          const c = share + (rem > 0 ? 1 : 0);
          if (rem > 0) rem--;
          if (c > 0) {
            const m = Math.floor(c * 0.52);
            reconciled.push([bsId, empName, bsDate, vName, c, m, c - m, upkendra]);
          }
        });
      }
    } else if (currentSum === targetTotal) {
      currentVils.forEach(item => {
        let m = item.maleCount, f = item.femaleCount;
        if (m + f !== item.sampleCount) { m = Math.floor(item.sampleCount * 0.52); f = item.sampleCount - m; }
        reconciled.push([bsId, empName, bsDate, item.villageName, item.sampleCount, m, f, item.upkendra]);
      });
    } else if (currentSum < targetTotal) {
      const missing = targetTotal - currentSum;
      const existingNames = new Set(currentVils.map(x => x.villageName));
      const remainingVillages = candidateVillages.filter(v => !existingNames.has(v));
      if (remainingVillages.length === 0) {
        const share = Math.floor(missing / currentVils.length);
        let rem = missing % currentVils.length;
        currentVils.forEach(item => {
          const add = share + (rem > 0 ? 1 : 0);
          if (rem > 0) rem--;
          const newTot = item.sampleCount + add;
          const addM = Math.floor(add * 0.52);
          let m = item.maleCount + addM, f = item.femaleCount + (add - addM);
          if (m + f !== newTot) { m = Math.floor(newTot * 0.52); f = newTot - m; }
          reconciled.push([bsId, empName, bsDate, item.villageName, newTot, m, f, item.upkendra]);
        });
      } else {
        currentVils.forEach(item => {
          let m = item.maleCount, f = item.femaleCount;
          if (m + f !== item.sampleCount) { m = Math.floor(item.sampleCount * 0.52); f = item.sampleCount - m; }
          reconciled.push([bsId, empName, bsDate, item.villageName, item.sampleCount, m, f, item.upkendra]);
        });
        const share = Math.floor(missing / remainingVillages.length);
        let rem = missing % remainingVillages.length;
        remainingVillages.forEach(vName => {
          const c = share + (rem > 0 ? 1 : 0);
          if (rem > 0) rem--;
          if (c > 0) {
            const m = Math.floor(c * 0.52);
            reconciled.push([bsId, empName, bsDate, vName, c, m, c - m, upkendra]);
          }
        });
      }
    } else {
      let allocated = 0;
      currentVils.forEach((item, i) => {
        const c = (i === currentVils.length - 1) ? Math.max(0, targetTotal - allocated) : Math.round((item.sampleCount / currentSum) * targetTotal);
        allocated += c;
        if (c > 0) {
          const m = (item.maleCount + item.femaleCount > 0) ? Math.round((item.maleCount / (item.maleCount + item.femaleCount)) * c) : Math.floor(c * 0.52);
          reconciled.push([bsId, empName, bsDate, item.villageName, c, m, c - m, item.upkendra]);
        }
      });
    }
  });

  rawVilRows.forEach((v, idx) => {
    if (!claimed.has(idx)) {
      const ymd = toYMD(v[2]);
      if (ymd && parseInt(ymd.slice(0, 4)) < 2026) reconciled.push(v);
    }
  });

  villageDetails.length = 0;
  reconciled.forEach(r => villageDetails.push(r));
}

export function recalculateAllMonthProgressives() {
  reconcileVillageDetailsWithBsData();
  const MARATHI_MONTHS = [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
  ];
  const ENG_KEYS = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
    may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
    sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
  };
  const toAscii = s => String(s || '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)));
  const parseMeta = (name, fallbackIdx) => {
    const raw = toAscii(String(name || '').trim());
    const ym = raw.match(/\b(20\d{2})\b/);
    const year = ym ? parseInt(ym[1], 10) : 2026;
    let monthIndex = MARATHI_MONTHS.findIndex(mn => raw.includes(mn));
    if (monthIndex === -1) {
      const low = raw.toLowerCase();
      for (const [k, idx] of Object.entries(ENG_KEYS)) {
        if (low.includes(k)) { monthIndex = idx; break; }
      }
    }
    return { year, monthIndex: monthIndex >= 0 ? monthIndex : fallbackIdx };
  };

  const byYear = new Map();
  monthMaster.forEach((m, idx) => {
    if (!m) return;
    const meta = parseMeta(m.name, idx);
    if (!byYear.has(meta.year)) byYear.set(meta.year, []);
    byYear.get(meta.year).push({ m, monthIndex: meta.monthIndex });
  });

  byYear.forEach(entries => {
    entries.sort((a, b) => a.monthIndex - b.monthIndex);
    let runOpd = 0;
    let runSmears = 0;
    let runCq = 0;
    let runMpwFn1 = 0;
    let runMpwFn2 = 0;
    let runMpw = 0;
    let runAnmFn1 = 0;
    let runAnmFn2 = 0;
    let runAnm = 0;
    let runAsha = 0;

    for (let i = 0; i < entries.length; i++) {
      const m = entries[i].m;

      // Auto-populate Blood Smears from OPD section (बाह्यरुग्ण विभाग रक्त नमुने) for this month from bsDataEntry
      const opdSummary = getOpdBsVillagewiseSummary(m.name);
      if (opdSummary && opdSummary.monthlyTotal > 0) {
        m.bloodSmears = opdSummary.monthlyTotal;
      }

      // "tasech 🩸 घेतलेले रक्त नमुणे (Blood Smears)=🌡️ तापाचे रुग्ण (Fever Cases)=💊 उपचारीत रुग्ण (Treated Cases)"
      const mSmears = parseInt(m.bloodSmears) || 0;
      m.bloodSmears = mSmears;
      m.feverCases = mSmears;
      m.treatedCases = mSmears;

      const mOpd = Math.max(0, parseInt(m.newOpd != null ? m.newOpd : (m.opd || 0)) || 0);
      m.newOpd = mOpd;
      m.opd = mOpd;
      const mCq = Math.max(0, parseInt(m.chloroquineSpent) || 0);

      const mMpwFn1 = parseInt(m.mpwFn1) || 0;
      const mMpwFn2 = parseInt(m.mpwFn2) || 0;
      const mMpw = (m.mpwHomeVisits != null && m.mpwHomeVisits > 0 && mMpwFn1 + mMpwFn2 === 0)
        ? parseInt(m.mpwHomeVisits)
        : (mMpwFn1 + mMpwFn2);
      m.mpwFn1 = mMpwFn1;
      m.mpwFn2 = mMpwFn2;
      m.mpwHomeVisits = mMpw;

      const mAnmFn1 = parseInt(m.anmFn1) || 0;
      const mAnmFn2 = parseInt(m.anmFn2) || 0;
      const mAnm = (m.anmHomeVisits != null && m.anmHomeVisits > 0 && mAnmFn1 + mAnmFn2 === 0)
        ? parseInt(m.anmHomeVisits)
        : (mAnmFn1 + mAnmFn2);
      m.anmFn1 = mAnmFn1;
      m.anmFn2 = mAnmFn2;
      m.anmHomeVisits = mAnm;

      const mAsha = parseInt(m.ashaHomeVisits) || 0;

      m.priorOpdSum = runOpd;
      m.priorFeverSum = runSmears;
      m.priorSmearsSum = runSmears;
      m.priorTreatedSum = runSmears;
      m.priorCqSum = runCq;
      m.priorMpwFn1Sum = runMpwFn1;
      m.priorMpwFn2Sum = runMpwFn2;
      m.priorMpwSum = runMpw;
      m.priorAnmFn1Sum = runAnmFn1;
      m.priorAnmFn2Sum = runAnmFn2;
      m.priorAnmSum = runAnm;
      m.priorAshaSum = runAsha;

      runOpd += mOpd;
      runSmears += mSmears;
      runCq += mCq;
      runMpwFn1 += mMpwFn1;
      runMpwFn2 += mMpwFn2;
      runMpw += mMpw;
      runAnmFn1 += mAnmFn1;
      runAnmFn2 += mAnmFn2;
      runAnm += mAnm;
      runAsha += mAsha;

      m.progNewOpd = runOpd;
      m.progOpd = runOpd;
      m.progFeverCases = runSmears;
      m.progBloodSmears = runSmears;
      m.progTreatedCases = runSmears;
      m.progChloroquineSpent = runCq;
      m.progMpwFn1 = runMpwFn1;
      m.progMpwFn2 = runMpwFn2;
      m.progMpwHomeVisits = runMpw;
      m.progAnmFn1 = runAnmFn1;
      m.progAnmFn2 = runAnmFn2;
      m.progAnmHomeVisits = runAnm;
      m.progAshaHomeVisits = runAsha;
    }
  });
}

// Runtime state is hydrated exclusively from Supabase PostgreSQL on server requests/startup.




