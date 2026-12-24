import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Copy, Check, ChevronLeft, ChevronRight, ExternalLink, BookOpen, ArrowLeft, Share2 } from 'lucide-react';

interface Book {
  id: string;
  name: string;
  engName: string;
  chapters: number;
}

interface Verse {
  verse: number;
  text: string;
}

const EDO_BOOKS: Book[] = [
  { id: 'GEN', name: 'Gẹnẹsis', engName: 'Genesis', chapters: 50 },
  { id: 'EXO', name: 'Exodos', engName: 'Exodus', chapters: 40 },
  { id: 'LEV', name: 'Leviticus', engName: 'Leviticus', chapters: 27 },
  { id: 'NUM', name: 'Numbers', engName: 'Numbers', chapters: 36 },
  { id: 'DEU', name: 'Deuteronomy', engName: 'Deuteronomy', chapters: 34 },
  { id: 'JOS', name: 'Joshua', engName: 'Joshua', chapters: 24 },
  { id: 'JDG', name: 'Judges', engName: 'Judges', chapters: 21 },
  { id: 'RUT', name: 'Ruth', engName: 'Ruth', chapters: 4 },
  { id: '1SA', name: '1 Samuel', engName: '1 Samuel', chapters: 31 },
  { id: '2SA', name: '2 Samuel', engName: '2 Samuel', chapters: 24 },
  { id: '1KI', name: '1 Kings', engName: '1 Kings', chapters: 22 },
  { id: '2KI', name: '2 Kings', engName: '2 Kings', chapters: 25 },
  { id: '1CH', name: '1 Chronicles', engName: '1 Chronicles', chapters: 29 },
  { id: '2CH', name: '2 Chronicles', engName: '2 Chronicles', chapters: 36 },
  { id: 'EZR', name: 'Ezra', engName: 'Ezra', chapters: 10 },
  { id: 'NEH', name: 'Nehemiah', engName: 'Nehemiah', chapters: 13 },
  { id: 'EST', name: 'Esther', engName: 'Esther', chapters: 10 },
  { id: 'JOB', name: 'Job', engName: 'Job', chapters: 42 },
  { id: 'PSA', name: 'Iziẹ', engName: 'Psalms', chapters: 150 },
  { id: 'PRO', name: 'Itan', engName: 'Proverbs', chapters: 31 },
  { id: 'ECC', name: 'Ecclesiastes', engName: 'Ecclesiastes', chapters: 12 },
  { id: 'SNG', name: 'Song of Solomon', engName: 'Song of Solomon', chapters: 8 },
  { id: 'ISA', name: 'Isaiah', engName: 'Isaiah', chapters: 66 },
  { id: 'JER', name: 'Jeremiah', engName: 'Jeremiah', chapters: 52 },
  { id: 'LAM', name: 'Lamentations', engName: 'Lamentations', chapters: 5 },
  { id: 'EZK', name: 'Ezekiel', engName: 'Ezekiel', chapters: 48 },
  { id: 'DAN', name: 'Daniel', engName: 'Daniel', chapters: 12 },
  { id: 'HOS', name: 'Hosea', engName: 'Hosea', chapters: 14 },
  { id: 'JOL', name: 'Joel', engName: 'Joel', chapters: 3 },
  { id: 'AMO', name: 'Amos', engName: 'Amos', chapters: 9 },
  { id: 'OBA', name: 'Obadiah', engName: 'Obadiah', chapters: 1 },
  { id: 'JON', name: 'Jonah', engName: 'Jonah', chapters: 4 },
  { id: 'MIC', name: 'Micah', engName: 'Micah', chapters: 7 },
  { id: 'NAH', name: 'Nahum', engName: 'Nahum', chapters: 3 },
  { id: 'HAB', name: 'Habakkuk', engName: 'Habakkuk', chapters: 3 },
  { id: 'ZEP', name: 'Zephaniah', engName: 'Zephaniah', chapters: 3 },
  { id: 'HAG', name: 'Haggai', engName: 'Haggai', chapters: 2 },
  { id: 'ZEC', name: 'Zechariah', engName: 'Zechariah', chapters: 14 },
  { id: 'MAL', name: 'Malachi', engName: 'Malachi', chapters: 4 },
  { id: 'MAT', name: 'Matiu', engName: 'Matthew', chapters: 28 },
  { id: 'MRK', name: 'Mark', engName: 'Mark', chapters: 16 },
  { id: 'LUK', name: 'Luke', engName: 'Luke', chapters: 24 },
  { id: 'JHN', name: 'Jọn', engName: 'John', chapters: 21 },
  { id: 'ACT', name: 'Acts', engName: 'Acts', chapters: 28 },
  { id: 'ROM', name: 'Romans', engName: 'Romans', chapters: 16 },
  { id: '1CO', name: '1 Corinthians', engName: '1 Corinthians', chapters: 16 },
  { id: '2CO', name: '2 Corinthians', engName: '2 Corinthians', chapters: 13 },
  { id: 'GAL', name: 'Galatians', engName: 'Galatians', chapters: 6 },
  { id: 'EPH', name: 'Ephesians', engName: 'Ephesians', chapters: 6 },
  { id: 'PHP', name: 'Philippians', engName: 'Philippians', chapters: 4 },
  { id: 'COL', name: 'Colossians', engName: 'Colossians', chapters: 4 },
  { id: '1TH', name: '1 Thessalonians', engName: '1 Thessalonians', chapters: 5 },
  { id: '2TH', name: '2 Thessalonians', engName: '2 Thessalonians', chapters: 3 },
  { id: '1TI', name: '1 Timothy', engName: '1 Timothy', chapters: 6 },
  { id: '2TI', name: '2 Timothy', engName: '2 Timothy', chapters: 4 },
  { id: 'TIT', name: 'Titus', engName: 'Titus', chapters: 3 },
  { id: 'PHM', name: 'Philemon', engName: 'Philemon', chapters: 1 },
  { id: 'HEB', name: 'Hebrews', engName: 'Hebrews', chapters: 13 },
  { id: 'JAS', name: 'James', engName: 'James', chapters: 5 },
  { id: '1PE', name: '1 Peter', engName: '1 Peter', chapters: 5 },
  { id: '2PE', name: '2 Peter', engName: '2 Peter', chapters: 3 },
  { id: '1JN', name: '1 John', engName: '1 John', chapters: 5 },
  { id: '2JN', name: '2 John', engName: '2 John', chapters: 1 },
  { id: '3JN', name: '3 John', engName: '3 John', chapters: 1 },
  { id: 'JUD', name: 'Jude', engName: 'Jude', chapters: 1 },
  { id: 'REV', name: 'Revelation', engName: 'Revelation', chapters: 22 },
];

