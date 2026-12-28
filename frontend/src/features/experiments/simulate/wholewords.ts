/**
 * The word that helps its letter, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/word_superiority.py` — McClelland and Rumelhart's model of letters and words that
 * excite and inhibit one another, and the order and length of the visitor's own flashes — held to it by `simulate.test.ts`.
 *
 * Why here: the model follows the sliders at once, and the visitor's answers never leave the page. The draws are
 * Mulberry32's, as the engine's. There is no route; a change to the model is made in Python first.
 */

import { draw } from "./stroop";

const FEATURE_LETTER = 0.005;
const FEATURE_LETTER_AGAINST = 0.15;
const LETTER_WORD = 0.07;
const LETTER_WORD_AGAINST = 0.04;
const WORD_WORD_AGAINST = 0.21;
export const FEEDBACK = 0.3;
const DECAY = 0.07;
const MOST = 1;
export const LEAST = -0.2;
const OUTPUT_RATE = 0.05;
const OUTPUT_SCALE = 10;
const WORD_REST = -0.025;

export const PLACES = 4;
export const STROKES = 14;
export const CYCLES = 40;
export const MASK_AT: readonly [number, number] = [1, 40];
export const SIGN = "#";
export const TOLD = 4;

/** The strokes of every letter, numbered as in the engine: top, foot, left two, right two, the middle's halves, the
 *  upright's, and the slants from the middle to the corners. */
export const LETTERS: Readonly<Record<string, readonly number[]>> = {
  A: [0, 2, 3, 4, 5, 6, 7],
  B: [0, 1, 4, 5, 7, 8, 9],
  C: [0, 1, 2, 3],
  D: [0, 1, 4, 5, 8, 9],
  E: [0, 1, 2, 3, 6, 7],
  F: [0, 2, 3, 6, 7],
  G: [0, 1, 2, 3, 5, 7],
  H: [2, 3, 4, 5, 6, 7],
  I: [0, 1, 8, 9],
  J: [1, 3, 4, 5],
  K: [2, 3, 6, 11, 13],
  L: [1, 2, 3],
  M: [2, 3, 4, 5, 10, 11],
  N: [2, 3, 4, 5, 10, 13],
  O: [0, 1, 2, 3, 4, 5],
  P: [0, 2, 3, 4, 6, 7],
  Q: [0, 1, 2, 3, 4, 5, 13],
  R: [0, 2, 3, 4, 6, 7, 13],
  S: [0, 1, 2, 5, 6, 7],
  T: [0, 8, 9],
  U: [1, 2, 3, 4, 5],
  V: [2, 3, 11, 12],
  W: [2, 3, 4, 5, 12, 13],
  X: [10, 11, 12, 13],
  Y: [9, 10, 11],
  Z: [0, 1, 11, 12],
};
const ALPHABET = Object.keys(LETTERS);

