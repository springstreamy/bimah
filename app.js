/* Bimah – bar mitzvah reading practice. Vanilla JS + Supabase, no build step. */
(() => {
'use strict';

// ───────────────────────── utils
const pad = n => String(n).padStart(2, '0');
const dayStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dayStr(new Date());
let TODAY = todayKey();
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dayStr(d); };
const diffDays = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const shortId = () => Math.random().toString(36).slice(2, 10);
const strip = s => s.replace(/־/g, ' ').replace(/[֑-ׇ͏]/g, '').replace(/\s+/g, ' ').trim();
const $ = s => document.querySelector(s);
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
function heb(n) { // gematria for chapter / verse numbers
  const H = ['', 'ק', 'ר', 'ש', 'ת'], T = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], U = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const h = H[Math.floor(n / 100)] || ''; const r = n % 100;
  if (r === 15) return h + 'טו'; if (r === 16) return h + 'טז';
  return h + T[Math.floor(r / 10)] + U[r % 10];
}

// ───────────────────────── i18n
const I18N = {
  en: {
    brand: 'Bimah', appTitle: 'Bimah · Bar Mitzvah Practice', loading: 'Loading…',
    signIn: 'Enter', signUp: 'Create notebook', name: 'Name', password: 'Password',
    nameHint: 'The student’s name, in any language. You’ll both use it to log in.', pwHint: 'At least 6 characters',
    noAccount: 'New student? Create a notebook', haveAccount: 'Already have a notebook? Enter', welcomeTag: 'Bar mitzvah reading practice, between lessons.',
    badPw: 'The password needs at least 6 characters.',
    needName: 'Please enter a name.', wrongLogin: 'Wrong name or password.', taken: 'That name is already taken. Add a last name or an initial.',
    confirmOn: 'Email confirmation is switched on in Supabase. Turn off “Confirm email” in Authentication settings.',
    offline: 'No internet connection', offlineTx: 'Your practice is saved in the cloud. Connect to the internet and try again.', retry: 'Try again',
    logout: 'Log out', yourAccount: 'Password', newPassword: 'New password', changePw: 'Change password', pwChanged: 'Password changed',
    notRecorded: 'Not recorded yet', versesNotRecorded: 'These verses aren’t recorded yet. Record them in the Lesson tab.',
    taamNotRecorded: 'Not recorded yet. Record it in the Lesson or Ta’amim tab.', playAll: '▶ Play all', recordedN: '{n}/{m} recorded',
    phrases: 'Phrases', phrasesIntro: 'Record ta’amim the way they are sung together, e.g. מרכא טפחא מנח אתנחתא.', phrasesInTask: 'Phrases with these ta’amim',
    newPhrase: '＋ New phrase', presets: 'Common phrases (tap to add)', customPhrase: 'Or build your own: tap the ta’amim in order', savePhrase: 'Save phrase',
    clear: 'Clear', cancel: 'Cancel', phraseExists: 'That phrase already exists.', needTwo: 'Pick at least 2 ta’amim.', deletePhrase: 'Delete phrase',
    confirmDeletePhrase: 'Delete this phrase and its recording?', singles: 'Single ta’amim', phraseAdded: 'Phrase added',
    quizNeedRec: 'Record at least 2 of these ta’amim (Ta’amim tab) to use the quiz.',
    recTooShort: 'Nothing was recorded (too short or silent). Check that the browser may use the microphone, then try again.',
    recStarting: 'Starting…', recDelete: 'Delete this recording?',
    nav_verses: 'Verses', versesTitle: 'Verses of the reading', versesIntro: 'Record or upload each verse once. Homework tasks play these recordings.',
    weekOnly: 'This week’s verses', showAll: 'All verses', chapterN: 'Chapter {c}', planLbl: 'Each verse, every day:', perVersePerDay: 'per verse, per day',
    stepsToday: '{n}/{m} steps today', verseDoneToast: '✅ Verse {r} is done for today', allVersesDone: '🏆 All verses are done for today!',
    openVersesTab: 'Record them in the Verses tab', prevV: '← Previous', nextV: 'Next →', needStep: 'Set at least one step above 0',
    shalomAnon: 'Shalom!', nameFixed: '(this is also the login name)',
    shalom: 'Shalom, {name}!', daysToBM: 'days to the bar mitzvah', dayStreak: 'day streak', weekPracticed: 'of this week’s practice',
    lastNotes: '📝 From the lesson · {d}', todaysPractice: 'Today’s practice', doneOf: '{n}/{m} done', nextLesson: 'Next lesson', today: 'Today', toSchedule: 'to be scheduled',
    noLessons: 'No lessons yet. Open the “Lesson” tab to plan the first week.',
    type_taam: 'Learn ta’amim', type_hunt: 'Ta’amim hunt', type_verses: 'Learn verses', type_custom: 'Task',
    title_taam: 'Learn: {list}', title_hunt: 'Ta’amim hunt in {ref}', title_verses: 'Learn verses {ref}', title_review: 'Review {ref} from the scroll',
    once: 'Once', back: '← Back', lessonOf: 'lesson of {d}',
    roundsToday: '{n}/{target} rounds today', didRound: 'I did a round', clearToday: 'Clear today', markDone: '✓ Mark as done', undo: 'Undo',
    notYet: 'Not done yet', done: 'Done ✓', plusRound: '✅ +1 round', minusRound: '−1 round', cleared: 'Today’s rounds cleared',
    all: 'All', play: '▶ Play', stop: '■ Stop', singAlong: '🎤 Sing along', hearRec: '▶ Hear the recording', peek: '👁 Hold to peek',
    tutorVoice: '🎙 Recorded', synthVoice: 'Not recorded yet', partVoice: '🎙 Partly recorded',
    gotStage: '✓ I’ve got this stage', gotStageNext: '✓ I’ve got this stage → next', stageMastered: 'Stage mastered ✓', scrollMastered: '🏆 Reads this from the scroll!',
    masterFirst: '🔒 Master the current stage first', unlocked: '🔓 Unlocked: {s}', amazing: '🏆 Amazing, reads it from the scroll!',
    niceListen: '🎧 Nice listening! +1 round', niceSing: '🎤 Great singing! +1 round',
    stopKind: 'Stop (mafsik)', connKind: 'Connector (mesharet)', inText: '{n}× in your reading', listen: '▶ Listen',
    earQuiz: '🎧 Ear quiz', quizIntro: 'I play a ta’am, you name it. 5 questions = one round.', startQuiz: 'Start quiz', playAgainQuiz: 'Play again',
    questionOf: 'Question {i} of {n}', replay: '🔊 Again', next: 'Next →', seeScore: 'See score', youGot: 'You got <b>{s}/{n}</b>',
    perfect: '🎉 Perfect!', nice: '👍 Nice!', keepGoing: '💪 Keep going!', quizDone: '🎧 Quiz done: +1 round',
    huntIntro: 'Pick a ta’am, then tap every word in {ref} that carries it. The marks are tiny, so use A+.', check: 'Check my answers', tryAgain: 'Try again',
    perfectHunt: '🎯 Perfect hunt!', huntLegend: 'Green = correct · red = wrong · dashed = missed', huntFound: 'Found {f} of {n}. Look at the dashed words', huntPerfectToast: '🎯 Perfect! Task complete',
    customDefault: 'No extra instructions.', tutorAudio: 'Recording from the lesson',
    nav_home: 'Home', nav_lesson: 'Lesson', nav_history: 'History', nav_taamim: 'Ta’amim', nav_profile: 'Profile',
    historyTitle: 'Lessons', lessonN: 'Lesson {n}', current: 'current', practiced: '{p}% practiced', roundsN: '{n} rounds',
    taamimTitle: 'Ta’amim', libIntro: 'Record each ta’am and phrase once; you’ll hear them in every task. Counts are for your reading.', thisWeek: 'This week', learned: 'Learned', comingUp: 'Coming up',
    settings: 'Profile', studentLbl: 'Student', tutorLbl: 'Tutor', parashah: 'Parashah', bmDate: 'Bar mitzvah date', reading: 'Reading',
    preset_full: 'Whole parashah', preset_a: 'Aliyah {n}', preset_maftir: 'Maftir (last 3 verses)', preset_custom: 'Custom range',
    fromVerse: 'From', toVerse: 'To', versesN: '{n} verses',
    alsoHaftarah: 'Also reading the Haftarah', language: 'Language', textSize: 'Hebrew text size',
    removeStudent: 'Remove this student', removeConfirm: 'Remove this student? Their lessons and practice history will be deleted. Their login and your recordings stay.',
    allStudents: 'All students', saved: 'Saved',
    lessonTitle: 'Lesson · {date}', step1: 'Review last week', step2: 'Plan next week',
    reviewIntro: 'Go over each task together. Tap a task to open and practice it now.', noPrev: 'No previous lesson yet. This is the first one.',
    verseProgress: 'Verse progress', noDays: 'No practice days yet.', newVerses: 'New verses', newTaamim: 'New ta’amim this week',
    suggestTaam: '✨ New in {ref}: {list}', notes: 'Lesson notes (shown on the home screen)', notesPh: 'What we did, what to focus on…',
    tasksWeek: 'Tasks & recordings for the week', buildWeek: '✨ Build the standard week', addCustom: '＋ Custom task',
    buildHint: '“Build the standard week” creates: learn the ta’amim → hunt them in the text → learn the new verses → review earlier verses from the scroll. Then record or upload a track for each one. For the Haftarah or blessings, add a custom task and attach your recording.',
    perDay: '/day', recYours: '🎙 Recorded', recSynth: 'Not recorded', record: '⏺ Record', upload: '⬆ Upload', uploading: 'Uploading…',
    saveWeek: 'Save & start the new week', updateWeek: 'Save changes', needTask: 'Add at least one task', savedWeek: '📨 New week saved',
    editingToday: 'Today’s plan is already saved. You’re editing it.', stopOther: 'Stop the other recording first', recSaved: '🎙 Saved',
    micErr: '🎙 Microphone not available: {e}', noTrack: 'No recording yet', notAudio: 'Please choose an audio file.', tooBig: 'That file is over 20 MB.',
    verseN: 'Verse {r}', instructions: 'Instructions for home practice…', startsScroll: 'starts at “From the scroll”', taskTitlePh: 'Task title',
    lvl0: 'Not started', lvl1: 'Heard it', lvl2: 'Sings along', lvl3: 'Reads solo', lvl4: 'Reads from scroll',
    none: 'none', started: 'started', half: 'half', met: 'target met',
    pctWeek: '{p}% this week', noPracticeN: 'No practice for {n} days', neverPracticed: 'Not practiced yet', practicedToday: 'Practiced today', practicedYesterday: 'Practiced yesterday', lessonDue: 'Lesson due',
    saveFail: 'Could not save: {e}', syncFail: 'Could not load: {e}',
    installApp: '⤓ Install app', installTitle: 'Install Bimah', installDone: 'Installed. Open it from your home screen.', gotIt: 'Got it',
    iosSteps: ['Tap the <b>Share</b> button ⬆︎ in Safari.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.'],
    otherSteps: ['Open this page in <b>Chrome</b> or <b>Edge</b> (PC or Android), or in <b>Safari</b> on iPhone.', 'Press <b>Install app</b> again.'],
    credit: 'Torah text: <a href="https://www.sefaria.org" target="_blank" rel="noopener">Sefaria</a>, Miqra according to the Masorah (CC-BY-SA).',
  },
  he: {
    brand: 'בִּימָה', appTitle: 'בימה · תרגול לבר מצווה', loading: 'טוען…',
    signIn: 'כניסה', signUp: 'יצירת מחברת', name: 'שם', password: 'סיסמה',
    nameHint: 'שם התלמיד, בכל שפה. שניכם נכנסים איתו.', pwHint: 'לפחות 6 תווים',
    noAccount: 'תלמיד חדש? יצירת מחברת', haveAccount: 'כבר יש מחברת? כניסה', welcomeTag: 'תרגול קריאה לבר מצווה, בין שיעור לשיעור.',
    badPw: 'הסיסמה צריכה לפחות 6 תווים.',
    needName: 'נא להזין שם.', wrongLogin: 'שם או סיסמה שגויים.', taken: 'השם הזה כבר תפוס. הוסיפו שם משפחה או אות.',
    confirmOn: 'אישור אימייל מופעל ב־Supabase. יש לכבות את “Confirm email” בהגדרות Authentication.',
    offline: 'אין חיבור לאינטרנט', offlineTx: 'התרגול שמור בענן. התחברו לאינטרנט ונסו שוב.', retry: 'ניסיון חוזר',
    logout: 'יציאה', yourAccount: 'סיסמה', newPassword: 'סיסמה חדשה', changePw: 'שינוי סיסמה', pwChanged: 'הסיסמה שונתה',
    notRecorded: 'עוד לא הוקלט', versesNotRecorded: 'הפסוקים האלה עוד לא הוקלטו. מקליטים אותם בלשונית “שיעור”.',
    taamNotRecorded: 'עוד לא הוקלט. מקליטים בלשונית “שיעור” או “טעמים”.', playAll: '▶ ניגון הכול', recordedN: '{n}/{m} הוקלטו',
    phrases: 'צירופים', phrasesIntro: 'מקליטים טעמים כמו שהם מושרים יחד, למשל מרכא טפחא מנח אתנחתא.', phrasesInTask: 'צירופים עם הטעמים האלה',
    newPhrase: '＋ צירוף חדש', presets: 'צירופים נפוצים (לחיצה מוסיפה)', customPhrase: 'או בונים לבד: לוחצים על הטעמים לפי הסדר', savePhrase: 'שמירת הצירוף',
    clear: 'ניקוי', cancel: 'ביטול', phraseExists: 'הצירוף הזה כבר קיים.', needTwo: 'צריך לבחור לפחות 2 טעמים.', deletePhrase: 'מחיקת הצירוף',
    confirmDeletePhrase: 'למחוק את הצירוף ואת ההקלטה שלו?', singles: 'טעמים בודדים', phraseAdded: 'הצירוף נוסף',
    quizNeedRec: 'כדי להשתמש בחידון צריך להקליט לפחות 2 מהטעמים האלה (לשונית “טעמים”).',
    recTooShort: 'לא הוקלט כלום (קצר מדי או שקט). בדקו שהדפדפן רשאי להשתמש במיקרופון ונסו שוב.',
    recStarting: 'מתחיל…', recDelete: 'למחוק את ההקלטה?',
    nav_verses: 'פסוקים', versesTitle: 'פסוקי הקריאה', versesIntro: 'מקליטים או מעלים כל פסוק פעם אחת. משימות הבית משמיעות את ההקלטות האלה.',
    weekOnly: 'הפסוקים של השבוע', showAll: 'כל הפסוקים', chapterN: 'פרק {c}', planLbl: 'כל פסוק, בכל יום:', perVersePerDay: 'לכל פסוק, בכל יום',
    stepsToday: '{n}/{m} צעדים היום', verseDoneToast: '✅ פסוק {r} הושלם להיום', allVersesDone: '🏆 כל הפסוקים הושלמו היום!',
    openVersesTab: 'מקליטים אותם בלשונית “פסוקים”', prevV: '→ הקודם', nextV: 'הבא ←', needStep: 'צריך לפחות צעד אחד גדול מ־0',
    shalomAnon: 'שלום!', nameFixed: '(זה גם השם לכניסה)',
    shalom: 'שלום, {name}!', daysToBM: 'ימים לבר המצווה', dayStreak: 'ימים ברצף', weekPracticed: 'מהתרגול השבוע',
    lastNotes: '📝 מהשיעור · {d}', todaysPractice: 'התרגול של היום', doneOf: '{n}/{m} בוצעו', nextLesson: 'השיעור הבא', today: 'היום', toSchedule: 'טרם נקבע',
    noLessons: 'עדיין אין שיעורים. פתחו את לשונית “שיעור” כדי לתכנן את השבוע הראשון.',
    type_taam: 'לימוד טעמים', type_hunt: 'ציד טעמים', type_verses: 'לימוד פסוקים', type_custom: 'משימה',
    title_taam: 'לימוד טעמים: {list}', title_hunt: 'ציד טעמים ב־{ref}', title_verses: 'לימוד פסוקים {ref}', title_review: 'חזרה על {ref} מתוך הספר',
    once: 'פעם אחת', back: 'חזרה →', lessonOf: 'שיעור מ־{d}',
    roundsToday: '{n}/{target} סבבים היום', didRound: 'עשיתי סבב', clearToday: 'איפוס היום', markDone: '✓ סמן כבוצע', undo: 'ביטול',
    notYet: 'טרם בוצע', done: 'בוצע ✓', plusRound: '✅ ‎+1 סבב', minusRound: '‎−1 סבב', cleared: 'הסבבים של היום אופסו',
    all: 'הכול', play: '▶ ניגון', stop: '■ עצירה', singAlong: '🎤 שירה יחד', hearRec: '▶ הקשבה להקלטה', peek: '👁 החזק להצצה',
    tutorVoice: '🎙 הוקלט', synthVoice: 'עוד לא הוקלט', partVoice: '🎙 הוקלט חלקית',
    gotStage: '✓ השלב הזה אצלי', gotStageNext: '✓ השלב הזה אצלי ← הבא', stageMastered: 'השלב הושלם ✓', scrollMastered: '🏆 קורא את זה מתוך הספר!',
    masterFirst: '🔒 קודם צריך להשלים את השלב הנוכחי', unlocked: '🔓 נפתח: {s}', amazing: '🏆 מדהים, קורא מתוך הספר!',
    niceListen: '🎧 הקשבה יפה! ‎+1 סבב', niceSing: '🎤 שירה נהדרת! ‎+1 סבב',
    stopKind: 'מפסיק', connKind: 'משרת', inText: '{n} פעמים בקריאה שלך', listen: '▶ האזנה',
    earQuiz: '🎧 חידון שמיעה', quizIntro: 'אני מנגן טעם, אתה מזהה אותו. 5 שאלות = סבב אחד.', startQuiz: 'התחל חידון', playAgainQuiz: 'עוד פעם',
    questionOf: 'שאלה {i} מתוך {n}', replay: '🔊 שוב', next: 'הבא ←', seeScore: 'לתוצאה', youGot: 'צדקת ב־<b>{s}/{n}</b>',
    perfect: '🎉 מושלם!', nice: '👍 יפה!', keepGoing: '💪 ממשיכים!', quizDone: '🎧 החידון הושלם: ‎+1 סבב',
    huntIntro: 'בחר טעם, ואז סמן כל מילה ב־{ref} שיש בה את הטעם. הסימנים קטנים, אפשר להגדיל עם A+.', check: 'בדיקה', tryAgain: 'שוב',
    perfectHunt: '🎯 ציד מושלם!', huntLegend: 'ירוק = נכון · אדום = שגוי · מקווקו = פספסת', huntFound: 'מצאת {f} מתוך {n}. שים לב למילים המקווקוות', huntPerfectToast: '🎯 מושלם! המשימה הושלמה',
    customDefault: 'אין הנחיות נוספות.', tutorAudio: 'הקלטה מהשיעור',
    nav_home: 'בית', nav_lesson: 'שיעור', nav_history: 'היסטוריה', nav_taamim: 'טעמים', nav_profile: 'פרופיל',
    historyTitle: 'שיעורים', lessonN: 'שיעור {n}', current: 'נוכחי', practiced: '{p}% תרגול', roundsN: '{n} סבבים',
    taamimTitle: 'טעמים', libIntro: 'מקליטים כל טעם וצירוף פעם אחת, והם מושמעים בכל המשימות. המספרים הם לפי הקריאה שלך.', thisWeek: 'השבוע', learned: 'נלמד', comingUp: 'בהמשך',
    settings: 'פרופיל', studentLbl: 'תלמיד', tutorLbl: 'מלמד', parashah: 'פרשה', bmDate: 'תאריך בר המצווה', reading: 'מה קורא',
    preset_full: 'כל הפרשה', preset_a: 'עלייה {n}', preset_maftir: 'מפטיר (3 הפסוקים האחרונים)', preset_custom: 'טווח אחר',
    fromVerse: 'מ־', toVerse: 'עד', versesN: '{n} פסוקים',
    alsoHaftarah: 'קורא גם את ההפטרה', language: 'שפה', textSize: 'גודל הטקסט העברי',
    removeStudent: 'הסרת התלמיד', removeConfirm: 'להסיר את התלמיד? השיעורים והיסטוריית התרגול שלו יימחקו. החשבון שלו וההקלטות שלך נשארים.',
    allStudents: 'כל התלמידים', saved: 'נשמר',
    lessonTitle: 'שיעור · {date}', step1: 'חזרה על השבוע שעבר', step2: 'תכנון השבוע הבא',
    reviewIntro: 'עוברים יחד על כל משימה. לחיצה על משימה פותחת אותה לתרגול עכשיו.', noPrev: 'אין עדיין שיעור קודם. זה השיעור הראשון.',
    verseProgress: 'התקדמות בפסוקים', noDays: 'עוד אין ימי תרגול.', newVerses: 'פסוקים חדשים', newTaamim: 'טעמים חדשים השבוע',
    suggestTaam: '✨ חדשים ב־{ref}: {list}', notes: 'הערות לשיעור (מוצגות במסך הבית)', notesPh: 'מה עשינו, על מה להתמקד…',
    tasksWeek: 'משימות והקלטות לשבוע', buildWeek: '✨ בניית שבוע סטנדרטי', addCustom: '＋ משימה חופשית',
    buildHint: '“בניית שבוע סטנדרטי” יוצרת: לימוד הטעמים ← ציד הטעמים בטקסט ← לימוד הפסוקים החדשים ← חזרה על פסוקים קודמים מתוך הספר. אחר כך מקליטים או מעלים הקלטה לכל אחד. להפטרה או לברכות: מוסיפים משימה חופשית ומצרפים הקלטה.',
    perDay: '/ליום', recYours: '🎙 הוקלט', recSynth: 'לא הוקלט', record: '⏺ הקלטה', upload: '⬆ העלאה', uploading: 'מעלה…',
    saveWeek: 'שמירה והתחלת השבוע החדש', updateWeek: 'שמירת שינויים', needTask: 'צריך להוסיף לפחות משימה אחת', savedWeek: '📨 השבוע החדש נשמר',
    editingToday: 'התוכנית של היום כבר נשמרה. אתם עורכים אותה.', stopOther: 'קודם צריך לעצור את ההקלטה האחרת', recSaved: '🎙 נשמר',
    micErr: '🎙 המיקרופון לא זמין: {e}', noTrack: 'עוד אין הקלטה', notAudio: 'יש לבחור קובץ שמע.', tooBig: 'הקובץ גדול מ־20MB.',
    verseN: 'פסוק {r}', instructions: 'הנחיות לתרגול בבית…', startsScroll: 'מתחיל ב“מתוך הספר”', taskTitlePh: 'שם המשימה',
    lvl0: 'טרם התחיל', lvl1: 'שמע', lvl2: 'שר עם ההקלטה', lvl3: 'קורא לבד', lvl4: 'קורא מתוך הספר',
    none: 'כלום', started: 'התחיל', half: 'חצי', met: 'עמד ביעד',
    pctWeek: '{p}% השבוע', noPracticeN: 'לא תרגל {n} ימים', neverPracticed: 'עוד לא תרגל', practicedToday: 'תרגל היום', practicedYesterday: 'תרגל אתמול', lessonDue: 'הגיע זמן שיעור',
    saveFail: 'השמירה נכשלה: {e}', syncFail: 'הטעינה נכשלה: {e}',
    installApp: '⤓ התקנה כאפליקציה', installTitle: 'התקנת בימה', installDone: 'הותקן. פותחים מהמסך הראשי.', gotIt: 'הבנתי',
    iosSteps: ['לוחצים על כפתור <b>שיתוף</b> ⬆︎ בספארי.', 'גוללים למטה ולוחצים <b>הוספה למסך הבית</b>.', 'לוחצים <b>הוספה</b>.'],
    otherSteps: ['פותחים את הדף ב־<b>Chrome</b> או ב־<b>Edge</b> (מחשב או אנדרואיד), או ב־<b>Safari</b> באייפון.', 'לוחצים שוב על <b>התקנה כאפליקציה</b>.'],
    credit: 'נוסח התורה: <a href="https://www.sefaria.org" target="_blank" rel="noopener">ספריא</a>, מקרא על פי המסורה (CC-BY-SA).',
  },
};
let LANG = lsGet('bmLang', (navigator.language || '').startsWith('he') ? 'he' : 'en');
const isHe = () => LANG === 'he';
function t(k, vars) {
  let s = I18N[LANG][k] ?? I18N.en[k] ?? k;
  if (vars && typeof s === 'string') for (const [a, b] of Object.entries(vars)) s = s.split('{' + a + '}').join(b);
  return s;
}
const fmt = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(s + 'T12:00:00').toLocaleDateString(isHe() ? 'he-IL' : 'en-GB', o);
const WD = { en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], he: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] };
const wd = s => WD[LANG][new Date(s + 'T12:00:00').getDay()];
const sLabel = s => isHe() ? s.he : s.label;
const sDesc = s => isHe() ? s.descHe : s.desc;