const BIBLE_DATA: Record<string, Verse[]> = {
  'GEN.1': [
    { verse: 1, text: 'Vbe omuhẹn, vbe Osanobua yi agbọn kevbe emwi hia ni rre iso.' },
    { verse: 2, text: 'Agbọn keghi rrọọ ẹgba ne a ma rẹn emwi nọ rrọọ, ebiebi keghi maa otọe ọvbehe, Orhiọn Osanobua keghi gha viọ sẹ aro amẹ.' },
    { verse: 3, text: 'Osanobua keghi kha wẹẹ, "Gie uwanmwẹ gha rrọọ," uwanmwẹ keghi gele ladian.' },
    { verse: 4, text: 'Osanobua keghi miẹn ne uwanmwẹ ọyẹnmwẹ. Osanobua keghi tẹ uwanmwẹ ọvbehe ebiebi aro.' },
    { verse: 5, text: 'Osanobua keghi tie uwanmwẹ wẹẹ "Ẹdẹ," ebiebi keghi gha khian wẹẹ "Asọn." Ẹdẹ keghi mu ẹdẹ keghi gbe. Ọre keghi khian ikpẹdẹ ọkpa.' },
    { verse: 6, text: 'Osanobua keghi kha wẹẹ, "Gie igbi gha rrọọ vbe iyeke amẹ, ọ ya tẹ amẹ ọvbehe amẹ aro."' },
    { verse: 7, text: 'Osanobua keghi ru igbi keghi tẹ amẹ ne ọ rre itokie igbi ọvbehe amẹ ne ọ rre egbọ igbi aro. Ọ keghi khian irẹn ne ọ ta.' },
    { verse: 8, text: 'Osanobua keghi tie igbi wẹẹ "Iso." Ẹdẹ keghi mu ẹdẹ keghi gbe. Ọre keghi khian ikpẹdẹ eva.' },
    { verse: 9, text: 'Osanobua keghi kha wẹẹ, "Gie amẹ hia ni rre egbọ iso gha guan vbe ebe ọkpa, gie otọe gha ladian." Ọ keghi khian irẹn ne ọ ta.' },
    { verse: 10, text: 'Osanobua keghi tie otọe wẹẹ "Agbọn," amẹ ni guan keghi gha khian wẹẹ "Okun." Osanobua keghi miẹn ne ọ ọyẹnmwẹ.' },
    { verse: 11, text: 'Osanobua keghi kha wẹẹ, "Gie agbọn ya nọ oha kevbe erhan ne ọ ya ẹn ọmọ, erhan ne ọ ya ẹn ọmọ ne ọ mu irẹn ẹze irẹn vbe agbọn." Ọ keghi khian irẹn ne ọ ta.' },
    { verse: 12, text: 'Agbọn keghi nọ oha kevbe erhan ne ọ ya ẹn ọmọ, erhan ne ọ ya ẹn ọmọ ne ọ mu irẹn ẹze irẹn. Osanobua keghi miẹn ne ọ ọyẹnmwẹ.' },
    { verse: 13, text: 'Ẹdẹ keghi mu ẹdẹ keghi gbe. Ọre keghi khian ikpẹdẹ eha.' },
    { verse: 14, text: 'Osanobua keghi kha wẹẹ, "Gie igiẹghẹ gha rrọọ vbe iso ya tẹ ẹdẹ ọvbehe asọn aro. Iran gha rrọọ igiẹghẹ ẹdẹ hia, ukpo kevbe ẹghẹ imuohan."' },
    { verse: 15, text: '"Gie iran gha rrọọ igiẹghẹ vbe iso ya kpolo agbọn uwanmwẹ." Ọ keghi khian irẹn ne ọ ta.' },
    { verse: 16, text: 'Osanobua keghi ru igiẹghẹ eva ni gbe. Igiẹghẹ ni gbe ọkhian keghi rrọọ ẹhia agha ẹdẹ; igiẹghẹ ni kere keghi rrọọ ẹhia agha asọn. Ọ keghi ru ẹtoẹto hia kevbe.' },
    { verse: 17, text: 'Osanobua keghi viọ iran vbe iso ya kpolo agbọn uwanmwẹ.' },
    { verse: 18, text: 'Iran keghi rrọọ ẹhia vbe ẹdẹ kevbe vbe asọn, iran keghi tẹ uwanmwẹ ọvbehe ebiebi aro. Osanobua keghi miẹn ne ọ ọyẹnmwẹ.' },
    { verse: 19, text: 'Ẹdẹ keghi mu ẹdẹ keghi gbe. Ọre keghi khian ikpẹdẹ enẹ.' },
    { verse: 20, text: 'Osanobua keghi kha wẹẹ, "Gie amẹ ya nọ ẹvbo ne ọ rrọọ arrọọ, gie ẹkpọ ya gha yan vbe iso egbọ agbọn."' },
    { verse: 21, text: 'Osanobua keghi yi emwi hia ni gbe ne ọ gha yan vbe amẹ, ẹvbo hia ne a ya arrọọ irẹn vbe amẹ, kevbe ẹkpọ hia ne ọ ya gha yan. Osanobua keghi miẹn ne ọ ọyẹnmwẹ.' },
    { verse: 22, text: 'Osanobua keghi vuọn ẹghẹ iran rhunmwuda ne iran gha nọ kevbe gha gbe vbe amẹ okun, gie ẹkpọ gha nọ vbe agbọn.' },
    { verse: 23, text: 'Ẹdẹ keghi mu ẹdẹ keghi gbe. Ọre keghi khian ikpẹdẹ isẹn.' },
    { verse: 24, text: 'Osanobua keghi kha wẹẹ, "Gie agbọn ya nọ emwi ne ọ rrọọ arrọọ rhunmwuda ize irẹn hia, emwi ne a deba ẹzo kevbe emwi ni khian vbe otọe hia." Ọ keghi khian irẹn ne ọ ta.' },
    { verse: 25, text: 'Osanobua keghi ru emwi ni khian vbe otọe rhunmwuda ize irẹn hia, emwi ne a deba ẹzo rhunmwuda ize irẹn hia, kevbe emwi hia ne ọ ya gha khian vbe otọe. Osanobua keghi miẹn ne ọ ọyẹnmwẹ.' },
    { verse: 26, text: 'Osanobua keghi kha wẹẹ, "Ima ya ru emwan rhunmwuda ima ẹge ima, emwan ọre gha rrọọ ẹhia agha ẹkpọ vbe amẹ, agha ẹkpọ vbe iso, agha ẹzo ne ọ ya deba emwi hia ni khian vbe otọe."' },
    { verse: 27, text: 'Osanobua keghi yi emwan rhunmwuda ẹge Irẹn, Osanobua yi irẹn rhunmwuda ẹge Irẹn; ọ yi iran ọmwa kevbe ọ yi iran iyeke.' },
    { verse: 28, text: 'Osanobua keghi vuọn ẹghẹ iran, keghi tama iran wẹẹ, "Nọ kevbe nọ gbe, ya kpolo agbọn, ya rrọọ ẹhia agha ẹkpọ vbe amẹ, ẹkpọ vbe iso, kevbe emwi hia ni khian vbe otọe."' },
    { verse: 29, text: 'Osanobua keghi kha wẹẹ, "Ọre nẹ, I ya rhie uwa ẹze erhan hia ni ọ ya ẹn ọmọ ne ọ rrọọ vbe agbọn hia, kevbe ẹze erhan hia ni ọ ya ẹn ọmọ, ọre gha rrọọ oghọghọ uwa."' },
    { verse: 30, text: '"Ẹzo hia ne ọ ya khian vbe otọe, ẹkpọ hia ni khian vbe iso, kevbe emwi hia ni khian vbe otọe ne ọ rrọọ arrọọ, I ya rhie erhan ne ọ ya nọ oha ya khian oghọghọ irẹn." Ọ keghi khian irẹn ne ọ ta.' },
    { verse: 31, text: 'Osanobua keghi miẹn emwi hia ne Irẹn ru, keghi miẹn ne ọ ọyẹnmwẹ sẹrriọ. Ẹdẹ keghi mu ẹdẹ keghi gbe. Ọre keghi khian ikpẹdẹ ehan.' },
  ],
  'PSA.23': [
    { verse: 1, text: 'E Nọyaẹnmwa ọrọre ọsuohuan mwẹ, mẹ i vbabọ emwikemwi.' },
    { verse: 2, text: 'Ọ mu mwẹ lovbiẹ vbe oha ne ọ furre, ọ rhie mwẹ gha rriẹ ẹzẹ ne ọ furre khuẹrhẹ.' },
    { verse: 3, text: 'Ọ fu ekhọe mwẹ egbe rre ọ su mwẹ vbe odẹ ẹmwata, rhunmwuda eni ẹnrẹn.' },
    { verse: 4, text: 'Vbe ẹmwata, mẹ gha rhe gha khian vbe adesẹ uguowẹ, ọghe aghọnghọn uwu, ohan ọkhọ rhọkpa i ra mu mwẹ; Nọyaẹnmwa, rhunmwuda, wẹ deba mwẹ. Orhokhua ruẹ kevbe ọkpọ ruẹ ehia tan obọ gue mwẹ.' },
    { verse: 5, text: 'Wẹ ye evbare mẹ re, sirra iran ne eghian mwẹ. Wẹ mu ọghọ orhunmwuyẹn yọ mwẹ egbe; aro mwẹ dae wẹ aro ne ọma.' },
    { verse: 6, text: 'Kevbe aho ẹmwẹ ọmwa ruẹn gha gunmwẹ gha rrọọ vbe ẹdagbọn mwẹ hia; kevbe wẹ, owa ruẹ ọ re imẹ ra gha ye vbe ẹdẹ hia ni I gha ya vbe agbọn.' },
  ],
  'JHN.1': [
    { verse: 1, text: 'Vbe a te do yi agbọn na, Ẹmwẹ ne a guan rrọọ nẹ; Ẹmwẹ keghi deba Osanobua, Ẹmwẹ ọre Osanobua.' },
    { verse: 2, text: 'Ọre na keghi deba Osanobua vbe omuhẹn.' },
    { verse: 3, text: 'Osanobua yi emwi hia rhunmwuda Irẹn; Osanobua ma yi emwi ọkpa ọvbehe Irẹn.' },
    { verse: 4, text: 'Arrọọ keghi rrọọ vbe iyeke irẹn; arrọọ na keghi khian uwanmwẹ emwan.' },
    { verse: 5, text: 'Uwanmwẹ na kegha baa vbe uwu ebiebi; ebiebi ma he sẹtin dọ ẹre yọ.' },
    { verse: 6, text: 'Ọmwa ọkpa keghi dee, Osanobua viọ irẹn; eni irẹn keghi khian wẹẹ Jọn.' },
    { verse: 7, text: 'Irẹn keghi dee ya khare ọre wẹẹ, ya guan khare ọ bọ uwanmwẹ, rhunmwuda ne emwa hia gha gue ne vbe Irẹn.' },
    { verse: 8, text: 'Ọ ma khian uwanmwẹ, sokpan ọ dee ya khare ọ bọ uwanmwẹ.' },
    { verse: 9, text: 'Uwanmwẹ ẹmwata, ne ọ ya kpolo emwan hia ne ọ ya dee vbe agbọn, ọre uwanmwẹ na.' },
    { verse: 10, text: 'Ọ keghi rrọọ vbe agbọn, agbọn keghi nọ rhunmwuda Irẹn, agbọn ma rẹn Irẹn.' },
    { verse: 11, text: 'Ọ dee rre ẹvbo irẹn, emwa irẹn ma gue irẹn.' },
    { verse: 12, text: 'Sokpan iran ne ọ gue irẹn hia, iran ne ọ gue ẹni irẹn, Irẹn rhie iran ẹtin ya khian ivbi Osanobua.' },
    { verse: 13, text: 'Iran ne a ma nọ vbe ẹzi, ọ ma khian vbe ẹhọ ikinnegbe, ọ ma khian vbe ẹhọ ọmwa ọkpa; iran nọ vbe Osanobua.' },
    { verse: 14, text: 'Nene Ẹmwẹ keghi khian ọmwa ne agbọn, ọ keghi do gu ima gha rrọọ; ima keghi miẹn ẹghẹ ọyẹnmwẹ irẹn, ẹghẹ ọyẹnmwẹ ne ọ rrọọ Ovbi ọkpọmọkpa ne Erha viọ, ọ kẹle ẹsọhẹ kevbe ẹmwata.' },
    { verse: 15, text: 'Jọn keghi khare ọ bọ Irẹn, keghi soo wẹẹ, "Ọre na ọre irẹn ne I kha wẹẹ, Irẹn ne ọ dee dee mwẹ gbe; rhunmwuda a te do rrọọ irẹn vbe ẹghẹ ma gberra mwẹ."' },
    { verse: 16, text: 'Vbe ẹghẹ ọyẹnmwẹ irẹn, ima hia gue emwi ẹgba rhunmwuda ẹsọhẹ irẹn.' },
    { verse: 17, text: 'Rhunmwuda Mose na rhie okpẹ; ẹsọhẹ kevbe ẹmwata la obọ Jesu Kristi rre.' },
    { verse: 18, text: 'Ọmwa ọkpa ma miẹn Osanobua aro ne ẹghẹ ọkpa; Ovbi ukpọmọkpa, ne ọ rrọọ vbe ekhọe Erha, ọre ya miẹn ima Irẹn aro.' },
  ],
  'JHN.3': [
    { verse: 1, text: 'Ọmwa ọkpa keghi rrọọ vbe iyeke Iran Farisi, eni irẹn keghi khian wẹẹ Nikodimọs, ọmwa ne ọ rrọọ Ẹvbo Juda ẹhia agha.' },
    { verse: 2, text: 'Ọ dee rre Jesu vbe asọn, keghi tama Irẹn wẹẹ, "Rabi, ima rẹn ne wẹ dee vbe Osanobua gha khian ọghaẹn, rhunmwuda ọmwa ọkpa ẹẹ sẹtin ru emwi iyeke nọkhian ne wẹ ya ru, ne Osanobua ma deba irẹn."' },
    { verse: 3, text: 'Jesu keghi tẹghẹ irẹn kha wẹẹ, "Ẹmwata ne ẹmwata ọre I tama ruẹn: ne ọmwa ọkpa ẹẹ nọ ẹze ẹvbo, ọ ẹẹ sẹtin miẹn Arriọba Osanobua."' },
    { verse: 4, text: 'Nikodimọs keghi tama Irẹn wẹẹ, "Maa lẹẹ ọmwa nọ gha khian irẹn ẹze vbe ẹghẹ irẹn gbe? Ọ sẹtin dee dee vbe iye irẹn ẹki ẹvaeva nọ ẹze irẹn ẹvbo?"' },
    { verse: 5, text: 'Jesu keghi tẹghẹ irẹn kha wẹẹ, "Ẹmwata ne ẹmwata ọre I tama ruẹn: ne ọmwa ọkpa ẹẹ nọ vbe amẹ kevbe Orhiọn, ọ ẹẹ sẹtin dee vbe Arriọba Osanobua.' },
    { verse: 6, text: 'Ne a nọ vbe ikinnegbe ọre ikinnegbe; ne a nọ vbe Orhiọn ọre orhiọn.' },
    { verse: 7, text: 'Ọ ẹẹ mu wẹ egbọgbe ne I tama ruẹn wẹẹ, Uwa hia ibọ ẹ nọ ẹze ẹvbo.' },
    { verse: 8, text: 'Orhiọn ya gha yan vbe irẹn ne ọ ya, wẹ họn urhu irẹn, sokpan wẹ ma rẹn ẹgban ọ dee rre vbe ebe, ọ ya khian vbe ebe. Emwa hia ne a nọ vbe Orhiọn ọre khian irẹn ne ọ ta na.' },
    { verse: 9, text: 'Nikodimọs keghi tẹghẹ irẹn kha wẹẹ, "Maa lẹẹ emwi nana nọ sẹtin khian?"' },
    { verse: 10, text: 'Jesu keghi tẹghẹ irẹn kha wẹẹ, "Wẹ ọre ọghaẹn Isrẹl, wẹ ma rẹn emwi nana ẹgban?"' },
    { verse: 11, text: '"Ẹmwata ne ẹmwata ọre I tama ruẹn: ima ya ta emwi ne ima rẹn, ima ya khare emwi ne ima miẹn; uwa ma gue emwi ne ima khare."' },
    { verse: 12, text: '"Deghẹ I tama uwa emwi ne ọ rrọọ vbe otọe uwa ma gue, soo maa lẹẹ uwa gha gue deghẹ I tama uwa emwi ne ọ rrọọ vbe iso?"' },
    { verse: 13, text: '"Ọmwa ọkpa ma dee vbe iso, ne iran ne ọ dee vbe iso, ọre Ovbi Emwan ne ọ dee vbe iso."' },
    { verse: 14, text: '"Vbe Mose ya lolo ihe vbe ẹbẹ, Ovbi Emwan ọ ya lolo irẹn ne ọ ta na,' },
    { verse: 15, text: '"Rhunmwuda ne ọmwa hia ne ọ gue irẹn, ọ ma ya rrọọ arrọọ ẹdẹdẹmwẹdẹ."' },
    { verse: 16, text: 'Rhunmwuda Osanobua ho ẹmwẹ agbọn na sẹrriọ zẹẹ ọ na rhie Ovbi ẹre ukpọmọkpa, rhunmwuda ne ọmwa hia ne ọ gue Irẹn, ọ ma ya rrọọ arrọọ ẹdẹdẹmwẹdẹ.' },
    { verse: 17, text: 'Rhunmwuda Osanobua ma viọ Ovbi irẹn rre agbọn ya nọbuohiẹn agbọn, sokpan ọ viọ Irẹn rre rhunmwuda ne agbọn ya fue vbe Irẹn.' },
    { verse: 18, text: 'Irẹn ne ọ gue Irẹn, Osanobua ẹẹ ya nọbuohiẹn irẹn; irẹn ne ọ ma gue Irẹn, a ya nọbuohiẹn irẹn nẹ, rhunmwuda ọ ma gue ẹni Ovbi ukpọmọkpa Osanobua.' },
    { verse: 19, text: 'Nọbuohiẹn ọre na: uwanmwẹ dee vbe agbọn, emwan ho ebiebi ne irẹn gbe uwanmwẹ, rhunmwuda emwi iran ọkhọ.' },
    { verse: 20, text: 'Rhunmwuda ọmwa hia ne ọ ya ru emwi ọkhọ, ọ ya re uwanmwẹ, ọ ẹẹ ya dee rre uwanmwẹ, rhunmwuda ọ ẹẹ ya mwẹ ne a ya miẹn emwi irẹn aro.' },
    { verse: 21, text: 'Sokpan irẹn ne ọ ya ru ẹmwata ọ ya dee rre uwanmwẹ, rhunmwuda ne a ya miẹn ne emwi irẹn hia a ru irẹn vbe Osanobua.' },
  ],
  'MAT.5': [
    { verse: 1, text: 'Jesu ghi miẹn ẹvbo ni gbe ẹbu, ọ yan yan ẹdu, ọ ghi dekẹ, avbe ẹghaẹ irẹn keghi dee dee irẹn egbọ.' },
    { verse: 2, text: 'Ọ keghi ye ọnrẹn ukpọn, keghi soo wẹẹ:' },
    { verse: 3, text: '"Ọ maa ne iran ni rẹnrẹn ighe ivbiogue iran khin vbe orhiọn, iran ọre ọ yan Arriọba ẹrinmwi.' },
    { verse: 4, text: '"Ọ maa ne iran ni khiẹ, Osanobua gha fu iran ẹko rre.' },
    { verse: 5, text: '"Ọ maa ne iran ni fu, iran ọre emwi ne Osanobua ve gha sẹ ọre obọ.' },
    { verse: 6, text: '"Ọ maa ne iran ni rhiegba ye ẹmwẹ ne a ru nọ yẹ Osa, Osanobua gha gie ẹko vuọn iran fẹfẹfẹ.' },
    { verse: 7, text: '"Ọ maa ne iran ni tohan emwa ọvbehe, Osanobua gha tohan iran.' },
    { verse: 8, text: '"Ọ maa ne iran ne ekhọe ẹre hianrẹn, iran gha miẹn Osanobua aro.' },
    { verse: 9, text: '"Ọ maa ne iran ni gualọ ọfumwegbe emwa, Osanobua gha tie iran ivbi irẹn.' },
    { verse: 10, text: '"Ọ maa ne iran ne a ya toha iran rhunmwuda ne iran gha ru ẹmwata, iran ọre ọ yan Arriọba ẹrinmwi.' },
    { verse: 11, text: '"Ọ maa uwa vbe ẹghẹ ne emwa ya tua uwa, ya toha uwa, ya ta emwi ọkhọ hia ọ bọ uwa, rhunmwuda mwẹ.' },
    { verse: 12, text: '"Mwẹ ẹko, mwẹ igho iyobọ, rhunmwuda ẹghẹ ọyẹnmwẹ uwa gbe vbe iso; iran ya toha iran ne a ya khare vbe ẹghẹ ma gberra uwa ne ọ ta na.' },
    { verse: 13, text: '"Uwa ọre izun agbọn; deghẹ izun ya gio ẹghẹ irẹn gbe, maa lẹẹ a ya gie ọ gha khian izun ẹvbo? Ọ ẹẹ ya gie emwi ọkpa, ne iran ya fian ẹre ọsọ yan ẹmẹẹ, emwa ya fianfian ẹre irẹn.' },
    { verse: 14, text: '"Uwa ọre uwanmwẹ agbọn. Ẹvbo ne ọ rrọọ vbe ẹdu ẹẹ sẹtin mu egbe vio.' },
    { verse: 15, text: '"A ẹẹ ya gọẹ ẹfẹ rre lẹ egbe irẹn ọvbehe aga, sokpan a ya gọẹ ẹre ọ sẹ ẹdu, ọ ya kpolo emwa hia ni rrọọ vbe owa.' },
    { verse: 16, text: '"Irẹn ne ọ ta na, gie uwanmwẹ uwa ya kpolokpolo emwa aro, rhunmwuda ne iran ya miẹn emwi uwa ọyẹnmwẹ, ya yẹ Erha uwa ni rrọọ vbe iso ẹghẹ ọyẹnmwẹ.' },
    { verse: 17, text: '"Ọ ẹẹ mu uwa egbe wẹẹ, I dee ya kpesẹ okpẹ ọ bọ iran ne a ya khare; I ma dee ya kpesẹ, sokpan I dee ya ru irẹn ya khian irẹn ne ọ ya fian irẹn.' },
    { verse: 18, text: '"Ẹmwata ne ẹmwata ọre I tama uwa: ma ya vbe iso kevbe agbọn ya vio, ọkpa vbe ẹbẹ okpẹ ẹẹ ya vio, ẹẹ sẹtin khian ukpọkpa vbe okpẹ, ya fian emwi hia irẹn.' },
    { verse: 19, text: '"Irẹn ne ọ ya kpesẹ ọkpa vbe avbe okpẹ nana ne ọ gbe, ya khian naa emwa ne ọ ta na, a ya tie irẹn ọ kere vbe Arriọba ẹrinmwi; sokpan irẹn ne ọ ya ru irẹn ya khare naa emwa, a ya tie irẹn ọ gbe vbe Arriọba ẹrinmwi.' },
    { verse: 20, text: '"Rhunmwuda I tama uwa: deghẹ uyinmwẹ uwa ẹẹ ya gbe Iran Farisi kevbe avbe Ọghaẹn okpẹ, uwa ẹẹ ya dee vbe Arriọba ẹrinmwi.' },
  ],
  'PRO.1': [
    { verse: 1, text: 'Avbe itan e Solomọn, Ovbi Devid, ne ọ rrọọ Ọba vbe Jẹrusẹlẹm.' },
    { verse: 2, text: 'Rhunmwuda ne a ya rẹn ẹwaẹn kevbe ọkhiaẹn, ya mwẹ ẹmwẹ ni ru emwi ya khian irẹn ne ọ ya fian irẹn.' },
    { verse: 3, text: 'Rhunmwuda ne a ya gue ọkhiaẹn ne ọ ru emwi ya khian irẹn, uyinmwẹ, ẹmwata kevbe ẹbọ.' },
    { verse: 4, text: 'Ya gie iran ne a ma rẹn emwi ẹbọ, ya gie ọvbiẹghẹ ẹwaẹn kevbe ẹghọ.' },
    { verse: 5, text: 'Irẹn ne ọ guan irẹn gha họn gha gualọ ẹwaẹn, irẹn ne ọ rẹn emwi gha gualọ ọkhiaẹn ne ọ gbe.' },
    { verse: 6, text: 'Rhunmwuda ne a ya mwẹ ẹmwẹ itan kevbe emwi ne a ya ta vbe ekhue, ẹmwẹ avbe ọghaẹn ẹwaẹn kevbe emwi ne iran ya mu ya tẹghẹ.' },
    { verse: 7, text: 'Ohan ne a ya han Nọyaẹnmwa ọre omuhẹn ẹwaẹn; avbe ọgbaọgba ọre ya ẹmwẹ ẹwaẹn kevbe ọkhiaẹn gio.' },
    { verse: 8, text: 'Ovbi mwẹ, u ghi gha danmwehọ ẹmwẹ ne erhaa tama ruẹn, u ghi gha kpesẹ okpẹ ne iyuẹ rhie uẹn.' },
    { verse: 9, text: 'Rhunmwuda ọre gha khian ẹghẹ ọyẹnmwẹ ne ọ ya vio uhun, kevbe ẹghẹ ọyẹnmwẹ ne ọ ya vio uhun irẹn.' },
    { verse: 10, text: 'Ovbi mwẹ, deghẹ avbe ọkhọọkhọ gha gualọ wẹ ya gie wẹ gha khian kevbe iran, u ghi gha gue iran.' },
    { verse: 11, text: 'Deghẹ iran kha wẹẹ, "Dee rre ima, ima ya fian ẹzi emwan, ima ya vbọ iran ne a ma ru emwi ọkhọ aro.' },
    { verse: 12, text: '"Ima ya mue iran arrọọ emwi ya khian, iran ya khian eriemwi ne ọ dee vbe ẹki, ima ya mue irẹn ne ọ ya dee vbe ẹki.' },
    { verse: 13, text: '"Ima gha miẹn emwi hia ni ọyẹnmwẹ, ima gha kpolo owa ima emwi ne ima gha guẹ.' },
    { verse: 14, text: '"Dee ya guẹẹ; ima hia ya mwẹ ẹwa ọkpa."' },
    { verse: 15, text: 'Ovbi mwẹ, u ghi gha khian irẹn odẹ irẹn, u ghi gha sẹ ukpọkpa vbe odẹ irẹn.' },
    { verse: 16, text: 'Rhunmwuda ọgban iran ya gha khian emwi ọkhọ, iran ya gha sọ khian ya fian ẹzi emwan.' },
    { verse: 17, text: 'Rhunmwuda a ya tu afiẹ vbe ẹgban ẹkpọ hia ya miẹn irẹn vbe aro.' },
    { verse: 18, text: 'Sokpan iran ya vbọ arrọọ irẹn iran aro, iran ya fian ẹzi iran iran egbe.' },
    { verse: 19, text: 'Irẹn ne ọ ta na ọre odẹ ọmwa hia ne ọ ya gualọ emwi rhunmwuda ika; ọ ya mu egbe irẹn arrọọ irẹn.' },
    { verse: 20, text: 'Ẹwaẹn ya soo urhu vbe ẹgba, ya dẹ vbe iyeke odẹ hia;' },
    { verse: 21, text: 'ya soo vbe egbọ ẹgba hia ni gbe emwan, ya dẹ vbe ọnu ẹbrai:' },
    { verse: 22, text: '"Maa lẹẹ uwa ne a ma rẹn emwi ya ho emwi ọgbaọgba vbe ẹghẹ gbe? Avbe ọkpọkpọ ya ho ọ ya khian ẹgho, avbe ọgbaọgba ya ẹmwẹ ẹwaẹn gio?' },
    { verse: 23, text: 'Uwa ya gha gbalọ vbe ọkhiaẹn mwẹ: Ọre nẹ, I ya rhie orhiọn mwẹ vuọn uwa, I ya miẹn ẹmwẹ mwẹ ya khian uwa.' },
    { verse: 24, text: 'Rhunmwuda I ya soo uwa, uwa keghi vio aro; I ya maa obọ, ọmwa ma ya ghe.' },
    { verse: 25, text: 'Uwa keghi kpesẹ ọkhiaẹn mwẹ hia, uwa ma gue ọkhiaẹn mwẹ:' },
    { verse: 26, text: 'I ya khiẹ kevbe uwa vbe ẹghẹ aghọnghọn uwa dee; I ya mu egbe gualọ vbe ẹghẹ ohan uwa dee.' },
    { verse: 27, text: 'Vbe ẹghẹ ohan uwa dee vbe ẹge aghọnghọn, vbe ẹghẹ aghọnghọn uwa dee vbe ẹge afiẹ; vbe ekhue kevbe aghọnghọn dee sẹ uwa egbe.' },
    { verse: 28, text: 'Vbe ẹghẹ na iran gha soo mwẹ, I ẹẹ ya tẹghẹ; iran gha gualọ mwẹ rhọkpa, iran ẹẹ ya miẹn mwẹ.' },
    { verse: 29, text: 'Rhunmwuda iran ya ẹmwẹ ẹwaẹn gio, iran ma gualọ ohan Nọyaẹnmwa.' },
    { verse: 30, text: 'Iran ma gue ọkhiaẹn mwẹ, iran ya ẹmwẹ ọkhiaẹn mwẹ hia gio.' },
    { verse: 31, text: 'Iran gha ya lẹlẹ ọmọ odẹ irẹn, iran gha vuọn emwi ne iran ya fian irẹn.' },
    { verse: 32, text: 'Rhunmwuda ọvbẹghẹ iran ne a ma rẹn emwi ya mu irẹn uwu; ọgbaọgba iran ya mu irẹn ya khian.' },
    { verse: 33, text: 'Sokpan irẹn ne ọ ya họn mwẹ, ọ ya rrọọ vbe otọ, ọ ya rrọọ vbe ọso, ọ ma ya ohan emwi ọkhọ ọkpa.' },
  ],
};

