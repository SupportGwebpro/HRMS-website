// What the guide says on its tour, line by line. Written to be heard: short sentences, the way a person would say them.
// Changed a line? Run scripts/record-guide-voice.mjs so it has a recording.
export const TOUR = {
  en: [
    "Hi! I'm your ActyvateHR guide. We keep every employee on one AI-powered record. Let me show you around.",
    'It starts with hiring. Our AI calls your candidates, interviews them, and shortlists the best fits.',
    "Then come the skill tests. They're built for the role, and everyone's scored the same way.",
    'Once people join, attendance and leave follow the rules for their region.',
    "And at review time, the AI drafts 360-degree reviews from the quarter's notes.",
    'Nothing goes out, though, until someone on your team says yes.',
    'Want to see your own team in there? Book a 30-minute demo.'
  ],
  hi: [
    'नमस्ते! मैं ActyvateHR गाइड हूँ। यहाँ हर कर्मचारी की जानकारी एक ही AI रिकॉर्ड में रहती है। आइए, दिखाते हैं।',
    'शुरुआत हायरिंग से। हमारा AI उम्मीदवारों को कॉल करता है, इंटरव्यू लेता है, और सबसे सही लोग चुनकर देता है।',
    'फिर आते हैं स्किल टेस्ट। हर टेस्ट उसी रोल के लिए बनता है, और सबको एक ही तरीके से स्कोर मिलता है।',
    'जब लोग जुड़ जाते हैं, तो अटेंडेंस और छुट्टियाँ उनके क्षेत्र के नियमों से चलती हैं।',
    'और रिव्यू के समय, AI पूरी तिमाही के नोट्स से 360-डिग्री रिव्यू का ड्राफ़्ट बना देता है।',
    'लेकिन जब तक आपकी टीम हाँ न कहे, कुछ भी नहीं भेजा जाता।',
    'अपनी टीम को यहाँ देखना चाहेंगे? 30 मिनट का डेमो बुक करें।'
  ]
};

// Short texts the guide adds itself. "none", "hello" and "done" are spoken too. On a call, "hello" replaces the first tour line and "done" follows the last.
export const TEXT = {
  en: {
    none: "I don't have an answer to that yet. Our team can help.",
    offline: "I couldn't load my answers. Check your connection and ask again.",
    contact: 'Contact us',
    related: 'Related questions',
    try: 'You could ask',
    hello: "Hi, thanks for picking up! I'm your ActyvateHR guide. We keep every employee on one AI-powered record. Let me show you around. If you have a question, just type it below.",
    done: "That's the tour! What would you like to know?",
    demo: 'Book a demo',
    speaking: 'Speaking',
    thinking: 'One moment',
    idle: 'Type your question below'
  },
  hi: {
    none: 'इसका जवाब अभी मेरे पास नहीं है। हमारी टीम मदद कर सकती है।',
    offline: 'जवाब लोड नहीं हो पाए। अपना इंटरनेट देखिए और फिर से पूछिए।',
    contact: 'संपर्क करें',
    related: 'मिलते-जुलते सवाल',
    try: 'आप यह पूछ सकते हैं',
    hello: 'नमस्ते, कॉल उठाने के लिए धन्यवाद! मैं ActyvateHR गाइड हूँ। यहाँ हर कर्मचारी की जानकारी एक ही AI रिकॉर्ड में रहती है। आइए, दिखाते हैं। कोई सवाल हो, तो नीचे लिखकर पूछ लीजिए।',
    done: 'टूर पूरा हुआ! अब आप क्या जानना चाहेंगे?',
    demo: 'डेमो बुक करें',
    speaking: 'गाइड बोल रही है',
    thinking: 'एक पल रुकिए',
    idle: 'अपना सवाल नीचे लिखिए'
  }
};
