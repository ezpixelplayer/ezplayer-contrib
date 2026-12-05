// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The jokes: the built-in list (family-friendly, Christmas and general), the owner's own jokes from the settings, and
 * jokes fetched from a public joke service (JokeAPI, safe mode, family-safe categories only, through the word filter).
 * A joke becomes a scene: a list of lines [who, text], who = 'N' (the narrator), 'A' or 'B' (the two characters).
 * No dependencies; nothing here talks to the player.
 */

import { plain, isBad } from './lights.mjs';
import { THEME } from './theme.mjs';

export const CATS = THEME.cats ?? [['christmas', '🎄 Christmas'], ['animals', '🐾 Animals'], ['food', '🍪 Food'], ['silly', '🤪 Silly']];
export const OWN = ['own', '⭐ Our jokes'];
// in Portuguese: the general categories (a theme pack has no Portuguese jokes of its season: the general ones)
const CATS_PT_ALL = [['christmas', '🎄 Natal'], ['animals', '🐾 Animais'], ['food', '🍪 Comida'], ['silly', '🤪 Disparates']];
export const LANGS = ['en', 'pt'];
/** the categories in a language (the keys stay the same: the settings keep working when the language changes) */
export const catsFor = (lang) => (lang === 'pt' ? (THEME.jokes ? CATS_PT_ALL.filter(([k]) => k !== 'christmas') : CATS_PT_ALL) : CATS);
export const MAX_LINE = 120;

