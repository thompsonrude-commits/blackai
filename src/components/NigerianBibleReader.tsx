import React, { useState, useMemo } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// NIGERIAN BIBLE READER
// Offline Bible reader supporting 4 Nigerian languages:
// Edo (EDO96), Igbo (BIU), Yoruba (YCE), Hausa (HAU)
// All content embedded — no external links
// ─────────────────────────────────────────────────────────────────────────────

type Verse = { v: number; t: string };
type ChapterData = { [key: string]: Verse[] }; // key = "BOOK.CHAPTER"

// ── LANGUAGE CONFIG ───────────────────────────────────────────────────────────
const LANGUAGES = [
  { id: 'edo', label: 'Edo (Bini)', flag: '🇳🇬', color: '#d97706', version: 'EDO96', hint: 'E Baibol Ẹdo 1996' },
  { id: 'igbo', label: 'Igbo', flag: '🇳🇬', color: '#16a34a', version: 'BIU', hint: 'Baịbụlụ Nsọ nʼIgbo Ndị Ugbu a' },
  { id: 'yoruba', label: 'Yorùbá', flag: '🇳🇬', color: '#7c3aed', version: 'YCE', hint: 'Bibeli Mimọ Yoruba' },
  { id: 'hausa', label: 'Hausa', flag: '🇳🇬', color: '#dc2626', version: 'HAU', hint: 'Littafi Mai Tsarki' },
];

// ── BOOK LIST ─────────────────────────────────────────────────────────────────
type BookEntry = { id: string; en: string; edo: string; igbo: string; yoruba: string; hausa: string; chapters: number };
const BOOKS: BookEntry[] = [
  { id:'GEN', en:'Genesis',      edo:'Gẹnẹsis',    igbo:'Jenesis',     yoruba:'Jẹnẹsisi',  hausa:'Far',        chapters:50 },
  { id:'EXO', en:'Exodus',       edo:'Ẹksọdọs',    igbo:'Ẹksọdọs',     yoruba:'Ẹksọdọs',   hausa:'Fit',        chapters:40 },
  { id:'LEV', en:'Leviticus',    edo:'Lefaitikus',  igbo:'Lefaitikus',  yoruba:'Lefitiku',   hausa:'Leb',        chapters:27 },
  { id:'NUM', en:'Numbers',      edo:'Nọmbas',      igbo:'Nọmbọs',      yoruba:'Nọ́mbà',     hausa:'Lak',        chapters:36 },
  { id:'DEU', en:'Deuteronomy',  edo:'Diuteronomi', igbo:'Diutronọmị',  yoruba:'Diutirọ́nọ́mì',hausa:'M.Sh',      chapters:34 },
  { id:'JOS', en:'Joshua',       edo:'Josua',       igbo:'Jọsụa',       yoruba:'Jọ́ṣúà',     hausa:'Jos',        chapters:24 },
  { id:'JDG', en:'Judges',       edo:'Jajiis',      igbo:'Ndị Ikpe',    yoruba:'Àwọn Adájọ́',hausa:'Alq',       chapters:21 },
  { id:'RUT', en:'Ruth',         edo:'Rut',         igbo:'Rut',         yoruba:'Rúùtù',      hausa:'Ru',         chapters:4 },
  { id:'1SA', en:'1 Samuel',     edo:'1 Samuẹl',    igbo:'1 Samụel',    yoruba:'1 Sámúẹ̀lì', hausa:'1 Sam',      chapters:31 },
  { id:'2SA', en:'2 Samuel',     edo:'2 Samuẹl',    igbo:'2 Samụel',    yoruba:'2 Sámúẹ̀lì', hausa:'2 Sam',      chapters:24 },
  { id:'1KI', en:'1 Kings',      edo:'1 Kingas',    igbo:'1 Eze',       yoruba:'1 Àwọn Ọba', hausa:'1 Sow',      chapters:22 },
  { id:'2KI', en:'2 Kings',      edo:'2 Kingas',    igbo:'2 Eze',       yoruba:'2 Àwọn Ọba', hausa:'2 Sow',      chapters:25 },
  { id:'PSA', en:'Psalms',       edo:'Iziẹ',        igbo:'Abụ Ọma',     yoruba:'Orin Dafidi',hausa:'Zab',       chapters:150 },
  { id:'PRO', en:'Proverbs',     edo:'Itan',        igbo:'Ilu',         yoruba:'Òwe',        hausa:'Miz',        chapters:31 },
  { id:'ISA', en:'Isaiah',       edo:'Aizaia',      igbo:'Aizaya',      yoruba:'Aísáyà',     hausa:'Ish',        chapters:66 },
  { id:'JER', en:'Jeremiah',     edo:'Jeremaia',    igbo:'Jerimaya',    yoruba:'Jeremiah',   hausa:'Yer',        chapters:52 },
  { id:'EZK', en:'Ezekiel',      edo:'Ezekiẹl',     igbo:'Ezikiel',     yoruba:'Esekiẹ́lì',  hausa:'Ez',         chapters:48 },
  { id:'DAN', en:'Daniel',       edo:'Daniẹl',      igbo:'Daniela',     yoruba:'Daniẹ́lì',   hausa:'Dan',        chapters:12 },
  { id:'JON', en:'Jonah',        edo:'Jona',        igbo:'Jona',        yoruba:'Jonah',      hausa:'Yun',        chapters:4 },
  { id:'MAT', en:'Matthew',      edo:'Matiu',       igbo:'Matiu',       yoruba:'Mátíù',      hausa:'Mat',        chapters:28 },
  { id:'MRK', en:'Mark',         edo:'Mak',         igbo:'Mak',         yoruba:'Màrékù',     hausa:'Mar',        chapters:16 },
  { id:'LUK', en:'Luke',         edo:'Luk',         igbo:'Luk',         yoruba:'Lúùkù',      hausa:'Luk',        chapters:24 },
  { id:'JHN', en:'John',         edo:'Jọn',         igbo:'Jọn',         yoruba:'Jòhánù',     hausa:'Yoh',        chapters:21 },
  { id:'ACT', en:'Acts',         edo:'Iwinna',      igbo:'Ọrụ Ndị Ozi', yoruba:'Ìṣe Àwọn Àpọ́sítélì',hausa:'Aik', chapters:28 },
  { id:'ROM', en:'Romans',       edo:'Rom',         igbo:'Rom',         yoruba:'Rọ́mánì',     hausa:'Ro',         chapters:16 },
  { id:'1CO', en:'1 Corinthians',edo:'1 Korints',   igbo:'1 Kọrint',    yoruba:'1 Kọ́ríńtì', hausa:'1 Kor',      chapters:16 },
  { id:'GAL', en:'Galatians',    edo:'Galeshia',    igbo:'Galatia',     yoruba:'Galéṣíà',    hausa:'Gal',        chapters:6 },
  { id:'EPH', en:'Ephesians',    edo:'Ẹfisọs',      igbo:'Efesọ',       yoruba:'Éfésù',      hausa:'Efe',        chapters:6 },
  { id:'PHP', en:'Philippians',  edo:'Filipai',     igbo:'Filip',       yoruba:'Fílípì',     hausa:'Fil',        chapters:4 },
  { id:'COL', en:'Colossians',   edo:'Kolosai',     igbo:'Kọlọsai',     yoruba:'Kọ́lọ́sì',    hausa:'Kol',        chapters:4 },
  { id:'HEB', en:'Hebrews',      edo:'Hibruis',     igbo:'Hib',         yoruba:'Hébérù',     hausa:'Ibr',        chapters:13 },
  { id:'JAS', en:'James',        edo:'Jemis',       igbo:'Jekọbụ',      yoruba:'Jámẹ́sì',    hausa:'Yak',        chapters:5 },
  { id:'1PE', en:'1 Peter',      edo:'1 Pita',      igbo:'1 Pita',      yoruba:'1 Pétérù',   hausa:'1 Fit',      chapters:5 },
  { id:'REV', en:'Revelation',   edo:'Arhie Maan',  igbo:'Ihe Ọ Kpụtara',yoruba:'Ifá Jòhánù',hausa:'Ruf',      chapters:22 },
];

