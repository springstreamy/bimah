/* Ta'amim, learning stages and Hebrew labels. */

/*
 * Ta'amim (cantillation marks).
 * cps    = Unicode code points that carry this ta'am in the text
 * motif  = PLACEHOLDER melody for the synth: [semitones from reciting tone, beats].
 *          These are NOT authentic nusach. In the real app the tutor records each one.
 */
const TAAMIM = [
  // Sof pasuk group
  { id:'mercha',      he:'מֵרְכָא',          en:'Mercha',        group:'Sof Pasuk group', kind:'conj', cps:[0x05A5], color:'#3b82c4', motif:[[0,.6],[-2,1]] },
  { id:'tipcha',      he:'טִפְחָא',          en:'Tipcha',        group:'Sof Pasuk group', kind:'disj', cps:[0x0596], color:'#1f5fa8', motif:[[2,.5],[0,.5],[-1,1.2]] },
  { id:'sofpasuk',    he:'סוֹף פָּסוּק',     en:'Sof Pasuk',     group:'Sof Pasuk group', kind:'disj', cps:[],       color:'#173e70', motif:[[2,.5],[0,.5],[-2,.6],[0,1.8]], glyph:'אֽ׃' },
  // Etnachta group
  { id:'munach',      he:'מוּנַח',           en:'Munach',        group:'Etnachta group',  kind:'conj', cps:[0x05A3], color:'#2f9e6a', motif:[[0,.6],[2,1]] },
  { id:'etnachta',    he:'אֶתְנַחְתָּא',     en:'Etnachta',      group:'Etnachta group',  kind:'disj', cps:[0x0591], color:'#1c7048', motif:[[2,.5],[4,.5],[2,.5],[0,1.6]] },
  // Katan group
  { id:'mahpach',     he:'מַהְפַּךְ',        en:'Mahpach',       group:'Zakef Katan group', kind:'conj', cps:[0x05A4], color:'#e08a1e', motif:[[4,.6],[2,.8]] },
  { id:'pashta',      he:'פַּשְׁטָא',        en:'Pashta',        group:'Zakef Katan group', kind:'disj', cps:[0x0599], color:'#c4621a', motif:[[2,.5],[4,.5],[2,.5],[0,1.2]] },
  { id:'qadma',       he:'קַדְמָא',          en:'Qadma',         group:'Zakef Katan group', kind:'conj', cps:[0x05A8], color:'#d9a21b', motif:[[2,.6],[4,.8]] },
  { id:'zakefkatan',  he:'זָקֵף קָטֹן',      en:'Zakef Katan',   group:'Zakef Katan group', kind:'disj', cps:[0x0594], color:'#a3471a', motif:[[4,.6],[7,.6],[5,1.4]] },
  // Revia
  { id:'revia',       he:'רְבִיעִי',         en:'Revia',         group:'Revia',            kind:'disj', cps:[0x0597], color:'#8e44ad', motif:[[7,.5],[9,.5],[7,.5],[5,1.2]] },
  // Tevir group
  { id:'darga',       he:'דַּרְגָּא',        en:'Darga',         group:'Tevir group',      kind:'conj', cps:[0x05A7], color:'#d0457a', motif:[[0,.4],[-1,.4],[0,.4],[2,.8]] },
  { id:'tevir',       he:'תְּבִיר',          en:'Tevir',         group:'Tevir group',      kind:'disj', cps:[0x059B], color:'#a3245a', motif:[[5,.5],[4,.5],[2,.5],[4,1.2]] },
  // Segol group
  { id:'zarqa',       he:'זַרְקָא',          en:'Zarqa',         group:'Segol group',      kind:'disj', cps:[0x0598,0x05AE], color:'#0f8b8d', motif:[[7,.35],[9,.35],[7,.35],[5,.35],[4,.35],[2,1]] },
  { id:'segol',       he:'סֶגּוֹל',          en:'Segol',         group:'Segol group',      kind:'disj', cps:[0x0592], color:'#0a5f60', motif:[[2,.5],[4,.5],[5,.5],[4,.5],[2,1.2]] },
  // Geresh / Telisha
  { id:'geresh',      he:'גֵּרֵשׁ',          en:'Geresh',        group:'Geresh & Telisha', kind:'disj', cps:[0x059C,0x059D], color:'#6d7a1f', motif:[[5,.5],[7,1.2]] },
  { id:'gershayim',   he:'גֵּרְשַׁיִם',      en:'Gershayim',     group:'Geresh & Telisha', kind:'disj', cps:[0x059E], color:'#55600f', motif:[[5,.4],[7,.4],[9,.4],[7,1.2]] },
  { id:'telishaqetana', he:'תְּלִישָׁא קְטַנָּה', en:'Telisha Qetana', group:'Geresh & Telisha', kind:'conj', cps:[0x05A9], color:'#8a9a2a', motif:[[7,.4],[5,.4],[4,.8]] },
  { id:'telishagedola', he:'תְּלִישָׁא גְּדוֹלָה', en:'Telisha Gedola', group:'Geresh & Telisha', kind:'disj', cps:[0x05A0], color:'#4a5410', motif:[[0,.4],[2,.4],[4,.4],[5,1]] },
  // Rare
  { id:'pazer',       he:'פָּזֵר',           en:'Pazer',         group:'Rare ta’amim', kind:'disj', cps:[0x05A1], color:'#6b6b6b', motif:[[4,.3],[5,.3],[7,.3],[9,.3],[7,.3],[5,.3],[4,1]] },
  { id:'zakefgadol',  he:'זָקֵף גָּדוֹל',    en:'Zakef Gadol',   group:'Rare ta’amim', kind:'disj', cps:[0x0595], color:'#7a4a2a', motif:[[4,.5],[7,.5],[9,.5],[7,1.4]] },
  { id:'shalshelet',  he:'שַׁלְשֶׁלֶת',      en:'Shalshelet',    group:'Rare ta’amim', kind:'disj', cps:[0x0593], color:'#5b3a8a', motif:[[4,.25],[5,.25],[4,.25],[5,.25],[4,.25],[5,.25],[2,1.2]] },
  { id:'merchakefula',he:'מֵרְכָא כְּפוּלָה', en:'Mercha Kefula', group:'Rare ta’amim', kind:'conj', cps:[0x05A6], color:'#4f6f8f', motif:[[0,.5],[-2,.5],[0,1]] },
  { id:'yetiv',       he:'יְתִיב',           en:'Yetiv',         group:'Rare ta’amim', kind:'disj', cps:[0x059A], color:'#8f5f4f', motif:[[2,.6],[0,1]] },
  { id:'karnepara',   he:'קַרְנֵי פָרָה',    en:'Karne Para',    group:'Rare ta’amim', kind:'disj', cps:[0x059F], color:'#3f3f3f', motif:[[4,.4],[7,.4],[9,.4],[7,.4],[5,.4],[4,1]] },
  { id:'yerachbenyomo', he:'יֶרַח בֶּן יוֹמוֹ', en:'Yerach Ben Yomo', group:'Rare ta’amim', kind:'conj', cps:[0x05AA], color:'#5f5f8f', motif:[[2,.6],[0,.8]] },
];