// q: a question and its answer; kk: a knock-knock joke [name, punchline]; lines: a scene written out; xm: about Christmas
// (left out of the theme packs, which bring their own season's jokes in THEME.jokes)
const ALL = [
    // ---- Christmas
    { c: 'christmas', q: 'What do you call an elf who sings?', a: 'A wrapper!' },
    { c: 'christmas', q: 'Why was the snowman looking through the carrots?', a: 'He was picking his nose!' },
    { c: 'christmas', q: 'What do you get if you cross a snowman and a vampire?', a: 'Frostbite!' },
    { c: 'christmas', q: 'What do reindeer hang on their Christmas trees?', a: 'Horn-aments!' },
    { c: 'christmas', q: 'What does Santa do in his garden?', a: 'He hoes, hoes, hoes!' },
    { c: 'christmas', q: 'What do you call a cat on the beach at Christmas?', a: 'Sandy Claws!' },
    { c: 'christmas', q: 'How does a snowman get around?', a: 'He rides an icicle!' },
    { c: 'christmas', q: 'Where do snowmen keep their money?', a: 'In a snow bank!' },
    { c: 'christmas', q: 'What did the gingerbread man put on his bed?', a: 'A cookie sheet!' },
    { c: 'christmas', q: 'Why is it so cold at Christmas?', a: 'Because it is in Decembrrrr!' },
    { c: 'christmas', q: 'What do you call an old snowman?', a: 'Water!' },
    { c: 'christmas', q: 'Who brings presents to baby sharks?', a: 'Santa Jaws!' },
    { c: 'christmas', q: 'Why did Rudolph get a bad mark at school?', a: 'He went down in history!' },
    { c: 'christmas', q: 'What do angry mice send at Christmas?', a: 'Cross-mouse cards!' },
    { c: 'christmas', q: 'How do sheep say Merry Christmas?', a: 'Fleece Navidad!' },
    { c: 'christmas', q: 'What did one Christmas tree say to the other?', a: 'Lighten up!' },
    { c: 'christmas', q: 'What do you get when you cross a bell with a skunk?', a: 'Jingle smells!' },
    { c: 'christmas', q: 'Why are Christmas trees so bad at knitting?', a: 'They keep dropping their needles!' },
    { c: 'christmas', q: 'What is the best thing to put into a Christmas pie?', a: 'Your teeth!' },
    { c: 'christmas', q: 'Why did the Christmas lights go to school?', a: 'They wanted to be brighter!' },
    { c: 'christmas', kk: ['Snow', 'Snow use, I forgot my name!'] },
    { c: 'christmas', kk: ['Mary', 'Mary Christmas!'] },
    { c: 'christmas', kk: ['Holly', 'Holly-days are here again!'] },
    { c: 'christmas', kk: ['Olive', 'Olive the other reindeer!'] },
    { c: 'christmas', kk: ['Elf', 'Elf me wrap the presents, please!'] },
    { c: 'christmas', kk: ['Yule', 'Yule never guess who it is!'] },
    // ---- animals
    { c: 'animals', q: 'Why do fish live in salt water?', a: 'Because pepper makes them sneeze!' },
    { c: 'animals', q: 'What do you call a sleeping bull?', a: 'A bulldozer!' },
    { c: 'animals', q: 'What do you call a fish with no eyes?', a: 'A fsh!' },
    { c: 'animals', q: 'Why don\'t elephants use computers?', a: 'They are afraid of the mouse!' },
    { c: 'animals', q: 'What do you call a bear with no teeth?', a: 'A gummy bear!' },
    { c: 'animals', q: 'What do you call a pig that does karate?', a: 'A pork chop!' },
    { c: 'animals', q: 'What do you call a dinosaur that is sleeping?', a: 'A dino-snore!' },
    { c: 'animals', q: 'Why did the cow cross the road?', a: 'To get to the udder side!' },
    { c: 'animals', q: 'What kind of key opens a banana?', a: 'A mon-key!' },
    { c: 'animals', q: 'What do you call an alligator in a vest?', a: 'An investigator!' },
    { c: 'animals', q: 'How do bees get to school?', a: 'On the school buzz!' },
    { c: 'animals', q: 'Who is a penguin\'s favourite aunt?', a: 'Aunt Arctica!' },
    { c: 'animals', q: 'What do you call a snail on a ship?', a: 'A snailor!' },
    { c: 'animals', q: 'What do you call an owl who does magic tricks?', a: 'Hoo-dini!' },
    { c: 'animals', kk: ['Cow says', 'No silly, a cow says moooo!'] },
    { c: 'animals', kk: ['Owl', 'Owl be home for Christmas!'], xm: 1 },
    // ---- food
    { c: 'food', q: 'Why did the cookie go to the doctor?', a: 'Because it felt crummy!' },
    { c: 'food', q: 'Why did the banana go to the doctor?', a: 'It was not peeling well!' },
    { c: 'food', q: 'What do you call a fake noodle?', a: 'An impasta!' },
    { c: 'food', q: 'What does a nosy pepper do?', a: 'It gets jalapeno business!' },
    { c: 'food', q: 'Why don\'t eggs tell jokes?', a: 'They would crack each other up!' },
    { c: 'food', q: 'What do you call cheese that is not yours?', a: 'Nacho cheese!' },
    { c: 'food', q: 'Why did the grape stop in the middle of the road?', a: 'It ran out of juice!' },
    { c: 'food', q: 'How do you fix a broken pizza?', a: 'With tomato paste!' },
    { c: 'food', q: 'What did the baby corn say to the mummy corn?', a: 'Where is pop corn?' },
    { c: 'food', q: 'Why did the gingerbread man go to the doctor?', a: 'He was feeling crumby!', xm: 1 },
    { c: 'food', kk: ['Lettuce', 'Lettuce in, it is cold out here!'] },
    { c: 'food', kk: ['Orange', 'Orange you glad it is Christmas?'], xm: 1 },
    { c: 'food', kk: ['Orange', 'Orange you glad to see me?'], pk: 1 },
    { c: 'food', kk: ['Butter', 'Butter wrap up warm, it is snowing!'], xm: 1 },
    { c: 'food', kk: ['Butter', 'Butter let me in, I have cake!'], pk: 1 },
    // ---- silly
    { c: 'silly', q: 'Why can\'t a bicycle stand up by itself?', a: 'It is two tired!' },
    { c: 'silly', q: 'What has ears but cannot hear?', a: 'A cornfield!' },
    { c: 'silly', q: 'Why did the scarecrow win a prize?', a: 'He was outstanding in his field!' },
    { c: 'silly', q: 'What did the ocean say to the beach?', a: 'Nothing, it just waved!' },
    { c: 'silly', q: 'Why is six afraid of seven?', a: 'Because seven eight nine!' },
    { c: 'silly', q: 'What do you call a boomerang that will not come back?', a: 'A stick!' },
    { c: 'silly', q: 'Why did the maths book look sad?', a: 'It had too many problems!' },
    { c: 'silly', q: 'What did one wall say to the other wall?', a: 'I will meet you at the corner!' },
    { c: 'silly', q: 'What do you call a belt made of watches?', a: 'A waist of time!' },
    { c: 'silly', q: 'Why are ghosts bad at telling lies?', a: 'You can see right through them!' },
    { c: 'silly', q: 'What gets wetter the more it dries?', a: 'A towel!' },
    { c: 'silly', q: 'Why did the light bulb go to school?', a: 'It wanted to be a little brighter!' },
    { c: 'silly', kk: ['Boo', 'Don\'t cry, it is only a joke!'] },
    { c: 'silly', kk: ['Lights', 'Lights on, nobody home!'] },
    { c: 'silly', lines: [['A', 'Knock knock!'], ['B', 'Who\'s there?'], ['A', 'Interrupting cow.'], ['B', 'Interrupting c...'], ['A', 'MOOOO!']] },
];
// in Portuguese (family-friendly riddles and puns; kk: "Truz truz!")
const ALL_PT = [
    // ---- Natal
    { c: 'christmas', q: 'Qual é o prato preferido do Pai Natal?', a: 'Bacalhau com natas... de Natal!' },
    { c: 'christmas', q: 'Onde é que os bonecos de neve guardam o dinheiro?', a: 'No banco de neve!' },
    { c: 'christmas', q: 'Como se chama um boneco de neve no verão?', a: 'Uma poça!' },
    { c: 'christmas', q: 'Porque é que a árvore de Natal não sabe tricotar?', a: 'Porque deixa sempre cair as agulhas!' },
    { c: 'christmas', q: 'O que é que o Pai Natal faz no jardim?', a: 'Ho, ho, horta!' },
    { c: 'christmas', q: 'Porque é que o peru não quis sobremesa no Natal?', a: 'Porque já estava recheado!' },
    { c: 'christmas', q: 'O que é que uma árvore de Natal disse à outra?', a: 'Hoje estás mesmo iluminada!' },
    { c: 'christmas', q: 'Porque é que o Pai Natal anda sempre de trenó?', a: 'Porque as renas ainda não tiraram a carta!' },
    { c: 'christmas', q: 'O que é que o boneco de neve disse ao outro?', a: 'Cheira-me a cenoura!' },
    { c: 'christmas', q: 'Qual é o cúmulo do Pai Natal?', a: 'Ter medo de chaminés!' },
    { c: 'christmas', q: 'Porque é que o duende não foi à escola?', a: 'Porque estava a embrulhar a matéria!' },
    { c: 'christmas', q: 'O que é que as renas dizem antes de contar uma piada?', a: 'Esta vai ser de renas... de rir!' },
    // ---- animais
    { c: 'animals', q: 'Qual é o animal que anda com uma pata?', a: 'O pato!' },
    { c: 'animals', q: 'O que é que o pato disse à pata?', a: 'Vem quá!' },
    { c: 'animals', q: 'Qual é o peixe que caiu do décimo andar?', a: 'Aaaaatum!' },
    { c: 'animals', q: 'O que é um pontinho amarelo a voar?', a: 'Um amarelicóptero!' },
    { c: 'animals', q: 'Porque é que o elefante não usa computador?', a: 'Porque tem medo do rato!' },
    { c: 'animals', q: 'O que é que a vaca disse ao boi?', a: 'Muuuito prazer!' },
    { c: 'animals', q: 'Qual é o cão que sabe fazer magia?', a: 'O labracadabrador!' },
    { c: 'animals', q: 'Qual é o animal mais antigo?', a: 'A zebra, porque é a preto e branco!' },
    { c: 'animals', q: 'O que é que o caracol disse quando montou numa tartaruga?', a: 'Uau, que velocidade!' },
    { c: 'animals', q: 'Porque é que a galinha atravessou a estrada?', a: 'Para chegar ao outro lado!' },
    { c: 'animals', q: 'Como se chama um dinossauro a dormir?', a: 'Um dino-ronco!' },
    { c: 'animals', q: 'O que é que o gato disse quando viu o peixe no aquário?', a: 'Isto é que é televisão!' },
    // ---- comida
    { c: 'food', q: 'O que é que o tomate foi fazer ao banco?', a: 'Tirar extrato!' },
    { c: 'food', q: 'Porque é que a banana foi ao médico?', a: 'Porque não se sentia bem na pele!' },
    { c: 'food', q: 'O que é que o pão disse à manteiga?', a: 'Contigo, até derreto!' },
    { c: 'food', q: 'O que é que o leite disse ao café?', a: 'És mesmo forte!' },
    { c: 'food', q: 'O que é que a cenoura disse ao coelho?', a: 'Não me comas, que eu faço bem à vista!' },
    { c: 'food', q: 'Qual é o cúmulo da pipoca?', a: 'Estar sempre aos saltos!' },
    { c: 'food', q: 'Porque é que o ovo não conta piadas?', a: 'Porque tem medo de se partir a rir!' },
    { c: 'food', q: 'Qual é a fruta mais paciente?', a: 'A pera, porque espera!' },
    { c: 'food', q: 'O que é que a sopa disse à colher?', a: 'Ai, que me mexes com o coração!' },
    { c: 'food', q: 'Porque é que o bolo foi ao ginásio?', a: 'Para ficar com mais camadas de músculo!' },
    // ---- disparates
    { c: 'silly', q: 'Qual é o cúmulo da rapidez?', a: 'Fechar a gaveta e entalar o fumo!' },
    { c: 'silly', q: 'Qual é o cúmulo da paciência?', a: 'Dar corda a um relógio de sol!' },
    { c: 'silly', q: 'O que é que tem dentes mas não morde?', a: 'O pente!' },
    { c: 'silly', q: 'O que é que tem pescoço mas não tem cabeça?', a: 'A garrafa!' },
    { c: 'silly', q: 'O que é que quanto mais se tira, maior fica?', a: 'O buraco!' },
    { c: 'silly', q: 'Porque é que o livro de matemática estava triste?', a: 'Porque tinha muitos problemas!' },
    { c: 'silly', q: 'O que é que o zero disse ao oito?', a: 'Que cinto tão giro!' },
    { c: 'silly', q: 'O que é que o lápis disse à borracha?', a: 'Estás sempre a apagar o que eu digo!' },
    { c: 'silly', q: 'O que é que está sempre a subir e nunca desce?', a: 'A idade!' },
    { c: 'silly', q: 'Qual é o cúmulo do jardineiro?', a: 'Plantar uma bananeira... de pernas para o ar!' },
    { c: 'silly', kk: ['A Ana', 'Ananás, a fruta tropical!'] },
    { c: 'silly', kk: ['O Zé', 'Zé-bra às riscas, abre a porta!'] },
    { c: 'silly', kk: ['A Lua', 'Lua-luz, acende a árvore!'] },
];
// the Christmas app: all but the pack-only ones (pk); a pack: its own jokes and the general ones not about Christmas
const BUILT_IN = THEME.jokes ? [...THEME.jokes, ...ALL.filter((j) => j.c !== 'christmas' && !j.xm)] : ALL.filter((j) => !j.pk);
const BUILT_IN_PT = THEME.jokes ? ALL_PT.filter((j) => j.c !== 'christmas') : ALL_PT;
const XMAS_WORDS = /christmas|xmas|santa|reindeer|rudolph|sleigh|elves|elf|snowm[ae]n|mistletoe|north pole/i;