// ── BIBLE DATA (offline chapters) ─────────────────────────────────────────────
const EDO_DATA: ChapterData = {
'GEN.1': [
  {v:1,t:'Vbe omuhẹn, vbe Osanobua yi agbọn kevbe emwi hia ni rre iso.'},
  {v:2,t:'Agbọn ma zẹdẹ gha mwẹ ona, emwi i vbe rrọ, ebiebi keghi so gba avbe okun nekhua ni hu yo hu rre vbọ. Ẹtin Osanobua kegha lọyan yo lọyan rre vbe uhunmwu amẹ.'},
  {v:3,t:'Osanobua keghi kha wẹẹ, "Gie uwanmwẹ gha rrọọ," uwanmwẹ keghi gele ladian.'},
  {v:4,t:'Emwi ne Osanobua dẹghe keghi sẹ ọre ọyẹnmwẹ. Rẹn keghi wannọ uwanmwẹ hin ebiebi rre.'},
  {v:5,t:'Rẹn keghi tie uwanmwẹ "Avan" kevbe ebiebi "Asọn." Ẹdẹ keghi mu ẹdẹ keghi gbe ọnii kegha re ikpẹdẹ nokaro.'},
  {v:6,t:'Osanobua keghi kha wẹẹ, "Gie ideghedeghe gha rrọọ, ne ọ wannọ amẹ, ne ọ miẹn ehe na gha rre ihe ughughan eva."'},
  {v:7,t:'Ọ kegha ye rriọ. Erriọ ọre Osanobua na ru ideghedeghe ne ọ wannọ amẹ ne ọ rre ototọ ẹre hin amẹ ne ọ rre odukhunmwu ẹnrẹn rre.'},
  {v:8,t:'Ọ keghi tie ideghedeghe nii "Iso." Ẹdẹ keghi mu ẹdẹ keghi gbe, ọnii na gha re ikpẹdẹ ne ogieva.'},
  {v:9,t:'Osanobua keghi kha wẹẹ, "Gie amẹ ni rre ototọ iso si koko ye ihọkpa ne otọe miẹn ehe na ladian." Ọ keghi gha ye rriọ.'},
  {v:10,t:'Rẹn keghi tie otọe nii "Agbọn" ọ keghi tie amẹ ne a si koko nii "Okun." Emwi ne Osanobua bẹghe keghi sẹ ọre ọyẹnmwẹ.'},
  {v:11,t:'Rẹn keghi kha wẹẹ, "Gie erhan vbe irunmwu hia zọ vbe otọe, ke ni gbe ihiagha kevbe eni mọ," ọ kegha ye rriọ.'},
  {v:12,t:'Emwi hia keghi zọ ke otọe rre. Emwi ne Osanobua bẹghe, keghi sẹ ọre ọyẹnmwẹ.'},
  {v:13,t:'Ẹdẹ keghi mu, ẹdẹ keghi gbe, ọnii na gha re ikpẹdẹ ne ogieha.'},
  {v:14,t:'Osanobua keghi kha wẹẹ, "Gie uwanmwẹ gha rre iso, ne ọ wannọ avan hin asọn rre, kevbe ne ọ rhiema, ẹghẹ ne ikpẹdẹ kevbe ukpo, kevbe ẹghẹ emwiukpo ya suẹn."'},
  {v:16,t:'Ẹre Osanobua na yi uwanmwẹ nekhua eveva, ne owẹn gha kha yan avan, ne uki vbe gha kha yan asọn; ọ keghi yi avbe orhọnmwẹ ba ẹre.'},
  {v:26,t:'Osanobua keghi kha wẹẹ, "Banbanna nian, ma gha do ma emwa na agbọn, iran gha ye vbe ima, iran ghi khọ mwa."'},
  {v:27,t:'Ẹre Osanobua na ma emwa nagbọn, ọ na ma iran ne iran ye vbe irẹn tobọ irẹn. Ọ keghi yi iran okpia kevbe okhuo.'},
  {v:28,t:'"Wa ghi biẹlẹ emọ nibun vbe ne a gha na miẹn wẹ uniẹn ruan ghi gba ehe hia vbe agbọn, iran ghi gha khaemwisẹ ya rẹn."'},
  {v:31,t:'Osanobua keghi ghe emwi hia ne irẹn yi, ẹko ke sẹ ọre ọyẹnmwẹ ẹsẹse. Ẹdẹ ghi gbe ẹdẹ keghi mu, ọnii na gha re ikpẹdẹ ne ogiehan.'},
],
'GEN.2': [
  {v:1,t:'A keghi do yi otọe kevbe iso fo.'},
  {v:2,t:'Vbe ikpẹdẹ ne ogihinrọn, Osanobua keghi winna iwinna ne ọ gha winna hia fo, ọ keghi dobọ iwinna yi.'},
  {v:3,t:'Rẹn keghi fiangbe ikpẹdẹ ne ogihinrọn, ọ keghi zọe ye otọ zẹ vbe ẹdẹ kpataki, rhunmwuda ẹdẹ nẹdẹrriọ ọre ọ winna iwinna emwi ne ọ yi fo.'},
  {v:7,t:'Ọre Nọyaẹnmwa Osanobua na rhie ekẹn vbe otọe, ọ keghi yae ma okpia, ọ keghi hiọnrọn uhiọnrọnmwẹ arrọọ ye ọre uvun ihue, okpia nii keghi khian ne ọ ghi rrọọ.'},
  {v:8,t:'Nọyaẹnmwa Osanobua ke do mu ogba ọkpa ye Idẹni, vbe odẹ ahọ ọ ke rhie okpia ne irẹn maẹn nii ye evba.'},
  {v:15,t:'Ẹre Nọyaẹnmwa Osanobua na rhie okpia nii, ye uwe ogba Idẹni ne ọ gha gbe ẹre ugbo kevbe ne ọ gha gbearoghe ẹre.'},
  {v:18,t:'Ẹre Nọyaẹnmwa Osanobua na kha wẹẹ, "Ọ ma kei ne okpia na vbe ẹhi ẹre ọkpa kẹkan gha rrọọ. I gha yi ogieva ẹre ne ọ maẹn rhie nẹẹn ne ọ gha yi ọre obọ."'},
  {v:23,t:'Ẹre okpia ni na kha wẹẹ, "A ghi he vbe miẹn ne ima gba re ọkpa, ugboloko ne a rhie vbe ugboloko mwẹ kevbe efun ne a rhie vbe efun mwẹ — \'Okhuo\' ọre a gha tie ẹre."'},
  {v:24,t:'Ọna ọre ọ zẹe ne okpia gha na sẹ erha ẹe kevbe iye ẹe rae, ọ ghi rhikhan mu amwẹ ọnrẹn, iran ghi gha re ọkpa.'},
],
'GEN.3': [
  {v:1,t:'Ẹyẹn kegha re ne ọ ghi ru ero sẹ vbe uwe aranmwẹ ne Nọyaẹnmwa Osanobua yi hia. Ẹyẹn keghi nọ okhuo nii wẹẹ, "Te Osanobua gele wẹ ne uwa ghẹ rri ọmọ erhan ni rre uwe ogba na rhọkpa ra?"'},
  {v:4,t:'Ẹyẹn keghi wanniẹn wẹẹ, "Ọnii i re ẹmwata; wa i wulo."'},
  {v:6,t:'Okhuo nii keghi miẹn vbene erhan nii ma egbe hẹ. Ẹre ọ na rhie vbe ọmọ erhan nii, ọ na rri ọe. Ọ keghi rhie ne ọdọ ẹre vbọ, rẹn keghi vbe rri ọe.'},
  {v:9,t:'Sokpan e Nọyaẹnmwa Osanobua keghi datie okpia nii wẹẹ, "Wẹ vbo?"'},
  {v:10,t:'Okpia nii keghi wanniẹn wẹẹ, "I họn ẹmwẹ ruẹn vbe uwe ogba, ohan kegha mu mwẹ, I keghi lẹre nuẹn rhunmwuda ighẹ irhunmwirhun ọre I ye."'},
  {v:15,t:'"I gha ruẹe ne uwẹ kevbe okhuo nii gha ya eghian so egbe, eghian egbe ẹdẹdẹmwẹdẹ ọre ivbi ẹre ke ivbi uwẹ ra gba gha khin; ivbi ẹre gha lọkọ uhunmwu uwẹ, wẹ ghi vbe gha sa iran ighinghianwẹ."'},
  {v:19,t:'"Te ọfọ gha fọọ ne u ya miẹn ẹsọn ne otọ miẹn ehe na mọ ọmọ ladian, u te dọlegbe ghe ekẹn ne a ya ma an, ekẹn nii u gha vbe dọlegbe khian."'},
],
'EXO.20': [
  {v:1,t:'Osanobua keghi guan avbe ẹmwẹ na hia. Ọ wẹẹ:'},
  {v:2,t:'"Mẹ ọrọre Nọyaẹnmwa Osanobua ruẹ ne ọ rhie ruẹ ladian hin otọe Igipt rre, lahin owa ọviọnmwa."'},
  {v:3,t:'"Ohan i gie uwẹ mwẹ osa ọvbehe ba imẹ." (1st Commandment — no other gods)'},
  {v:4,t:'"Ohan i gie uwẹ ka ukhurhẹ ne egbe ruẹ ra ama emwi ne a yi nii rre ẹrinmwi ra ne ọ rre uwu amẹ vbe otọ." (2nd — no idols)'},
  {v:7,t:'"Ohan i gie uwẹ lo eni imẹ ne Nọyaẹnmwa Osanobua ruẹ vbe odẹ ọkhọ." (3rd — do not misuse God\'s name)'},
  {v:8,t:'"Ye Ẹdẹ Ikẹtin rre ne u ya ẹe ru emwi ne ọ huanrẹn ne Nọyaẹnmwa." (4th — keep the Sabbath holy)'},
  {v:12,t:'"Ya ọghọ ne erha a kevbe iye uẹ ne u miẹn ehe na tọ vbe otọ ne imẹ ya nuẹn." (5th — honour your father and mother)'},
  {v:13,t:'"Ghẹ de izigha." (6th — You shall not murder)'},
  {v:14,t:'"Ghẹ ghẹẹ." (7th — You shall not commit adultery)'},
  {v:15,t:'"Ghẹ rha a." (8th — You shall not steal)'},
  {v:16,t:'"Ghẹ ba mu ẹmwẹ ohoghe ba ọmwaikọmwa." (9th — no false testimony)'},
  {v:17,t:'"Ghẹ yaro ye owa ẹrrẹe, ghẹ yaro ye amwẹ ẹrrẹe ra eviẹn ọnrẹn ra ẹmila re ra ekẹtẹkẹtẹ ọre ra emwikemwi nii re ọghọe." (10th — do not covet)'},
],
'PSA.23': [
  {v:1,t:'E Nọyaẹnmwa ọrọre ọsuohuan mwẹ, mẹ i vbabọ emwikemwi.'},
  {v:2,t:'Ọ mu mwẹ lovbiẹ vbe oha ne ọ furre, ọ rhie mwẹ gha rriẹ ẹzẹ ne ọ furre khuẹrhẹ.'},
  {v:3,t:'Ọ fu ekhọe mwẹ egbe rre ọ su mwẹ vbe odẹ ẹmwata, rhunmwuda eni ẹnrẹn.'},
  {v:4,t:'Vbe ẹmwata, mẹ gha rhe gha khian vbe adesẹ uguowẹ, ọghe aghọnghọn uwu, ohan ọkhọ rhọkpa i ra mu mwẹ Nọyaẹnmwa, rhunmwuda, wẹ deba mwẹ. Orhokhua ruẹ kevbe ọkpọ ruẹ ehia tan obọ gue mwẹ.'},
  {v:5,t:'Wẹ ye evbare mẹ re, sirra iran ne eghian mwẹ. Wẹ mu ọghọ orhunmwuyẹn yọ mwẹ egbe u keghi sa ukpumwẹ ne ọ vuọn sẹ ukpẹ.'},
  {v:6,t:'Aro mwẹ dae wẹ aro ne ọma kevbe aho ẹmwẹ ọmwa ruẹn, gha gunmwẹ gha rrọọ, vbe ẹdagbọn mwẹ hia. Kevbe wẹ, owa ruẹ ọ re imẹ ra gha ye vbe ẹdẹ hia ni I gha ya vbe agbọn.'},
],
'PRO.1': [
  {v:1,t:'Avbe itan e Solomọn ne ovbi e Devid ne ọba Izrẹl.'},
  {v:2,t:'Avbe itan ne u gha ya rẹn ẹwaẹn kevbe ibude esi, ọ re ena khin, u gha vbe ya ẹe rẹn otọ avbe ẹmwẹ ne ọ mwẹ emwi ne ọ dinmwi ne a ya ẹe kha.'},
  {v:7,t:'Ọmwa ne ọ ho ne ọ gha wan, ọ ghi ka gha ya ọghọ ne Nọyaẹnmwa nẹ. Avbe ọzuọ i zẹdẹ da ne ẹwaẹn, iran ghi vbe he ne iran ruẹ emwi.'},
  {v:8,t:'Ovbi mwẹ, u ghi gha danmwehọ ẹmwẹ ne erhaa kevbe iyuẹ tama ruẹn.'},
  {v:10,t:'Ovbi mwẹ, avbe emwa orukhọ gha rẹrẹ uẹ, ghẹ kue yọ.'},
],
'MAT.5': [
  {v:1,t:'Jesu ghi miẹn ẹvbo ni gbe ẹbu, ọ keghi hin uhunmwu oke, avbe erhuanegbe keghi tota lẹga ẹre.'},
  {v:3,t:'"Ọ maa ne iran ni rẹnrẹn ighe ivbiogue iran khin vbe orhiọn, iran ọre ọ yan Arriọba ẹrinmwi!"'},
  {v:4,t:'"Ọ maa ne iran ni khiẹ, Osanobua gha fu iran ẹko rre!"'},
  {v:5,t:'"Ọ maa ne iran ni fu, iran ọre emwi ne Osanobua ve gha sẹ ọre obọ!"'},
  {v:6,t:'"Ọ maa ne iran ni rhiegba ye ẹmwẹ ne a ru nọ yẹ Osa, Osanobua gha gie ẹko vuọn iran fẹfẹfẹ!"'},
  {v:7,t:'"Ọ maa ne iran ni tohan emwa ọvbehe, Osanobua gha tohan iran!"'},
  {v:8,t:'"Ọ maa ne iran ne ekhọe ẹre hianrẹn, iran gha miẹn Osanobua aro!"'},
  {v:9,t:'"Ọ maa ne iran ni gualọ ọfumwegbe emwa, Osanobua gha tie iran ivbi irẹn!"'},
  {v:10,t:'"Ọ maa ne iran ne a zẹ ọre owẹ, rhunmwuda ighe iran ru ne Osanobua ho, iran ọre ọ yan Arriọba ẹrinmwi."'},
  {v:13,t:'"Wa ọrọre umwẹ agbọn, a deghẹ orhiẹnrhiẹn umwẹ fafaa, a i miẹn emwi ne a gha ya ru ẹe ne ọ dọlegbe gha rhiẹnrhiẹn."'},
  {v:14,t:'"Wa ọrọre uwanmwẹ agbọn na hia, ẹvbo ne a bọ ye uhunmwu oke i gia rhie lẹre."'},
],
'JHN.1': [
  {v:1,t:'Vbe a te do yi agbọn na, Ẹmwẹ ne a guan rrọọ nẹ, rẹn keghi deba Osanobua gha rrọọ, emwi ne Osanobua khin ọre irẹn vbe gha khin.'},
  {v:2,t:'Ke omuhẹn gha dee, ọre ẹmwẹ ne a guan ke gu Osanobua gha rrọọ.'},
  {v:3,t:'Obọ ẹre Osanobua la yi emwi hia. Vbe uwu emwi ne a yi hia, ọkpa ne a la iyeke ẹre yi, ẹ i rrọọ.'},
  {v:4,t:'Nene ẹmwẹ ne a guan keghi mwẹ arrọọ vbe uwu irẹn, arrọọ na ọre ọ rhie uwanmwẹ gie emwa ne agbọn.'},
  {v:5,t:'Uwanmwẹ na kegha baa vbe uwu ebiebi, ebiebi ma he sẹtin dọ ẹre yọ.'},
  {v:14,t:'Nene Ẹmwẹ ne a guan keghi khian ọmwa ne agbọn, ọ keghi do gu ima gha rrọọ. Ma miẹn uyi ẹre, ọ vuọn ne ẹsọhẹ kevbe ẹmwata.'},
  {v:17,t:'Osanobua rhie Uhi la obọ Mosis rre, sokpan ẹsọhẹ kevbe ẹmwata la obọ Jesu Kristi rre.'},
  {v:29,t:'"Ghe Oteghe Ohuan Osanobua ne ọ viọ orukhọ agbọn gha rrie!"'},
],
'JHN.3': [
  {v:3,t:'Jesu wanniẹn wẹẹ, "Ẹmwata ne ẹmwata ọre I tama ruẹn, ọmwa ne ọ gha sẹtin miẹn Arriọba Osanobua ẹ i rrọọ deghẹ i re te a dọlọ ẹe biẹ."'},
  {v:5,t:'"Ẹmwata ne ẹmwata ọre I tama ruẹn wẹ ọmwa ọkpa ne ọ gha sẹtin la Arriọba Osanobua ẹ i rrọọ vbe i re te a ye amẹ kevbe Orhiọn biẹ ọe."'},
  {v:16,t:'"Rhunmwuda Osanobua ho ẹmwẹ agbọn na sẹrriọ zẹẹ ọ na rhie Ovbi ẹre ukpọmọkpa ne ọmwa, ne ọmwaikọmwa ne ọ rhirhi ya ẹe yi ghẹ wirua, sokpan ne ọ gha mwẹ ẹfe ne ẹ i mwẹ ọfo."'},
  {v:17,t:'"Rhunmwuda Osanobua ma gie Ovbi ẹre ne ọ do gha re ne ọ bu ohiẹn agbọn, sokpan ne ọ do gha re ne ọ miẹn agbọn fan."'},
],
'ROM.8': [
  {v:1,t:'Banbanna nian, a ma ghi bu ohiẹn gbe iran ni ye egbe ba Jesu Kristi gha rrọọ.'},
  {v:2,t:'Rhunmwuda, uhi ọghe Orhiọn ne ọ rhie a ya egbe ba Kristi Jesu ghae arrọọ gie ima, fan mwẹ ye otọ nẹ vbe obọ uhi ọghe orukhọ kevbe uwu.'},
  {v:14,t:'Avbe emwa ne Orhiọn Osanobua ma re odẹ, ivbi Osanobua ọre iran khin.'},
  {v:15,t:'Rhunmwuda Orhiọn ne Osanobua rhie ne uwa, ma ya uwa khian ọviẹn — te Orhiọn ni ya uwa khian ivbi Osanobua, vbe ekpa ẹtin nene Orhiọn ne a gha da tie Osanobua wẹẹ, "Evbavba! Erha mwẹ!"'},
  {v:28,t:'Ma rẹnrẹn wẹ vbe uwu emwi hia, te Osanobua yaba emwa ni ho ẹmwẹ ọnrẹn ru emwi ne ọ ma an, avbe emwa ne irẹn tie re zẹ vbene ọ mwamwa ẹn.'},
  {v:38,t:'Rhunmwuda, mẹ miẹn ọẹn nẹ wẹẹ emwi ọkpa i rrọọ ne ọ gha sẹtin wannọ ima hin ahoẹmwọmwa rẹn rre, ọre uwu nọ, ra ẹfe, avbe odibosa, ra iran ni rre ọdakha vbe ẹrinmwi.'},
  {v:39,t:'Agbọn ne ọ rre odukhunmwu ra ne ọ rre ototọ, emwi ọkpa i rrọọ vbe uwu emwi ne a yi hia, ne ọ gha sẹtin wannọ ima hin ahoẹmwọmwa Osanobua ne ọre ọghe ima rre vbekpa Kristi Jesu Nọyaẹnmwa.'},
],
'LUK.15': [
  {v:4,t:'"Gie a kha ighe ọkpa vbe uwu uwa mwẹ ohuan iyisẹn, ọkpa vbọ na wii, de emwi ne ọ gha ru? Ọ ghi sẹ ọkpairrọvbiyisẹn ni dekẹe rae ye ehe ne iran na rria, ọ ghi ya gualọ ohuan ne ọ wiri ni rhinrin ọ te do miẹn ọẹn."'},
  {v:11,t:'Jesu keghi ye gha gu iran guan, ọ wẹẹ, "Okpia ọkpa ne ọ mwẹ emọ eva kegha rrọọ."'},
  {v:12,t:'"Evbavba, viọ avbe emwi ne ọ sẹ mwẹ egbe mẹ." Erha ẹe keghi rhunmwuda ọnii ghae emwi ne emọ eva nii.'},
  {v:17,t:'"Avbe emwa ni winna ne erha mwẹ hia miẹn gha zẹre zẹ kọ, ghe mwẹ, ohanmwẹ ra gbe mwẹ uan vbe emwa na."'},
  {v:18,t:'"I ra do bu erha mwẹ gha khian ne I ya tama rẹn wẹẹ, Evbavba, I rukhọ ghe Osanobua kevbe uwẹ nẹ."'},
  {v:20,t:'Urria gbaan ọre ọ he ye vbe erha ẹe dẹghe ẹre, ekhọe nọẹn ruan, ọ na rhulẹ bu ẹre, ọ gba ẹe ginna egbe, ọ na mu ẹre unu hiẹnhien.'},
  {v:24,t:'"Rhunmwuda, ovbi mwẹ na te wu, ghe ighẹ ọ ye rre agbọn, ọ te wii, a miẹn ọẹn nian." Iran keghi gele suẹn gha rrie evbare.'},
  {v:32,t:'"Sokpan ọ kere ne ima gha re ne a gha ghọghọ, rhunmwuda ọtuẹn na te wu, sokpan, ọ rre agbọn nian, ọ te wii, sokpan a dọlọ miẹn ọẹn."'},
],
'ACT.2': [
  {v:1,t:'Ugbẹn vbe ọ ghi sẹ ẹdẹ Pẹntikọst, iran ni yayi hia keghi si egbe koko ye ihe ọkpa.'},
  {v:2,t:'Vbe udomwurri, iran keghi họn ogbigbi ke odukhunmwu gha dee, ọ yevbe ọghe okpẹhoho ne ọ hoho, ọ keghi wa vuọn owa nii ne iran tota yi.'},
  {v:4,t:'Iran hia keghi wa vuọn ne Orhiọn Ne Ọ Huanrẹn, iran kegha zẹlẹ ẹvbo ọvbehe, zẹ vbene Orhiọn rhie ẹtin ne iran.'},
  {v:38,t:'Pita tama iran wẹẹ, "Dọmwadẹ ọghọe vbe uwu uwa zẹ obọ vbe orukhọ ne a ru ne a do sa amẹ ne uwa, vbe eni Jesu Kristi, ne a miẹn ehe na ya orukhọ uwa bọ uwa."'},
],
'REV.1': [
  {v:4,t:'E Jọn ọre ọ gie uhunmwu na gie avbe esọsi ihinrọn ni rre otọ Esia. Ẹsọhẹ kevbe ọfumwegbe ọrọre ọghe uwa ke ehe ne Osanobua ye gha dee.'},
  {v:7,t:'"Ghe, ọ dee ke irẹn kevbe ikpakpaiso, emwa hia gha miẹn ọẹn erriọ." Erriọ ọ gha ye, Isẹ.'},
  {v:8,t:'"Mẹ ọrọre Alfa kevbe Omega," erriọ Nọyaẹnmwa Osanobua ne Oghodua kha re, ọmwa ne ọ rrọọ banbanna, ne ọ ka rrọọ dee yi, kevbe ne ọ khian vbe gha rrọọ ẹdẹ ne ọ dee.'},
  {v:17,t:'"Ghẹ gie ohan mu ẹn. Mẹ ọrọre okaro kevbe okiekie."'},
  {v:18,t:'"Mẹ ọrọre ọmwa ne ọ rre agbọn, I te ka wu yi, sokpan banbanna nian, I rre agbọn ẹdẹ kevbe ẹdẹdẹmwẹdẹ."'},
],
};

