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
    signIn: 'Log in', signUp: 'Create account', username: 'Username', password: 'Password', fullName: 'Full name',
    uidHint: 'English letters, digits, . _ -', pwHint: 'At least 6 characters',
    noAccount: 'New tutor? Create an account', haveAccount: 'Already have an account? Log in', studentLoginHint: 'Students: your tutor gives you your username and password.', welcomeTag: 'Bar mitzvah reading practice, between lessons.',
    badId: 'The username can use English letters, digits, “.”, “_” and “-” (3–40 characters).', badPw: 'The password needs at least 6 characters.',
    needName: 'Please enter your full name.', wrongLogin: 'Wrong username or password.', taken: 'That username is already taken.',
    confirmOn: 'Email confirmation is switched on in Supabase. Turn off “Confirm email” in Authentication settings.',
    offline: 'No internet connection', offlineTx: 'Your practice is saved in the cloud. Connect to the internet and try again.', retry: 'Try again',
    logout: 'Log out', signedInAs: 'Logged in as {name}',
    myStudents: 'My students', studentsIntro: 'Add each student once. They log in with the username and password you set for them.',
    noStudents: 'No students yet. Add your first one. (Are you a student? Ask your tutor to add you.)',
    addStudent: '＋ Add student', addStudentTitle: 'Add a student', studentName: 'Student’s name', parashahLbl: 'Parashah',
    newUser: 'Username for the student', newPass: 'Password for the student', loginFor: 'Login for the student',
    addStudentHint: 'Give the student this username and password. If they already have an account, enter its username and password to link it.',
    addStudentBtn: 'Add student', wrongExisting: 'That username already exists and the password doesn’t match.', alreadyStudent: 'Already your student.',
    studentAdded: 'Added {name}. Login: {u}', yourAccount: 'Your account', yourName: 'Your name', yourUsername: 'Your username',
    newPassword: 'New password', changePw: 'Change password', pwChanged: 'Password changed', nameSaved: 'Name saved',
    withX: 'with {name}',
    shalom: 'Shalom, {name}!', practiceOf: '{name}’s practice', daysToBM: 'days to the bar mitzvah', dayStreak: 'day streak', weekPracticed: 'of this week’s practice',
    lastNotes: '📝 From the lesson · {d}', todaysPractice: 'Today’s practice', doneOf: '{n}/{m} done', nextLesson: 'Next lesson', today: 'Today', toSchedule: 'to be scheduled',
    noLessons: 'No lessons yet. Open the “Lesson” tab to plan the first week.',
    type_taam: 'Learn ta’amim', type_hunt: 'Ta’amim hunt', type_verses: 'Learn verses', type_custom: 'Task',
    title_taam: 'Learn: {list}', title_hunt: 'Ta’amim hunt in {ref}', title_verses: 'Learn verses {ref}', title_review: 'Review {ref} from the scroll',
    once: 'Once', back: '← Back', lessonOf: 'lesson of {d}',
    roundsToday: '{n}/{target} rounds today', didRound: 'I did a round', clearToday: 'Clear today', markDone: '✓ Mark as done', undo: 'Undo',
    notYet: 'Not done yet', done: 'Done ✓', plusRound: '✅ +1 round', minusRound: '−1 round', cleared: 'Today’s rounds cleared',
    all: 'All', play: '▶ Play', stop: '■ Stop', singAlong: '🎤 Sing along', hearRec: '▶ Hear the recording', peek: '👁 Hold to peek',
    tutorVoice: '🎙 Tutor’s recording', synthVoice: '🎹 Practice melody (no recording yet)', partVoice: '🎙 Partly recorded',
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
    taamimTitle: 'Ta’amim', libIntro: 'Tap ▶ to hear any ta’am. Counts are for your reading.', thisWeek: 'This week', learned: 'Learned', comingUp: 'Coming up',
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
    perDay: '/day', recYours: '🎙 Recorded', recSynth: '🎹 No recording', record: '⏺ Record', upload: '⬆ Upload', uploading: 'Uploading…',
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
    signIn: 'כניסה', signUp: 'יצירת חשבון', username: 'שם משתמש', password: 'סיסמה', fullName: 'שם מלא',
    uidHint: 'אותיות באנגלית, ספרות, . _ -', pwHint: 'לפחות 6 תווים',
    noAccount: 'מלמד חדש? יצירת חשבון', haveAccount: 'כבר יש חשבון? כניסה', studentLoginHint: 'תלמידים: שם המשתמש והסיסמה מתקבלים מהמלמד.', welcomeTag: 'תרגול קריאה לבר מצווה, בין שיעור לשיעור.',
    badId: 'שם המשתמש יכול לכלול אותיות באנגלית, ספרות, ".", "_" ו־"-" (3–40 תווים).', badPw: 'הסיסמה צריכה לפחות 6 תווים.',
    needName: 'נא להזין שם מלא.', wrongLogin: 'שם משתמש או סיסמה שגויים.', taken: 'שם המשתמש הזה כבר תפוס.',
    confirmOn: 'אישור אימייל מופעל ב־Supabase. יש לכבות את “Confirm email” בהגדרות Authentication.',
    offline: 'אין חיבור לאינטרנט', offlineTx: 'התרגול שמור בענן. התחברו לאינטרנט ונסו שוב.', retry: 'ניסיון חוזר',
    logout: 'יציאה', signedInAs: 'מחובר/ת בתור {name}',
    myStudents: 'התלמידים שלי', studentsIntro: 'מוסיפים כל תלמיד פעם אחת. התלמיד נכנס עם שם המשתמש והסיסמה שקבעתם לו.',
    noStudents: 'עדיין אין תלמידים. הוסיפו את הראשון. (תלמיד? בקש מהמלמד שיוסיף אותך.)',
    addStudent: '＋ הוספת תלמיד', addStudentTitle: 'הוספת תלמיד', studentName: 'שם התלמיד', parashahLbl: 'פרשה',
    newUser: 'שם משתמש לתלמיד', newPass: 'סיסמה לתלמיד', loginFor: 'פרטי הכניסה של התלמיד',
    addStudentHint: 'את שם המשתמש והסיסמה נותנים לתלמיד. אם כבר יש לו חשבון, הזינו את שם המשתמש והסיסמה שלו כדי לחבר אותו.',
    addStudentBtn: 'הוספת התלמיד', wrongExisting: 'שם המשתמש הזה כבר קיים והסיסמה לא תואמת.', alreadyStudent: 'כבר תלמיד שלך.',
    studentAdded: '{name} נוסף. כניסה: {u}', yourAccount: 'החשבון שלך', yourName: 'השם שלך', yourUsername: 'שם המשתמש שלך',
    newPassword: 'סיסמה חדשה', changePw: 'שינוי סיסמה', pwChanged: 'הסיסמה שונתה', nameSaved: 'השם נשמר',
    withX: 'עם {name}',
    shalom: 'שלום, {name}!', practiceOf: 'התרגול של {name}', daysToBM: 'ימים לבר המצווה', dayStreak: 'ימים ברצף', weekPracticed: 'מהתרגול השבוע',
    lastNotes: '📝 מהשיעור · {d}', todaysPractice: 'התרגול של היום', doneOf: '{n}/{m} בוצעו', nextLesson: 'השיעור הבא', today: 'היום', toSchedule: 'טרם נקבע',
    noLessons: 'עדיין אין שיעורים. פתחו את לשונית “שיעור” כדי לתכנן את השבוע הראשון.',
    type_taam: 'לימוד טעמים', type_hunt: 'ציד טעמים', type_verses: 'לימוד פסוקים', type_custom: 'משימה',
    title_taam: 'לימוד טעמים: {list}', title_hunt: 'ציד טעמים ב־{ref}', title_verses: 'לימוד פסוקים {ref}', title_review: 'חזרה על {ref} מתוך הספר',
    once: 'פעם אחת', back: 'חזרה →', lessonOf: 'שיעור מ־{d}',
    roundsToday: '{n}/{target} סבבים היום', didRound: 'עשיתי סבב', clearToday: 'איפוס היום', markDone: '✓ סמן כבוצע', undo: 'ביטול',
    notYet: 'טרם בוצע', done: 'בוצע ✓', plusRound: '✅ ‎+1 סבב', minusRound: '‎−1 סבב', cleared: 'הסבבים של היום אופסו',
    all: 'הכול', play: '▶ ניגון', stop: '■ עצירה', singAlong: '🎤 שירה יחד', hearRec: '▶ הקשבה להקלטה', peek: '👁 החזק להצצה',
    tutorVoice: '🎙 הקלטה של המלמד', synthVoice: '🎹 מנגינת תרגול (עוד אין הקלטה)', partVoice: '🎙 הוקלט חלקית',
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
    taamimTitle: 'טעמים', libIntro: 'לחצו ▶ כדי לשמוע כל טעם. המספרים הם לפי הקריאה שלך.', thisWeek: 'השבוע', learned: 'נלמד', comingUp: 'בהמשך',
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
    perDay: '/ליום', recYours: '🎙 הוקלט', recSynth: '🎹 אין הקלטה', record: '⏺ הקלטה', upload: '⬆ העלאה', uploading: 'מעלה…',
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
const readingVerses = () => S.text ? slice(S.text, readingRange(S.pair, S.text)) : [];
const countIn = id => readingVerses().reduce((a, v) => a + v.words.filter(w => w.taamim.includes(id)).length, 0);

