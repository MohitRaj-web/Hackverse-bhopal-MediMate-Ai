import type { AppLanguage, AppTheme, ActiveTab } from '../types';

export const LANGUAGE_STORAGE_KEY = 'medimate_lang_v1';
export const THEME_STORAGE_KEY = 'medimate_theme_v1';

export function loadInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function loadInitialTheme(): AppTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export interface UiCopy {
  languageLabel: string;
  english: string;
  hindi: string;
  themeLabel: string;
  lightMode: string;
  darkMode: string;
  nav: Record<ActiveTab, string>;
  sidebar: {
    openDoctorPanel: string;
    openPatientView: string;
    switching: string;
    doctorMenuLabel: string;
    patientProfile: string;
    clinicianProfile: string;
    resetDemoData: string;
    signOutLogin: string;
    newSymptomCheck: string;
    switchAccount: string;
  };
  login: {
    tagline: string;
    heroTitle: string;
    heroSubtitle: string;
    instantDoctorBtn: string;
    navPatient: string;
    navDoctor: string;
    navGuide: string;
    patientBadge: string;
    patientTitle: string;
    patientDesc: string;
    patientFeat1: string;
    patientFeat2: string;
    patientFeat3: string;
    patientDemoBtn: string;
    patientGoogleBtn: string;
    patientGoogleBusy: string;
    patientFooter: string;
    doctorBadge: string;
    doctorTitle: string;
    doctorDesc: string;
    doctorFeat1: string;
    doctorFeat2: string;
    doctorFeat3: string;
    doctorDemoBtn: string;
    doctorGoogleBtn: string;
    doctorGoogleBusy: string;
    doctorFooter: string;
    guideTitle: string;
    guideSubtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  video: {
    title: string;
    subtitle: string;
    personalDoctorLabel: string;
    roomCodeLabel: string;
    copyRoomCode: string;
    copied: string;
    joinRoomBtn: string;
    leaveCallBtn: string;
    bookVideoVisitBtn: string;
    bookingSuccess: string;
    muteAudio: string;
    unmuteAudio: string;
    micOnLabel: string;
    mutedLabel: string;
    cameraOff: string;
    cameraOn: string;
    waitingPeer: string;
    connectedStatus: string;
    connectingStatus: string;
    localVideoLabel: string;
    remoteVideoLabel: string;
    noCameraFallback: string;
    inCallChatTitle: string;
    inCallChatPlaceholder: string;
    sendMsg: string;
    noMessagesYet: string;
    doctorJoinHint: string;
    openExternalBackup: string;
    wsUnavailableNote: string;
    wsDisconnectedNotice: string;
  };
  awareness: {
    title: string;
    subtitle: string;
    safetyNotice: string;
    topicLabel: string;
    topicPlaceholder: string;
    audienceLabel: string;
    audiences: {
      patient: string;
      family: string;
      community: string;
    };
    quickTopicsLabel: string;
    generateBtn: string;
    generatingBtn: string;
    printGuideBtn: string;
    copyGuideBtn: string;
    copiedGuide: string;
    listenBtn: string;
    stopListenBtn: string;
    overviewHeading: string;
    causesHeading: string;
    commonSignsHeading: string;
    preventionHeading: string;
    mythsHeading: string;
    mythLabel: string;
    factLabel: string;
    whenDoctorHeading: string;
    selfCareHeading: string;
    emptyStateTitle: string;
    emptyStateDesc: string;
  };
  chat: {
    title: string;
    subtitle: string;
    nonDiagnosticTag: string;
    resetChat: string;
    thinking: string;
    placeholder: string;
    send: string;
    welcomePrefix: string;
    welcomeBody: string;
    starterPrompts: string[];
  };
}

export const UI_COPY: Record<AppLanguage, UiCopy> = {
  en: {
    languageLabel: 'Language',
    english: 'English',
    hindi: 'हिन्दी',
    themeLabel: 'Theme',
    lightMode: 'Light',
    darkMode: 'Dark',
    nav: {
      dashboard: 'Dashboard',
      'symptom-checker': 'Symptom Checker',
      'doctor-prep': 'AI Doctor Prep',
      'hospitals-appointments': 'Hospitals & Visits',
      'video-doctor': 'Video Doctor',
      'disease-awareness': 'Disease Awareness',
      'ai-chat': 'AI Health Chat',
      'medicine-tracker': 'Medicine Tracker',
      'health-history': 'Health History',
      'doctor-panel': 'Doctor & Admin Panel',
    },
    sidebar: {
      openDoctorPanel: 'Open Doctor Panel',
      openPatientView: 'Open Patient View',
      switching: 'Switching...',
      doctorMenuLabel: 'Visits, Video & Notes',
      patientProfile: 'Patient Profile',
      clinicianProfile: 'Signed in as Clinician',
      resetDemoData: 'Reset Demo Data',
      signOutLogin: 'Login Portal / Sign Out',
      newSymptomCheck: 'New Symptom Check',
      switchAccount: 'Switch Account',
    },
    login: {
      tagline: 'Clinical Adherence Tracking · Live Video Consults · Disease Awareness',
      heroTitle: 'Warm, intelligent care tracking in English & Hindi',
      heroSubtitle:
        'Enter the Patient Dashboard or Doctor Panel in one tap. Connect live over video with your personal doctor, generate disease awareness sheets, track medicines on interactive graphs, and coordinate appointments.',
      instantDoctorBtn: 'Instant Doctor Panel',
      navPatient: 'Patient Portal',
      navDoctor: 'Doctor Panel',
      navGuide: 'Quick Guide',
      patientBadge: 'For Patients & Families',
      patientTitle: 'Patient Login',
      patientDesc:
        'Track daily medicines, connect on live video with your personal doctor, read disease awareness briefs in English or Hindi, and prepare doctor visit notes.',
      patientFeat1: 'Live video consultation room with your personal doctor & real-time chat',
      patientFeat2: 'Disease awareness & prevention guides in plain Hindi or English',
      patientFeat3: 'Interactive adherence graph, symptom risk checker & nearby hospitals',
      patientDemoBtn: 'Start Instantly as Demo Patient',
      patientGoogleBtn: 'Sign in with Google (Cloud Sync)',
      patientGoogleBusy: 'Signing in with Google...',
      patientFooter:
        'Try every feature immediately in Demo Mode, or sign in with Google for cloud sync.',
      doctorBadge: 'Clinician & Admin Panel',
      doctorTitle: 'Doctor & Admin Login',
      doctorDesc:
        'Instant clinician access—join patient video consultations live, approve or shift appointments, inspect adherence graphs, and post care guidance.',
      doctorFeat1: 'Join live WebRTC video calls directly with your connected patients',
      doctorFeat2: 'Approve pending visits or shift appointment dates and timings',
      doctorFeat3: 'Inspect 7-day patient track graphs and publish clinical guidance',
      doctorDemoBtn: 'Open Doctor Panel Now',
      doctorGoogleBtn: 'Doctor Sign in with Google (Live Admin)',
      doctorGoogleBusy: 'Verifying Clinician Access...',
      doctorFooter:
        'One-click instant access in Demo Mode, or sign in with your verified clinician Google account.',
      guideTitle: 'Designed for everyone — 3 simple steps in English or Hindi',
      guideSubtitle:
        'Accessible everyday health navigation with bilingual support, live doctor video calls, and disease education.',
      step1Title: '01. Choose Your Language & Track Care',
      step1Desc:
        'Switch smoothly between English and हिन्दी anytime, and mark daily medicine doses to update your progress graph.',
      step2Title: '02. Disease Awareness & Symptom Prep',
      step2Desc:
        'Create clear disease awareness guides for families or check symptoms for risk levels, referrals, and doctor questions.',
      step3Title: '03. Video Connect with Personal Doctor',
      step3Desc:
        'Start a live video consult room with your doctor, share real-time messages, and coordinate approved appointment timings.',
    },
    video: {
      title: 'Online Video Connect with Personal Doctor',
      subtitle:
        'Join a live encrypted peer-to-peer video and audio consultation room with your personal physician. Open the same room from the Doctor Panel (or another tab) to connect live.',
      personalDoctorLabel: 'Your Personal Doctor',
      roomCodeLabel: 'Consultation Room ID',
      copyRoomCode: 'Copy Room ID',
      copied: 'Copied!',
      joinRoomBtn: 'Start / Join Video Consult',
      leaveCallBtn: 'End Video Call',
      bookVideoVisitBtn: 'Schedule Video Consult',
      bookingSuccess: 'Video consultation added to your tracked appointments.',
      muteAudio: 'Mute Mic',
      unmuteAudio: 'Unmute Mic',
      micOnLabel: 'Mic On',
      mutedLabel: 'Muted',
      cameraOff: 'Turn Camera Off',
      cameraOn: 'Turn Camera On',
      waitingPeer: 'In room — waiting for the other participant to join...',
      connectedStatus: 'Connected live',
      connectingStatus: 'Connecting media...',
      localVideoLabel: 'You (Local Camera)',
      remoteVideoLabel: 'Personal Doctor / Remote Peer',
      noCameraFallback:
        'Camera or microphone access was unavailable or denied. You can still use live in-call text chat or retry media permissions.',
      inCallChatTitle: 'Live Consult Notes & Chat',
      inCallChatPlaceholder: 'Type a quick note or question during the consult...',
      sendMsg: 'Send',
      noMessagesYet: 'Messages sent here sync instantly with your doctor in this room.',
      doctorJoinHint:
        'Demo tip: Click "Open Doctor Panel" in the sidebar (or open a second browser tab) and click "Join Video Call" for this patient to test real two-way WebRTC video + chat.',
      openExternalBackup: 'Open Jitsi Backup Room',
      wsUnavailableNote:
        'Built-in live signaling server is offline on static serverless hosting; use the Backup Video Room link to meet immediately.',
      wsDisconnectedNotice:
        'Live video room connection dropped. Click Start / Join Video Consult to reconnect or use the Jitsi Backup Room.',
    },
    awareness: {
      title: 'Disease Awareness & Prevention Guide',
      subtitle:
        'Prepare clear, reliable, easy-to-share awareness briefs about common diseases and health conditions in Hindi or English for yourself, your family, or community outreach.',
      safetyNotice:
        'Educational Awareness Only: This guide helps families understand prevention, early warning signs, and when to see a doctor. It never diagnoses a condition or prescribes medicine.',
      topicLabel: 'Disease or Health Condition Name',
      topicPlaceholder: 'Example: Dengue Fever, Diabetes, High Blood Pressure, Tuberculosis...',
      audienceLabel: 'Prepare Guide For',
      audiences: {
        patient: 'Patient & Self-Care',
        family: 'Family & Caregivers',
        community: 'Community Awareness Sheet',
      },
      quickTopicsLabel: 'Popular Topics (1-tap fill)',
      generateBtn: 'Prepare Awareness Guide',
      generatingBtn: 'Preparing Awareness Brief...',
      printGuideBtn: 'Print / Save PDF',
      copyGuideBtn: 'Copy Summary',
      copiedGuide: 'Copied!',
      listenBtn: 'Listen Aloud',
      stopListenBtn: 'Stop Audio',
      overviewHeading: 'What It Is (Simple Overview)',
      causesHeading: 'Common Causes & How It Spreads',
      commonSignsHeading: 'Early Signs to Watch For',
      preventionHeading: 'Daily Prevention & Protection Steps',
      mythsHeading: 'Common Myths vs. Verified Facts',
      mythLabel: 'Myth',
      factLabel: 'Fact',
      whenDoctorHeading: 'When to See a Doctor or Seek Urgent Care',
      selfCareHeading: 'Helpful Questions & Supportive Habits',
      emptyStateTitle: 'Select a disease topic above to build an awareness brief',
      emptyStateDesc:
        'MediMate AI will organize symptoms, prevention steps, myths vs. facts, and doctor warning signs in your selected language.',
    },
    chat: {
      title: 'AI Health Companion',
      subtitle:
        'Ask questions in everyday language (English or हिन्दी) about your visit prep, risk level, or medicine tracking.',
      nonDiagnosticTag: 'Non-diagnostic · Never alters dosages',
      resetChat: 'Reset Chat',
      thinking: 'Thinking safely about your question...',
      placeholder: 'Ask about your symptoms, visit prep, or medicines...',
      send: 'Send',
      welcomePrefix: 'Hello',
      welcomeBody:
        'I am your MediMate AI Health Guide. Ask me anything about preparing for your clinic visit, understanding your symptom risk level, or organizing questions about your medicines.',
      starterPrompts: [
        'Explain my latest symptom risk level in simple words',
        'What should I bring to my upcoming doctor appointment?',
        'When should someone go to Urgent Care vs. the Emergency Room?',
        'Help me list 3 questions about my daily medicines',
      ],
    },
  },
  hi: {
    languageLabel: 'भाषा',
    english: 'English',
    hindi: 'हिन्दी',
    themeLabel: 'थीम',
    lightMode: 'लाइट',
    darkMode: 'डार्क',
    nav: {
      dashboard: 'डैशबोर्ड',
      'symptom-checker': 'लक्षण जांच',
      'doctor-prep': 'डॉक्टर विज़िट रिपोर्ट',
      'hospitals-appointments': 'अस्पताल और अपॉइंटमेंट',
      'video-doctor': 'वीडियो डॉक्टर कनेक्ट',
      'disease-awareness': 'रोग जागरूकता',
      'ai-chat': 'AI स्वास्थ्य चैट',
      'medicine-tracker': 'दवा ट्रैकर',
      'health-history': 'स्वास्थ्य इतिहास',
      'doctor-panel': 'डॉक्टर और एडमिन पैनल',
    },
    sidebar: {
      openDoctorPanel: 'डॉक्टर पैनल खोलें',
      openPatientView: 'मरीज़ व्यू खोलें',
      switching: 'बदल रहा है...',
      doctorMenuLabel: 'अपॉइंटमेंट, वीडियो और नोट्स',
      patientProfile: 'मरीज़ प्रोफ़ाइल',
      clinicianProfile: 'डॉक्टर लॉगिन',
      resetDemoData: 'डेमो डेटा रीसेट करें',
      signOutLogin: 'लॉगिन / साइन आउट',
      newSymptomCheck: 'नई लक्षण जांच',
      switchAccount: 'खाता बदलें',
    },
    login: {
      tagline: 'दवा ट्रैकिंग · लाइव वीडियो डॉक्टर · रोग जागरूकता',
      heroTitle: 'मरीज़ों और डॉक्टरों के लिए सरल स्वास्थ्य साथी (हिन्दी और English)',
      heroSubtitle:
        'एक क्लिक में मरीज़ डैशबोर्ड या डॉक्टर पैनल खोलें। अपने पर्सनल डॉक्टर से लाइव वीडियो कॉल करें, बीमारियों की जागरूकता रिपोर्ट बनाएं, दवा समय पर ट्रैक करें और अपॉइंटमेंट मैनेज करें।',
      instantDoctorBtn: 'तुरंत डॉक्टर पैनल खोलें',
      navPatient: 'मरीज़ पोर्टल',
      navDoctor: 'डॉक्टर पैनल',
      navGuide: 'सरल गाइड',
      patientBadge: 'मरीज़ और परिवार के लिए',
      patientTitle: 'मरीज़ लॉगिन (Patient)',
      patientDesc:
        'दवाइयों का ग्राफ़ ट्रैक करें, अपने डॉक्टर से लाइव वीडियो पर बात करें, और हिन्दी या अंग्रेज़ी में रोग जागरूकता गाइड तैयार करें।',
      patientFeat1: 'अपने पर्सनल डॉक्टर से लाइव वीडियो कॉल और चैट रूम',
      patientFeat2: 'हिन्दी और अंग्रेज़ी में बीमारियों से बचाव की आसान जानकारी',
      patientFeat3: '7-दिन दवा ग्राफ़, लक्षण जोखिम जांच और नज़दीकी अस्पताल खोजें',
      patientDemoBtn: 'डेमो मरीज़ के रूप में तुरंत शुरू करें',
      patientGoogleBtn: 'Google से साइन इन करें (Cloud Sync)',
      patientGoogleBusy: 'Google साइन इन हो रहा है...',
      patientFooter:
        'तुरंत डेमो मोड आज़माएं या क्लाउड सेव के लिए Google से लॉगिन करें।',
      doctorBadge: 'डॉक्टर और एडमिन पैनल',
      doctorTitle: 'डॉक्टर और एडमिन लॉगिन',
      doctorDesc:
        'तुरंत डॉक्टर पैनल खोलें—मरीज़ों के साथ लाइव वीडियो कॉल करें, अपॉइंटमेंट मंज़ूर या रीशेड्यूल करें और सलाह भेजें।',
      doctorFeat1: 'मरीज़ के साथ सीधे लाइव वीडियो परामर्श से जुड़ें',
      doctorFeat2: 'अपॉइंटमेंट स्वीकृत करें या तारीख व समय बदलें',
      doctorFeat3: 'दवा पालन ग्राफ़ और लक्षण इतिहास देखकर तुरंत सलाह लिखें',
      doctorDemoBtn: 'अभी डॉक्टर पैनल खोलें',
      doctorGoogleBtn: 'डॉक्टर Google साइन इन (Live Admin)',
      doctorGoogleBusy: 'डॉक्टर अनुमति जांची जा रही है...',
      doctorFooter:
        'डेमो मोड में एक क्लिक में चलाएं या सत्यापित डॉक्टर Google खाते से लॉगिन करें।',
      guideTitle: 'सबके लिए आसान — हिन्दी और English में 3 सरल कदम',
      guideSubtitle:
        'आम भाषा में दवा ट्रैकिंग, बीमारी से बचाव की जानकारी और डॉक्टर से वीडियो संपर्क।',
      step1Title: '01. अपनी भाषा चुनें और दवा ट्रैक करें',
      step1Desc:
        'कभी भी English और हिन्दी के बीच बदलें और रोज़ की दवा लेकर प्रगति ग्राफ़ देखें।',
      step2Title: '02. रोग जागरूकता और लक्षण जांच',
      step2Desc:
        'परिवार या समुदाय के लिए किसी भी बीमारी की जागरूकता शीट बनाएं या लक्षण जोखिम जांचें।',
      step3Title: '03. पर्सनल डॉक्टर से वीडियो कनेक्ट',
      step3Desc:
        'अपने डॉक्टर से लाइव वीडियो रूम में जुड़ें, चैट करें और अपॉइंटमेंट समय तय करें।',
    },
    video: {
      title: 'अपने पर्सनल डॉक्टर से ऑनलाइन वीडियो कनेक्ट',
      subtitle:
        'अपने डॉक्टर के साथ लाइव वीडियो और ऑडियो परामर्श रूम से जुड़ें। दो ब्राउज़र टैब या डॉक्टर पैनल से इसी रूम आईडी पर जुड़कर लाइव कॉल टेस्ट कर सकते हैं।',
      personalDoctorLabel: 'आपके पर्सनल डॉक्टर',
      roomCodeLabel: 'वीडियो रूम आईडी',
      copyRoomCode: 'रूम आईडी कॉपी करें',
      copied: 'कॉपी हो गया!',
      joinRoomBtn: 'वीडियो कॉल शुरू / जॉइन करें',
      leaveCallBtn: 'कॉल समाप्त करें',
      bookVideoVisitBtn: 'वीडियो अपॉइंटमेंट बुक करें',
      bookingSuccess: 'वीडियो परामर्श आपके अपॉइंटमेंट ट्रैकर में जुड़ गया है।',
      muteAudio: 'माइक बंद करें',
      unmuteAudio: 'माइक चालू करें',
      micOnLabel: 'माइक चालू',
      mutedLabel: 'म्यूट',
      cameraOff: 'कैमरा बंद करें',
      cameraOn: 'कैमरा चालू करें',
      waitingPeer: 'रूम में हैं — दूसरे व्यक्ति के जुड़ने की प्रतीक्षा...',
      connectedStatus: 'लाइव जुड़ा हुआ है',
      connectingStatus: 'कनेक्ट हो रहा है...',
      localVideoLabel: 'आप (स्थानीय कैमरा)',
      remoteVideoLabel: 'पर्सनल डॉक्टर / रिमोट वीडियो',
      noCameraFallback:
        'कैमरा या माइक की अनुमति उपलब्ध नहीं है। आप अभी भी लाइव इन-कॉल चैट का उपयोग कर सकते हैं।',
      inCallChatTitle: 'कॉल के दौरान लाइव चैट और नोट्स',
      inCallChatPlaceholder: 'कॉल के दौरान डॉक्टर को संदेश लिखें...',
      sendMsg: 'भेजें',
      noMessagesYet: 'यहाँ भेजे गए संदेश तुरंत इस रूम में डॉक्टर के साथ दिखेंगे।',
      doctorJoinHint:
        'डेमो सुझाव: साइडबार में "डॉक्टर पैनल खोलें" पर क्लिक करें (या नया टैब खोलें) और इस मरीज़ का "Join Video Call" दबाकर दो-तरफ़ा वीडियो और चैट देखें।',
      openExternalBackup: 'बैकअप वीडियो रूम खोलें',
      wsUnavailableNote:
        'स्टैटिक होस्टिंग पर बिल्ट-इन लाइव सिग्नलिंग उपलब्ध नहीं है; तुरंत जुड़ने के लिए बैकअप वीडियो लिंक का उपयोग करें।',
      wsDisconnectedNotice:
        'वीडियो रूम का कनेक्शन कट गया है। दोबारा जुड़ने के लिए वीडियो कॉल जॉइन करें या बैकअप लिंक का उपयोग करें।',
    },
    awareness: {
      title: 'रोग जागरूकता और बचाव गाइड',
      subtitle:
        'अपने लिए, परिवार के लिए या जन-जागरूकता के लिए हिन्दी या अंग्रेज़ी में किसी भी बीमारी के लक्षण, बचाव और सही समय पर डॉक्टर से मिलने की जानकारी तैयार करें।',
      safetyNotice:
        'केवल स्वास्थ्य जागरूकता के लिए: यह गाइड बीमारी से बचाव और शुरुआती लक्षणों को समझने में मदद करती है। यह कोई मेडिकल जांच या दवा का नुस्खा नहीं है।',
      topicLabel: 'बीमारी या स्वास्थ्य विषय का नाम लिखें',
      topicPlaceholder: 'उदाहरण: डेंगू बुखार, मधुमेह (शुगर), उच्च रक्तचाप (BP), टीबी...',
      audienceLabel: 'किसके लिए गाइड तैयार करें',
      audiences: {
        patient: 'मरीज़ और स्वयं देखभाल',
        family: 'परिवार और देखभाल करने वाले',
        community: 'सामुदायिक जागरूकता शीट',
      },
      quickTopicsLabel: 'प्रमुख विषय (एक क्लिक में चुनें)',
      generateBtn: 'जागरूकता गाइड तैयार करें',
      generatingBtn: 'जागरूकता गाइड बन रही है...',
      printGuideBtn: 'प्रिंट / PDF सेव करें',
      copyGuideBtn: 'सारांश कॉपी करें',
      copiedGuide: 'कॉपी हो गया!',
      listenBtn: 'सुनें (ऑडियो)',
      stopListenBtn: 'ऑडियो रोकें',
      overviewHeading: 'यह बीमारी क्या है? (आसान भाषा में)',
      causesHeading: 'मुख्य कारण और यह कैसे फैलती है',
      commonSignsHeading: 'शुरुआती लक्षण जिन पर ध्यान दें',
      preventionHeading: 'बचाव और सुरक्षा के रोज़मर्रा के उपाय',
      mythsHeading: 'आम भ्रम बनाम सही तथ्य',
      mythLabel: 'भ्रम',
      factLabel: 'सही तथ्य',
      whenDoctorHeading: 'डॉक्टर को कब दिखाएं या आपातकाल कब मानें',
      selfCareHeading: 'सहायक आदतें और डॉक्टर से पूछने योग्य सवाल',
      emptyStateTitle: 'जागरूकता गाइड बनाने के लिए ऊपर कोई बीमारी चुनें',
      emptyStateDesc:
        'MediMate AI आपकी चुनी हुई भाषा में शुरुआती लक्षण, बचाव के उपाय, भ्रम-तथ्य और डॉक्टर चेतावनी संकेत तैयार करेगा।',
    },
    chat: {
      title: 'AI स्वास्थ्य साथी (Health Chat)',
      subtitle:
        'हिन्दी या English में अपने लक्षण जोखिम, डॉक्टर विज़िट की तैयारी या दवा ट्रैकिंग से जुड़े सवाल पूछें।',
      nonDiagnosticTag: 'जांच या दवा बदलने की सलाह नहीं देता',
      resetChat: 'चैट रीसेट करें',
      thinking: 'आपके सवाल का सुरक्षित उत्तर तैयार हो रहा है...',
      placeholder: 'अपने लक्षण, डॉक्टर विज़िट या दवा से जुड़ा सवाल पूछें...',
      send: 'भेजें',
      welcomePrefix: 'नमस्ते',
      welcomeBody:
        'मैं आपका MediMate AI स्वास्थ्य साथी हूँ। डॉक्टर से मिलने की तैयारी, लक्षण जोखिम स्तर या दवा के सवाल तैयार करने में मैं आपकी मदद कर सकता हूँ।',
      starterPrompts: [
        'मेरा ताज़ा लक्षण जोखिम स्तर आसान शब्दों में समझाएं',
        'मुझे अपनी अगली डॉक्टर विज़िट में क्या लेकर जाना चाहिए?',
        'अर्जेंट केयर बनाम इमरजेंसी रूम कब जाना चाहिए?',
        'मेरी रोज़ की दवाइयों के बारे में 3 उपयोगी सवाल बताएं',
      ],
    },
  },
};