const IGBO_DATA: ChapterData = {
'GEN.1': [
  {v:1,t:'Na mmalite Chineke kere eluigwe na ụwa.'},
  {v:2,t:'Ụwa bụ ihe na-enweghị ụdịdị ọbụla, bụrụkwa ihe tọgbọrọ nʼefu. Ọchịchịrị gbara nʼelu ogbu mmiri dị omimi. Mmụọ nke Chineke na-erugharị nʼelu ogbu mmiri ahụ.'},
  {v:3,t:'Mgbe ahụ Chineke kwuru sị, "Ka ìhè dị," ìhè dịkwara.'},
  {v:4,t:'Chineke hụrụ na ìhè ahụ mara mma. Ọ kpara oke nʼetiti ìhè na ọchịchịrị.'},
  {v:5,t:'Chineke kpọrọ ìhè ahụ Ehihie, kpọọ ọchịchịrị ahụ Abalị. Uhuruchi dị, ụtụtụ dịkwa. Ọ bụrụ ụbọchị nke mbụ.'},
  {v:26,t:'Mgbe ahụ, Chineke kwuru sị, "Ka anyị mee mmadụ nʼoyiyi anyị, dịka ụdịdị anyị si dị, ka ha chịa azụ niile nke osimiri."'},
  {v:27,t:'Ya mere, Chineke kere mmadụ nʼoyiyi nke ya, nʼoyiyi Chineke ka o kere ha, nwoke na nwanyị ka o kere ha.'},
  {v:31,t:'Chineke legharịrị anya nʼihe o kere, hụ na ọ dị ezi mma. Uhuruchi dị, ụtụtụ dịkwa. Ọ bụrụ ụbọchị nke isii.'},
],
'PSA.23': [
  {v:1,t:'Onyenwe anyị na-azụ m dịka atụrụ, ọ dịghị ihe akọrọ m.'},
  {v:2,t:'Ọ na-eme ka m dinaa ala nʼebe ahịhịa ndụ na-eto, ọ na-edugharị m nʼakụkụ mmiri dị jụụ,'},
  {v:3,t:'ọ na-atụte mkpụrụobi m. Ọ na-edu m nʼụzọ niile nke ezi omume nʼihi aha ya.'},
  {v:4,t:'A sịkwarị na m na-aga ije, na ndagwurugwu nke ọchịchịrị ọnwụ, agaghị m atụ egwu ihe ọjọọ ọbụla; nʼihi na ị nọnyeere m, mkpọrọ gị na mkpanaka gị na-akasị m obi.'},
  {v:5,t:'Ị na-akwado tebul nʼihu m, nʼanya ndị iro m. I tere isi m mmanụ, iko m na-ejubiga oke.'},
  {v:6,t:'Nʼezie, ịdị mma na ebere ga-agbaso m ogologo ụbọchị niile nke ndụ m, m ga-ebikwa nʼụlọ Onyenwe anyị mgbe niile ebighị ebi.'},
],
'JHN.3': [
  {v:16,t:'Nʼihi na Chineke hụrụ ụwa n\'anya nke ukwuu, ọ bụ ya mere ọ nyere Ọ naantị ya, ka onye ọbụla kwenyere nʼya ghara ịlafu, kama nwee ndụ ebighị ebi.'},
],
'MAT.5': [
  {v:3,t:'"Ụmụ Chineke bụ ndị obiọma nʼobi, nʼihi na alaeze Chineke bụ nke ha."'},
  {v:4,t:'"Ụmụ Chineke bụ ndị na-akwa ákwá, nʼihi na e ga-enye ha ngozi."'},
  {v:5,t:'"Ụmụ Chineke bụ ndị na-adị nwayọọ nwayọọ, nʼihi na ha ga-enweta ụwa."'},
],
};

