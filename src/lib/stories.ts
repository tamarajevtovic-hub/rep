import type { Lang } from './i18n';
import type { AnimalId } from './types';

interface Story {
  story: string;
  likes: string;
}

/** Kratke, tople priče: odakle je životinja spašena i šta voli. */
export const STORIES: Record<Lang, Record<AnimalId, Story>> = {
  sr: {
    koka: { story: 'Spašena sa farme jaja, gde nikad nije videla sunce. Sad prvi put kopa po zemlji.', likes: 'sunce, crve i tvoje pertle' },
    svinja: { story: 'Iskočila iz prikolice na putu za klanicu. Ispostavilo se da je pametnija od svih nas.', likes: 'blato, češkanje iza ušiju i dremku na suncu' },
    pas: { story: 'Nađen kraj puta, mršav i uplašen. Sad je glavni čuvar svetilišta.', likes: 'štapove, tvoje patike i da laje na poštara' },
    lisica: { story: 'Spašena sa farme krzna. Prvi put je trčala po pravoj travi.', likes: 'da krade rukavice i da se skriva u žbunju' },
    sova: { story: 'Pala iz gnezda tokom oluje. Danju spava, noću pazi na sve.', likes: 'tišinu, mesečinu i tvoje beleške' },
    macka: { story: 'Živela je u podrumu sa još desetoro mačića. Sad ima svoje mesto na suncu.', likes: 'kutije, sunce i da te gleda kako vežbaš' },
    majmun: { story: 'Spašen iz cirkusa. Više ne igra za publiku, osim kad on to hoće.', likes: 'banane, penjanje i tvoj telefon' },
    krava: { story: 'Spašena sa mlečne farme zajedno sa svojim teletom. Sad su stalno zajedno.', likes: 'detelinu i češkanje po vratu' },
    koza: { story: 'Spašena sa stočne pijace. Penje se na sve, uključujući krov štale.', likes: 'kore od lubenice i visine' },
    ovca: { story: 'Godinama su je samo šišali. Sad nosi vunu kako ona hoće.', likes: 'da stoji uz kozu i meku travu' },
    zec: { story: 'Nekad zec iz laboratorije, sad zec sa svojom livadom.', likes: 'šargarepu i skakanje u krug' },
    patka: { story: 'Spašena sa farme gde su patke tovili. Prvi put je zaplivala u bari.', likes: 'kišu, baru i glasno kvakanje' },
    curka: { story: 'Spašena pred praznike. Sad je ona ta koja dočekuje goste.', likes: 'bundeve i pažnju' },
    jez: { story: 'Nađen u dvorištu, premalen da preživi zimu. Prezimio je kod nas.', likes: 'crve i šuškanje noću' },
    rakun: { story: 'Ušao u kontejner, izašao kao član ekipe.', likes: 'da pere sve što nađe, i tvoje ključeve' },
    konj: { story: 'Godinama je vukao kola po gradu. Sad trči samo kad sam to hoće.', likes: 'jabuke i dugačke trke po livadi' },
  },
  en: {
    koka: { story: 'Rescued from an egg farm where she never saw the sun. Now she digs in real dirt for the first time.', likes: 'sunshine, worms and your shoelaces' },
    svinja: { story: 'Jumped out of a trailer on the way to the slaughterhouse. Turns out she is smarter than all of us.', likes: 'mud, ear scratches and naps in the sun' },
    pas: { story: 'Found by the road, thin and scared. Now head of sanctuary security.', likes: 'sticks, your sneakers and barking at the mail carrier' },
    lisica: { story: 'Rescued from a fur farm. Ran on real grass for the first time.', likes: 'stealing gloves and hiding in bushes' },
    sova: { story: 'Fell out of the nest in a storm. Sleeps by day, watches over everyone at night.', likes: 'quiet, moonlight and your notes' },
    macka: { story: 'Lived in a basement with ten other kittens. Now has her own spot in the sun.', likes: 'boxes, sunshine and watching you work out' },
    majmun: { story: 'Rescued from a circus. No more performing, unless he feels like it.', likes: 'bananas, climbing and your phone' },
    krava: { story: 'Rescued from a dairy farm together with her calf. Now they are never apart.', likes: 'clover and neck scratches' },
    koza: { story: 'Rescued from a livestock market. Climbs everything, including the barn roof.', likes: 'watermelon rinds and high places' },
    ovca: { story: 'For years she was only ever sheared. Now she wears her wool however she likes.', likes: 'standing next to the goat and soft grass' },
    zec: { story: 'Once a lab rabbit, now a rabbit with a meadow of his own.', likes: 'carrots and hopping in circles' },
    patka: { story: 'Rescued from a duck fattening farm. Swam in a pond for the first time.', likes: 'rain, the pond and loud quacking' },
    curka: { story: 'Rescued right before the holidays. Now she is the one greeting the guests.', likes: 'pumpkins and attention' },
    jez: { story: 'Found in a backyard, too small to survive the winter. Spent it with us.', likes: 'worms and rustling around at night' },
    rakun: { story: 'Climbed into a dumpster, climbed out a crew member.', likes: 'washing everything he finds, including your keys' },
    konj: { story: 'Pulled carts around the city for years. Now he only runs when he wants to.', likes: 'apples and long runs across the meadow' },
  },
};

const SOUNDS: Record<Lang, Record<AnimalId, string>> = {
  sr: { macka: 'Mjau', pas: 'Av', koka: 'Ko-ko', majmun: 'Uu-aa', lisica: 'Jip', sova: 'Hu-hu', svinja: 'Grok', krava: 'Muuu', koza: 'Meee', ovca: 'Beee', zec: '*njuška*', patka: 'Kva', curka: 'Glu-glu', jez: '*šušur*', rakun: '*pere ruke*', konj: 'Iiiha' },
  en: { macka: 'Meow', pas: 'Woof', koka: 'Cluck', majmun: 'Ooh-aah', lisica: 'Yip', sova: 'Hoo-hoo', svinja: 'Oink', krava: 'Mooo', koza: 'Maaa', ovca: 'Baaa', zec: '*sniff*', patka: 'Quack', curka: 'Gobble', jez: '*rustle*', rakun: '*washes paws*', konj: 'Neigh' },
};

const TAP_LINES: Record<Lang, string[]> = {
  sr: [
    'To znači: treniraj.', 'Ne bockaj me, bockaj kauč.', 'Hvala za spas. Sad čučnjevi.',
    'Danas sam odradila tri kruga oko bare.', 'Gde su moje grickalice?', 'Volim te. Ajde sad na trening.',
    'Ovo je moj fan klub.', 'Pank nikad nije umro.',
  ],
  en: [
    'That means: go train.', "Don't poke me, poke the couch.", 'Thanks for saving me. Now squats.',
    'I did three laps around the pond today.', 'Where are my snacks?', 'Love you. Now go work out.',
    'This is my fan club.', 'Punk never died.',
  ],
};

export function storyFor(animal: AnimalId, lang: Lang): Story {
  return STORIES[lang][animal];
}

export function tapLine(animal: AnimalId, lang: Lang, seed: number): string {
  const lines = TAP_LINES[lang];
  return `${SOUNDS[lang][animal]}! ${lines[seed % lines.length]}`;
}