// ───────────────────────── ta'amim & text model
const TAAM = Object.fromEntries(TAAMIM.map(x => [x.id, x]));
const CP2TAAM = {}; TAAMIM.forEach(x => x.cps.forEach(c => { CP2TAAM[c] = x.id; }));
const glyph = id => TAAM[id].glyph || ('א' + String.fromCodePoint(TAAM[id].cps[0]));
const tName = id => isHe() ? TAAM[id].he : TAAM[id].en;
const gName = g => isHe() ? (GROUP_HE[g] || g) : g;
const PAR = Object.fromEntries(PARASHOT.map(p => [p.slug, p]));
const parName = slug => { const p = PAR[slug]; return p ? (isHe() ? p.he : p.en) : slug; };

// (ketiv) is what is written in the scroll; [qere] is what is read aloud.
function parseWords(text) {
  const out = [];
  text.trim().split(/\s+/).forEach(tok => {
    if (tok === '׀') { if (out.length) out[out.length - 1].raw += ' ׀'; return; }
    const raw = tok.replace(/\([^)]*\)/g, '').replace(/[[\]]/g, '');
    const plain = strip(tok.replace(/\[[^\]]*\]/g, '').replace(/[()]/g, ''));
    const set = new Set();
    for (const ch of raw) { const id = CP2TAAM[ch.codePointAt(0)]; if (id) set.add(id); }
    out.push({ raw, plain, taamim: [...set] });
  });
  const last = [...out].reverse().find(w => w.raw);
  if (last && last.raw.includes('ֽ')) last.taamim.push('sofpasuk');
  out.forEach(w => { w.primary = w.taamim.find(id => TAAM[id].kind === 'disj') || w.taamim[0] || null; });
  return out;
}
const TEXTS = {};
async function loadText(slug) {
  if (TEXTS[slug]) return TEXTS[slug];
  const r = await fetch(`texts/${slug}.json`); if (!r.ok) throw new Error('text ' + slug);
  const d = await r.json();
  d.verses = d.verses.map((v, i) => ({ ...v, i, key: `${v.c}:${v.v}`, words: parseWords(v.t) }));
  d.idx = Object.fromEntries(d.verses.map(v => [v.key, v.i]));
  return (TEXTS[slug] = d);
}
const vKey = v => v.key;
function refLabel([a, b]) {
  const [c1, v1] = a.split(':').map(Number), [c2, v2] = b.split(':').map(Number);
  if (isHe()) {
    const s = `${heb(c1)}, ${heb(v1)}`;
    return a === b ? s : c1 === c2 ? `${s}–${heb(v2)}` : `${s} – ${heb(c2)}, ${heb(v2)}`;
  }
  return a === b ? a : c1 === c2 ? `${a}–${v2}` : `${a}–${b}`;
}
const verseLabel = v => isHe() ? `${heb(v.c)}, ${heb(v.v)}` : v.key;