const YORUBA_DATA: ChapterData = {
'GEN.1': [
  {v:1,t:'Ní ìbẹ̀rẹ̀, nígbà tí Ọlọrun dá ọ̀run ati ayé,'},
  {v:2,t:'ayé rí júujùu, ó sì ṣófo. Ibú omi bo gbogbo ayé, gbogbo rẹ̀ ṣókùnkùn biribiri, ẹ̀mí Ọlọrun sì ń rábàbà lójú omi.'},
  {v:3,t:'Ọlọrun pàṣẹ pé kí ìmọ́lẹ̀ wà, ìmọ́lẹ̀ sì wà.'},
  {v:4,t:'Ọlọrun wò ó, ó rí i pé ìmọ́lẹ̀ náà dára, ó sì yà á kúrò lára òkùnkùn.'},
  {v:5,t:'Ó sọ ìmọ́lẹ̀ ní ọ̀sán, ó sì sọ òkùnkùn ní òru. Ilẹ̀ ṣú, ilẹ̀ sì tún mọ́, ó di ọjọ́ kinni.'},
  {v:26,t:'Lẹ́yìn náà Ọlọrun wí pé, "Ẹ jẹ́ kí á dá eniyan ní àwòrán ara wa, kí ó rí bíi wa."'},
  {v:27,t:'Bẹ́ẹ̀ ni Ọlọrun dá eniyan ní àwòrán ara rẹ̀. Takọ-tabo ni ó dá wọn.'},
  {v:31,t:'Ọlọrun wo gbogbo ohun tí ó dá, ó sì rí i pé wọ́n dára. Ilẹ̀ ṣú, ilẹ̀ sì tún mọ́, ó di ọjọ́ kẹfa.'},
],
'PSA.23': [
  {v:1,t:'OLUWA ni Olùṣọ́-aguntan mi, n kò ní ṣe àìní ohunkohun.'},
  {v:2,t:'Ó mú mi dùbúlẹ̀ ninu pápá koríko tútù, ó mú mi lọ sí ibi tí omi ti dákẹ́ rọ́rọ́;'},
  {v:3,t:'ó sọ agbára mi dọ̀tun. Ó tọ́ mi sí ọ̀nà òdodo nítorí orúkọ rẹ̀.'},
  {v:4,t:'Àní, bí mo tilẹ̀ ń rìn ninu òkùnkùn létí bèbè ikú, n kò ní bẹ̀rù ibi kankan; nítorí tí o wà pẹlu mi; ọ̀gọ rẹ ati ọ̀pá rẹ ń fi mí lọ́kàn balẹ̀.'},
  {v:5,t:'O gbé oúnjẹ kalẹ̀ níwájú mi, níṣojú àwọn ọ̀tá mi; o da òróró sí mi lórí; o sì bu ife mi kún ní àkúnwọ́sílẹ̀.'},
  {v:6,t:'Dájúdájú, ire ati àánú yóo máa tẹ̀lé mi kiri, ní gbogbo ọjọ́ ayé mi; èmi óo sì máa gbé inú ilé OLUWA laelae.'},
],
'JHN.3': [
  {v:16,t:'Nítorí pé Ọlọrun fẹ́ràn ayé tobí bẹ́ẹ̀, tó fi Ọmọ Rẹ̀ ṣoṣo rán wa, kí ẹnikẹ́ni tó bá gbàgbọ́ Nínú Rẹ̀ má parun, bùkún kí ó ní ìgbésí-ayé ayérayé.'},
],
'MAT.5': [
  {v:3,t:'"Àṣẹ wọn tí ó mọ̀ pé wọn jẹ oṣì nítorí Ọlọrun, nítorí pé ìjọba Ọ̀run jẹ tirẹ."'},
  {v:4,t:'"Àṣẹ wọn tí ń sọkún, nítorí Ọlọrun yóo tù wọn lọ́kàn."'},
  {v:9,t:'"Àṣẹ àwọn alàáfíà, nítorí a ó pè wọ́n ní ọmọ Ọlọrun."'},
],
};

