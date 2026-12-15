// Finds the best answer for a typed question. Runs in the visitor's browser; nothing typed is sent anywhere.
// Devanagari spelling varies; compare without nukta, and with one nasal mark
const plain = s => s.normalize('NFC').replace(/\u093C/g, '').replace(/\u0901/g, '\u0902');
const STOP = new Set('a an the is are was be been do does did can could will would should i we you they it its our your my me us of to in on at for with and or from by as that this these those there what whats which who how when where why tell about explain show give need want please hi hello have has had get use using work works working any some also than then if into support thing things people person employee employees team company actyvatehr actyvate hr hrms software platform tool system'.split(' '));
// what people add when they write as they talk
'dont doesnt didnt isnt arent wasnt cant couldnt wont wouldnt shouldnt havent hasnt im ive id youre youve theres thats website site page um uh hmm er okay ok so well just actually basically like know guys right yes yeah sure maybe really'.split(' ').forEach(w => STOP.add(w));
// the same for Hindi, in both scripts ("price kitna hai")
'है हैं हो का के की को से में पर और या क्या कैसे कितना कितनी कितने कौन किस किसे किन कब कहाँ क्यों यह ये वह वे इस इसका इसकी इसके इसे उस हम हमें हमारा हमारी हमारे आप आपका आपकी आपके आपको मैं मुझे मेरा मेरी मेरे अपना अपनी अपने कर करना करते करता करती करें कीजिए किया होता होती होते सकता सकती सकते बताओ बताइए बताएँ चाहिए साथ लिए भी तो ही एक कुछ काम कंपनी कर्मचारी कर्मचारियों टीम लोग लोगों गया दो दें था थी लगता लगती लगते लगेगा लगेंगे मिलता मिलती मिलते नमस्ते'.split(' ').forEach(w => STOP.add(plain(w)));
'kya hai hain ka ki ke ko se mein main aur ya kaise kitna kitni kitne kaun kis kab kahan kyu kyun yeh ye woh hum humein humare hamara hamari aap aapka aapki aapke mujhe mera meri apna apni apne kar karna karte karta karti karen kare kaam hota hoti hote sakta sakti sakte batao bataiye chahiye liye bhi toh lagta lagti lagega milta milti milte namaste'.split(' ').forEach(w => STOP.add(w));
// different words people use for the same thing -> the word used on the site
const SAME = {
  price: 'cost costs costing pricing priced fee fees charge charges rate rates expensive cheap plan plans subscription quote billing budget discount discounts rupees dollars',
  hiring: 'hire hires recruit recruiting recruitment recruiter ats applicant applicants screening screen vacancy',
  assessment: 'assessments test tests testing exam exams quiz assess skill skills',
  leave: 'vacation vacations pto absence absences leaves timeoff sick',
  attendance: 'punch punches clock timesheet checkin shift shifts late',
  review: 'reviews appraisal appraisals performance kra kras okr okrs pms rating ratings',
  security: 'secure safe safety privacy private protect protected protection encrypted encryption confidential breach',
  certification: 'certified certifications soc2 soc iso gdpr dpdp pipeda ccpa',
  integration: 'integrations integrate integrates connect connects connected sync',
  launch: 'setup implement implementation implemented onboard onboarding rollout live deploy',
  migration: 'migrate import importing move switch transfer',
  demo: 'trial walkthrough meeting presentation',
  contact: 'call email phone talk speak human support reach sales',
  country: 'countries india canada usa america us region regions location locations state states',
  mobile: 'app phone android ios iphone smartphone',
  biometric: 'fingerprint',
  growth: 'career careers promotion succession learning',
  payroll: 'payslip payslips payslips wages slip',
  spreadsheet: 'excel csv spreadsheets sheet sheets'
};
// Hindi words, in both scripts, for the same things
const HINDI = {
  price: 'कीमत कीमतें दाम खर्च खर्चा पैसा पैसे रेट प्राइस शुल्क प्लान kimat keemat daam paisa paise kharcha',
  hiring: 'भर्ती हायरिंग हायर नौकरी उम्मीदवार आवेदक आवेदन स्क्रीनिंग bharti naukri umeedwar ummeedwar',
  assessment: 'टेस्ट परीक्षा असेसमेंट स्किल जाँच pariksha',
  leave: 'छुट्टी छुट्टियाँ छुट्टियों अवकाश लीव chutti chhutti chuttiyan chhuttiyan',
  attendance: 'हाजिरी हाज़िरी उपस्थिति अटेंडेंस चेक पंच शिफ्ट hajiri haziri haajri',
  review: 'रिव्यू समीक्षा मूल्यांकन परफॉर्मेंस रेटिंग अप्रेजल',
  security: 'सुरक्षा सुरक्षित सेफ गोपनीयता प्राइवेसी suraksha surakshit',
  certification: 'सर्टिफिकेट सर्टिफिकेशन प्रमाणपत्र',
  integration: 'इंटीग्रेशन जुड़ता जुड़ना जोड़ना जोड़ें कनेक्ट',
  launch: 'शुरू शुरुआत समय वक्त लाइव shuru',
  migration: 'ट्रांसफर माइग्रेशन इम्पोर्ट',
  demo: 'डेमो',
  contact: 'संपर्क सम्पर्क फोन कॉल मदद नंबर sampark madad',
  country: 'देश भारत इंडिया अमेरिका कनाडा राज्य bharat desh rajya',
  mobile: 'मोबाइल ऐप',
  biometric: 'बायोमेट्रिक मशीन मशीनें machine',
  growth: 'ग्रोथ करियर प्रमोशन तरक्की tarakki',
  payroll: 'पेरोल वेतन तनख्वाह सैलरी vetan tankhwah',
  spreadsheet: 'स्प्रेडशीट एक्सेल शीट',
  minimum: 'न्यूनतम कम kam',
  free: 'मुफ्त फ्री muft',
  compliance: 'कानून कानूनी कंप्लायंस kanoon',
  holiday: 'हॉलिडे त्योहार',
  see: 'देख dekh dekhna'
};
const DEVA = /[\u0900-\u097F]/;
// English endings, or the common Hindi plural and gender endings
const stem = w => DEVA.test(w) ? (w.length > 3 ? w.replace(/(ियां|ियों|ाएं|ाओं|ों|ें|ीं|ी|ि|े|ा|ो)$/, '') : w) : w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|e|s)$/, '') : w;
const MAP = {};
for (const k in SAME) SAME[k].split(' ').forEach(w => (MAP[w] = k));
for (const k in HINDI) HINDI[k].split(' ').forEach(w => (MAP[DEVA.test(w) ? stem(plain(w)) : w] = k));
const common = w => MAP[w] || (DEVA.test(w) && MAP[stem(w)]);