// the student's reading inside the parashah
function readingRange(p, text) {
  const vs = text.verses;
  return [p.reading_from && text.idx[p.reading_from] != null ? p.reading_from : vs[0].key,
          p.reading_to && text.idx[p.reading_to] != null ? p.reading_to : vs[vs.length - 1].key];
}
function slice(text, [a, b]) {
  if (!text) return [];
  const i = text.idx[a], j = text.idx[b];
  return i == null || j == null ? [] : text.verses.slice(Math.min(i, j), Math.max(i, j) + 1);
}
const readingVerses = () => S.text ? slice(S.text, readingRange(S.book, S.text)) : [];
const countIn = id => readingVerses().reduce((a, v) => a + v.words.filter(w => w.taamim.includes(id)).length, 0);

// ───────────────────────── Supabase
let sb = null;
const S = { user: null, book: null, lessons: [], logs: [], taskState: {}, tracks: {}, text: null, loading: true, channel: null };
const UI = { phraseDraft: null, customReading: false, verse: {}, hunt: {}, quiz: {}, playing: false, recTimer: null, recKey: null, uploading: null, lastRoute: '', authMode: 'in', authErr: '' };
const fail = e => toast(t('saveFail', { e: esc(e.message || e) }));
async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }

// Login is a name + password. Supabase wants an email, so the name becomes a private address:
// plain English names stay readable (noam@bimah.local); any other name (e.g. "נעם", "Noam Levi") is hashed.
const normName = n => String(n || '').normalize('NFC').trim().replace(/\s+/g, ' ');
async function nameToEmail(name) {
  const n = normName(name).toLowerCase();
  if (/^[a-z0-9._-]{1,60}$/.test(n)) return `${n}@${CONFIG.EMAIL_DOMAIN}`;
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(n)));
  return `n-${[...bytes].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40)}@${CONFIG.EMAIL_DOMAIN}`;
}

async function boot() {
  applyLang(); renderTop(); installRefresh();
  if (!window.supabase) { $('#app').innerHTML = `<div class="card empty"><h2>${t('offline')}</h2><p>${t('offlineTx')}</p><button class="btn primary" onclick="location.reload()">${t('retry')}</button></div>`; return; }
  // own storage key: the sax app lives on the same site and project, and must not share its login
  sb = window.supabase.createClient(CONFIG.SB_URL, CONFIG.SB_KEY, { auth: { storageKey: 'bimah-auth' } });
  const { data } = await sb.auth.getSession();
  if (data && data.session) await startSession(data.session.user);
  else { S.loading = false; render(); }
}
async function startSession(user) {
  S.user = user; S.loading = true; render();
  try {
    let book = (await q(sb.from('bm_books').select('*').eq('user_id', user.id)))[0];
    if (!book) book = (await q(sb.from('bm_books').insert({ user_id: user.id, name: (user.user_metadata || {}).name || '' }).select()))[0];
    S.book = book;
    await loadData();
    subscribe();
    prefetchTracks();
  } catch (e) { toast(t('syncFail', { e: esc(e.message || e) })); }
  S.loading = false; render();
  addEventListener('focus', refreshSoon);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshSoon(); });
}
async function fetchAll(table, cols) { // page through results (Supabase returns at most 1000 rows per request)
  let out = [], from = 0;
  for (;;) {
    const rows = await q(sb.from(table).select(cols).eq('user_id', S.user.id).order('created_at').range(from, from + 999));
    out = out.concat(rows); if (rows.length < 1000) return out; from += 1000;
  }
}
async function loadData() {
  const uidv = S.user.id;
  const [book, lessons, logs, states, tracks] = await Promise.all([
    q(sb.from('bm_books').select('*').eq('user_id', uidv)),
    q(sb.from('bm_lessons').select('*').eq('user_id', uidv).order('date')),
    fetchAll('bm_logs', 'id,task_id,day,stage,verse,created_at'),
    q(sb.from('bm_task_state').select('*').eq('user_id', uidv)),
    q(sb.from('bm_tracks').select('*').eq('user_id', uidv)),
  ]);
  if (book[0]) S.book = book[0];
  S.text = await loadText(S.book.parashah);
  S.lessons = lessons; S.logs = logs;
  S.taskState = Object.fromEntries(states.map(x => [x.task_id, { stage: x.stage, mastered: x.mastered || [] }]));
  S.tracks = Object.fromEntries(tracks.map(r => [r.key, r]));
}
function subscribe() { // the tutor's and the student's devices stay in sync during the lesson
  if (S.channel) { sb.removeChannel(S.channel); S.channel = null; }
  const ch = sb.channel('bm-' + S.user.id);
  ['bm_books', 'bm_logs', 'bm_lessons', 'bm_task_state', 'bm_tracks'].forEach(table =>
    ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: 'user_id=eq.' + S.user.id }, refreshSoon));
  S.channel = ch.subscribe();
}
let refreshT = null;
function refreshSoon() {
  clearTimeout(refreshT);
  refreshT = setTimeout(async () => {
    if (!S.book) return;
    if (todayKey() !== TODAY) TODAY = todayKey();
    try { await loadData(); softRender(); } catch (e) { /* offline: keep what we have */ }
  }, 500);
}
// don't redraw under someone's fingers: wait while they type or record
function softRender() {
  const a = document.activeElement;
  if (UI.recKey || UI.uploading || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'range')) { clearTimeout(softRender.t); softRender.t = setTimeout(softRender, 1500); return; }
  render();
}