const HAUSA_DATA: ChapterData = {
'GEN.1': [
  {v:1,t:'A sa\'ad da Allah ya fara halittar Sama da duniya,'},
  {v:2,t:'duniya ba ta da siffa, sarari ce kawai, duhu kuwa yana lulluɓe da fuskar zurfin teku, Ruhun Allah kuma yana shawagi bisa ruwayen.'},
  {v:3,t:'Allah ya ce, "Bari haske ya kasance," sai kuwa ya kasance.'},
  {v:4,t:'Allah ya ga hasken yana da kyau. Allah ya raba tsakanin hasken da duhu,'},
  {v:5,t:'ya ce da hasken, "Yini," duhu kuwa, "Dare." Ga maraice, ga safiya, kwana ɗaya ke nan.'},
  {v:26,t:'Allah kuma ya ce, "Bari mu yi mutum cikin siffarmu, da kamanninmu, su mallaki kifayen da suke a cikin teku."'},
  {v:27,t:'Haka nan fa, Allah ya halicci mutum cikin siffarsa, cikin siffar Allah, Allah ya halicci mutum, namiji da ta mace ya halicce su.'},
  {v:31,t:'Allah kuwa ya ga dukan abin da ya yi, ga shi kuwa yana da kyau ƙwarai. Ga maraice, ga safiya, kwana na shida ke nan.'},
],
'PSA.23': [
  {v:1,t:'Ubangiji makiyayina ne, Ba zan rasa kome ba.'},
  {v:2,t:'Yana sa ni in huta a saura mai ɗanyar ciyawa, Yana bi da ni a tafkuna masu daɗin ruwa, suna kwance lif.'},
  {v:3,t:'Yana ba ni sabon ƙarfi. Yana bi da ni a hanyar da suke daidai kamar yadda ya alkawarta.'},
  {v:4,t:'Ko da hanyan nan ta bi ta tsakiyar duhu na mutuwa, Ba zan ji tsoro ba, ya Ubangiji, Gama kana tare da ni! Sandanka na makiyayi da kerenkaSuna kiyaye lafiyata.'},
  {v:5,t:'Ka shirya mini liyafa Inda maƙiyana duk za su iya ganina, Ka marabce ni, ka shafe kaina da mai, Ka cika tanduna fal da mai.'},
  {v:6,t:'Hakika, alherinka da ƙaunarkaZa su kasance tare da ni muddin raina. Haikalinka zai zama gidana har abada.'},
],
'JHN.3': [
  {v:16,t:'Gama Allah ya ƙaunaci duniya sosai, da ya ba da ɗansa ɗaya tilo, kowa da ya gaskata da shi, kada ya lalace, sai dai ya sami rai na har abada.'},
],
'MAT.5': [
  {v:3,t:'"Albarka ta tabbata ga matalautan ruhu, gama mulkin sama nasu ne."'},
  {v:4,t:'"Albarka ta tabbata ga masu makoki, gama za a ta\'azantar da su."'},
  {v:9,t:'"Albarka ta tabbata ga masu yin salama, gama za a kira su \'ya\'yan Allah."'},
],
};

