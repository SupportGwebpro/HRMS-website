# Works out how the guide's Hindi lines sound and writes scripts/guide-voice-hi.json, which record-guide-voice.mjs reads.
# Run it after changing Hindi text in guide-hi.json or guide-tour.js:
#   1. Outside the project: pip download espeakng-loader --no-deps --only-binary :all:  then unzip the .whl
#   2. npm run build
#   3. node scripts/record-guide-voice.mjs <voice folder> --hindi-lines lines.json
#   4. python -X utf8 scripts/guide-voice-hi.py <unzipped folder> lines.json <voice folder>/models/onnx-community/Kokoro-82M-v1.0-ONNX/tokenizer.json scripts/guide-voice-hi.json
# SAY holds names and short forms spelled the way they are said in Hindi. Add new product names there.
import sys,json,re,ctypes,glob
d=sys.argv[1]+'/espeakng_loader'
L=ctypes.CDLL(glob.glob(d+'/*.dll')[0])
L.espeak_Initialize(2,0,(d+'/espeak-ng-data').encode(),0); L.espeak_SetVoiceByName(b'hi')
L.espeak_TextToPhonemes.restype=ctypes.c_char_p
L.espeak_TextToPhonemes.argtypes=[ctypes.POINTER(ctypes.c_char_p),ctypes.c_int,ctypes.c_int]
def ph(t):
    p=ctypes.c_char_p(t.encode()); o=[]
    while p.value is not None:
        r=L.espeak_TextToPhonemes(ctypes.byref(p),1,0x02)
        if r: o.append(r.decode())
    return re.sub(r'\([a-z-]+\)','',' '.join(o)).replace('r.','ɽ').strip()
SAY={'ActyvateHR':'एक्टिवेट एच आर','SOC 2 Type II':'सॉक टू टाइप टू','ISO 27001':'आई एस ओ सत्ताईस हज़ार एक','Microsoft 365':'माइक्रोसॉफ्ट थ्री सिक्सटी फाइव','CA$4':'चार कैनेडियन डॉलर','$3':'तीन अमेरिकी डॉलर','₹99':'निन्यानवे रुपये','360°':'तीन सौ साठ डिग्री','360-डिग्री':'तीन सौ साठ डिग्री',
'REST API':'रेस्ट ए पी आई','Microsoft':'माइक्रोसॉफ्ट','Google':'गूगल','Workspace':'वर्कस्पेस','Teams':'टीम्स','Slack':'स्लैक','Zoom':'ज़ूम','Okta':'ऑक्टा','Naukri':'नौकरी','LinkedIn Jobs':'लिंक्डइन जॉब्स','Indeed':'इनडीड','Tally':'टैली','QuickBooks':'क्विकबुक्स','ADP':'ए डी पी','DPDP':'डी पी डी पी','GDPR':'जी डी पी आर','PIPEDA':'पिपीडा','CCPA':'सी सी पी ए','CTC':'सी टी सी','eSSL':'ई एस एस एल','ZKTeco':'ज़ेड के टेको','Copilot':'कोपायलट','KRA':'के आर ए','Calendar':'कैलेंडर','Outlook':'आउटलुक','SAML':'सैमल','SCIM':'स्किम','OneDrive':'वन ड्राइव','Drive':'ड्राइव','Asana':'आसना','Settings':'सेटिंग्स','Locations':'लोकेशन्स','Attendance':'अटेंडेंस','People':'पीपल','Import':'इम्पोर्ट','Invite':'इनवाइट','SSO':'एस एस ओ','Publish':'पब्लिश','Reviews':'रिव्यूज़','New cycle':'न्यू साइकिल','Security':'सिक्योरिटी','Entra ID':'एंट्रा आई डी','Compensation':'कॉम्पेन्सेशन','AI':'ए आई','HR':'एच आर'}
keys=sorted(SAY,key=len,reverse=True)
vocab=set(json.load(open(sys.argv[3],encoding='utf-8'))['model']['vocab'])
out={}
for t in json.load(open(sys.argv[2],encoding='utf-8')):
    s=t
    for k in keys: s=re.sub(r'(?<![A-Za-z])'+re.escape(k)+r'(?![A-Za-z])',' '+SAY[k]+' ',s)
    if re.search('[A-Za-z$₹°]',s): print('LATIN LEFT',s)
    s=re.sub(r'\s+([।,?!:])',r'\1',re.sub(r'\s+',' ',s.replace('(',', ').replace(')',','))).replace(',,',',')
    o=''
    for part in re.findall(r'[^!?।,:]+[!?।,:]?',s):
        end=part[-1] if part[-1] in '!?।,:' else ''
        o+=ph(part.rstrip('!?।,:').strip())+{'।':'.',':':','}.get(end,end)+' '
    o=o.strip(); bad=set(o)-vocab
    if bad: print('UNKNOWN',ascii(bad),t[:40])
    out[t]=o
json.dump(out,open(sys.argv[4],'w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=2)
print(len(out),'lines, longest',max(map(len,out.values())))