const VOCABULARY: readonly string[] = (
  "ABLE ACID ACRE AGED AIRY AJAR ALLY ALSO AMID ARCH AREA ARMY ATOM AUNT AUTO AWAY BABY BACK BAKE BALD BALL BAND " +
  "BANK BARE BARK BARN BASE BATH BEAD BEAM BEAN BEAR BEAT BEEF BEER BELL BELT BEND BENT BEST BIKE BILL BIND BIRD " +
  "BITE BLOW BLUE BOAT BODY BOIL BOLD BOLT BOMB BOND BONE BOOK BOOT BORE BORN BOSS BOTH BOWL BROW BUCK BULK BULL " +
  "BURN BURY BUSH BUSY BUZZ CAFE CAGE CAKE CALF CALL CALM CAME CAMP CANE CAPE CARD CARE CART CASE CASH CAST CAVE " +
  "CELL CHAT CHEF CHEW CHIN CHIP CITY CLAN CLAP CLAY CLIP CLUB CLUE COAL COAT CODE COIL COIN COLD COME COOK COOL " +
  "COPE COPY CORD CORE CORK CORN COST COSY CRAB CREW CROP CROW CUBE CURE CURL DAME DAMP DARE DARK DART DASH DATA " +
  "DATE DAWN DEAD DEAF DEAL DEAR DEBT DECK DEED DEEP DEER DENY DESK DIAL DICE DIET DIRT DISH DIVE DOCK DOSE DOWN " +
  "DRAG DRAW DRIP DROP DRUM DUAL DUCK DUKE DULL DUMB DUMP DUSK DUST DUTY EACH EARN EASE EAST EASY ECHO EDGE EDIT " +
  "ELSE ENVY EPIC EVEN EVER EVIL EXAM EXIT FACE FACT FADE FAIL FAIR FAKE FALL FAME FARE FARM FAST FATE FEAR FEED " +
  "FEEL FELL FELT FERN FILE FILL FILM FIND FINE FIRE FIRM FISH FIST FIVE FLAG FLAT FLAW FLEA FLEE FLEW FLIP FLOW " +
  "FOAM FOLD FOLK FOND FOOD FOOL FOOT FORD FORK FORM FORT FOUL FOUR FREE FROG FROM FUEL FULL FUND FUSE GAIN GAME " +
  "GANG GATE GAVE GAZE GEAR GIFT GILL GIRL GIVE GLAD GLOW GLUE GOAL GOAT GOES GOLD GOLF GONE GOOD GOWN GRAB GRAY " +
  "GREW GREY GRID GRIM GRIN GRIP GROW GULF HAIR HALF HALL HALT HAND HANG HARD HARE HARM HATE HAVE HAWK HAZE HEAD " +
  "HEAL HEAP HEAR HEAT HEEL HELD HELL HELM HELP HERB HERD HERE HERO HIDE HIGH HIKE HILL HINT HIRE HOLD HOLE HOLY " +
  "HOME HOOK HOPE HORN HOSE HOST HOUR HUGE HULL HUNG HUNT HURT IDEA IDLE INCH INTO IRON ISLE ITEM JAIL JAZZ JOIN " +
  "JOKE JUMP JURY JUST KEEN KEEP KEPT KICK KILL KIND KING KISS KITE KNEE KNEW KNIT KNOT KNOW LACE LACK LADY LAID " +
  "LAKE LAMB LAME LAMP LAND LANE LAST LATE LAWN LAZY LEAD LEAF LEAK LEAN LEAP LEFT LEND LENS LESS LIAR LIFT LIKE " +
  "LIMB LIME LIMP LINE LINK LION LIST LIVE LOAD LOAF LOAN LOCK LOFT LONE LONG LOOK LOOP LORD LOSE LOSS LOST LOUD " +
  "LOVE LUCK LUMP LUNG LURE MADE MAID MAIL MAIN MAKE MALE MALL MANE MANY MARK MASK MASS MAST MATE MAZE MEAL MEAN " +
  "MEAT MEET MELT MENU MERE MESS MILD MILE MILK MILL MIND MINE MINT MISS MIST MOOD MOON MORE MOST MOTH MOVE MUCH " +
  "MULE MUST MYTH NAIL NAME NAVY NEAR NEAT NECK NEED NERD NEST NEWS NEXT NICE NINE NONE NOON NORM NOSE NOTE NOUN " +
  "OATH OBEY ODDS OKAY ONCE ONLY ONTO OPEN ORAL OVEN OVER PACE PACK PAGE PAID PAIN PAIR PALE PALM PARK PART PASS " +
  "PAST PATH PAVE PEAK PEAR PEEL PEER PICK PILE PILL PINE PINK PINT PIPE PLAN PLAY PLEA PLOT PLUG PLUS POEM POET " +
  "POLE POLL POND PONY POOL POOR POPE PORK PORT POSE POST POUR PRAY PREY PULL PULP PUMP PURE PUSH QUIT QUIZ RACE " +
  "RACK RAGE RAID RAIL RAIN RANK RARE RATE READ REAL REAR RELY RENT REST RICE RICH RIDE RING RIOT RISE RISK ROAD " +
  "ROAR ROBE ROCK RODE ROLE ROLL ROOF ROOM ROOT ROPE ROSE RUIN RULE RUSH RUST SACK SAFE SAID SAIL SAKE SALE SALT " +
  "SAME SAND SAVE SCAN SCAR SEAL SEAM SEAT SEED SEEK SEEM SEEN SELF SELL SEND SENT SHED SHIP SHOE SHOP SHOT SHOW " +
  "SHUT SICK SIDE SIGH SIGN SILK SING SINK SITE SIZE SKIN SKIP SLAB SLAM SLIM SLIP SLOW SNAP SNOW SOAP SOAR SOCK " +
  "SOFT SOIL SOLD SOLE SOME SONG SOON SORE SORT SOUL SOUP SOUR SPIN SPIT SPOT STAR STAY STEM STEP STEW STIR STOP " +
  "SUCH SUIT SURE SWAN SWIM TAIL TAKE TALE TALK TALL TAME TANK TAPE TASK TAXI TEAM TEAR TELL TEND TENT TERM TEST " +
  "TEXT THAN THAT THEM THEN THEY THIN THIS THUS TIDE TIDY TILE TILL TIME TINY TIRE TOAD TOLL TOMB TONE TOOK TOOL " +
  "TORN TOSS TOUR TOWN TRAP TRAY TREE TRIM TRIP TRUE TUBE TUNE TURN TWIN TYPE UGLY UNIT UPON URGE USED USER VAST " +
  "VEIL VEIN VERB VERY VEST VIEW VINE VISA VOTE WAGE WAIT WAKE WALK WALL WAND WANT WARD WARM WARN WASH WAVE WEAK " +
  "WEAR WEED WEEK WELL WENT WERE WEST WHAT WHEN WHIP WHOM WIDE WIFE WILD WILL WIND WINE WING WIPE WIRE WISE WISH " +
  "WITH WOLF WOOD WOOL WORD WORE WORK WORM WORN WRAP YARD YARN YEAH YEAR YELL YOUR ZERO ZONE"
).split(" ");