const ALL_DATA: Record<string, ChapterData> = {
  edo: EDO_DATA,
  igbo: IGBO_DATA,
  yoruba: YORUBA_DATA,
  hausa: HAUSA_DATA,
};

// ── COMPONENT ─────────────────────────────────────────────────────────────────
export default function NigerianBibleReader() {
  const [lang, setLang] = useState('edo');
  const [bookId, setBookId] = useState('GEN');
  const [chapter, setChapter] = useState(1);
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const langConfig = LANGUAGES.find(l => l.id === lang)!;
  const book = BOOKS.find(b => b.id === bookId)!;
  const bookName = book[lang as keyof BookEntry] as string || book.en;
  const chapterKey = `${bookId}.${chapter}`;
  const data = ALL_DATA[lang];
  const verses = data[chapterKey] || null;

  const filteredVerses = useMemo(() => {
    if (!verses) return null;
    if (!search.trim()) return verses;
    return verses.filter(v => v.t.toLowerCase().includes(search.toLowerCase()));
  }, [verses, search]);

  const copyVerse = (v: Verse) => {
    const text = `${bookName} ${chapter}:${v.v} — ${v.t}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(v.v);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const accent = langConfig.color;

  return (
    <div style={{ display:'flex', height:'100vh', background:'#0a0a0f', color:'#f0f0ff', fontFamily:'system-ui,sans-serif', overflow:'hidden' }}>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:90 }} />
      )}

      {/* ── SIDEBAR ── */}
      <aside style={{
        width: 260, flexShrink: 0, background:'#111118',
        borderRight:`1px solid ${accent}22`,
        display:'flex', flexDirection:'column', overflowY:'auto',
        position: isMobile ? 'fixed' : 'relative',
        left: sidebarOpen || !isMobile ? 0 : -260,
        top: 0, bottom: 0, zIndex: 100,
        transition:'left 0.3s',
      }}>
        {/* Logo */}
        <div style={{ padding:'18px 16px 12px', borderBottom:`1px solid ${accent}33` }}>
          <div style={{ fontSize:20, fontWeight:800, color: accent }}>📖 Baibol / Bible</div>
          <div style={{ fontSize:11, color:'#888', marginTop:4 }}>Nigerian Languages — Offline</div>
        </div>

        {/* Language selector */}
        <div style={{ padding:'12px 12px 8px' }}>
          <div style={{ fontSize:10, textTransform:'uppercase', letterSpacing:'0.1em', color:'#666', marginBottom:8 }}>Language / Asụsụ</div>
          <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
            {LANGUAGES.map(l => (
              <button key={l.id} onClick={() => setLang(l.id)}
                style={{
                  padding:'8px 12px', borderRadius:8, border:'none', cursor:'pointer', textAlign:'left',
                  background: lang === l.id ? `${l.color}22` : 'transparent',
                  borderLeft: lang === l.id ? `3px solid ${l.color}` : '3px solid transparent',
                  color: lang === l.id ? l.color : '#aaa', fontWeight: lang === l.id ? 700 : 400,
                  fontSize: 13,
                }}>
                {l.flag} {l.label}
                {lang === l.id && <span style={{ fontSize:10, display:'block', color:'#666', marginTop:2 }}>{l.hint}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Book list */}
        <div style={{ padding:'8px 12px 4px' }}>
          <div style={{ fontSize:10, textTransform:'uppercase', letterSpacing:'0.1em', color:'#666', marginBottom:6 }}>Books / Ebe Ọma</div>
        </div>
        <div style={{ flex:1, overflowY:'auto', padding:'0 8px 16px' }}>
          {BOOKS.map(b => {
            const bName = b[lang as keyof BookEntry] as string || b.en;
            const hasData = !!Object.keys(ALL_DATA[lang]).some(k => k.startsWith(b.id + '.'));
            return (
              <button key={b.id} onClick={() => { setBookId(b.id); setChapter(1); setSidebarOpen(false); }}
                style={{
                  width:'100%', padding:'7px 10px', borderRadius:7, border:'none', cursor:'pointer',
                  textAlign:'left', marginBottom:2,
                  background: bookId === b.id ? `${accent}22` : 'transparent',
                  color: bookId === b.id ? accent : hasData ? '#ccc' : '#555',
                  fontWeight: bookId === b.id ? 700 : 400,
                  fontSize: 13,
                  display:'flex', justifyContent:'space-between', alignItems:'center',
                }}>
                <span>{bName}</span>
                {hasData && <span style={{ fontSize:10, background:`${accent}33`, color:accent, padding:'1px 5px', borderRadius:4 }}>✓</span>}
              </button>
            );
          })}
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Top bar */}
        <div style={{ padding:'14px 20px', borderBottom:`1px solid ${accent}22`, background:'#0d0d16', display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ background:'none', border:'none', color:'#aaa', cursor:'pointer', fontSize:20, display:'flex', alignItems:'center' }}>
            ☰
          </button>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:17, color: accent }}>{bookName} {chapter}</div>
            <div style={{ fontSize:11, color:'#666' }}>{langConfig.flag} {langConfig.label} · {langConfig.version}</div>
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search in chapter..."
            style={{ padding:'7px 12px', borderRadius:8, border:`1px solid ${accent}44`, background:'#1a1a2e', color:'#eee', fontSize:13, width:180, outline:'none' }} />
        </div>

        {/* Chapter navigation */}
        <div style={{ padding:'10px 20px', borderBottom:`1px solid ${accent}11`, display:'flex', gap:6, overflowX:'auto', flexShrink:0 }}>
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map(n => {
            const hasC = !!data[`${bookId}.${n}`];
            return (
              <button key={n} onClick={() => { setChapter(n); setSearch(''); }}
                style={{
                  minWidth:36, height:36, borderRadius:8, border:'none', cursor:'pointer', fontSize:13, fontWeight:700,
                  background: chapter === n ? accent : hasC ? `${accent}22` : '#1a1a2e',
                  color: chapter === n ? '#000' : hasC ? accent : '#444',
                }}>
                {n}
              </button>
            );
          })}
        </div>

        {/* Verses */}
        <div style={{ flex:1, overflowY:'auto', padding:'24px 20px' }}>
          {filteredVerses ? (
            filteredVerses.length > 0 ? (
              filteredVerses.map(v => (
                <div key={v.v} onClick={() => setHighlighted(highlighted === v.v ? null : v.v)}
                  style={{
                    display:'flex', gap:12, padding:'12px 14px', borderRadius:10, marginBottom:8, cursor:'pointer',
                    background: highlighted === v.v ? `${accent}18` : 'transparent',
                    border: highlighted === v.v ? `1px solid ${accent}44` : '1px solid transparent',
                    transition:'all 0.15s',
                  }}>
                  <span style={{ color: accent, fontWeight:800, fontSize:13, minWidth:28, flexShrink:0, paddingTop:2 }}>{v.v}</span>
                  <span style={{ fontSize:15, lineHeight:1.75, color:'#ddd', flex:1 }}>{v.t}</span>
                  <button onClick={e => { e.stopPropagation(); copyVerse(v); }}
                    style={{ background:'none', border:'none', cursor:'pointer', color: copied === v.v ? accent : '#555', fontSize:14, flexShrink:0, padding:'2px 4px' }}
                    title="Copy verse">
                    {copied === v.v ? '✓' : '⎘'}
                  </button>
                </div>
              ))
            ) : (
              <div style={{ textAlign:'center', color:'#555', marginTop:60 }}>
                <div style={{ fontSize:40 }}>🔍</div>
                <div style={{ marginTop:12 }}>No verses match "{search}"</div>
              </div>
            )
          ) : (
            <div style={{ textAlign:'center', color:'#555', marginTop:80, maxWidth:400, margin:'80px auto' }}>
              <div style={{ fontSize:48, marginBottom:16 }}>📖</div>
              <div style={{ fontSize:18, color: accent, fontWeight:700, marginBottom:8 }}>
                {lang === 'edo' && 'Uki ebe na i rre app na ẹdẹ nii'}
                {lang === 'igbo' && 'Isi nke a adịghị na app a taa'}
                {lang === 'yoruba' && 'Orí yìí kò sí nínú app yìí lónìí'}
                {lang === 'hausa' && 'Wannan babi ba ya cikin app ɗin a yanzu'}
              </div>
              <div style={{ fontSize:14, color:'#666', marginTop:8 }}>
                {bookName} {chapter} — {langConfig.version}
              </div>
              <div style={{ fontSize:13, color:'#444', marginTop:12 }}>
                More chapters coming soon. Currently available chapters are highlighted in the navigation above.
              </div>
            </div>
          )}
        </div>

        {/* Footer nav */}
        <div style={{ padding:'12px 20px', borderTop:`1px solid ${accent}22`, display:'flex', justifyContent:'space-between', background:'#0d0d16' }}>
          <button onClick={() => { if (chapter > 1) setChapter(c => c - 1); }}
            disabled={chapter <= 1}
            style={{ padding:'9px 20px', borderRadius:9, border:'none', cursor:'pointer', background: chapter > 1 ? `${accent}22` : '#1a1a2e', color: chapter > 1 ? accent : '#444', fontWeight:700 }}>
            ← Prev
          </button>
          <span style={{ color:'#555', alignSelf:'center', fontSize:13 }}>{bookName} {chapter} / {book.chapters}</span>
          <button onClick={() => { if (chapter < book.chapters) setChapter(c => c + 1); }}
            disabled={chapter >= book.chapters}
            style={{ padding:'9px 20px', borderRadius:9, border:'none', cursor:'pointer', background: chapter < book.chapters ? `${accent}22` : '#1a1a2e', color: chapter < book.chapters ? accent : '#444', fontWeight:700 }}>
            Next →
          </button>
        </div>
      </main>
    </div>
  );
}