// ───────────────────────── Supabase
let sb = null;
const S = { user: null, me: null, users: {}, pairs: [], pair: null, lessons: [], logs: [], taskState: {}, tracks: {}, text: null, roster: {}, loading: true, channel: null };
const UI = { customReading: false, verse: {}, hunt: {}, quiz: {}, playing: false, recTimer: null, recKey: null, uploading: null, lastRoute: '', authMode: 'in', authErr: '' };
const idToEmail = id => id.toLowerCase() + '@' + CONFIG.EMAIL_DOMAIN;
const fail = e => toast(t('saveFail', { e: esc(e.message || e) }));
async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }

async function boot() {
  applyLang(); renderTop(); installRefresh();
  if (!window.supabase) { $('#app').innerHTML = `<div class="card empty"><h2>${t('offline')}</h2><p>${t('offlineTx')}</p><button class="btn primary" onclick="location.reload()">${t('retry')}</button></div>`; return; }
  sb = window.supabase.createClient(CONFIG.SB_URL, CONFIG.SB_KEY);
  const { data } = await sb.auth.getSession();
  if (data && data.session) await startSession(data.session.user);
  else { S.loading = false; render(); }
}
async function startSession(user) {
  S.user = user; S.loading = true; render();
  try {
    let me = (await q(sb.from('bm_users').select('*').eq('id', user.id)))[0];
    if (!me) { // account created but profile row missing (e.g. interrupted sign-up)
      const md = user.user_metadata || {};
      me = (await q(sb.from('bm_users').insert({ id: user.id, username: md.username || user.email.split('@')[0], full_name: md.full_name || '' }).select()))[0];
    }
    S.me = me; S.users[me.id] = me;
    await loadPairs();
    const remembered = lsGet('bmPair', null);
    const pick = S.pairs.find(p => p.id === remembered) || (S.pairs.length === 1 ? S.pairs[0] : null);
    if (pick) await openPair(pick.id, false);
    else if (S.pairs.length) await loadRoster();
  } catch (e) { toast(t('syncFail', { e: esc(e.message || e) })); }
  S.loading = false; render();
  addEventListener('focus', refreshSoon);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshSoon(); });
}
async function loadPairs() {
  // the database only returns your own profiles; filtering here too keeps a misconfigured policy from leaking others
  S.pairs = (await q(sb.from('bm_pairs').select('*').order('created_at'))).filter(p => p.student_id === S.me.id || p.tutor_id === S.me.id);
  const ids = [...new Set(S.pairs.flatMap(p => [p.student_id, p.tutor_id]))].filter(id => !S.users[id]);
  if (ids.length) (await q(sb.from('bm_users').select('*').in('id', ids))).forEach(u => { S.users[u.id] = u; });
}
async function loadRoster() {
  const ids = S.pairs.map(p => p.id); if (!ids.length) return;
  const [lessons, logs] = await Promise.all([
    q(sb.from('bm_lessons').select('id,pair_id,date,tasks').in('pair_id', ids).order('date')),
    q(sb.from('bm_logs').select('pair_id,task_id,day').in('pair_id', ids).gte('day', addDays(TODAY, -30))),
  ]);
  S.roster = {};
  ids.forEach(id => { S.roster[id] = { lessons: lessons.filter(l => l.pair_id === id), logs: logs.filter(l => l.pair_id === id) }; });
}
async function fetchAll(table, cols, pid) { // page through results (Supabase returns at most 1000 rows per request)
  let out = [], from = 0;
  for (;;) {
    const rows = await q(sb.from(table).select(cols).eq('pair_id', pid).order('created_at').range(from, from + 999));
    out = out.concat(rows); if (rows.length < 1000) return out; from += 1000;
  }
}
async function openPair(id, doRender = true) {
  const p = S.pairs.find(x => x.id === id); if (!p) return;
  if (S.pair && S.pair.id !== id) { UI.verse = {}; UI.hunt = {}; UI.quiz = {}; }
  S.pair = p; lsSet('bmPair', id); S.rosterFresh = false;
  await loadPairData();
  subscribe();
  if (doRender) render();
  prefetchTracks();
}
async function loadPairData() {
  const p = S.pair; if (!p) return;
  const [lessons, logs, states, tracks, text] = await Promise.all([
    q(sb.from('bm_lessons').select('*').eq('pair_id', p.id).order('date')),
    fetchAll('bm_logs', 'id,task_id,day,stage,created_at', p.id),
    q(sb.from('bm_task_state').select('*').eq('pair_id', p.id)),
    q(sb.from('bm_tracks').select('*').eq('tutor_id', p.tutor_id)),
    loadText(p.parashah),
  ]);
  if (S.pair !== p) return; // switched profile meanwhile
  S.lessons = lessons; S.logs = logs; S.text = text;
  S.taskState = Object.fromEntries(states.map(s => [s.task_id, { stage: s.stage, mastered: s.mastered || [] }]));
  S.tracks = Object.fromEntries(tracks.map(r => [r.key, r]));
}
function subscribe() {
  if (S.channel) { sb.removeChannel(S.channel); S.channel = null; }
  const p = S.pair; if (!p) return;
  const ch = sb.channel('bm-' + p.id);
  ['bm_logs', 'bm_lessons', 'bm_task_state'].forEach(table => ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: 'pair_id=eq.' + p.id }, refreshSoon));
  ch.on('postgres_changes', { event: '*', schema: 'public', table: 'bm_tracks', filter: 'tutor_id=eq.' + p.tutor_id }, refreshSoon);
  S.channel = ch.subscribe();
}
let refreshT = null;
function refreshSoon() {
  clearTimeout(refreshT);
  refreshT = setTimeout(async () => {
    if (!S.me) return;
    if (todayKey() !== TODAY) TODAY = todayKey();
    try {
      if (S.pair) await loadPairData(); else if (S.pairs.length) await loadRoster();
      softRender();
    } catch (e) { /* offline: keep what we have */ }
  }, 500);
}
// don't redraw under someone's fingers: wait while they type or record
function softRender() {
  const a = document.activeElement;
  if (UI.recKey || UI.uploading || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'range')) { clearTimeout(softRender.t); softRender.t = setTimeout(softRender, 1500); return; }
  render();
}