export const words = s => plain(String(s)).toLowerCase().replace(/[’'](t|s|re|ve|ll|d|m)\b/g, (_, e) => (/^(s|ll|d)$/.test(e) ? '' : e)).replace(/360[- ]?(degrees?|°)/g, '360').replace(/(single )?sign[- ]?on/g, 'sso').replace(/geo[- ]?fenc\w*/g, 'geofence').replace(/time[- ]off/g, 'leave').replace(/[^a-z0-9\u0900-\u0963\u0966-\u097F ]+/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
// each word counts as itself and, where we know one, as its common name
const terms = w => [...new Set([stem(w), ...(common(w) ? [stem(common(w))] : [])])];

// one typo is fine in longer words
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0, j = 0, miss = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++miss > 1) return false;
    if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; continue; }
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return miss + (a.length - i) + (b.length - j) <= 1;
}

// entries: [{ q, a, url, label, k?, p?, hi? }], p: how strongly to prefer an entry (1 = normal). Returns a function: question -> entries, best first (empty when nothing fits).
// With hi, the Hindi text is searched as well as the English.
export function createSearch(entries, hi = false) {
  const docs = entries.map(e => ({
    e,
    head: new Set(words(e.q + (hi && e.hi ? ' ' + e.hi.q : '')).flatMap(terms)),
    key: new Set(words(e.k || '').flatMap(terms)),
    body: new Set(words(e.a + (hi && e.hi ? ' ' + e.hi.a : '')).flatMap(terms))
  }));
  const df = {};
  docs.forEach(d => new Set([...d.head, ...d.key, ...d.body]).forEach(t => (df[t] = (df[t] || 0) + 1)));
  const vocab = [...new Set([...entries.flatMap(e => words(`${e.q} ${e.k || ''} ${e.a}${hi && e.hi ? ` ${e.hi.q} ${e.hi.a}` : ''}`)), ...Object.keys(MAP)])].filter(v => v.length > 4), idf = t => Math.log(1 + docs.length / df[t]), UNKNOWN = 3; // a word the site never uses

  return question => {
    if (!words(question).length) return /[a-z\u0904-\u0939]{2}|[\u0904-\u0939]/i.test(question) ? entries.slice(0, 1) : []; // "what can you do?"
    const q = [...new Set(words(question))].filter(w => df[w] || !/^\d+$/.test(w)).map(w => {
      let ts = terms(w).filter(t => df[t]);
      if (!ts.length && w.length > 5) { const fix = vocab.find(v => near(stem(w), stem(v))); if (fix) ts = terms(fix).filter(t => df[t]); }
      return { ts, weight: ts.length ? Math.max(...ts.map(idf)) : UNKNOWN };
    });
    const total = q.reduce((n, x) => n + x.weight, 0);
    if (!total) return [];
    return docs.map(d => {
      let score = 0, hit = 0, top = false;
      q.forEach(({ ts, weight }) => {
        // the visitor's exact word beats its synonym
        const best = Math.max(0, ...ts.map((t, i) => (d.head.has(t) ? 3 : d.key.has(t) ? 3 : d.body.has(t) ? 1 : 0) * (i && ts.length > 1 ? .8 : 1)));
        if (best > 2) top = true;
        if (best) { score += best * weight; hit += weight; }
      });
      return { e: d.e, cover: top ? hit / total : hit / total - .3, // words found only in the answer text are weaker proof
         score: score * (hit / total) / (1 + .04 * d.head.size) * (top ? d.e.p || 1 : 1) };
    }).filter(r => r.cover >= .45 && r.score > 0).sort((a, b) => b.score - a.score).map(r => r.e);
  };
}