// ───────────────────────── domain helpers
const first = x => String(x || '').split(' ')[0];
const currentLesson = (ls = S.lessons) => { const past = ls.filter(l => l.date <= TODAY); return past[past.length - 1] || ls[0]; };
const prevLesson = () => { const ls = S.lessons.filter(l => l.date < TODAY); return ls[ls.length - 1]; };
const findTask = id => { for (const l of S.lessons) { const x = (l.tasks || []).find(k => k.id === id); if (x) return { task: x, lesson: l }; } return {}; };
const reps = (tid, date, logs = S.logs) => logs.filter(l => l.task_id === tid && (!date || l.day === date)).length;
const taskDone = (x, date = TODAY) => x.type === 'verses' ? (p => p.max > 0 && p.got >= p.max)(verseTaskProgress(x, date)) : x.freq === 'once' ? reps(x.id) > 0 : reps(x.id, date) >= x.target;
function lessonDays(L) { const d = []; for (let i = 1; i <= 7; i++) { const x = addDays(L.date, i); if (x > TODAY) break; d.push(x); } return d; }
function weekPct(L, logs = S.logs) {
  if (!L) return 0; const days = lessonDays(L); let got = 0, max = 0;
  (L.tasks || []).forEach(x => {
    if (x.type === 'verses') days.forEach(d => { const pr = verseTaskProgress(x, d, logs); max += 1; got += pr.max ? pr.got / pr.max : 0; });
    else if (x.freq === 'once') { max += 1; got += reps(x.id, null, logs) > 0 ? 1 : 0; }
    else days.forEach(d => { max += 1; got += Math.min(1, reps(x.id, d, logs) / x.target); });
  });
  return max ? Math.round(got / max * 100) : 0;
}
function streak(logs = S.logs) {
  const days = new Set(logs.map(l => l.day));
  let d = days.has(TODAY) ? TODAY : addDays(TODAY, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
const learnedTaamim = () => [...new Set(S.lessons.flatMap(l => l.new_taamim || []))];
const learnedBefore = id => S.lessons.filter(l => l.date < TODAY).some(l => (l.new_taamim || []).includes(id));
// how far a verse has got, from the practice log: 1 heard · 2 sang along · 3 read alone · 4 read from the scroll
function verseLevel(v) {
  let lvl = 0;
  S.logs.forEach(l => { if (l.verse === v.key) lvl = Math.max(lvl, STAGES.findIndex(st => st.id === l.stage) + 1); });
  return lvl;
}
function taskTitle(x) {
  if (x.title) return x.title;
  if (x.type === 'taam') return t('title_taam', { list: x.taamim.map(tName).join(', ') });
  if (x.type === 'hunt') return t('title_hunt', { ref: refLabel(x.verses) });
  if (x.type === 'verses') return t(isReview(x) ? 'title_review' : 'title_verses', { ref: refLabel(x.verses) });
  return t('type_custom');
}
const ICON = { taam: '🎵', hunt: '🔍', verses: '📖', custom: '✅' };

// Verse tasks: every verse in the range gets the same daily sequence, e.g. {listen: 4, along: 4, solo: 10}.
// (Tasks saved before sequences existed read as target× each of listen/along/solo, or scroll for reviews.)
function planOf(x) {
  if (x.plan) return x.plan;
  const n = x.target || 3;
  return x.startStage === 'scroll' ? { scroll: n } : { listen: n, along: n, solo: n };
}
const stepsOf = x => STAGES.filter(st => (planOf(x)[st.id] || 0) > 0);
const isReview = x => x.type === 'verses' && stepsOf(x).length > 0 && stepsOf(x).every(st => st.id === 'scroll');
const planSummary = x => stepsOf(x).map(st => `<span class="plan-step">${st.icon} ${sLabel(st)} ×${planOf(x)[st.id]}</span>`).join(`<span class="plan-arrow">${isHe() ? '←' : '→'}</span>`);
const vreps = (x, vk, mode, day = TODAY) => S.logs.filter(l => l.task_id === x.id && l.verse === vk && l.stage === mode && l.day === day).length;
const verseDoneToday = (x, v) => stepsOf(x).every(st => vreps(x, v.key, st.id) >= planOf(x)[st.id]);
const nextStep = (x, v) => stepsOf(x).find(st => vreps(x, v.key, st.id) < planOf(x)[st.id]) || stepsOf(x)[stepsOf(x).length - 1];
function verseTaskProgress(x, day = TODAY, logs = S.logs) {
  const plan = planOf(x); const L = logs.filter(l => l.task_id === x.id && l.day === day); let got = 0, max = 0;
  slice(S.text, x.verses).forEach(v => stepsOf(x).forEach(st => {
    const need = plan[st.id]; max += need; got += Math.min(need, L.filter(l => l.verse === v.key && l.stage === st.id).length);
  }));
  return { got, max };
}

// Phrases: ta'amim recorded the way they are sung together. Stored on the notebook (bm_books.taam_groups).
const PRESET_PHRASES = [
  ['mercha', 'tipcha', 'munach', 'etnachta'], ['mercha', 'tipcha', 'mercha', 'sofpasuk'],
  ['qadma', 'mahpach', 'pashta', 'zakefkatan'], ['mercha', 'tevir'], ['darga', 'tevir'],
  ['munach', 'revia'], ['munach', 'zarqa', 'munach', 'segol'], ['qadma', 'geresh'],
];
const phrases = () => (S.book && S.book.taam_groups) || [];
const samePhrase = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const phraseHe = ids => ids.map(id => TAAM[id].he).join(' ');
const phraseGlyphs = ids => ids.map(glyph).join(' ');
const phrasesFor = ids => phrases().filter(g => g.taamim.some(id => ids.includes(id)));
async function savePhrases(list) { await updateBook({ taam_groups: list }); }

// ───────────────────────── tracks (recordings)
const trackKey = (kind, id) => kind === 'taam' ? `taam:${id}` : kind === 'group' ? `group:${id}` : kind === 'verse' ? `verse:${S.text.book} ${id}` : `task:${id}`;
const URLS = {}; // storage path -> object URL
async function trackUrl(key) {
  const row = S.tracks[key]; if (!row) return null;
  if (URLS[row.path]) return URLS[row.path];
  let blob = await AudioCache.get(row.path);
  if (!blob) { const { data, error } = await sb.storage.from(CONFIG.BUCKET).download(row.path); if (error) throw error; blob = data; AudioCache.put(row.path, blob); }
  return (URLS[row.path] = URL.createObjectURL(blob));
}
async function prefetchTracks() { // so home practice works offline after the first load
  const L = currentLesson(); if (!L) return;
  const keys = (L.tasks || []).flatMap(x => x.type === 'taam' ? [...x.taamim.map(id => trackKey('taam', id)), ...phrasesFor(x.taamim).map(g => trackKey('group', g.id))]
    : x.type === 'verses' ? slice(S.text, x.verses).map(v => trackKey('verse', v.key)) : x.type === 'custom' ? [trackKey('task', x.id)] : []);
  for (const k of keys) { if (S.tracks[k]) { try { await trackUrl(k); } catch (e) { /* offline */ } } }
}
async function saveTrack(key, blob) {
  const ext = ({ 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm', 'audio/aac': 'aac' })[blob.type] || 'webm';
  const path = `${S.user.id}/${uid()}.${ext}`;
  const { error } = await sb.storage.from(CONFIG.BUCKET).upload(path, blob, { contentType: blob.type || 'audio/webm', cacheControl: '31536000' });
  if (error) throw error;
  const old = S.tracks[key];
  const row = (await q(sb.from('bm_tracks').upsert({ user_id: S.user.id, key, path, mime: blob.type, updated_at: new Date().toISOString() }).select()))[0];
  S.tracks[key] = row; AudioCache.put(path, blob); URLS[path] = URL.createObjectURL(blob);
  if (old && old.path !== path) sb.storage.from(CONFIG.BUCKET).remove([old.path]);
}
async function deleteTrack(key) {
  const row = S.tracks[key]; if (!row) return;
  await q(sb.from('bm_tracks').delete().eq('user_id', S.user.id).eq('key', key));
  delete S.tracks[key]; sb.storage.from(CONFIG.BUCKET).remove([row.path]);
}
async function playKey(key) {
  try { const u = await trackUrl(key); if (u) return Player.playUrl(u); } catch (e) { /* offline and not cached */ }
  toast(t('noTrack')); return false;
}

// ───────────────────────── play bars: native <audio> controls, filled in after each render
function playBar(key, label = '', attrs = '') {
  if (!S.tracks[key]) return `<div class="pbar empty">${label ? `<span class="pl">${label}</span>` : ''}<span class="muted small">${t('notRecorded')}</span></div>`;
  return `<div class="pbar">${label ? `<span class="pl">${label}</span>` : ''}<audio controls preload="metadata" data-track="${esc(key)}" ${attrs}></audio></div>`;
}
async function hydrateAudio() {
  for (const a of document.querySelectorAll('audio[data-track]')) {
    if (a.getAttribute('src')) continue;
    try { const u = await trackUrl(a.dataset.track); if (u && a.isConnected) { a.src = u; if (a.dataset.rate) a.playbackRate = +a.dataset.rate; } }
    catch (e) { if (a.isConnected) a.outerHTML = `<span class="muted small">${t('syncFail', { e: '' })}</span>`; }
  }
}
// one bar at a time; keep the tempo; light up the verse being heard; count a round when a passage is heard to the end
document.addEventListener('play', e => {
  const a = e.target; if (!(a instanceof HTMLMediaElement) || !a.dataset.track) return;
  document.querySelectorAll('audio').forEach(o => { if (o !== a && !o.paused) o.pause(); });
  if (a.dataset.rate) a.playbackRate = +a.dataset.rate;
  if (a.dataset.verse) { const v = document.getElementById('v-' + a.dataset.verse); if (v) v.classList.add('active'); }
}, true);
['pause', 'ended'].forEach(ev => document.addEventListener(ev, e => {
  const a = e.target; if (!(a instanceof HTMLMediaElement) || !a.dataset.verse) return;
  const v = document.getElementById('v-' + a.dataset.verse); if (v) v.classList.remove('active');
}, true));
document.addEventListener('ended', e => {
  const a = e.target; if (!(a instanceof HTMLMediaElement) || !a.dataset.repTask) return;
  const vk = a.dataset.repVerse; addRep(a.dataset.repTask, a.dataset.repStage || 'listen', vk); toast(t('plusRound'));
  if (vk) { const { task: x } = findTask(a.dataset.repTask); if (x) afterVerseStep(x, vk); }
  softRender();
}, true);

// ───────────────────────── writes
async function addRep(tid, stage, verse) {
  const row = { id: uid(), user_id: S.user.id, task_id: tid, day: TODAY, stage, ...(verse ? { verse } : {}) };
  S.logs.push({ ...row, created_at: new Date().toISOString() });
  try { await q(sb.from('bm_logs').insert(row)); } catch (e) { S.logs = S.logs.filter(l => l.id !== row.id); fail(e); render(); }
}
async function removeReps(tid, onlyLast, anyDay) {
  const mine = S.logs.filter(l => l.task_id === tid && (anyDay || l.day === TODAY));
  const kill = (onlyLast ? mine.slice(-1) : mine).map(l => l.id); if (!kill.length) return;
  const before = S.logs; S.logs = S.logs.filter(l => !kill.includes(l.id));
  try { await q(sb.from('bm_logs').delete().in('id', kill)); } catch (e) { S.logs = before; fail(e); render(); }
}
async function removeVerseRep(x, vk, mode) {
  const mine = S.logs.filter(l => l.task_id === x.id && l.verse === vk && l.stage === mode && l.day === TODAY);
  const last = mine[mine.length - 1]; if (!last) return;
  S.logs = S.logs.filter(l => l.id !== last.id);
  try { await q(sb.from('bm_logs').delete().eq('id', last.id)); } catch (e) { S.logs.push(last); fail(e); render(); }
}
// after a verse step is counted: move on to the next step, or to the next unfinished verse
function afterVerseStep(x, vk) {
  const ui = vUI(x); const vs = taskVerses(x); const v = vs.find(w => w.key === vk); if (!v) return;
  if (verseDoneToday(x, v)) {
    const next = vs.slice(vs.indexOf(v) + 1).find(w => !verseDoneToday(x, w)) || vs.find(w => !verseDoneToday(x, w));
    if (next) { toast(t('verseDoneToast', { r: verseLabel(v) })); ui.cur = next.key; } else toast(t('allVersesDone'));
    ui.mode = null;
  } else if (ui.mode && vreps(x, vk, ui.mode) >= planOf(x)[ui.mode]) ui.mode = null;
}
async function updateBook(fields) {
  Object.assign(S.book, fields);
  try { await q(sb.from('bm_books').update(fields).eq('user_id', S.user.id)); } catch (e) { fail(e); }
}

// ───────────────────────── rendering shell
function toast(msg) { const el = $('#toast'); el.innerHTML = msg; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3200); }
const chip = id => `<span class="chip" style="--c:${TAAM[id].color}"><b class="he-mark">${glyph(id)}</b>${esc(tName(id))}</span>`;
const dots = (n, target) => Array.from({ length: target }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
const route = () => (location.hash.slice(1) || '/home').split('/').filter(Boolean);
function applyLang() { document.documentElement.lang = LANG; document.documentElement.dir = isHe() ? 'rtl' : 'ltr'; document.title = t('appTitle'); }

function render() {
  const r = route(); const key = r.join('/');
  if (key !== UI.lastRoute) { stopEverything(); UI.lastRoute = key; window.scrollTo(0, 0); }
  applyLang(); renderTop();
  let html;
  try {
    if (S.loading) html = `<p class="loading">${t('loading')}</p>`;
    else if (!S.book) html = vLogin();
    else if (r[0] === 'task') html = vTask(r[1]);
    else if (r[0] === 'lesson') html = vLesson();
    else if (r[0] === 'verses') html = vVersesTab();
    else if (r[0] === 'history') html = vHistory();
    else if (r[0] === 'taamim') html = vLibrary();
    else if (r[0] === 'settings') html = vSettings();
    else html = vHome();
  } catch (e) { console.error(e); html = `<p class="card">Oops: ${esc(e.message)}</p>`; }
  $('#app').innerHTML = html;
  hydrateAudio();
  const inBook = !S.loading && !!S.book;
  document.body.classList.toggle('has-nav', inBook);
  document.body.classList.toggle('wide', r[0] === 'lesson');
  $('#bottomnav').innerHTML = !inBook ? '' : [['home', '🏠'], ['lesson', '🧑‍🏫'], ['verses', '📜'], ['taamim', '🎵'], ['history', '🗓️'], ['settings', '👤']]
    .map(([k, i]) => `<a href="#/${k}" class="${(r[0] || 'home') === k || (k === 'home' && r[0] === 'task') ? 'active' : ''}"><span>${i}</span>${t('nav_' + (k === 'settings' ? 'profile' : k))}</a>`).join('');
}
function renderTop() {
  const b = S.book;
  $('#topbar').innerHTML = `
    <a class="brand" href="#/home"><img src="icon-192.png" alt="" class="logo">${t('brand')}</a>
    ${b && b.name ? `<span class="who static" dir="auto">${esc(b.name)}</span>` : ''}
    <div class="top-end">
      <button class="lang-btn" id="inst" data-act="install" hidden></button>
      <button class="lang-btn" data-act="lang" title="Language / שפה">${isHe() ? 'EN' : 'עב'}</button>
      ${b ? `<button class="avatar-btn" data-act="logout" title="${t('logout')}">⏏</button>` : ''}
    </div>`;
  installRefresh();
}
function stopEverything() { Player.stop(); UI.playing = false; clearInterval(UI.recTimer); if (Rec.active()) Rec.stop(); UI.recKey = null; }

// ───────────────────────── login: one name, one password
function vLogin() {
  const up = UI.authMode === 'up';
  return `<form class="auth" id="authf" novalidate>
    <div class="auth-hero"><img src="icon-192.png" alt="" class="logo-lg"><h1>${t('brand')}</h1><p class="muted">${t('welcomeTag')}</p></div>
    <div class="card form">
      <label>${t('name')}<input id="a-name" autocomplete="username" autocapitalize="words" spellcheck="false" dir="auto">${up ? `<span class="hint">${t('nameHint')}</span>` : ''}</label>
      <label>${t('password')}<input id="a-pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" dir="ltr">${up ? `<span class="hint">${t('pwHint')}</span>` : ''}</label>
      <p class="err" role="alert">${esc(UI.authErr)}</p>
      <button class="btn primary full" type="submit">${up ? t('signUp') : t('signIn')}</button>
      <button class="linkbtn center" type="button" data-act="auth-mode">${up ? t('haveAccount') : t('noAccount')}</button>
    </div>
    <p class="credit">${t('credit')}</p></form>`;
}
async function submitAuth(e) {
  e.preventDefault();
  const up = UI.authMode === 'up';
  const name = normName($('#a-name').value), pw = $('#a-pass').value;
  const err = m => { UI.authErr = m; const el = $('.auth .err'); if (el) el.textContent = m; };
  if (name.length < 2) return err(t('needName'));
  if (pw.length < 6) return err(t('badPw'));
  const btn = $('#authf button[type=submit]'); btn.disabled = true; err('');
  const email = await nameToEmail(name);
  const r = up ? await sb.auth.signUp({ email, password: pw, options: { data: { name } } })
               : await sb.auth.signInWithPassword({ email, password: pw });
  btn.disabled = false;
  if (r.error) { const m = r.error.message || ''; return err(/already|registered|exists/i.test(m) ? t('taken') : /invalid login|credentials/i.test(m) ? t('wrongLogin') : m); }
  if (!r.data.session) return err(t('confirmOn'));
  UI.authErr = ''; location.hash = '#/home'; await startSession(r.data.session.user);
}

// ───────────────────────── home
function vHome() {
  const p = S.book; const L = currentLesson(); const sName = first(p.name);
  const next = L ? addDays(L.date, 7) : null;
  const doneToday = L ? (L.tasks || []).filter(x => taskDone(x)).length : 0;
  const par = PAR[p.parashah];
  return `
  <section class="hero">
    <div class="hero-top">
      <div><div class="eyebrow">${fmt(TODAY, { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1>${sName ? t('shalom', { name: `<bdi>${esc(sName)}</bdi>` }) : t('shalomAnon')}</h1></div>
      <a class="parashah-badge" href="#/settings"><span class="he">פרשת ${par ? par.he : ''}</span>${isHe() ? '' : `<span>${esc(parName(p.parashah))}</span>`}</a>
    </div>
    <div class="stats">
      <div class="stat"><b>${p.bm_date ? diffDays(TODAY, p.bm_date) : '—'}</b><span>${t('daysToBM')}</span></div>
      <div class="stat"><b>🔥 ${streak()}</b><span>${t('dayStreak')}</span></div>
      <div class="stat"><b>${weekPct(L)}%</b><span>${t('weekPracticed')}</span></div>
    </div>
  </section>
  ${weekStrip()}
  ${L && L.notes ? `<div class="card feedback"><div class="eyebrow">${t('lastNotes', { d: fmt(L.date) })}</div><p dir="auto">${esc(L.notes)}</p></div>` : ''}
  ${L ? `
  <div class="sec-head"><h2>${t('todaysPractice')}</h2><span class="muted small">${t('doneOf', { n: doneToday, m: (L.tasks || []).length })}</span></div>
  <div class="cards">${(L.tasks || []).map(taskCard).join('')}</div>
  <div class="next-lesson">📅 ${t('nextLesson')}: <b>${next === TODAY ? t('today') : next < TODAY ? t('toSchedule') : fmt(next)}</b></div>` : `<p class="card">${t('noLessons')}</p>`}`;
}
function weekStrip() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i - 6));
  return `<div class="week">${days.map(d => {
    const n = S.logs.filter(l => l.day === d).length;
    return `<div class="day ${n ? 'on' : ''} ${d === TODAY ? 'today' : ''}"><span>${wd(d)}</span><i>${n ? '✓' : d === TODAY ? '•' : ''}</i></div>`;
  }).join('')}</div>`;
}
function taskCard(x) {
  const r = reps(x.id, TODAY); const done = taskDone(x);
  let sub = '';
  if (x.type === 'taam' || x.type === 'hunt') sub = `<div class="chips">${x.taamim.map(chip).join('')}</div>`;
  if (x.type === 'verses') sub = `<div class="plan-line small">${planSummary(x)}</div>`;
  if (x.type === 'custom' && x.desc) sub = `<div class="muted small" dir="auto">${esc(x.desc)}</div>`;
  const vp = x.type === 'verses' ? verseTaskProgress(x) : null;
  const prog = vp ? `<span class="pill ${done ? 'ok' : vp.got ? 'cur' : ''}">${vp.max ? Math.round(vp.got / vp.max * 100) : 0}%</span>`
    : x.freq === 'once' ? `<span class="pill ${done ? 'ok' : ''}">${done ? t('done') : t('once')}</span>` : `<div class="dots">${dots(r, x.target)}</div>`;
  return `<a class="task-card ${done ? 'done' : ''}" href="#/task/${x.id}">
    <div class="ticon ${x.type}">${ICON[x.type]}</div>
    <div class="tbody"><div class="ttype">${t('type_' + x.type)}</div><div class="ttitle" dir="auto">${esc(taskTitle(x))}</div>${sub}</div>
    <div class="tprog">${prog}</div></a>`;
}

// ───────────────────────── task page
function roundsCtl(x) {
  if (x.type === 'verses') {
    const pr = verseTaskProgress(x); const pct = pr.max ? Math.round(pr.got / pr.max * 100) : 0;
    return `<div class="rounds"><div class="meter grow"><div style="width:${pct}%;background:var(--green)"></div></div><span class="rcount">${t('stepsToday', { n: pr.got, m: pr.max })}</span></div>`;
  }
  if (x.freq === 'once') {
    const d = reps(x.id) > 0;
    return `<div class="rounds"><span class="pill ${d ? 'ok' : ''}">${d ? t('done') : t('notYet')}</span><button class="btn small ghost" data-act="once-toggle" data-task="${x.id}">${d ? t('undo') : t('markDone')}</button></div>`;
  }
  const n = reps(x.id, TODAY);
  return `<div class="rounds"><div class="dots big">${dots(n, x.target)}</div><span class="rcount">${t('roundsToday', { n, target: x.target })}</span>
    <div class="stepper"><button data-act="rep-minus" data-task="${x.id}" ${n ? '' : 'disabled'} aria-label="−1">−</button><button class="plus" data-act="rep-plus" data-task="${x.id}">＋ ${t('didRound')}</button></div>
    ${n ? `<button class="linkbtn" data-act="rep-clear" data-task="${x.id}">${t('clearToday')}</button>` : ''}</div>`;
}
function vTask(id) {
  const { task: x, lesson: L } = findTask(id);
  if (!x) return `<a class="back" href="#/home">${t('back')}</a><p class="card">—</p>`;
  const body = { taam: vTaamTask, hunt: vHunt, verses: vVerses, custom: vCustom }[x.type](x);
  return `<a class="back" href="#/home">${t('back')}</a>
  <div class="task-head"><div class="ticon ${x.type} lg">${ICON[x.type]}</div>
    <div class="grow"><div class="eyebrow">${t('type_' + x.type)} · ${t('lessonOf', { d: fmt(L.date) })}</div><h1>${esc(taskTitle(x))}</h1></div></div>
  ${roundsCtl(x)}${body}`;
}
function textPanel(verses, { tikkun = false, clickable = false, taskId = '', decor = null } = {}) {
  return `<div class="textpanel ${tikkun ? 'tikkun' : ''}" id="tp" style="--fs:${lsGet('bmFont', 34)}px">
    <div class="fs-ctl" dir="ltr"><button data-act="fs" data-d="-4">A−</button><button data-act="fs" data-d="4">A+</button></div>
    <div class="hebrew" dir="rtl" lang="he">
    ${verses.map(v => `<span class="verse" id="v-${v.i}"><span class="vnum">${heb(v.v)}</span>${v.words.map((w, wi) => {
      const key = `${v.i}:${wi}`; const d = decor ? decor(key, w) : {};
      const cls = `${d.cls || ''}${w.raw ? '' : ' no-full'}${w.plain ? '' : ' no-plain'}`;
      return `<span class="w ${cls}" id="w-${v.i}-${wi}" ${clickable && w.raw ? `data-act="hunt-tap" data-task="${taskId}" data-key="${key}"` : ''} style="${d.style || ''}"><span class="v-full">${w.raw}</span><span class="v-plain">${w.plain}</span></span>`;
    }).join(' ')}</span>${v.p ? `<span class="para para-${v.p === 'פ' ? 'p' : 's'}"></span>` : ' '}`).join('')}
    </div></div>`;
}

// ── verses task: one verse in focus (text, play bar, step counters) and the list of all verses below
function vUI(x) { return UI.verse[x.id] || (UI.verse[x.id] = { cur: null, mode: null, tempo: 1 }); }
const taskVerses = x => slice(S.text, x.verses);
function curVerse(x) { const ui = vUI(x); const vs = taskVerses(x); return vs.find(v => v.key === ui.cur) || vs.find(v => !verseDoneToday(x, v)) || vs[0]; }
function vVerses(x) {
  const ui = vUI(x); const vs = taskVerses(x); const steps = stepsOf(x); const plan = planOf(x);
  if (!vs.length || !steps.length) return `<p class="card muted">—</p>`;
  const v = curVerse(x); const idx = vs.indexOf(v);
  const mode = steps.find(st => st.id === ui.mode) || nextStep(x, v);
  const auto = mode.id === 'listen' || mode.id === 'along';
  const bar = playBar(trackKey('verse', v.key), '', `data-verse="${v.i}" data-rate="${ui.tempo}"${auto ? ` data-rep-task="${x.id}" data-rep-stage="${mode.id}" data-rep-verse="${v.key}"` : ''}`);
  return `
  <p class="plan-line">${t('planLbl')} ${planSummary(x)}</p>
  <div class="card vfocus" id="vfocus">
    <div class="vf-nav">
      <button class="btn small ghost" data-act="vf-go" data-task="${x.id}" data-v="${idx > 0 ? vs[idx - 1].key : ''}" ${idx > 0 ? '' : 'disabled'}>${t('prevV')}</button>
      <b>${t('verseN', { r: verseLabel(v) })} <span class="muted small">· ${idx + 1}/${vs.length}</span></b>
      <button class="btn small ghost" data-act="vf-go" data-task="${x.id}" data-v="${idx < vs.length - 1 ? vs[idx + 1].key : ''}" ${idx < vs.length - 1 ? '' : 'disabled'}>${t('nextV')}</button>
    </div>
    ${textPanel([v], { tikkun: mode.id === 'scroll' })}
    ${bar}
    <div class="prow">${mode.id === 'scroll' ? `<button class="btn small" data-act="peek">${t('peek')}</button>` : ''}
      <label class="tempo" dir="ltr">🐢 <input type="range" min="0.6" max="1.3" step="0.05" value="${ui.tempo}" data-bind="tempo" data-task="${x.id}"> 🐇</label></div>
    <p class="stage-desc">${mode.icon} ${sDesc(mode)}</p>
    <div class="steps">${steps.map(st => { const n = vreps(x, v.key, st.id), need = plan[st.id]; return `<div class="stepc ${st.id === mode.id ? 'on' : ''} ${n >= need ? 'met' : ''}">
      <button class="stepc-main" data-act="vs-mode" data-task="${x.id}" data-mode="${st.id}"><span class="si">${n >= need ? '✓' : st.icon}</span><span>${sLabel(st)}</span><b>${n}/${need}</b></button>
      <div class="stepper sm"><button data-act="vs-minus" data-task="${x.id}" data-mode="${st.id}" ${n ? '' : 'disabled'} aria-label="−1">−</button><button class="plus" data-act="vs-plus" data-task="${x.id}" data-mode="${st.id}" aria-label="+1">＋</button></div>
    </div>`; }).join('')}</div>
  </div>
  <div class="card vlist">${vs.map(w => { const done = verseDoneToday(x, w); return `<button class="vrow2 ${w === v ? 'cur' : ''} ${done ? 'done' : ''}" data-act="vf-go" data-task="${x.id}" data-v="${w.key}">
    <span class="vl">${done ? '✓ ' : ''}${verseLabel(w)}</span><span class="vt" lang="he" dir="rtl">${esc(strip(w.t).split(' ').slice(0, 5).join(' '))}…</span>
    <span class="vc">${steps.map(st => `<i class="${vreps(x, w.key, st.id) >= plan[st.id] ? 'm' : ''}">${st.icon}${vreps(x, w.key, st.id)}/${plan[st.id]}</i>`).join('')}${S.tracks[trackKey('verse', w.key)] ? '' : ' <i class="norec">🎙✗</i>'}</span></button>`; }).join('')}</div>`;
}

// ── ta'am task
function vTaamTask(x) {
  const qz = UI.quiz[x.id]; const ph = phrasesFor(x.taamim);
  return `
  <div class="taam-grid">${x.taamim.map(id => { const tm = TAAM[id]; return `
    <div class="taam-card" style="--c:${tm.color}">
      <div class="tglyph" lang="he">${glyph(id)}</div>
      <div class="tnames"><b lang="he">${tm.he}</b>${isHe() ? '' : `<span>${esc(tm.en)}</span>`}<em>${tm.kind === 'disj' ? t('stopKind') : t('connKind')} · ${t('inText', { n: countIn(id) })}</em></div>
      ${playBar(trackKey('taam', id))}
    </div>`; }).join('')}</div>
  ${ph.length ? `<div class="card"><h3>${t('phrasesInTask')}</h3>${ph.map(g => `<div class="phrase"><div class="ph-text"><b lang="he" class="ph-glyphs">${phraseGlyphs(g.taamim)}</b><span lang="he" dir="rtl">${phraseHe(g.taamim)}</span></div>${playBar(trackKey('group', g.id))}</div>`).join('')}</div>` : ''}
  <div class="card quiz">
    <h3>${t('earQuiz')}</h3>
    ${!qz ? (quizPool(x).length < 2 ? `<p class="muted">${t('quizNeedRec')}</p>` : `<p class="muted">${t('quizIntro')}</p><button class="btn primary" data-act="quiz-start" data-task="${x.id}">${t('startQuiz')}</button>`)
      : qz.i >= qz.qs.length ? `<p class="quiz-score">${t('youGot', { s: qz.score, n: qz.qs.length })} ${qz.score === qz.qs.length ? t('perfect') : qz.score >= 3 ? t('nice') : t('keepGoing')}</p><button class="btn" data-act="quiz-start" data-task="${x.id}">${t('playAgainQuiz')}</button>`
      : `<div class="quiz-q"><span class="muted small">${t('questionOf', { i: qz.i + 1, n: qz.qs.length })}</span><button class="btn small" data-act="quiz-replay" data-task="${x.id}">${t('replay')}</button></div>
         <div class="quiz-opts">${qz.pool.map(id => { const right = id === qz.qs[qz.i]; const cls = qz.picked ? (right ? 'right' : id === qz.picked ? 'wrong' : '') : ''; return `<button class="qopt ${cls}" data-act="quiz-pick" data-task="${x.id}" data-id="${id}" ${qz.picked ? 'disabled' : ''}><b lang="he">${glyph(id)}</b>${esc(tName(id))}</button>`; }).join('')}</div>
         ${qz.picked ? `<button class="btn primary" data-act="quiz-next" data-task="${x.id}">${qz.i + 1 < qz.qs.length ? t('next') : t('seeScore')}</button>` : ''}`}
  </div>`;
}
// the quiz only uses ta'amim that have a recording: the task's own first, topped up with other learned ones
function quizPool(x) {
  const has = id => !!S.tracks[trackKey('taam', id)];
  const pool = x.taamim.filter(has); const extra = learnedTaamim().filter(id => has(id) && !pool.includes(id));
  while (pool.length < 4 && extra.length) pool.push(extra.splice(Math.floor(Math.random() * extra.length), 1)[0]);
  return pool;
}

// ── hunt task
function huntUI(x) { return UI.hunt[x.id] || (UI.hunt[x.id] = { target: x.taamim[0], marks: {}, checked: false }); }
function huntStats(x) {
  const h = huntUI(x); const vs = taskVerses(x);
  return x.taamim.map(id => {
    const should = []; vs.forEach(v => v.words.forEach((w, wi) => { if (w.taamim.includes(id)) should.push(`${v.i}:${wi}`); }));
    const marked = h.marks[id] || [];
    return { id, total: should.length, found: marked.filter(k => should.includes(k)).length, wrong: marked.filter(k => !should.includes(k)).length, marked: marked.length };
  });
}
function vHunt(x) {
  const h = huntUI(x); const stats = huntStats(x);
  const decor = (key, w) => {
    const by = x.taamim.filter(id => (h.marks[id] || []).includes(key));
    if (!h.checked) return by.length ? { cls: 'marked', style: `--mc:${TAAM[by[by.length - 1]].color}` } : {};
    const should = x.taamim.filter(id => w.taamim.includes(id));
    if (by.some(id => !w.taamim.includes(id))) return { cls: 'bad' };
    const missed = should.filter(id => !by.includes(id));
    if (missed.length) return { cls: 'miss', style: `--mc:${TAAM[missed[0]].color}` };
    if (by.length) return { cls: 'ok', style: `--mc:${TAAM[by[0]].color}` };
    return {};
  };
  const perfect = stats.every(s => s.found === s.total && !s.wrong);
  return `
  <p class="stage-desc">${t('huntIntro', { ref: refLabel(x.verses) })}</p>
  <div class="hunt-targets">${stats.map(s => `<button class="htarget ${h.target === s.id ? 'on' : ''}" style="--c:${TAAM[s.id].color}" data-act="hunt-target" data-task="${x.id}" data-id="${s.id}">
    <b lang="he">${glyph(s.id)}</b><span>${esc(tName(s.id))}</span><em>${h.checked ? `${s.found}/${s.total}${s.wrong ? ` · ${s.wrong}✗` : ''}` : s.marked}</em></button>`).join('')}</div>
  ${textPanel(taskVerses(x), { clickable: true, taskId: x.id, decor })}
  <div class="master-row">${!h.checked ? `<button class="btn primary" data-act="hunt-check" data-task="${x.id}">${t('check')}</button>`
    : `${perfect ? `<span class="pill ok big">${t('perfectHunt')}</span>` : `<span class="muted small">${t('huntLegend')}</span>`}<button class="btn" data-act="hunt-reset" data-task="${x.id}">${t('tryAgain')}</button>`}</div>`;
}

// ── custom task
function vCustom(x) {
  const has = !!S.tracks[trackKey('task', x.id)];
  return `<div class="card"><p dir="auto">${esc(x.desc || t('customDefault'))}</p>
    ${has ? `<div class="eyebrow">${t('tutorAudio')}</div>${playBar(trackKey('task', x.id))}` : ''}</div>`;
}

// ───────────────────────── lesson workspace (review last week → plan next week)
const draftKey = () => 'bmDraft-' + S.user.id;
function draft() {
  let d = lsGet(draftKey(), null);
  const todayL = S.lessons.find(l => l.date === TODAY);
  if (d && d.day !== TODAY) d = null; // drafts are for today's lesson only
  if (!d) {
    const [r0, r1] = readingRange(S.book, S.text);
    if (todayL) d = { day: TODAY, editingId: todayL.id, from: todayL.verses_from || r0, to: todayL.verses_to || r0, taamim: [...(todayL.new_taamim || [])], notes: todayL.notes || '', tasks: (todayL.tasks || []).map(x => ({ ...x })) };
    else {
      const ends = S.lessons.flatMap(l => (l.tasks || []).filter(x => x.type === 'verses' && !isReview(x)).map(x => S.text.idx[x.verses[1]])).filter(i => i != null);
      const rv = readingVerses(); const lastI = rv[rv.length - 1].i;
      const startI = Math.min(ends.length ? Math.max(...ends) + 1 : rv[0].i, lastI);
      d = { day: TODAY, editingId: null, from: S.text.verses[startI].key, to: S.text.verses[Math.min(startI + 2, lastI)].key, taamim: [], notes: '', tasks: [] };
    }
    lsSet(draftKey(), d);
  }
  return d;
}
const saveDraft = d => lsSet(draftKey(), d);
const suggestTaamim = d => [...new Set(slice(S.text, [d.from, d.to]).flatMap(v => v.words.flatMap(w => w.taamim)))].filter(id => !learnedBefore(id) && !d.taamim.includes(id));
function suggestTasks(d) {
  const [r0] = readingRange(S.book, S.text);
  const out = [];
  if (d.taamim.length) {
    out.push({ id: shortId(), type: 'taam', taamim: [...d.taamim], target: 3, freq: 'daily' });
    const huntFrom = S.text.verses[Math.max(S.text.idx[r0], S.text.idx[d.to] - 9)].key;
    out.push({ id: shortId(), type: 'hunt', taamim: [...d.taamim], verses: [huntFrom, d.to], target: 1, freq: 'once' });
  }
  out.push({ id: shortId(), type: 'verses', verses: [d.from, d.to], plan: { listen: 3, along: 3, solo: 3 }, freq: 'daily' });
  const fi = S.text.idx[d.from], ri = S.text.idx[r0];
  if (fi > ri) out.push({ id: shortId(), type: 'verses', verses: [r0, S.text.verses[fi - 1].key], plan: { scroll: 1 }, freq: 'daily' });
  return out;
}
function vLesson() {
  const p = S.book; const prev = prevLesson(); const d = draft();
  const sugg = suggestTaamim(d); const groups = [...new Set(TAAMIM.map(x => x.group))];
  const rv = readingVerses(); const opts = sel => rv.map(v => `<option value="${v.key}" ${v.key === sel ? 'selected' : ''}>${verseLabel(v)} · ${esc(strip(v.t).split(' ').slice(0, 3).join(' '))}</option>`).join('');
  return `<div class="t-head"><div><div class="eyebrow"><bdi>${esc(p.name)}</bdi> · ${esc(parName(p.parashah))}</div><h1 class="page-title">${t('lessonTitle', { date: fmt(TODAY, { weekday: 'long', day: 'numeric', month: 'long' }) })}</h1></div></div>
  <section class="step"><div class="step-head"><span class="step-n">1</span><h2>${t('step1')}</h2>${prev ? `<span class="muted small">${t('lessonOf', { d: fmt(prev.date) })} · ${weekPct(prev)}% · 🔥 ${streak()}</span>` : ''}</div>
    ${prev ? `<p class="muted small">${t('reviewIntro')}</p><div class="t-grid">
      <div class="card span2">${heatmap(prev)}</div>
      <div class="card"><h2>${t('verseProgress')}</h2>${verseProgress()}</div>
      ${prev.notes ? `<div class="card"><h2>📝</h2><p class="notes" dir="auto">${esc(prev.notes)}</p></div>` : ''}
    </div>` : `<p class="card muted">${t('noPrev')}</p>`}
  </section>
  <section class="step"><div class="step-head"><span class="step-n">2</span><h2>${t('step2')}</h2></div>
    ${d.editingId ? `<div class="banner">${t('editingToday')}</div>` : ''}
    <div class="card form">
      <div class="row wrap"><label class="grow">${t('newVerses')} · ${t('fromVerse')}<select data-bind="d.from">${opts(d.from)}</select></label>
      <label class="grow">${t('toVerse')}<select data-bind="d.to">${opts(d.to)}</select></label></div>
      <div class="lbl">${t('newTaamim')} ${sugg.length ? `<button class="btn small ghost" data-act="d-sugg-taam">${t('suggestTaam', { ref: refLabel([d.from, d.to]), list: sugg.map(tName).join(', ') })}</button>` : ''}</div>
      ${groups.map(g => `<div class="pick-group"><span class="muted small">${esc(gName(g))}</span><div class="chips">${TAAMIM.filter(x => x.group === g).map(x => { const was = learnedBefore(x.id); return `<button class="chip pick ${d.taamim.includes(x.id) ? 'on' : ''} ${was ? 'learned' : ''}" style="--c:${x.color}" data-act="d-taam" data-id="${x.id}"><b class="he-mark">${glyph(x.id)}</b>${esc(tName(x.id))}${was ? ' ✓' : ''}</button>`; }).join('')}</div></div>`).join('')}
      <label>${t('notes')}<textarea data-bind="d.notes" dir="auto" rows="3" placeholder="${esc(t('notesPh'))}">${esc(d.notes)}</textarea></label>
    </div>
    <div class="card">
      <div class="sec-head"><h2>${t('tasksWeek')}</h2><div class="row wrap"><button class="btn small" data-act="d-suggest">${t('buildWeek')}</button><button class="btn small ghost" data-act="d-add">${t('addCustom')}</button></div></div>
      ${d.tasks.length ? `<div class="btasks">${d.tasks.map((x, i) => builderTask(x, i)).join('')}</div>` : `<p class="muted">${t('buildHint')}</p>`}
      <div class="master-row"><button class="btn primary" data-act="d-save">${d.editingId ? t('updateWeek') : t('saveWeek')}</button></div>
    </div>
  </section>`;
}
function verseProgress() {
  const rv = readingVerses();
  return `<div class="vgrid">${rv.map(v => { const lvl = verseLevel(v); return `<span class="vchip l${lvl}" title="${esc(t('lvl' + lvl))}">${verseLabel(v)}</span>`; }).join('')}</div>
    <div class="legend">${[0, 1, 2, 3, 4].map(l => `<span class="vchip l${l} sw"></span>${t('lvl' + l)}`).join(' ')}</div>`;
}
function builderTask(x, i) {
  let tracks = '';
  if (x.type === 'taam') tracks = x.taamim.map(id => trackRow(trackKey('taam', id), `<span class="he-mark" lang="he">${glyph(id)}</span> ${esc(tName(id))}`)).join('')
    + phrasesFor(x.taamim).map(g => trackRow(trackKey('group', g.id), `<span class="he-mark" lang="he">${phraseGlyphs(g.taamim)}</span>`, `<span lang="he" dir="rtl">${phraseHe(g.taamim)}</span>`)).join('');
  if (x.type === 'verses') {
    const rv = readingVerses(); const plan = planOf(x); const vs = slice(S.text, x.verses);
    const opts = sel => rv.map(v => `<option value="${v.key}" ${v.key === sel ? 'selected' : ''}>${verseLabel(v)} · ${esc(strip(v.t).split(' ').slice(0, 3).join(' '))}</option>`).join('');
    const recd = vs.filter(v => S.tracks[trackKey('verse', v.key)]).length;
    tracks = `<div class="vplan">
      <div class="row wrap"><label class="grow">${t('fromVerse')}<select data-bind="dt.vfrom" data-i="${i}">${opts(x.verses[0])}</select></label><label class="grow">${t('toVerse')}<select data-bind="dt.vto" data-i="${i}">${opts(x.verses[1])}</select></label></div>
      <div class="plan-inputs">${STAGES.map(st => `<label class="tgt">${st.icon} ${sLabel(st)} ×<input type="number" min="0" max="30" data-bind="dt.plan.${st.id}" data-i="${i}" value="${plan[st.id] || 0}"></label>`).join('')}<span class="muted small">${t('perVersePerDay')}</span></div>
      <div class="muted small">🎙 ${t('recordedN', { n: recd, m: vs.length })}${recd < vs.length ? ` · <a href="#/verses">${t('openVersesTab')}</a>` : ''}</div></div>`;
  }
  if (x.type === 'custom') tracks = trackRow(trackKey('task', x.id), '🎧', '');
  const meta = [t('type_' + x.type), x.verses && x.type !== 'verses' ? refLabel(x.verses) : ''].filter(Boolean).join(' · ');
  return `<div class="btask">
    <div class="btask-top"><span class="ticon ${x.type}">${ICON[x.type]}</span>
      <div class="grow">${x.type === 'custom' ? `<input data-bind="dt.title" data-i="${i}" value="${esc(x.title || '')}" placeholder="${esc(t('taskTitlePh'))}">` : `<b>${esc(taskTitle(x))}</b>`}<div class="muted small">${meta}</div>
        ${x.type === 'custom' ? `<input data-bind="dt.desc" data-i="${i}" value="${esc(x.desc || '')}" placeholder="${esc(t('instructions'))}">` : ''}</div>
      ${x.type === 'verses' ? '' : x.freq === 'daily' ? `<label class="tgt">×<input type="number" min="1" max="10" data-bind="dt.target" data-i="${i}" value="${x.target}">${t('perDay')}</label>` : `<span class="pill">${t('once')}</span>`}
      <button class="icon-btn" data-act="d-del" data-i="${i}" aria-label="✕">✕</button></div>
    ${tracks ? `<div class="btracks">${tracks}</div>` : ''}
  </div>`;
}
function trackRow(key, label, sub = '') {
  const has = !!S.tracks[key]; const recNow = UI.recKey === key; const up = UI.uploading === key;
  return `<div class="track ${recNow ? 'is-rec' : ''}">
    <div class="track-head"><div class="grow"><b>${label}</b>${sub ? `<div class="muted small">${sub}</div>` : ''}</div>
      ${up ? `<span class="pill cur">${t('uploading')}</span>` : ''}
      <button class="btn small rec ${recNow ? 'recording' : ''}" data-act="tr-rec" data-key="${esc(key)}">${recNow ? t('stop') : t('record')}</button>
      <label class="btn small ghost">${t('upload')}<input type="file" accept="audio/*" data-upload="${esc(key)}" hidden></label>
      ${has ? `<button class="icon-btn" data-act="tr-del" data-key="${esc(key)}" aria-label="🗑">🗑</button>` : ''}</div>
    ${recNow ? `<div class="recbar"><span class="dot"></span><span class="rtime" data-rtime>0:00</span><span class="meter-rec"><i data-meter></i></span></div>` : playBar(key)}
  </div>`;
}
function heatmap(L) {
  const days = lessonDays(L);
  if (!days.length) return `<p class="muted">${t('noDays')}</p>`;
  return `<div class="heat-wrap"><table class="heat"><thead><tr><th></th>${days.map(d => `<th class="${d === TODAY ? 'today' : ''}">${wd(d)}<br><span>${fmt(d, { day: 'numeric', month: 'numeric' })}</span></th>`).join('')}</tr></thead><tbody>
  ${(L.tasks || []).map(x => `<tr><td class="tname"><a href="#/task/${x.id}">${ICON[x.type]} ${esc(taskTitle(x))}</a><span class="muted small">${x.type === 'verses' ? planSummary(x) : x.freq === 'once' ? t('once') : `${x.target}×${t('perDay')}`}</span></td>
    ${days.map(d => { const n = reps(x.id, d);
      if (x.type === 'verses') { const pr = verseTaskProgress(x, d); const f = pr.max ? pr.got / pr.max : 0; return `<td><span class="cell l${f === 0 ? 0 : f >= 1 ? 3 : f >= .5 ? 2 : 1}">${f ? Math.round(f * 100) : ''}</span></td>`; }
      if (x.freq === 'once') return `<td><span class="cell ${n ? 'l3' : 'l0'}">${n ? '✓' : ''}</span></td>`;
      const lvl = n === 0 ? 0 : n >= x.target ? 3 : n / x.target >= .5 ? 2 : 1; return `<td><span class="cell l${lvl}">${n || ''}</span></td>`; }).join('')}</tr>`).join('')}
  </tbody></table></div><div class="legend"><span class="cell l0"></span>${t('none')} <span class="cell l1"></span>${t('started')} <span class="cell l2"></span>${t('half')} <span class="cell l3"></span>${t('met')}</div>`;
}

// ───────────────────────── history / library / settings
function vVersesTab() {
  const rv = readingVerses(); const L = currentLesson();
  const week = new Set(((L && L.tasks) || []).filter(x => x.type === 'verses').flatMap(x => taskVerses(x).map(v => v.key)));
  if (UI.versesWeek == null) UI.versesWeek = week.size > 0;
  const list = UI.versesWeek && week.size ? rv.filter(v => week.has(v.key)) : rv;
  const recd = list.filter(v => S.tracks[trackKey('verse', v.key)]).length;
  const chapters = [...new Set(list.map(v => v.c))];
  return `<div class="t-head"><div><h1 class="page-title">${t('versesTitle')}</h1><p class="muted">${t('versesIntro')}</p></div>
    ${week.size ? `<div class="seg-btns"><button class="${UI.versesWeek ? 'on' : ''}" data-act="vt-week" data-v="1">${t('weekOnly')}</button><button class="${UI.versesWeek ? '' : 'on'}" data-act="vt-week" data-v="0">${t('showAll')}</button></div>` : ''}</div>
  <p class="muted small">${t('recordedN', { n: recd, m: list.length })}</p>
  ${chapters.map(c => `<h3 class="group">${t('chapterN', { c: isHe() ? heb(c) : c })}</h3><div class="card">${list.filter(v => v.c === c).map(v => verseRec(v, week.has(v.key))).join('')}</div>`).join('')}`;
}
function verseRec(v, inWeek) {
  const key = trackKey('verse', v.key); const has = !!S.tracks[key]; const recNow = UI.recKey === key; const up = UI.uploading === key;
  return `<div class="vrec ${recNow ? 'is-rec' : ''}">
    <div class="vrec-head"><b class="vl">${verseLabel(v)}</b>${inWeek && !UI.versesWeek ? `<span class="pill cur">${t('thisWeek')}</span>` : ''}
      <span class="grow"></span>${up ? `<span class="pill cur">${t('uploading')}</span>` : ''}
      ${has ? `<button class="icon-btn" data-act="mini-play" data-key="${esc(key)}" aria-label="▶">${UI.miniPlaying === key ? '■' : '▶'}</button>` : `<span class="muted small">${t('notRecorded')}</span>`}
      <button class="btn small rec ${recNow ? 'recording' : ''}" data-act="tr-rec" data-key="${esc(key)}">${recNow ? t('stop') : t('record')}</button>
      <label class="btn small ghost">${t('upload')}<input type="file" accept="audio/*" data-upload="${esc(key)}" hidden></label>
      ${has ? `<button class="icon-btn" data-act="tr-del" data-key="${esc(key)}" aria-label="🗑">🗑</button>` : ''}</div>
    <div class="vrec-text" lang="he" dir="rtl">${v.words.map(w => w.raw).filter(Boolean).join(' ')}</div>
    ${recNow ? `<div class="recbar"><span class="dot"></span><span class="rtime" data-rtime>0:00</span><span class="meter-rec"><i data-meter></i></span></div>` : ''}
  </div>`;
}
function vHistory() {
  const ls = S.lessons.slice().reverse(); const cur = currentLesson();
  return `<h1 class="page-title">${t('historyTitle')}</h1>
  ${ls.map((L, i) => `<div class="card lesson">
    <div class="lesson-head"><div><div class="eyebrow">${t('lessonN', { n: ls.length - i })}${L === cur ? ' · ' + t('current') : ''}</div><h3>${fmt(L.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h3></div><span class="pill">${t('practiced', { p: weekPct(L) })}</span></div>
    <div class="chips">${(L.new_taamim || []).map(chip).join('')}</div>
    ${L.notes ? `<p class="notes" dir="auto">📝 ${esc(L.notes)}</p>` : ''}
    <ul class="tlist">${(L.tasks || []).map(x => `<li><a href="#/task/${x.id}">${ICON[x.type]} ${esc(taskTitle(x))}</a><span class="muted small">${x.freq === 'once' ? (reps(x.id) ? '✓' : '—') : t('roundsN', { n: reps(x.id) })}</span></li>`).join('')}</ul>
  </div>`).join('') || `<p class="card">${t('noLessons')}</p>`}`;
}
function vLibrary() {
  const L = currentLesson(); const learned = learnedTaamim();
  const families = [...new Set(TAAMIM.map(x => x.group))];
  const gd = UI.phraseDraft;
  const presets = PRESET_PHRASES.filter(ids => !phrases().some(g => samePhrase(g.taamim, ids)));
  return `<h1 class="page-title">${t('taamimTitle')}</h1><p class="muted">${t('libIntro')}</p>
  <div class="sec-head"><h2>${t('phrases')}</h2>${gd ? '' : `<button class="btn small" data-act="ph-new">${t('newPhrase')}</button>`}</div>
  <p class="muted small">${t('phrasesIntro')}</p>
  ${gd ? `<div class="card phrase-builder">
    ${presets.length ? `<div class="lbl">${t('presets')}</div><div class="chips">${presets.map((ids, i) => `<button class="chip pick" data-act="ph-preset" data-i="${PRESET_PHRASES.indexOf(ids)}"><span lang="he" dir="rtl">${phraseHe(ids)}</span></button>`).join('')}</div>` : ''}
    <div class="lbl">${t('customPhrase')}</div>
    <div class="ph-draft" lang="he" dir="rtl">${gd.length ? `<b class="ph-glyphs">${phraseGlyphs(gd)}</b> <span>${phraseHe(gd)}</span>` : '…'}</div>
    <div class="chips palette">${TAAMIM.map(x => `<button class="chip pick" style="--c:${x.color}" data-act="ph-add" data-id="${x.id}"><b class="he-mark">${glyph(x.id)}</b><span lang="he">${x.he}</span></button>`).join('')}</div>
    <div class="row wrap"><button class="btn primary small" data-act="ph-save">${t('savePhrase')}</button><button class="btn ghost small" data-act="ph-clear">${t('clear')}</button><button class="btn ghost small" data-act="ph-cancel">${t('cancel')}</button></div>
  </div>` : ''}
  <div class="card">${phrases().map(g => trackRow(trackKey('group', g.id), `<span class="he-mark" lang="he">${phraseGlyphs(g.taamim)}</span>`,
      `<span lang="he" dir="rtl">${phraseHe(g.taamim)}</span> <button class="linkbtn" data-act="ph-del" data-id="${g.id}">${t('deletePhrase')}</button>`)).join('') || `<p class="muted small">—</p>`}</div>
  <h2 class="sec-head">${t('singles')}</h2>
  ${families.map(g => `<h3 class="group">${esc(gName(g))}</h3><div class="card lib">${TAAMIM.filter(x => x.group === g).map(x => {
    const status = L && (L.new_taamim || []).includes(x.id) ? [t('thisWeek'), 'cur'] : learned.includes(x.id) ? [t('learned'), 'ok'] : ['', ''];
    return trackRow(trackKey('taam', x.id), `<span class="lg" lang="he" style="color:${x.color}">${glyph(x.id)}</span> <span lang="he">${x.he}</span>${isHe() ? '' : ` <span class="small">${esc(x.en)}</span>`}`,
      `${countIn(x.id)}× ${status[0] ? `<span class="pill ${status[1]}">${status[0]}</span>` : ''}`);
  }).join('')}</div>`).join('')}`;
}
const parashahOptions = sel => ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'].map(b => `<optgroup label="${isHe() ? BOOK_HE[b] : b}">${PARASHOT.filter(p => p.book === b).map(p => `<option value="${p.slug}" ${p.slug === sel ? 'selected' : ''}>${isHe() ? p.he : `${esc(p.en)} · ${p.he}`}</option>`).join('')}</optgroup>`).join('');
function readingPreset(p, text) {
  const [a, b] = readingRange(p, text); const vs = text.verses; const meta = PAR[p.parashah];
  if (a === vs[0].key && b === vs[vs.length - 1].key) return 'full';
  const ai = (meta.aliyot || []).findIndex(([x, y]) => x === a && y === b); if (ai >= 0) return 'a' + (ai + 1);
  if (b === vs[vs.length - 1].key && text.idx[b] - text.idx[a] === 2) return 'maftir';
  return 'custom';
}
function vSettings() {
  const p = S.book; const text = S.text; const preset = readingPreset(p, text); const [a, b] = readingRange(p, text);
  const aliyot = (PAR[p.parashah].aliyot || []);
  const opts = sel => text.verses.map(v => `<option value="${v.key}" ${v.key === sel ? 'selected' : ''}>${verseLabel(v)} · ${esc(strip(v.t).split(' ').slice(0, 3).join(' '))}</option>`).join('');
  return `<h1 class="page-title">${t('settings')}</h1>
  <div class="card form">
    <div class="lbl">${t('name')}: <bdi>${esc(p.name || '')}</bdi> <span class="hint">${t('nameFixed')}</span></div>
    <label>${t('parashah')}<select data-bind="p.parashah">${parashahOptions(p.parashah)}</select></label>
    <label>${t('reading')}<select data-bind="p.preset">
      <option value="full" ${preset === 'full' ? 'selected' : ''}>${t('preset_full')} · ${t('versesN', { n: text.verses.length })}</option>
      ${aliyot.map((r, i) => `<option value="a${i + 1}" ${preset === 'a' + (i + 1) ? 'selected' : ''}>${t('preset_a', { n: i + 1 })} · ${refLabel(r)}</option>`).join('')}
      <option value="maftir" ${preset === 'maftir' ? 'selected' : ''}>${t('preset_maftir')}</option>
      <option value="custom" ${preset === 'custom' || UI.customReading ? 'selected' : ''}>${t('preset_custom')}</option></select></label>
    ${preset === 'custom' || UI.customReading ? `<div class="row wrap"><label class="grow">${t('fromVerse')}<select data-bind="p.reading_from">${opts(a)}</select></label><label class="grow">${t('toVerse')}<select data-bind="p.reading_to">${opts(b)}</select></label></div>` : ''}
    <label>${t('bmDate')}<input type="date" data-bind="p.bm_date" value="${p.bm_date || ''}"></label>
    <label class="check"><input type="checkbox" data-bind="p.haftarah" ${p.haftarah ? 'checked' : ''}> ${t('alsoHaftarah')}</label>
  </div>
  <div class="card form">
    <label>${t('language')}<select data-bind="lang"><option value="en" ${!isHe() ? 'selected' : ''}>English</option><option value="he" ${isHe() ? 'selected' : ''}>עברית</option></select></label>
    <label>${t('textSize')}<input type="range" min="22" max="60" value="${lsGet('bmFont', 34)}" data-bind="font"></label>
    <div class="hebrew sample" dir="rtl" lang="he" style="font-size:${lsGet('bmFont', 34)}px">${esc(readingVerses()[0] ? readingVerses()[0].words.map(w => w.raw).join(' ') : '')}</div>
  </div>
  <div class="card form"><h2>${t('yourAccount')}</h2>
    <div class="row wrap"><label class="grow">${t('newPassword')}<input type="password" id="new-pw" autocomplete="new-password" dir="ltr"></label><button class="btn small" data-act="change-pw">${t('changePw')}</button></div>
  </div>
  <div class="row wrap"><button class="btn ghost" data-act="logout">${t('logout')}</button></div>
  <p class="credit">${t('credit')}</p>`;
}

// ───────────────────────── actions
const T = el => findTask(el.dataset.task);
const ACT = {
  'auth-mode'() { UI.authMode = UI.authMode === 'up' ? 'in' : 'up'; UI.authErr = ''; render(); },
  async logout() { stopEverything(); if (S.channel) sb.removeChannel(S.channel); await sb.auth.signOut(); location.hash = '#/home'; location.reload(); },
  lang() { LANG = isHe() ? 'en' : 'he'; lsSet('bmLang', LANG); render(); },
  async 'change-pw'() {
    const pw = $('#new-pw').value; if (pw.length < 6) return toast(t('badPw'));
    const { error } = await sb.auth.updateUser({ password: pw }); if (error) return fail(error);
    $('#new-pw').value = ''; toast(t('pwChanged'));
  },
  fs(el) { const v = Math.max(20, Math.min(64, lsGet('bmFont', 34) + +el.dataset.d)); lsSet('bmFont', v); const tp = $('#tp'); if (tp) tp.style.setProperty('--fs', v + 'px'); },
  install() { if (deferredInstall) { const pr = deferredInstall; deferredInstall = null; pr.prompt(); installRefresh(); } else showInstall(); },

  // rounds (self-reported; they go up and down)
  async 'rep-plus'(el) { const { task: x } = T(el); const pr = addRep(x.id, x.type === 'verses' ? vUI(x).stage : 'manual'); toast(t('plusRound')); render(); await pr; },
  async 'rep-minus'(el) { const { task: x } = T(el); const pr = removeReps(x.id, true); toast(t('minusRound')); render(); await pr; },
  async 'rep-clear'(el) { const { task: x } = T(el); const pr = removeReps(x.id, false); toast(t('cleared')); render(); await pr; },
  async 'once-toggle'(el) { const { task: x } = T(el); const pr = reps(x.id) ? removeReps(x.id, false, true) : addRep(x.id, 'manual'); render(); await pr; },

  // verses
  'vf-go'(el) { if (!el.dataset.v) return; const { task: x } = T(el); const ui = vUI(x); stopEverything(); ui.cur = el.dataset.v; ui.mode = null; render(); const f = $('#vfocus'); if (f) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  'vs-mode'(el) { const { task: x } = T(el); vUI(x).mode = el.dataset.mode; render(); },
  async 'vs-plus'(el) { const { task: x } = T(el); const v = curVerse(x); const m = el.dataset.mode; const pr = addRep(x.id, m, v.key); vUI(x).mode = m; afterVerseStep(x, v.key); render(); await pr; },
  async 'vs-minus'(el) { const { task: x } = T(el); const v = curVerse(x); const pr = removeVerseRep(x, v.key, el.dataset.mode); vUI(x).mode = el.dataset.mode; render(); await pr; },
  'vt-week'(el) { UI.versesWeek = el.dataset.v === '1'; render(); },
  async 'mini-play'(el) {
    const k = el.dataset.key;
    if (UI.miniPlaying === k) { Player.stop(); UI.miniPlaying = null; el.textContent = '▶'; return; }
    document.querySelectorAll('[data-act="mini-play"]').forEach(b => { b.textContent = '▶'; });
    UI.miniPlaying = k; el.textContent = '■';
    let u = null; try { u = await trackUrl(k); } catch (e) {}
    if (u) await Player.playUrl(u); else toast(t('noTrack'));
    if (UI.miniPlaying === k) { UI.miniPlaying = null; const b = document.querySelector(`[data-act="mini-play"][data-key="${CSS.escape(k)}"]`); if (b) b.textContent = '▶'; }
  },

  // ta'amim
  'quiz-start'(el) {
    const { task: x } = T(el);
    const pool = quizPool(x); if (pool.length < 2) return toast(t('quizNeedRec'));
    const qs = Array.from({ length: 5 }, () => pool[Math.floor(Math.random() * pool.length)]);
    UI.quiz[x.id] = { pool, qs, i: 0, score: 0, picked: null }; render(); playQ(x);
  },
  'quiz-replay'(el) { playQ(T(el).task); },
  'quiz-pick'(el) { const x = T(el).task; const qz = UI.quiz[x.id]; qz.picked = el.dataset.id; if (qz.picked === qz.qs[qz.i]) qz.score++; render(); },
  'quiz-next'(el) {
    const { task: x } = T(el); const qz = UI.quiz[x.id]; qz.i++; qz.picked = null;
    if (qz.i >= qz.qs.length) { addRep(x.id, 'quiz'); toast(t('quizDone')); }
    render(); if (qz.i < qz.qs.length) playQ(x);
  },

  // hunt
  'hunt-target'(el) { huntUI(T(el).task).target = el.dataset.id; render(); },
  'hunt-tap'(el) {
    const x = T(el).task; const h = huntUI(x); if (h.checked) return;
    const arr = h.marks[h.target] || (h.marks[h.target] = []); const k = el.dataset.key; const i = arr.indexOf(k);
    i >= 0 ? arr.splice(i, 1) : arr.push(k); render();
  },
  'hunt-check'(el) {
    const { task: x } = T(el); const h = huntUI(x); h.checked = true;
    const st = huntStats(x); const perfect = st.every(s => s.found === s.total && !s.wrong);
    if (perfect) { if (!reps(x.id)) addRep(x.id, 'hunt'); toast(t('huntPerfectToast')); }
    else toast(t('huntFound', { f: st.reduce((a, s) => a + s.found, 0), n: st.reduce((a, s) => a + s.total, 0) }));
    render();
  },
  'hunt-reset'(el) { const x = T(el).task; UI.hunt[x.id] = { target: x.taamim[0], marks: {}, checked: false }; render(); },

  // lesson planning
  'd-taam'(el) { const d = draft(); const i = d.taamim.indexOf(el.dataset.id); i >= 0 ? d.taamim.splice(i, 1) : d.taamim.push(el.dataset.id); saveDraft(d); render(); },
  'd-sugg-taam'() { const d = draft(); d.taamim = [...new Set([...d.taamim, ...suggestTaamim(d)])]; saveDraft(d); render(); },
  async 'd-suggest'() {
    const d = draft(); d.tasks = [...d.tasks.filter(x => x.type === 'custom'), ...suggestTasks(d)]; saveDraft(d);
    const known = id => d.taamim.includes(id) || learnedBefore(id);
    const add = PRESET_PHRASES.filter(ids => ids.some(id => d.taamim.includes(id)) && ids.every(known) && !phrases().some(g => samePhrase(g.taamim, ids)));
    if (add.length) await savePhrases([...phrases(), ...add.map(ids => ({ id: shortId(), taamim: ids }))]);
    render();
  },
  'd-add'() { const d = draft(); d.tasks.push({ id: shortId(), type: 'custom', title: '', desc: '', target: 1, freq: 'daily' }); saveDraft(d); render(); },
  'd-del'(el) { const d = draft(); d.tasks.splice(+el.dataset.i, 1); saveDraft(d); render(); },
  async 'd-save'(el) {
    const d = draft(); if (!d.tasks.length) return toast(t('needTask'));
    const tasks = d.tasks.map(x => x.type === 'custom' ? { ...x, title: x.title || t('type_custom') } : x);
    const row = { user_id: S.user.id, date: TODAY, verses_from: d.from, verses_to: d.to, new_taamim: d.taamim, notes: d.notes || '', tasks, updated_at: new Date().toISOString() };
    el.disabled = true;
    try {
      if (d.editingId) { const r = (await q(sb.from('bm_lessons').update(row).eq('id', d.editingId).select()))[0]; S.lessons = S.lessons.map(l => l.id === r.id ? r : l); }
      else { const r = (await q(sb.from('bm_lessons').insert(row).select()))[0]; S.lessons.push(r); S.lessons.sort((a, b) => a.date < b.date ? -1 : 1); }
    } catch (e) { el.disabled = false; return fail(e); }
    localStorage.removeItem(draftKey()); toast(t('savedWeek')); location.hash = '#/home';
  },

  // recordings: the microphone is only needed here, during the lesson
  async 'tr-rec'(el) {
    const k = el.dataset.key;
    if (UI.recKey && UI.recKey !== k) return toast(t('stopOther'));
    if (UI.recKey === k) { // stop
      clearInterval(UI.recTimer); const r = await Rec.stop(); UI.recKey = null;
      const tooShort = !r || r.blob.size < 1500 || (r.duration != null ? r.duration < 0.4 : r.secs < 0.6) || r.peak < 0.003;
      if (tooShort) { toast(t('recTooShort')); render(); return; }
      UI.uploading = k; render();
      try { await saveTrack(k, r.blob); toast(t('recSaved')); } catch (e) { fail(e); }
      UI.uploading = null; render(); return;
    }
    if (Rec.active()) return;
    Player.stop(); el.disabled = true; el.innerHTML = t('recStarting');
    try { await Rec.start(); } catch (e) { el.disabled = false; el.innerHTML = t('record'); return toast(t('micErr', { e: esc(e.message) })); }
    UI.recKey = k; const t0 = Date.now(); render();
    const tick = () => {
      const s = Math.floor((Date.now() - t0) / 1000), tm = document.querySelector('[data-rtime]'), m = document.querySelector('[data-meter]');
      if (tm) tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (m) m.style.width = Math.round(Rec.level() * 100) + '%';
    };
    tick(); UI.recTimer = setInterval(tick, 120);
  },
  async 'tr-del'(el) { if (!confirm(t('recDelete'))) return; try { await deleteTrack(el.dataset.key); } catch (e) { fail(e); } render(); },

  // phrases
  'ph-new'() { UI.phraseDraft = []; render(); },
  'ph-cancel'() { UI.phraseDraft = null; render(); },
  'ph-clear'() { UI.phraseDraft = []; render(); },
  'ph-add'(el) { UI.phraseDraft.push(el.dataset.id); render(); },
  async 'ph-preset'(el) { await addPhrase(PRESET_PHRASES[+el.dataset.i]); },
  async 'ph-save'() { const gd = UI.phraseDraft || []; if (gd.length < 2) return toast(t('needTwo')); if (await addPhrase(gd)) UI.phraseDraft = null; render(); },
  async 'ph-del'(el) {
    if (!confirm(t('confirmDeletePhrase'))) return;
    const id = el.dataset.id; try { await deleteTrack(trackKey('group', id)); } catch (e) {}
    await savePhrases(phrases().filter(g => g.id !== id)); render();
  },
};
async function addPhrase(ids) {
  if (phrases().some(g => samePhrase(g.taamim, ids))) { toast(t('phraseExists')); return false; }
  await savePhrases([...phrases(), { id: shortId(), taamim: [...ids] }]); toast(t('phraseAdded')); render(); return true;
}
function playQ(x) { const qz = UI.quiz[x.id]; playKey(trackKey('taam', qz.qs[qz.i])); }

// ───────────────────────── install as an app
let deferredInstall = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function installRefresh() { const b = $('#inst'); if (!b) return; b.textContent = t('installApp'); b.hidden = standalone() || !(deferredInstall || isIOS); }
function showInstall() {
  const steps = isIOS ? t('iosSteps') : t('otherSteps');
  $('#sheet').innerHTML = `<div class="sheet-box card"><h2>${t('installTitle')}</h2><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol><div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="sheet-close">${t('gotIt')}</button></div></div>`;
  $('#sheet').classList.add('open');
}
ACT['sheet-close'] = () => $('#sheet').classList.remove('open');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; installRefresh(); });
addEventListener('appinstalled', () => { deferredInstall = null; installRefresh(); toast(t('installDone')); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// ───────────────────────── event wiring
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.dataset.act === 'peek') return;
  const fn = ACT[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('submit', e => { if (e.target.id === 'authf') submitAuth(e); });

document.addEventListener('pointerdown', e => { if (e.target.closest('[data-act="peek"]')) { const tp = $('#tp'); tp && tp.classList.add('peek'); } });
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { const tp = $('#tp'); if (tp) tp.classList.remove('peek'); }));
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-act="peek"]')) e.preventDefault(); });

async function onChange(e) {
  const el = e.target;
  if (el.dataset.upload) {
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    if (!/^audio\//.test(f.type)) return toast(t('notAudio'));
    if (f.size > 20 * 1024 * 1024) return toast(t('tooBig'));
    const k = el.dataset.upload; UI.uploading = k; render();
    try { await saveTrack(k, f); toast(t('recSaved')); } catch (err) { fail(err); }
    UI.uploading = null; render(); return;
  }
  const b = el.dataset.bind; if (!b) return;
  const val = el.type === 'checkbox' ? el.checked : el.value;
  if (b === 'lang') { LANG = val; lsSet('bmLang', LANG); render(); return; }
  if (b === 'font') { lsSet('bmFont', +val); return; }
  if (b === 'tempo') return;
  const [scope, field] = b.split('.');
  if (scope === 'p') {
    if (field === 'parashah') { S.text = await loadText(val); localStorage.removeItem(draftKey()); UI.customReading = false; await updateBook({ parashah: val, reading_from: null, reading_to: null }); }
    else if (field === 'preset') {
      UI.customReading = val === 'custom';
      const vs = S.text.verses; const al = PAR[S.book.parashah].aliyot || [];
      const r = val === 'full' ? [null, null] : val === 'maftir' ? [vs[vs.length - 3].key, vs[vs.length - 1].key]
        : val === 'custom' ? readingRange(S.book, S.text) : al[+val.slice(1) - 1];
      await updateBook({ reading_from: r[0], reading_to: r[1] });
    }
    else await updateBook({ [field]: field === 'bm_date' ? (val || null) : val });
    toast(t('saved')); render(); return;
  }
  if (scope === 'd') {
    const d = draft(); d[field] = val;
    if (field === 'from' && S.text.idx[d.to] < S.text.idx[d.from]) d.to = d.from;
    if (field === 'to' && S.text.idx[d.from] > S.text.idx[d.to]) d.from = d.to;
    saveDraft(d); if (field !== 'notes') render(); return;
  }
  if (scope === 'dt') {
    const d = draft(); const x = d.tasks[+el.dataset.i];
    if (b.startsWith('dt.plan.')) { x.plan = { ...planOf(x), [b.slice(8)]: Math.max(0, Math.min(30, +val || 0)) }; delete x.target; delete x.startStage; if (!stepsOf(x).length) toast(t('needStep')); }
    else if (field === 'vfrom' || field === 'vto') {
      x.verses = field === 'vfrom' ? [val, x.verses[1]] : [x.verses[0], val];
      if (S.text.idx[x.verses[0]] > S.text.idx[x.verses[1]]) x.verses = field === 'vfrom' ? [val, val] : [val, val];
    }
    else x[field] = field === 'target' ? Math.max(1, Math.min(10, +val || 1)) : val;
    saveDraft(d); if (field !== 'title' && field !== 'desc') render();
  }
}
function onInput(e) {
  const el = e.target; const b = el.dataset && el.dataset.bind; if (!b) return;
  if (b === 'tempo') { const x = findTask(el.dataset.task).task; if (x) vUI(x).tempo = +el.value; document.querySelectorAll('audio[data-verse]').forEach(a => { a.dataset.rate = el.value; a.playbackRate = +el.value; }); return; }
  if (b === 'font') { lsSet('bmFont', +el.value); const s = $('.sample'); if (s) s.style.fontSize = el.value + 'px'; return; }
  if (b === 'd.notes') { const d = draft(); d.notes = el.value; saveDraft(d); return; }
  if ((b === 'dt.title' || b === 'dt.desc')) { const d = draft(); d.tasks[+el.dataset.i][b.slice(3)] = el.value; saveDraft(d); }
}
document.addEventListener('change', onChange);
document.addEventListener('input', onInput);
window.addEventListener('hashchange', render);

boot();
})();