export default function EdoBibleReader() {
  const navigate = useNavigate();
  const [selectedBook, setSelectedBook] = useState<Book>(EDO_BOOKS[0]);
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null);
  const [showBookList, setShowBookList] = useState(false);

  const chapterKey = `${selectedBook.id}.${selectedChapter}`;
  const verses = BIBLE_DATA[chapterKey] ?? null;

  const filteredVerses = useMemo(() => {
    if (!verses || !searchQuery.trim()) return verses;
    const q = searchQuery.toLowerCase();
    return verses.filter((v) => v.text.toLowerCase().includes(q));
  }, [verses, searchQuery]);

  const handleCopyVerse = (verse: Verse) => {
    const text = `${selectedBook.name} ${selectedChapter}:${verse.verse} — ${verse.text}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedVerse(verse.verse);
      setTimeout(() => setCopiedVerse(null), 2000);
    });
  };

  const handleShareVerse = (verse: Verse) => {
    const text = `${selectedBook.name} ${selectedChapter}:${verse.verse} (E Baibol Ẹdo — EDO96)\n\n"${verse.text}"`;
    if (navigator.share) {
      navigator.share({ text });
    } else {
      navigator.clipboard.writeText(text);
    }
  };

  const goToPrevChapter = () => {
    if (selectedChapter > 1) setSelectedChapter((c) => c - 1);
  };

  const goToNextChapter = () => {
    if (selectedChapter < selectedBook.chapters) setSelectedChapter((c) => c + 1);
  };

  const handleBookSelect = (book: Book) => {
    setSelectedBook(book);
    setSelectedChapter(1);
    setShowBookList(false);
    setSearchQuery('');
  };

  const bible_com_url = `https://www.bible.com/bible/3935/${selectedBook.id}.${selectedChapter}.EDO96`;

  const chapterNums = Array.from({ length: selectedBook.chapters }, (_, i) => i + 1);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white" style={{fontFamily: `'Georgia', serif`}}>
      {/* Header */}
      <div className="sticky top-0 z-30 bg-[#0a0a0a]/95 backdrop-blur-sm border-b border-amber-900/30">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg text-amber-400 hover:bg-amber-900/20 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <BookOpen className="w-6 h-6 text-amber-500" />
          <div className="flex-1">
            <h1 className="text-lg font-bold text-amber-400">E Baibol Ẹdo</h1>
            <p className="text-xs text-amber-700">EDO96 — United Bible Societies 1996</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Book & Chapter Selectors */}
        <div className="flex flex-wrap gap-3 mb-6">
          {/* Book selector */}
          <div className="relative flex-1 min-w-[180px]">
            <button
              onClick={() => setShowBookList((s) => !s)}
              className="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-amber-900/20 border border-amber-800/40 rounded-xl text-amber-300 hover:bg-amber-900/30 transition-colors text-sm font-semibold"
            >
              <span>{selectedBook.name}</span>
              <span className="text-amber-600 text-xs">{selectedBook.engName}</span>
            </button>
            {showBookList && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#111] border border-amber-900/40 rounded-xl shadow-2xl z-50 max-h-72 overflow-y-auto">
                {EDO_BOOKS.map((book) => (
                  <button
                    key={book.id}
                    onClick={() => handleBookSelect(book)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-amber-900/20 transition-colors ${
                      book.id === selectedBook.id ? 'text-amber-400 bg-amber-900/30' : 'text-white/80'
                    }`}
                  >
                    <span>{book.name}</span>
                    <span className="text-white/40 text-xs">{book.engName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chapter selector */}
          <div className="flex-1 min-w-[140px]">
            <select
              value={selectedChapter}
              onChange={(e) => { setSelectedChapter(Number(e.target.value)); setSearchQuery(''); }}
              className="w-full px-4 py-2.5 bg-amber-900/20 border border-amber-800/40 rounded-xl text-amber-300 text-sm font-semibold focus:outline-none focus:border-amber-600"
            >
              {chapterNums.map((n) => (
                <option key={n} value={n} className="bg-[#111] text-white">
                  Chapter {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-600" />
          <input
            type="text"
            placeholder="Search in this chapter…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-amber-900/10 border border-amber-900/30 rounded-xl text-white placeholder-amber-800 text-sm focus:outline-none focus:border-amber-600"
          />
        </div>

        {/* Chapter title */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-amber-400">
            {selectedBook.name} <span className="text-amber-600">{selectedChapter}</span>
          </h2>
          <p className="text-amber-800 text-sm">{selectedBook.engName} {selectedChapter}</p>
        </div>

        {/* Verses */}
        {verses === null ? (
          <div className="rounded-2xl border border-amber-900/30 bg-amber-900/10 p-8 text-center">
            <BookOpen className="w-12 h-12 text-amber-700 mx-auto mb-4" />
            <p className="text-amber-300 font-semibold mb-2 text-lg">
              Ọna chapter i rre vbe app na.
            </p>
            <p className="text-amber-700 text-sm mb-6">
              This chapter is not yet available offline. Visit bible.com to read it in Edo.
            </p>
            <a
              href={bible_com_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded-xl transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Ghe {selectedBook.name} {selectedChapter} vbe bible.com
            </a>
          </div>
        ) : filteredVerses && filteredVerses.length === 0 ? (
          <div className="text-center py-12 text-amber-700">
            <Search className="w-8 h-8 mx-auto mb-3" />
            <p>No verses match your search.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {(filteredVerses ?? []).map((v) => (
              <div
                key={v.verse}
                className="group flex gap-3 px-3 py-3 rounded-xl hover:bg-amber-900/10 transition-colors"
              >
                <span className="text-amber-600 font-bold text-sm min-w-[2rem] mt-0.5">{v.verse}</span>
                <p className="flex-1 text-white/90 leading-relaxed text-base">{v.text}</p>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleCopyVerse(v)}
                    className="p-1.5 rounded-lg hover:bg-amber-900/30 text-amber-600 hover:text-amber-400 transition-colors"
                    aria-label={`Copy verse ${v.verse}`}
                    title="Copy verse"
                  >
                    {copiedVerse === v.verse ? (
                      <Check className="w-4 h-4 text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => handleShareVerse(v)}
                    className="p-1.5 rounded-lg hover:bg-amber-900/30 text-amber-600 hover:text-amber-400 transition-colors"
                    aria-label={`Share verse ${v.verse}`}
                    title="Share verse"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Prev / Next navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-amber-900/20">
          <button
            onClick={goToPrevChapter}
            disabled={selectedChapter === 1}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-900/20 border border-amber-800/40 rounded-xl text-amber-300 hover:bg-amber-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="text-amber-700 text-sm">
            {selectedBook.name} {selectedChapter} / {selectedBook.chapters}
          </span>
          <button
            onClick={goToNextChapter}
            disabled={selectedChapter === selectedBook.chapters}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-900/20 border border-amber-800/40 rounded-xl text-amber-300 hover:bg-amber-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* bible.com link footer */}
        <div className="mt-8 p-4 bg-amber-900/10 border border-amber-900/20 rounded-xl flex items-center justify-between gap-4">
          <div>
            <p className="text-amber-400 text-sm font-semibold">E Baibol Ẹdo vbe bible.com</p>
            <p className="text-amber-700 text-xs">Read the full Edo Bible online (EDO96)</p>
          </div>
          <a
            href="https://www.bible.com/bible/3935/GEN.1.EDO96"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-amber-600/20 border border-amber-600/40 rounded-lg text-amber-400 hover:bg-amber-600/30 transition-colors text-sm"
          >
            <ExternalLink className="w-4 h-4" />
            bible.com
          </a>
        </div>
      </div>
    </div>
  );
}