export const SHOWN = { word: "READ", near: "YEAD", jumble: "AEDR", alone: "#E##" } as const;
export type Shown = keyof typeof SHOWN;
export const PLACE = 1;
export const RIGHT = "E";
export const WRONG = "O";

export const KINDS = ["word", "jumble", "alone"] as const;
export type Kind = (typeof KINDS)[number];
export const TRIALS = 24;
export const FIRST_SHOW_MS = 100;
const SHOW_MS: readonly [number, number] = [17, 300];
const STEP_MS: readonly [number, number] = [17, 51];

/** The engine's `Setup`: what is shown, after how many cycles the mask comes, and how strongly words excite their letters. */
export interface Setup {
  kind: Shown;
  mask_at: number;
  feedback: number;
}

/** After one cycle: the activation of the letter shown in every place (0 for a sign), the most active words with theirs,
 *  and how often the choice would be right if it were read out now. */
export interface Moment {
  letters: number[];
  words: [string, number][];
  right: number;
}

/** How often the model's choice is right at best, and the letter's activation as the mask comes. */
interface Flash {
  right: number;
  active: number;
}

/** One flash of the visitor's: the pair's number, how it comes, and whether its first word is the one shown. */
export interface Trial {
  pair: number;
  kind: Kind;
  first: boolean;
}

function checkSetup(s: Setup): void {
  if (!(s.kind in SHOWN)) throw new Error("a word, a near-word, a jumble or a letter alone");
  if (!(Number.isInteger(s.mask_at) && s.mask_at >= MASK_AT[0] && s.mask_at <= MASK_AT[1])) {
    throw new Error("the mask comes after 1 to 40 cycles");
  }
  if (!(s.feedback >= 0 && s.feedback <= FEEDBACK)) throw new Error("the feedback is 0 to 0.3");
}

/** An activation one cycle on: the less room it has left, the less it is moved, and it falls back towards rest. */
function moved(active: number, net: number, rest: number): number {
  const room = net > 0 ? MOST - active : active - LEAST;
  return Math.min(MOST, Math.max(LEAST, active + net * room - DECAY * (active - rest)));
}

/** What the strokes in one place push into every letter; a sign that is no letter has all of them, as the mask has. */
function fromStrokes(sign: string): number[] {
  const seen = LETTERS[sign] ?? Array.from({ length: STROKES }, (_, k) => k);
  return ALPHABET.map((letter) => {
    const own = LETTERS[letter];
    const shared = own.filter((stroke) => seen.includes(stroke)).length;
    const against = own.length + seen.length - 2 * shared;
    return (STROKES - against) * FEATURE_LETTER - against * FEATURE_LETTER_AGAINST;
  });
}

/** How often the right one of two letters is chosen: the letter read out decides, and where it is neither, a coin. */
function choice(averages: readonly number[], right: number, wrong: number): number {
  const strength = averages.map((a) => Math.exp(OUTPUT_SCALE * a));
  const whole = strength.reduce((sum, s) => sum + s, 0);
  const named = strength[right] / whole;
  return named + 0.5 * (1 - named - strength[wrong] / whole);
}

/** The vocabulary's letters by their number in the alphabet. */
const SPELT = VOCABULARY.map((word) => [...word].map((letter) => ALPHABET.indexOf(letter)));