const GUESS = ['I don\'t know. What?', 'Hmm... I give up!', 'No idea! Tell me!', 'Ooh, what?', 'I don\'t know!'];
const GUESS_PT = ['Não sei. O quê?', 'Hmm... desisto!', 'Não faço ideia! Diz lá!', 'Ui, o quê?', 'Não sei!'];
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const tidy = (s) => plain(String(s ?? '')).replace(/\s+/g, ' ').trim().slice(0, MAX_LINE);

/** a joke -> its lines; swap = B tells it and A answers */
export function scene(j, swap = Math.random() < 0.5, lang = 'en') {
    const T = swap ? 'B' : 'A', L = swap ? 'A' : 'B';
    if (j.lines) return j.lines.map(([w, t]) => [w, t]);
    if (j.kk && lang === 'pt') return [[T, 'Truz truz!'], [L, 'Quem é?'], [T, j.kk[0] + '.'], [L, 'Qual ' + j.kk[0].replace(/^(A|O) /, '') + '?'], [T, j.kk[1]]];
    if (j.kk) return [[T, 'Knock knock!'], [L, 'Who\'s there?'], [T, j.kk[0] + '.'], [L, j.kk[0] + ' who?'], [T, j.kk[1]]];
    return [[T, j.q], [L, pickOne(lang === 'pt' ? GUESS_PT : GUESS)], [T, j.a]];
}