// ───────────────────────── domain helpers
const user = id => S.users[id] || { full_name: '?', username: '?' };
const nameOf = id => user(id).full_name || user(id).username;
const first = s => String(s || '').split(' ')[0];
const lessonsSorted = () => S.lessons;
const currentLesson = (ls = S.lessons) => { const past = ls.filter(l => l.date <= TODAY); return past[past.length - 1] || ls[0]; };
const prevLesson = () => { const ls = S.lessons.filter(l => l.date < TODAY); return ls[ls.length - 1]; };
const findTask = id => { for (const l of S.lessons) { const x = (l.tasks || []).find(k => k.id === id); if (x) return { task: x, lesson: l }; } return {}; };
const reps = (tid, date, logs = S.logs) => logs.filter(l => l.task_id === tid && (!date || l.day === date)).length;
const taskDone = (x, date = TODAY) => x.freq === 'once' ? reps(x.id) > 0 : reps(x.id, date) >= x.target;
function tState(x) { return S.taskState[x.id] || defaultState(x); }
function defaultState(x) { const i = x.startStage ? STAGES.findIndex(s => s.id === x.startStage) : 0; return { stage: STAGES[i].id, mastered: STAGES.slice(0, i).map(s => s.id) }; }
function lessonDays(L) { const d = []; for (let i = 1; i <= 7; i++) { const x = addDays(L.date, i); if (x > TODAY) break; d.push(x); } return d; }
function weekPct(L, logs = S.logs) {
  if (!L) return 0; const days = lessonDays(L); let got = 0, max = 0;
  (L.tasks || []).forEach(x => {
    if (x.freq === 'once') { max += 1; got += reps(x.id, null, logs) > 0 ? 1 : 0; }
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
const lastPractice = logs => logs.map(l => l.day).sort().pop();
const learnedTaamim = () => [...new Set(S.lessons.flatMap(l => l.new_taamim || []))];
const learnedBefore = id => S.lessons.filter(l => l.date < TODAY).some(l => (l.new_taamim || []).includes(id));
function verseLevel(v) {
  let lvl = 0;
  S.lessons.forEach(l => (l.tasks || []).forEach(x => {
    if (x.type === 'verses' && x.verses && S.text) {
      const a = S.text.idx[x.verses[0]], b = S.text.idx[x.verses[1]];
      if (a != null && b != null && v.i >= a && v.i <= b) lvl = Math.max(lvl, tState(x).mastered.length);
    }
  }));
  return lvl;
}
function taskTitle(x) {
  if (x.title) return x.title;
  if (x.type === 'taam') return t('title_taam', { list: x.taamim.map(tName).join(', ') });
  if (x.type === 'hunt') return t('title_hunt', { ref: refLabel(x.verses) });
  if (x.type === 'verses') return t(x.startStage === 'scroll' ? 'title_review' : 'title_verses', { ref: refLabel(x.verses) });
  return t('type_custom');
}
const ICON = { taam: '🎵', hunt: '🔍', verses: '📖', custom: '✅' };
const isStudent = () => S.me && S.pair && S.me.id === S.pair.student_id;

// ───────────────────────── tracks (recordings)
const trackKey = (kind, id) => kind === 'taam' ? `taam:${id}` : kind === 'verse' ? `verse:${S.text.book} ${id}` : `task:${id}`;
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
  const keys = (L.tasks || []).flatMap(x => x.type === 'taam' ? x.taamim.map(id => trackKey('taam', id))
    : x.type === 'verses' ? slice(S.text, x.verses).map(v => trackKey('verse', v.key)) : x.type === 'custom' ? [trackKey('task', x.id)] : []);
  for (const k of keys) { if (S.tracks[k]) { try { await trackUrl(k); } catch (e) { /* offline */ } } }
}
async function saveTrack(key, blob) {
  const p = S.pair; const ext = ({ 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm', 'audio/aac': 'aac' })[blob.type] || 'webm';
  const path = `${p.tutor_id}/${uid()}.${ext}`;
  const { error } = await sb.storage.from(CONFIG.BUCKET).upload(path, blob, { contentType: blob.type || 'audio/webm', cacheControl: '31536000' });
  if (error) throw error;
  const old = S.tracks[key];
  const row = (await q(sb.from('bm_tracks').upsert({ tutor_id: p.tutor_id, key, path, mime: blob.type, updated_at: new Date().toISOString() }).select()))[0];
  S.tracks[key] = row; AudioCache.put(path, blob); URLS[path] = URL.createObjectURL(blob);
  if (old && old.path !== path) sb.storage.from(CONFIG.BUCKET).remove([old.path]);
}
async function deleteTrack(key) {
  const row = S.tracks[key]; if (!row) return;
  await q(sb.from('bm_tracks').delete().eq('tutor_id', row.tutor_id).eq('key', key));
  delete S.tracks[key]; sb.storage.from(CONFIG.BUCKET).remove([row.path]);
}
async function playKey(key, fallback) {
  try { const u = await trackUrl(key); if (u) return Synth.playUrl(u); } catch (e) { /* offline and not cached: use the melody */ }
  return fallback ? fallback() : (toast(t('noTrack')), false);
}

// ───────────────────────── writes
async function addRep(tid, stage) {
  const row = { id: uid(), pair_id: S.pair.id, task_id: tid, day: TODAY, stage };
  S.logs.push({ ...row, created_at: new Date().toISOString() });
  try { await q(sb.from('bm_logs').insert(row)); } catch (e) { S.logs = S.logs.filter(l => l.id !== row.id); fail(e); render(); }
}
async function removeReps(tid, onlyLast, anyDay) {
  const mine = S.logs.filter(l => l.task_id === tid && (anyDay || l.day === TODAY));
  const kill = (onlyLast ? mine.slice(-1) : mine).map(l => l.id); if (!kill.length) return;
  const before = S.logs; S.logs = S.logs.filter(l => !kill.includes(l.id));
  try { await q(sb.from('bm_logs').delete().in('id', kill)); } catch (e) { S.logs = before; fail(e); render(); }
}
async function saveState(x, st) {
  S.taskState[x.id] = st;
  try { await q(sb.from('bm_task_state').upsert({ pair_id: S.pair.id, task_id: x.id, stage: st.stage, mastered: st.mastered, updated_at: new Date().toISOString() })); } catch (e) { fail(e); }
}
async function updatePair(fields) {
  Object.assign(S.pair, fields);
  try { await q(sb.from('bm_pairs').update(fields).eq('id', S.pair.id)); } catch (e) { fail(e); }
}

// ───────────────────────── rendering shell
function toast(msg) { const el = $('#toast'); el.innerHTML = msg; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3200); }
const chip = id => `<span class="chip" style="--c:${TAAM[id].color}"><b class="he-mark">${glyph(id)}</b>${esc(tName(id))}</span>`;
const dots = (n, target) => Array.from({ length: target }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
const route = () => (location.hash.slice(1) || '/home').split('/').filter(Boolean);
function applyLang() { document.documentElement.lang = LANG; document.documentElement.dir = isHe() ? 'rtl' : 'ltr'; document.title = t('appTitle'); }

function render() {
  const r = route(); const key = r.join('/') + '|' + (S.pair ? S.pair.id : '');
  if (key !== UI.lastRoute) { stopEverything(); UI.lastRoute = key; window.scrollTo(0, 0); }
  applyLang(); renderTop();
  let html;
  const p = S.pair;
  try {
    if (S.loading) html = `<p class="loading">${t('loading')}</p>`;
    else if (!S.me) html = vLogin();
    else if (r[0] === 'add-student') html = vAddStudent();
    else if (r[0] === 'students' || !p) html = vStudents();
    else if (r[0] === 'task') html = vTask(r[1]);
    else if (r[0] === 'lesson') html = vLesson();
    else if (r[0] === 'history') html = vHistory();
    else if (r[0] === 'taamim') html = vLibrary();
    else if (r[0] === 'settings') html = vSettings();
    else html = vHome();
  } catch (e) { console.error(e); html = `<p class="card">Oops: ${esc(e.message)}</p>`; }
  $('#app').innerHTML = html;
  const inPair = !S.loading && S.me && p && !['students', 'add-student'].includes(r[0]);
  document.body.classList.toggle('has-nav', !!inPair);
  document.body.classList.toggle('wide', r[0] === 'lesson' || (!inPair && !!S.me));
  $('#bottomnav').innerHTML = !inPair ? '' : [['home', '🏠'], ['lesson', '🧑‍🏫'], ['history', '🗓️'], ['taamim', '🎵'], ['settings', '👤']]
    .map(([k, i]) => `<a href="#/${k}" class="${(r[0] || 'home') === k || (k === 'home' && r[0] === 'task') ? 'active' : ''}"><span>${i}</span>${t('nav_' + (k === 'settings' ? 'profile' : k))}</a>`).join('');
}
function renderTop() {
  const p = S.pair, me = S.me;
  const other = x => x.student_id === me.id ? x.tutor_id : x.student_id;
  $('#topbar').innerHTML = `
    <a class="brand" href="#/home"><img src="icon-192.png" alt="" class="logo">${t('brand')}</a>
    ${me && p && S.pairs.length > 1 ? `<select class="who" data-bind="pair">${S.pairs.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(first(nameOf(x.student_id)))} · ${esc(parName(x.parashah))}</option>`).join('')}</select>`
      : me && p ? `<span class="who static">${esc(t('withX', { name: nameOf(other(p)) }))}</span>` : ''}
    <div class="top-end">
      <button class="lang-btn" id="inst" data-act="install" hidden></button>
      <button class="lang-btn" data-act="lang" title="Language / שפה">${isHe() ? 'EN' : 'עב'}</button>
      ${me ? `<button class="avatar-btn" data-act="logout" title="${esc(t('signedInAs', { name: me.username }))} · ${t('logout')}">${esc((me.full_name || me.username)[0].toUpperCase())}</button>` : ''}
    </div>`;
  installRefresh();
}
function stopEverything() { Synth.stop(); UI.playing = false; clearInterval(UI.recTimer); if (Rec.active()) Rec.stop(); UI.recKey = null; }

// ───────────────────────── auth & profiles
function vLogin() {
  const up = UI.authMode === 'up';
  return `<form class="auth" id="authf" novalidate>
    <div class="auth-hero"><img src="icon-192.png" alt="" class="logo-lg"><h1>${t('brand')}</h1><p class="muted">${t('welcomeTag')}</p></div>
    <div class="card form">
      ${up ? `<label>${t('fullName')}<input id="a-name" autocomplete="name"></label>` : ''}
      <label>${t('username')}<input id="a-user" autocomplete="username" autocapitalize="none" spellcheck="false" dir="ltr">${up ? `<span class="hint">${t('uidHint')}</span>` : ''}</label>
      <label>${t('password')}<input id="a-pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" dir="ltr">${up ? `<span class="hint">${t('pwHint')}</span>` : ''}</label>
      <p class="err" role="alert">${esc(UI.authErr)}</p>
      <button class="btn primary full" type="submit">${up ? t('signUp') : t('signIn')}</button>
      <button class="linkbtn center" type="button" data-act="auth-mode">${up ? t('haveAccount') : t('noAccount')}</button>
      ${up ? '' : `<p class="hint center">${t('studentLoginHint')}</p>`}
    </div>
    <p class="credit">${t('credit')}</p></form>`;
}
async function submitAuth(e) {
  e.preventDefault();
  const up = UI.authMode === 'up';
  const name = up ? $('#a-name').value.trim() : '', id = $('#a-user').value.trim().toLowerCase(), pw = $('#a-pass').value;
  const err = m => { UI.authErr = m; const el = $('.auth .err'); if (el) el.textContent = m; };
  if (!/^[a-z0-9._-]{3,40}$/.test(id)) return err(t('badId'));
  if (pw.length < 6) return err(t('badPw'));
  if (up && !name) return err(t('needName'));
  const btn = $('#authf button[type=submit]'); btn.disabled = true; err('');
  const r = up ? await sb.auth.signUp({ email: idToEmail(id), password: pw, options: { data: { username: id, full_name: name } } })
               : await sb.auth.signInWithPassword({ email: idToEmail(id), password: pw });
  btn.disabled = false;
  if (r.error) { const m = r.error.message || ''; return err(/already|registered|exists/i.test(m) ? t('taken') : /invalid login|credentials/i.test(m) ? t('wrongLogin') : m); }
  if (!r.data.session) return err(t('confirmOn'));
  if (up) { try { await q(sb.from('bm_users').insert({ id: r.data.user.id, username: id, full_name: name })); } catch (e2) { if (!/duplicate/i.test(e2.message)) return err(e2.message); } }
  UI.authErr = ''; location.hash = '#/home'; await startSession(r.data.session.user);
}

function vStudents() {
  if (!S.rosterFresh && S.pairs.length) { S.rosterFresh = true; loadRoster().then(render).catch(() => {}); }
  return `<div class="t-head"><div><h1 class="page-title">${t('myStudents')}</h1><p class="muted">${t('studentsIntro')}</p></div><a class="btn primary" href="#/add-student">${t('addStudent')}</a></div>
  ${S.pairs.length ? `<div class="roster">${S.pairs.map(p => {
    const R = S.roster[p.id] || { lessons: [], logs: [] }; const L = currentLesson(R.lessons);
    const pct = weekPct(L, R.logs); const last = lastPractice(R.logs); const idle = last ? diffDays(last, TODAY) : null;
    const meTutor = p.tutor_id === S.me.id;
    return `<button class="card stu" data-act="open-profile" data-id="${p.id}">
      <div class="stu-top"><div class="avatar">${esc((nameOf(p.student_id)[0] || '?').toUpperCase())}</div><div><h3>${esc(nameOf(p.student_id))}</h3>
        <div class="muted small"><span lang="he">${esc(PAR[p.parashah] ? PAR[p.parashah].he : p.parashah)}</span>${isHe() ? '' : ' · ' + esc(parName(p.parashah))}</div>
        <div class="muted small" dir="ltr">${esc(user(p.student_id).username)}</div>${meTutor ? '' : `<div class="muted small">${t('tutorLbl')}: ${esc(nameOf(p.tutor_id))}</div>`}</div></div>
      <div class="meter"><div style="width:${pct}%;background:${pct >= 70 ? 'var(--green)' : pct >= 40 ? 'var(--gold)' : 'var(--red)'}"></div></div>
      <div class="stu-stats"><span>${t('pctWeek', { p: `<b>${pct}</b>` })}</span><span>🔥 ${streak(R.logs)}</span>${p.bm_date ? `<span>🎂 ${diffDays(TODAY, p.bm_date)}</span>` : ''}</div>
      <div class="flags">${idle == null ? `<span class="pill">${t('neverPracticed')}</span>` : idle >= 2 ? `<span class="pill bad">${t('noPracticeN', { n: idle })}</span>` : `<span class="pill ok">${idle === 0 ? t('practicedToday') : t('practicedYesterday')}</span>`}${L && addDays(L.date, 7) <= TODAY ? `<span class="pill cur">${t('lessonDue')}</span>` : ''}</div>
    </button>`;
  }).join('')}</div>` : `<p class="card muted">${t('noStudents')}</p>`}`;
}
const parashahOptions = sel => ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'].map(b => `<optgroup label="${isHe() ? BOOK_HE[b] : b}">${PARASHOT.filter(p => p.book === b).map(p => `<option value="${p.slug}" ${p.slug === sel ? 'selected' : ''}>${isHe() ? p.he : `${esc(p.en)} · ${p.he}`}</option>`).join('')}</optgroup>`).join('');
function vAddStudent() {
  return `<a class="back" href="#/students">${t('back')}</a><h1 class="page-title">${t('addStudentTitle')}</h1>
  <form class="card form" id="addf" novalidate>
    <label>${t('studentName')}<input id="as-name" autocomplete="off" dir="auto"></label>
    <label>${t('parashahLbl')}<select id="as-par">${parashahOptions('bereshit')}</select></label>
    <label>${t('bmDate')}<input type="date" id="as-date"></label>
    <div class="lbl">${t('loginFor')}</div>
    <div class="row wrap">
      <label class="grow">${t('newUser')}<input id="as-user" autocomplete="off" autocapitalize="none" spellcheck="false" dir="ltr"><span class="hint">${t('uidHint')}</span></label>
      <label class="grow">${t('newPass')}<input id="as-pass" autocomplete="new-password" dir="ltr"><span class="hint">${t('pwHint')}</span></label>
    </div>
    <p class="hint">${t('addStudentHint')}</p>
    <p class="err" role="alert"></p>
    <button class="btn primary full" type="submit">${t('addStudentBtn')}</button>
  </form>`;
}

// ───────────────────────── home
function vHome() {
  const p = S.pair; const L = currentLesson(); const sName = first(nameOf(p.student_id));
  const next = L ? addDays(L.date, 7) : null;
  const doneToday = L ? (L.tasks || []).filter(x => taskDone(x)).length : 0;
  const par = PAR[p.parashah];
  return `
  <section class="hero">
    <div class="hero-top">
      <div><div class="eyebrow">${fmt(TODAY, { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1>${isStudent() ? t('shalom', { name: `<bdi>${esc(sName)}</bdi>` }) : t('practiceOf', { name: `<bdi>${esc(sName)}</bdi>` })}</h1></div>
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
  if (x.type === 'verses') { const st = tState(x); sub = `<div class="stage-mini">${STAGES.map(s => `<span class="${st.mastered.includes(s.id) ? 'm' : s.id === st.stage ? 'cur' : ''}" title="${sLabel(s)}">${s.icon}</span>`).join('')}<em>${refLabel(x.verses)} · ${sLabel(STAGES.find(s => s.id === st.stage))}</em></div>`; }
  if (x.type === 'custom' && x.desc) sub = `<div class="muted small" dir="auto">${esc(x.desc)}</div>`;
  const prog = x.freq === 'once' ? `<span class="pill ${done ? 'ok' : ''}">${done ? t('done') : t('once')}</span>` : `<div class="dots">${dots(r, x.target)}</div>`;
  return `<a class="task-card ${done ? 'done' : ''}" href="#/task/${x.id}">
    <div class="ticon ${x.type}">${ICON[x.type]}</div>
    <div class="tbody"><div class="ttype">${t('type_' + x.type)}</div><div class="ttitle" dir="auto">${esc(taskTitle(x))}</div>${sub}</div>
    <div class="tprog">${prog}</div></a>`;
}

// ───────────────────────── task page
function roundsCtl(x) {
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

// ── verses task
function vUI(x) { return UI.verse[x.id] || (UI.verse[x.id] = { stage: tState(x).stage, tempo: 1, sel: 'all' }); }
const taskVerses = x => slice(S.text, x.verses);
const selVerses = x => { const ui = vUI(x); const vs = taskVerses(x); return ui.sel === 'all' ? vs : vs.filter(v => v.key === ui.sel); };
function vVerses(x) {
  const st = tState(x); const ui = vUI(x); const stage = STAGES.find(s => s.id === ui.stage);
  const curIdx = STAGES.findIndex(s => s.id === st.stage);
  const vs = taskVerses(x); const sel = selVerses(x);
  const rec = sel.filter(v => S.tracks[trackKey('verse', v.key)]).length;
  let controls = '';
  if (ui.stage === 'listen') controls = `<button class="btn primary" data-act="v-play" data-task="${x.id}">${t('play')}</button>`;
  if (ui.stage === 'along') controls = `<button class="btn primary" data-act="v-play" data-task="${x.id}">${t('singAlong')}</button>`;
  if (ui.stage === 'solo') controls = `<button class="btn" data-act="v-play" data-task="${x.id}">${t('hearRec')}</button>`;
  if (ui.stage === 'scroll') controls = `<button class="btn primary" data-act="peek">${t('peek')}</button><button class="btn" data-act="v-play" data-task="${x.id}">${t('hearRec')}</button>`;
  const isLast = ui.stage === 'scroll'; const mastered = st.mastered.includes(ui.stage);
  return `
  <div class="stages">${STAGES.map((s, i) => `<button class="stage ${s.id === ui.stage ? 'active' : ''} ${st.mastered.includes(s.id) ? 'mastered' : ''} ${i > curIdx ? 'locked' : ''}" data-act="stage" data-task="${x.id}" data-stage="${s.id}"><span class="si">${st.mastered.includes(s.id) ? '✓' : i > curIdx ? '🔒' : s.icon}</span>${sLabel(s)}</button>`).join('')}</div>
  <p class="stage-desc">${stage.icon} ${sDesc(stage)}</p>
  ${vs.length > 1 ? `<div class="vsel"><button class="${ui.sel === 'all' ? 'on' : ''}" data-act="v-sel" data-task="${x.id}" data-v="all">${t('all')}</button>${vs.map(v => `<button class="${ui.sel === v.key ? 'on' : ''}" data-act="v-sel" data-task="${x.id}" data-v="${v.key}">${verseLabel(v)}</button>`).join('')}</div>` : ''}
  ${textPanel(sel, { tikkun: ui.stage === 'scroll' })}
  <div class="player">
    <div class="pbtns">${controls}</div>
    <div class="prow"><label class="tempo" dir="ltr">🐢 <input type="range" min="0.6" max="1.3" step="0.05" value="${ui.tempo}" data-bind="tempo" data-task="${x.id}"> 🐇</label>
    <span class="src">${rec === sel.length && rec ? t('tutorVoice') : rec ? t('partVoice') : t('synthVoice')}</span></div>
  </div>
  <div class="master-row">${mastered && isLast ? `<span class="pill ok big">${t('scrollMastered')}</span>`
    : mastered ? `<span class="muted small">${t('stageMastered')}</span>`
    : `<button class="btn success" data-act="master" data-task="${x.id}">${isLast ? t('gotStage') : t('gotStageNext')}</button>`}</div>`;
}
function hl(id) { document.querySelectorAll('.w.hl').forEach(e => e.classList.remove('hl')); const e = id && document.getElementById(id); if (e) { e.classList.add('hl'); if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
async function playVerseSeq(x) {
  const ui = vUI(x);
  for (const v of selVerses(x)) {
    const ve = () => document.getElementById('v-' + v.i);
    ve() && ve().classList.add('active');
    let ok;
    let url = null; try { url = await trackUrl(trackKey('verse', v.key)); } catch (e) { url = null; }
    if (url) ok = await Synth.playUrl(url, ui.tempo);
    else ok = await Synth.playWords(v.words.map((w, wi) => ({ ...w, el: `w-${v.i}-${wi}` })), ui.tempo, hl);
    ve() && ve().classList.remove('active');
    if (!ok || !UI.playing) { hl(''); return false; }
  }
  hl(''); return true;
}

// ── ta'am task
function vTaamTask(x) {
  const qz = UI.quiz[x.id];
  return `
  <div class="taam-grid">${x.taamim.map(id => { const tm = TAAM[id]; return `
    <div class="taam-card" style="--c:${tm.color}">
      <div class="tglyph" lang="he">${glyph(id)}</div>
      <div class="tnames"><b lang="he">${tm.he}</b>${isHe() ? '' : `<span>${esc(tm.en)}</span>`}<em>${tm.kind === 'disj' ? t('stopKind') : t('connKind')} · ${t('inText', { n: countIn(id) })}</em></div>
      <div class="tbtns"><button class="btn small" data-act="taam-play" data-id="${id}">${t('listen')}</button><button class="btn small ghost" data-act="taam-along" data-id="${id}">${t('singAlong')}</button></div>
      <div class="src small">${S.tracks[trackKey('taam', id)] ? t('tutorVoice') : t('synthVoice')}</div>
    </div>`; }).join('')}</div>
  <div class="card quiz">
    <h3>${t('earQuiz')}</h3>
    ${!qz ? `<p class="muted">${t('quizIntro')}</p><button class="btn primary" data-act="quiz-start" data-task="${x.id}">${t('startQuiz')}</button>`
      : qz.i >= qz.qs.length ? `<p class="quiz-score">${t('youGot', { s: qz.score, n: qz.qs.length })} ${qz.score === qz.qs.length ? t('perfect') : qz.score >= 3 ? t('nice') : t('keepGoing')}</p><button class="btn" data-act="quiz-start" data-task="${x.id}">${t('playAgainQuiz')}</button>`
      : `<div class="quiz-q"><span class="muted small">${t('questionOf', { i: qz.i + 1, n: qz.qs.length })}</span><button class="btn small" data-act="quiz-replay" data-task="${x.id}">${t('replay')}</button></div>
         <div class="quiz-opts">${qz.pool.map(id => { const right = id === qz.qs[qz.i]; const cls = qz.picked ? (right ? 'right' : id === qz.picked ? 'wrong' : '') : ''; return `<button class="qopt ${cls}" data-act="quiz-pick" data-task="${x.id}" data-id="${id}" ${qz.picked ? 'disabled' : ''}><b lang="he">${glyph(id)}</b>${esc(tName(id))}</button>`; }).join('')}</div>
         ${qz.picked ? `<button class="btn primary" data-act="quiz-next" data-task="${x.id}">${qz.i + 1 < qz.qs.length ? t('next') : t('seeScore')}</button>` : ''}`}
  </div>`;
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
    ${has ? `<div class="eyebrow">${t('tutorAudio')}</div><button class="btn" data-act="custom-play" data-task="${x.id}">${t('play')}</button>` : ''}</div>`;
}

// ───────────────────────── lesson workspace (review last week → plan next week)
const draftKey = () => 'bmDraft-' + S.pair.id;
function draft() {
  let d = lsGet(draftKey(), null);
  const todayL = S.lessons.find(l => l.date === TODAY);
  if (d && d.day !== TODAY) d = null; // drafts are for today's lesson only
  if (!d) {
    const [r0, r1] = readingRange(S.pair, S.text);
    if (todayL) d = { day: TODAY, editingId: todayL.id, from: todayL.verses_from || r0, to: todayL.verses_to || r0, taamim: [...(todayL.new_taamim || [])], notes: todayL.notes || '', tasks: (todayL.tasks || []).map(x => ({ ...x })) };
    else {
      const ends = S.lessons.flatMap(l => (l.tasks || []).filter(x => x.type === 'verses' && x.startStage !== 'scroll').map(x => S.text.idx[x.verses[1]])).filter(i => i != null);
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
  const [r0] = readingRange(S.pair, S.text);
  const out = [];
  if (d.taamim.length) {
    out.push({ id: shortId(), type: 'taam', taamim: [...d.taamim], target: 3, freq: 'daily' });
    const huntFrom = S.text.verses[Math.max(S.text.idx[r0], S.text.idx[d.to] - 9)].key;
    out.push({ id: shortId(), type: 'hunt', taamim: [...d.taamim], verses: [huntFrom, d.to], target: 1, freq: 'once' });
  }
  out.push({ id: shortId(), type: 'verses', verses: [d.from, d.to], target: 3, freq: 'daily' });
  const fi = S.text.idx[d.from], ri = S.text.idx[r0];
  if (fi > ri) out.push({ id: shortId(), type: 'verses', verses: [r0, S.text.verses[fi - 1].key], target: 1, freq: 'daily', startStage: 'scroll' });
  return out;
}
function vLesson() {
  const p = S.pair; const prev = prevLesson(); const d = draft();
  const sugg = suggestTaamim(d); const groups = [...new Set(TAAMIM.map(x => x.group))];
  const rv = readingVerses(); const opts = sel => rv.map(v => `<option value="${v.key}" ${v.key === sel ? 'selected' : ''}>${verseLabel(v)} · ${esc(strip(v.t).split(' ').slice(0, 3).join(' '))}</option>`).join('');
  return `<div class="t-head"><div><div class="eyebrow">${esc(nameOf(p.student_id))} · ${esc(parName(p.parashah))}</div><h1 class="page-title">${t('lessonTitle', { date: fmt(TODAY, { weekday: 'long', day: 'numeric', month: 'long' }) })}</h1></div></div>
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
  if (x.type === 'taam') tracks = x.taamim.map(id => trackRow(trackKey('taam', id), `<span class="he-mark" lang="he">${glyph(id)}</span> ${esc(tName(id))}`)).join('');
  if (x.type === 'verses') tracks = slice(S.text, x.verses).map(v => trackRow(trackKey('verse', v.key), t('verseN', { r: verseLabel(v) }), `<span lang="he" dir="rtl">${esc(strip(v.t).split(' ').slice(0, 5).join(' '))}…</span>`)).join('');
  if (x.type === 'custom') tracks = trackRow(trackKey('task', x.id), '🎧', '');
  const meta = [t('type_' + x.type), x.verses ? refLabel(x.verses) : '', x.startStage ? t('startsScroll') : ''].filter(Boolean).join(' · ');
  return `<div class="btask">
    <div class="btask-top"><span class="ticon ${x.type}">${ICON[x.type]}</span>
      <div class="grow">${x.type === 'custom' ? `<input data-bind="dt.title" data-i="${i}" value="${esc(x.title || '')}" placeholder="${esc(t('taskTitlePh'))}">` : `<b>${esc(taskTitle(x))}</b>`}<div class="muted small">${meta}</div>
        ${x.type === 'custom' ? `<input data-bind="dt.desc" data-i="${i}" value="${esc(x.desc || '')}" placeholder="${esc(t('instructions'))}">` : ''}</div>
      ${x.freq === 'daily' ? `<label class="tgt">×<input type="number" min="1" max="10" data-bind="dt.target" data-i="${i}" value="${x.target}">${t('perDay')}</label>` : `<span class="pill">${t('once')}</span>`}
      <button class="icon-btn" data-act="d-del" data-i="${i}" aria-label="✕">✕</button></div>
    ${tracks ? `<div class="btracks">${tracks}</div>` : ''}
  </div>`;
}
function trackRow(key, label, sub = '') {
  const has = !!S.tracks[key]; const recNow = UI.recKey === key; const up = UI.uploading === key;
  return `<div class="track"><div class="grow"><b>${label}</b>${sub ? `<div class="muted small">${sub}</div>` : ''}</div>
    <span class="pill ${has ? 'ok' : ''}">${up ? t('uploading') : has ? t('recYours') : t('recSynth')}</span>
    <button class="icon-btn" data-act="tr-play" data-key="${esc(key)}" aria-label="▶">▶</button>
    <button class="btn small rec ${recNow ? 'recording' : ''}" data-act="tr-rec" data-key="${esc(key)}">${recNow ? t('stop') : t('record')}</button>
    <label class="btn small ghost">${t('upload')}<input type="file" accept="audio/*" data-upload="${esc(key)}" hidden></label>
    ${has ? `<button class="icon-btn" data-act="tr-del" data-key="${esc(key)}" aria-label="🗑">🗑</button>` : ''}</div>`;
}
function heatmap(L) {
  const days = lessonDays(L);
  if (!days.length) return `<p class="muted">${t('noDays')}</p>`;
  return `<div class="heat-wrap"><table class="heat"><thead><tr><th></th>${days.map(d => `<th class="${d === TODAY ? 'today' : ''}">${wd(d)}<br><span>${fmt(d, { day: 'numeric', month: 'numeric' })}</span></th>`).join('')}</tr></thead><tbody>
  ${(L.tasks || []).map(x => `<tr><td class="tname"><a href="#/task/${x.id}">${ICON[x.type]} ${esc(taskTitle(x))}</a><span class="muted small">${x.freq === 'once' ? t('once') : `${x.target}×${t('perDay')}`}${x.type === 'verses' ? ` · ${sLabel(STAGES.find(s => s.id === tState(x).stage))}` : ''}</span></td>
    ${days.map(d => { const n = reps(x.id, d);
      if (x.freq === 'once') return `<td><span class="cell ${n ? 'l3' : 'l0'}">${n ? '✓' : ''}</span></td>`;
      const lvl = n === 0 ? 0 : n >= x.target ? 3 : n / x.target >= .5 ? 2 : 1; return `<td><span class="cell l${lvl}">${n || ''}</span></td>`; }).join('')}</tr>`).join('')}
  </tbody></table></div><div class="legend"><span class="cell l0"></span>${t('none')} <span class="cell l1"></span>${t('started')} <span class="cell l2"></span>${t('half')} <span class="cell l3"></span>${t('met')}</div>`;
}

// ───────────────────────── history / library / settings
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
  const groups = [...new Set(TAAMIM.map(x => x.group))];
  return `<h1 class="page-title">${t('taamimTitle')}</h1><p class="muted">${t('libIntro')}</p>
  ${groups.map(g => `<h2 class="group">${esc(gName(g))}</h2><div class="lib">${TAAMIM.filter(x => x.group === g).map(x => {
    const status = L && (L.new_taamim || []).includes(x.id) ? [t('thisWeek'), 'cur'] : learned.includes(x.id) ? [t('learned'), 'ok'] : [t('comingUp'), ''];
    return `<div class="lib-item" style="--c:${x.color}"><b class="lg" lang="he">${glyph(x.id)}</b><div><div lang="he" class="he">${x.he}</div>${isHe() ? '' : `<div class="small">${esc(x.en)}</div>`}</div>
      <span class="muted small">${countIn(x.id)}×</span><span class="pill ${status[1]}">${status[0]}</span><button class="icon-btn" data-act="taam-play" data-id="${x.id}" aria-label="▶">▶</button></div>`;
  }).join('')}</div>`).join('')}`;
}
function readingPreset(p, text) {
  const [a, b] = readingRange(p, text); const vs = text.verses; const meta = PAR[p.parashah];
  if (a === vs[0].key && b === vs[vs.length - 1].key) return 'full';
  const ai = (meta.aliyot || []).findIndex(([x, y]) => x === a && y === b); if (ai >= 0) return 'a' + (ai + 1);
  if (b === vs[vs.length - 1].key && text.idx[b] - text.idx[a] === 2) return 'maftir';
  return 'custom';
}
function vSettings() {
  const p = S.pair; const text = S.text; const preset = readingPreset(p, text); const [a, b] = readingRange(p, text);
  const aliyot = (PAR[p.parashah].aliyot || []);
  const opts = sel => text.verses.map(v => `<option value="${v.key}" ${v.key === sel ? 'selected' : ''}>${verseLabel(v)} · ${esc(strip(v.t).split(' ').slice(0, 3).join(' '))}</option>`).join('');
  return `<h1 class="page-title">${t('settings')}</h1>
  <div class="card pair"><div><div class="eyebrow">${t('studentLbl')}</div><b>${esc(nameOf(p.student_id))}</b> <code>${esc(user(p.student_id).username)}</code></div><div><div class="eyebrow">${t('tutorLbl')}</div><b>${esc(nameOf(p.tutor_id))}</b> <code>${esc(user(p.tutor_id).username)}</code></div></div>
  <div class="card form">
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
    <label>${t('yourName')}<input data-bind="me.full_name" value="${esc(S.me.full_name || '')}" dir="auto"></label>
    <div class="lbl">${t('yourUsername')}: <code>${esc(S.me.username)}</code></div>
    <div class="row wrap"><label class="grow">${t('newPassword')}<input type="password" id="new-pw" autocomplete="new-password" dir="ltr"></label><button class="btn small" data-act="change-pw">${t('changePw')}</button></div>
  </div>
  <div class="row wrap">${S.pair.tutor_id === S.me.id ? `<a class="btn ghost" href="#/students">${t('allStudents')}</a><a class="btn ghost" href="#/add-student">${t('addStudent')}</a>` : ''}
    <button class="btn ghost" data-act="logout">${t('logout')}</button>${S.pair.tutor_id === S.me.id ? `<button class="btn ghost danger" data-act="del-pair">${t('removeStudent')}</button>` : ''}</div>
  <p class="credit">${t('credit')}</p>`;
}

// ───────────────────────── actions
const T = el => findTask(el.dataset.task);
const ACT = {
  'auth-mode'() { UI.authMode = UI.authMode === 'up' ? 'in' : 'up'; UI.authErr = ''; render(); },
  async logout() { stopEverything(); if (S.channel) sb.removeChannel(S.channel); await sb.auth.signOut(); lsSet('bmPair', null); location.hash = '#/home'; location.reload(); },
  lang() { LANG = isHe() ? 'en' : 'he'; lsSet('bmLang', LANG); render(); },
  async 'open-profile'(el) { S.loading = true; render(); try { await openPair(el.dataset.id, false); } catch (e) { fail(e); } S.loading = false; location.hash = '#/home'; render(); },
  async 'change-pw'() {
    const pw = $('#new-pw').value; if (pw.length < 6) return toast(t('badPw'));
    const { error } = await sb.auth.updateUser({ password: pw }); if (error) return fail(error);
    $('#new-pw').value = ''; toast(t('pwChanged'));
  },
  async 'del-pair'() {
    if (!confirm(t('removeConfirm'))) return;
    try { await q(sb.from('bm_pairs').delete().eq('id', S.pair.id)); } catch (e) { return fail(e); }
    S.pairs = S.pairs.filter(p => p.id !== S.pair.id); S.pair = null; lsSet('bmPair', null);
    if (S.channel) { sb.removeChannel(S.channel); S.channel = null; }
    await loadRoster(); location.hash = '#/students'; render();
  },
  fs(el) { const v = Math.max(20, Math.min(64, lsGet('bmFont', 34) + +el.dataset.d)); lsSet('bmFont', v); const tp = $('#tp'); if (tp) tp.style.setProperty('--fs', v + 'px'); },
  install() { if (deferredInstall) { const pr = deferredInstall; deferredInstall = null; pr.prompt(); installRefresh(); } else showInstall(); },

  // rounds (self-reported; they go up and down)
  async 'rep-plus'(el) { const { task: x } = T(el); const pr = addRep(x.id, x.type === 'verses' ? vUI(x).stage : 'manual'); toast(t('plusRound')); render(); await pr; },
  async 'rep-minus'(el) { const { task: x } = T(el); const pr = removeReps(x.id, true); toast(t('minusRound')); render(); await pr; },
  async 'rep-clear'(el) { const { task: x } = T(el); const pr = removeReps(x.id, false); toast(t('cleared')); render(); await pr; },
  async 'once-toggle'(el) { const { task: x } = T(el); const pr = reps(x.id) ? removeReps(x.id, false, true) : addRep(x.id, 'manual'); render(); await pr; },

  // verses
  stage(el) {
    const { task: x } = T(el); const st = tState(x);
    if (STAGES.findIndex(s => s.id === el.dataset.stage) > STAGES.findIndex(s => s.id === st.stage)) return toast(t('masterFirst'));
    stopEverything(); vUI(x).stage = el.dataset.stage; render();
  },
  'v-sel'(el) { stopEverything(); vUI(T(el).task).sel = el.dataset.v; render(); },
  async 'v-play'(el) {
    const { task: x } = T(el);
    if (UI.playing) { stopEverything(); render(); return; }
    UI.playing = true; el.innerHTML = t('stop'); el.classList.add('busy');
    const ok = await playVerseSeq(x); UI.playing = false;
    const stg = vUI(x).stage;
    if (ok && (stg === 'listen' || stg === 'along')) { addRep(x.id, stg); toast(stg === 'listen' ? t('niceListen') : t('niceSing')); }
    render();
  },
  async master(el) {
    const { task: x } = T(el); const st = { ...tState(x), mastered: [...tState(x).mastered] }; const ui = vUI(x);
    if (!st.mastered.includes(ui.stage)) st.mastered.push(ui.stage);
    const i = STAGES.findIndex(s => s.id === ui.stage);
    if (i < STAGES.length - 1) { st.stage = STAGES[i + 1].id; ui.stage = st.stage; toast(t('unlocked', { s: sLabel(STAGES[i + 1]) })); }
    else toast(t('amazing'));
    const pr = saveState(x, st); render(); await pr;
  },

  // ta'amim
  async 'taam-play'(el) { el.classList.add('busy'); await playKey(trackKey('taam', el.dataset.id), () => Synth.playMotif(el.dataset.id)); el.classList.remove('busy'); },
  async 'taam-along'(el) {
    const id = el.dataset.id; el.classList.add('busy');
    let url = null; try { url = await trackUrl(trackKey('taam', id)); } catch (e) {}
    if (url) { for (let i = 0; i < 3; i++) if (!(await Synth.playUrl(url))) break; } else await Synth.playMotif(id, 0.9, 3);
    el.classList.remove('busy');
  },
  'quiz-start'(el) {
    const { task: x } = T(el);
    const pool = [...x.taamim]; const extra = learnedTaamim().filter(id => !pool.includes(id));
    while (pool.length < 4 && extra.length) pool.push(extra.splice(Math.floor(Math.random() * extra.length), 1)[0]);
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
  async 'custom-play'(el) { await playKey(trackKey('task', el.dataset.task)); },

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
  'd-suggest'() { const d = draft(); d.tasks = [...d.tasks.filter(x => x.type === 'custom'), ...suggestTasks(d)]; saveDraft(d); render(); },
  'd-add'() { const d = draft(); d.tasks.push({ id: shortId(), type: 'custom', title: '', desc: '', target: 1, freq: 'daily' }); saveDraft(d); render(); },
  'd-del'(el) { const d = draft(); d.tasks.splice(+el.dataset.i, 1); saveDraft(d); render(); },
  async 'd-save'(el) {
    const d = draft(); if (!d.tasks.length) return toast(t('needTask'));
    const tasks = d.tasks.map(x => x.type === 'custom' ? { ...x, title: x.title || t('type_custom') } : x);
    const row = { pair_id: S.pair.id, date: TODAY, verses_from: d.from, verses_to: d.to, new_taamim: d.taamim, notes: d.notes || '', tasks, updated_at: new Date().toISOString() };
    el.disabled = true;
    try {
      if (d.editingId) { const r = (await q(sb.from('bm_lessons').update(row).eq('id', d.editingId).select()))[0]; S.lessons = S.lessons.map(l => l.id === r.id ? r : l); }
      else { const r = (await q(sb.from('bm_lessons').insert(row).select()))[0]; S.lessons.push(r); S.lessons.sort((a, b) => a.date < b.date ? -1 : 1); }
    } catch (e) { el.disabled = false; return fail(e); }
    localStorage.removeItem(draftKey()); toast(t('savedWeek')); location.hash = '#/home';
  },

  // recordings: the microphone is only needed here, during the lesson
  async 'tr-play'(el) {
    const k = el.dataset.key; el.classList.add('busy');
    await playKey(k, () => {
      if (k.startsWith('taam:')) return Synth.playMotif(k.slice(5));
      const m = k.match(/ (\d+:\d+)$/); const v = m && S.text.verses[S.text.idx[m[1]]];
      return v ? Synth.playWords(v.words, 1) : (toast(t('noTrack')), false);
    });
    el.classList.remove('busy');
  },
  async 'tr-rec'(el) {
    const k = el.dataset.key;
    if (Rec.active()) {
      if (UI.recKey !== k) return toast(t('stopOther'));
      clearInterval(UI.recTimer); const r = await Rec.stop(); UI.recKey = null;
      if (r && r.secs >= 0.5) { UI.uploading = k; render(); try { await saveTrack(k, r.blob); toast(t('recSaved')); } catch (e) { fail(e); } UI.uploading = null; }
      render(); return;
    }
    Synth.stop();
    try { await Rec.start(); } catch (e) { return toast(t('micErr', { e: esc(e.message) })); }
    UI.recKey = k; const t0 = Date.now(); render();
    const sel = `[data-act="tr-rec"][data-key="${CSS.escape(k)}"]`;
    const tick = () => { const b = document.querySelector(sel); if (b) b.innerHTML = `${t('stop')} · ${Math.floor((Date.now() - t0) / 1000)}s`; };
    tick(); UI.recTimer = setInterval(tick, 500);
  },
  async 'tr-del'(el) { try { await deleteTrack(el.dataset.key); } catch (e) { fail(e); } render(); },
};
function playQ(x) { const qz = UI.quiz[x.id]; const id = qz.qs[qz.i]; playKey(trackKey('taam', id), () => Synth.playMotif(id)); }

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
document.addEventListener('submit', e => { if (e.target.id === 'authf') submitAuth(e); if (e.target.id === 'addf') addStudent(e); });

// The tutor creates (or links) the student's login and the pairing in one step.
// A second client that stores no session signs in as the student, so the tutor stays logged in.
async function addStudent(e) {
  e.preventDefault();
  const name = $('#as-name').value.trim(), un = $('#as-user').value.trim().toLowerCase(), pw = $('#as-pass').value;
  const err = m => { const el = $('#addf .err'); if (el) el.textContent = m; };
  if (!name) return err(t('needName'));
  if (!/^[a-z0-9._-]{3,40}$/.test(un)) return err(t('badId'));
  if (pw.length < 6) return err(t('badPw'));
  const btn = $('#addf button[type=submit]'); btn.disabled = true; err('');
  try {
    const aux = window.supabase.createClient(CONFIG.SB_URL, CONFIG.SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'bm-aux' } });
    let r = await aux.auth.signUp({ email: idToEmail(un), password: pw, options: { data: { username: un, full_name: name } } });
    if (r.error && /already|registered|exists/i.test(r.error.message || '')) {
      r = await aux.auth.signInWithPassword({ email: idToEmail(un), password: pw });
      if (r.error) throw new Error(t('wrongExisting'));
    } else if (r.error) throw r.error;
    if (!r.data.session) throw new Error(t('confirmOn'));
    const sid = r.data.user.id;
    if (sid === S.me.id) throw new Error(t('badId'));
    const existing = (await q(aux.from('bm_users').select('*').eq('id', sid)))[0];
    if (!existing) await q(aux.from('bm_users').insert({ id: sid, username: un, full_name: name }));
    else if (!existing.full_name) await q(aux.from('bm_users').update({ full_name: name }).eq('id', sid));
    await aux.auth.signOut({ scope: 'local' });
    S.users[sid] = { id: sid, username: un, full_name: (existing && existing.full_name) || name };
    let pair = S.pairs.find(x => x.student_id === sid && x.tutor_id === S.me.id);
    if (pair) toast(t('alreadyStudent'));
    else {
      pair = (await q(sb.from('bm_pairs').insert({ student_id: sid, tutor_id: S.me.id, parashah: $('#as-par').value, bm_date: $('#as-date').value || null }).select()))[0];
      S.pairs.push(pair); toast(t('studentAdded', { name: esc(name), u: esc(un) }));
    }
    await openPair(pair.id, false); location.hash = '#/lesson'; render();
  } catch (ex) { btn.disabled = false; err(ex.message || String(ex)); }
}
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
  if (b === 'pair') { S.loading = true; render(); try { await openPair(val, false); } catch (err) { fail(err); } S.loading = false; location.hash = '#/home'; render(); return; }
  if (b === 'lang') { LANG = val; lsSet('bmLang', LANG); render(); return; }
  if (b === 'font') { lsSet('bmFont', +val); return; }
  if (b === 'tempo') return;
  if (b === 'me.full_name') {
    const v = val.trim(); if (!v) return;
    try { await q(sb.from('bm_users').update({ full_name: v }).eq('id', S.me.id)); S.me.full_name = v; S.users[S.me.id] = S.me; toast(t('nameSaved')); render(); } catch (err) { fail(err); }
    return;
  }
  const [scope, field] = b.split('.');
  if (scope === 'p') {
    if (field === 'parashah') { S.text = await loadText(val); localStorage.removeItem(draftKey()); UI.customReading = false; await updatePair({ parashah: val, reading_from: null, reading_to: null }); }
    else if (field === 'preset') {
      UI.customReading = val === 'custom';
      const vs = S.text.verses; const al = PAR[S.pair.parashah].aliyot || [];
      const r = val === 'full' ? [null, null] : val === 'maftir' ? [vs[vs.length - 3].key, vs[vs.length - 1].key]
        : val === 'custom' ? readingRange(S.pair, S.text) : al[+val.slice(1) - 1];
      await updatePair({ reading_from: r[0], reading_to: r[1] });
    }
    else await updatePair({ [field]: field === 'bm_date' ? (val || null) : val });
    toast(t('saved')); render(); return;
  }
  if (scope === 'd') {
    const d = draft(); d[field] = val;
    if (field === 'from' && S.text.idx[d.to] < S.text.idx[d.from]) d.to = d.from;
    if (field === 'to' && S.text.idx[d.from] > S.text.idx[d.to]) d.from = d.to;
    saveDraft(d); if (field !== 'notes') render(); return;
  }
  if (scope === 'dt') { const d = draft(); const x = d.tasks[+el.dataset.i]; x[field] = field === 'target' ? Math.max(1, Math.min(10, +val || 1)) : val; saveDraft(d); }
}
function onInput(e) {
  const el = e.target; const b = el.dataset && el.dataset.bind; if (!b) return;
  if (b === 'tempo') { const x = findTask(el.dataset.task).task; if (x) vUI(x).tempo = +el.value; return; }
  if (b === 'font') { lsSet('bmFont', +el.value); const s = $('.sample'); if (s) s.style.fontSize = el.value + 'px'; return; }
  if (b === 'd.notes') { const d = draft(); d.notes = el.value; saveDraft(d); return; }
  if (b.startsWith('dt.') && el.type !== 'number') { const d = draft(); d.tasks[+el.dataset.i][b.slice(3)] = el.value; saveDraft(d); }
}
document.addEventListener('change', onChange);
document.addEventListener('input', onInput);
window.addEventListener('hashchange', render);

boot();
})();