const STAGES = [
  { id:'listen', icon:'🎧', label:'Listen',          he:'האזנה',
    desc:'Listen to the recording and follow the highlighted words with your eyes.',
    descHe:'הקשב להקלטה ועקוב בעיניים אחרי המילים המודגשות.' },
  { id:'along',  icon:'🎤', label:'Sing along',      he:'שירה יחד',
    desc:'Sing together with the recording, word by word.',
    descHe:'שיר יחד עם ההקלטה, מילה אחרי מילה.' },
  { id:'solo',   icon:'🗣️', label:'Solo',            he:'קריאה לבד',
    desc:'Read on your own with nikud and ta’amim. Play the recording afterwards to compare.',
    descHe:'קרא לבד עם ניקוד וטעמים, ואחר כך הקשב להקלטה כדי להשוות.' },
  { id:'scroll', icon:'📜', label:'From the scroll', he:'מתוך הספר',
    desc:'No nikud, no ta’amim, just like the real Sefer Torah. Hold “Peek” if you get stuck.',
    descHe:'בלי ניקוד ובלי טעמים, בדיוק כמו בספר התורה. החזק “הצצה” אם נתקעת.' },
];

const GROUP_HE = {
  'Sof Pasuk group':'משפחת סוף פסוק', 'Etnachta group':'משפחת אתנחתא', 'Zakef Katan group':'משפחת זקף קטן',
  'Revia':'רביעי', 'Tevir group':'משפחת תביר', 'Segol group':'משפחת סגול', 'Geresh & Telisha':'גרש ותלישא',
  'Rare ta’amim':'טעמים נדירים',
};
const BOOK_HE = { Genesis:'בראשית', Exodus:'שמות', Leviticus:'ויקרא', Numbers:'במדבר', Deuteronomy:'דברים' };