/**
 * the owner's jokes: one joke per block (blocks separated by an empty line); each line "A: ...", "B: ..." or "N: ..."
 * (a line with no letter: A and B take turns). Up to 200 jokes, 12 lines each.
 */
export function ownJokes(text) {
    const out = [];
    for (const block of String(text ?? '').replace(/\r/g, '').split(/\n\s*\n/)) {
        const lines = [];
        let turn = 'A';
        for (const raw of block.split('\n')) {
            const m = /^\s*([ABN])\s*[:.)-]\s*(.*)$/i.exec(raw);
            const who = m ? m[1].toUpperCase() : turn, t = tidy(m ? m[2] : raw);
            if (!t) continue;
            lines.push([who, t]);
            if (who !== 'N') turn = who === 'A' ? 'B' : 'A';
        }
        if (lines.length) out.push({ c: 'own', lines: lines.slice(0, 12) });
        if (out.length >= 200) break;
    }
    return out;
}

export const builtIn = (lang = 'en') => (lang === 'pt' ? BUILT_IN_PT : BUILT_IN);

/** a deck per category: every joke once, in a random order, before any comes back */
export class Decks {
    constructor() { this.decks = new Map(); }
    draw(key, list) {
        if (!list.length) return null;
        let d = this.decks.get(key);
        if (!d || !d.left.length || d.size !== list.length) {
            const left = list.map((_, i) => i);
            for (let i = left.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [left[i], left[k]] = [left[k], left[i]]; }
            if (d && d.last !== undefined && left.length > 1 && left[left.length - 1] === d.last) left.unshift(left.pop());   // not the same joke twice in a row
            d = { left, size: list.length };
            this.decks.set(key, d);
        }
        d.last = d.left.pop();
        return list[d.last];
    }
}