/** Every word's activation a cycle on, from the active letters and the other active words. */
function wordsMoved(words: readonly number[], letters: readonly (readonly number[])[]): number[] {
  const active = letters.map((cells) => cells.map((a) => Math.max(a, 0)));
  const whole = active.reduce((sum, cells) => sum + cells.reduce((s, a) => s + a, 0), 0);
  const busy = words.reduce((sum, a) => sum + Math.max(a, 0), 0);
  return words.map((a, w) => {
    const fits = SPELT[w].reduce((sum, letter, place) => sum + active[place][letter], 0);
    const others = busy - Math.max(a, 0);
    const net = LETTER_WORD * fits - LETTER_WORD_AGAINST * (whole - fits) - WORD_WORD_AGAINST * others;
    return moved(a, net, WORD_REST);
  });
}

/** What the active words push back into their letters, by place. */
function pushedBack(words: readonly number[], feedback: number): number[][] {
  const back = Array.from({ length: PLACES }, () => ALPHABET.map(() => 0));
  words.forEach((a, w) => {
    if (a > 0) SPELT[w].forEach((letter, place) => (back[place][letter] += feedback * a));
  });
  return back;
}

/** The most active words, those equally so in the alphabet's order. */
function mostActive(words: readonly number[]): [string, number][] {
  return words
    .map((a, w): [string, number] => [VOCABULARY[w], a])
    .filter(([, a]) => a > 0)
    .sort((one, other) => other[1] - one[1])
    .slice(0, TOLD);
}

/** The 40 cycles after the page's flash, the mask where `s` has it; the choice is between `RIGHT` and `WRONG`. */
export function course(s: Setup): Moment[] {
  checkSetup(s);
  const shown: string = SHOWN[s.kind];
  const [right, wrong] = [ALPHABET.indexOf(RIGHT), ALPHABET.indexOf(WRONG)];
  const strokes = [...shown].map(fromStrokes);
  const mask = fromStrokes(SIGN);
  let letters = strokes.map(() => ALPHABET.map(() => 0));
  let averages = ALPHABET.map(() => 0);
  let words = VOCABULARY.map(() => WORD_REST);
  const moments: Moment[] = [{ letters: [0, 0, 0, 0], words: [], right: choice(averages, right, wrong) }];
  for (let cycle = 0; cycle < CYCLES; cycle++) {
    const back = pushedBack(words, s.feedback);
    if (!shown.includes(SIGN)) words = wordsMoved(words, letters);
    letters = letters.map((cells, place) => {
      const pushIn = cycle < s.mask_at ? strokes[place] : mask;
      return cells.map((a, k) => moved(a, pushIn[k] + back[place][k], 0));
    });
    averages = averages.map((a, k) => a + OUTPUT_RATE * (letters[PLACE][k] - a));
    moments.push({
      letters: letters.map((cells, place) => cells[ALPHABET.indexOf(shown[place])] ?? 0),
      words: mostActive(words),
      right: choice(averages, right, wrong),
    });
  }
  return moments;
}

/** The best readout of a flash whose cycles are `moments`, the mask after `mask_at` of them. */
export function best(moments: readonly Moment[], mask_at: number): Flash {
  return { right: Math.max(...moments.map((m) => m.right)), active: moments[mask_at].letters[PLACE] };
}

/** What fully active letters of `shown` push into `word` in a cycle. */
export function push(shown: string, word: string): number {
  const fits = [...word].filter((letter, place) => shown[place] === letter).length;
  return LETTER_WORD * fits - LETTER_WORD_AGAINST * (PLACES - fits);
}

/** The 24 flashes of the visitor's `run`-th run (from 0), shuffled: every pair once, eight of each kind. */
export function session(seed: number, run: number): Trial[] {
  if (!(run >= 0)) throw new Error("the runs are counted from 0");
  const trials = Array.from({ length: TRIALS }, (_, k) => ({
    pair: k,
    kind: KINDS[(k + run) % KINDS.length],
    first: draw(seed, k) < 0.5,
  }));
  for (let k = TRIALS - 1; k > 0; k--) {
    const j = Math.floor(draw(seed, TRIALS + k) * (k + 1));
    [trials[k], trials[j]] = [trials[j], trials[k]];
  }
  return trials;
}

/** How long the next flash stands: a step shorter after a right answer, three longer after a wrong one. */
export function nextShowMs(show_ms: number, right: boolean): number {
  const [shorter, longer] = STEP_MS;
  return Math.min(SHOW_MS[1], Math.max(SHOW_MS[0], right ? show_ms - shorter : show_ms + longer));
}