// ---- jokes from the internet: JokeAPI (https://v2.jokeapi.dev), safe mode, two-part jokes only
export const ONLINE_NAME = 'JokeAPI (v2.jokeapi.dev), safe mode';
const FLAGS = 'nsfw,religious,political,racist,sexist,explicit';
export const onlineUrl = (cat, lang = 'en') => `https://v2.jokeapi.dev/joke/${cat === 'christmas' ? 'Christmas' : 'Pun,Misc'}?safe-mode&type=twopart&lang=${lang === 'pt' ? 'pt' : 'en'}&amount=10&blacklistFlags=${FLAGS}`;

/** JokeAPI's answer -> jokes that pass the word filter, as { c, q, a } (none when anything looks wrong) */
export function fromOnline(body, cat) {
    const list = Array.isArray(body?.jokes) ? body.jokes : body && body.type ? [body] : [];
    const out = [];
    for (const j of list) {
        if (!j || j.type !== 'twopart' || j.safe === false || typeof j.setup !== 'string' || typeof j.delivery !== 'string') continue;
        if (j.flags && typeof j.flags === 'object' && Object.values(j.flags).some(Boolean)) continue;
        if (!['Christmas', 'Pun', 'Misc'].includes(j.category)) continue;
        const q = tidy(j.setup), a = tidy(j.delivery);
        if (q.length < 4 || a.length < 2 || j.setup.length > MAX_LINE || j.delivery.length > MAX_LINE) continue;   // too long for the lights
        if (isBad(q) || isBad(a)) continue;
        if (THEME.jokes && (XMAS_WORDS.test(q) || XMAS_WORDS.test(a))) continue;   // a theme pack: no Christmas jokes
        out.push({ c: cat, q, a, online: true });
    }
    return out;
}
