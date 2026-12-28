"""The word that helps its letter: four letters flash up and are wiped out by a mask; which letter stood in one place?
In a word it is named right more often than alone, although both letters offered would make a word.

**The model** is McClelland and Rumelhart's interactive activation model (*Psychological Review* 88, 375, 1981), its
equations 1 to 7 and the parameters of its Table 1. A detector for every letter in every place and one for every known
word; each holds an activation between ``MOST`` and ``LEAST`` that falls back by ``DECAY`` of its distance from rest in
every cycle. Strokes excite the letters that have them and inhibit the others; an active letter excites the words that
have it in that place and inhibits the rest; active words inhibit one another and excite their own letters: that way
back is ``feedback``, and it is the whole of the advantage (:func:`course`). What is reported follows a running average of the letters' activations,
and the choice between two letters is right if the letter read out is the right one, and in half the cases in which it
is neither (:func:`_choice`).

**Ours, not the paper's:** the vocabulary. The paper's 1,179 words from a count of 1967 are not reprinted there; here stand 766
common English words of four letters, chosen by hand, all at one resting level in the middle of the paper's range (it
lets common words rest higher). The letters' strokes follow the paper's Figure 4. The mask has all fourteen strokes
in every place, so it contradicts every letter and wipes them in one cycle, faster than in the paper's Figure 8. An
activation that would overshoot its limits stops there. Letters among signs do not reach the words, as in the paper.

**Left out:** strokes seen in part or not at all (the paper has them), words of other lengths, how common a word is,
where the eye looks, sound and sense, and anything that knows of a letter outside its place: to this model a word
with two letters swapped is as strange as one with two letters replaced (:func:`push`).

**The visitor's own test**: which of the 24 pairs comes as a word, shuffled or among signs (:func:`session`), and
how long the next one stands (:func:`next_show_ms`), by Kaernbach's weighted steps, which settle where three answers in four are right.

Pure functions over floats and strings, the standard library only; no route, the page asks the port
(``simulate/wholewords.ts``).
"""

from __future__ import annotations

import math
from collections import defaultdict
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: The paper's Table 1, and its text on the decay, the limits, the output's rate and its scale.
FEATURE_LETTER = 0.005
FEATURE_LETTER_AGAINST = 0.15
LETTER_WORD = 0.07
LETTER_WORD_AGAINST = 0.04
WORD_WORD_AGAINST = 0.21
FEEDBACK = 0.30
DECAY = 0.07
MOST = 1.0
LEAST = -0.20
OUTPUT_RATE = 0.05
OUTPUT_SCALE = 10.0
#: The middle of the paper's −0.05 to 0; it goes by how common a word is, here all are alike.
WORD_REST = -0.025

PLACES = 4
STROKES = 14
#: How many cycles are reckoned, and how early and how late the mask may come.
CYCLES = 40
MASK_AT = (1, 40)
#: A place that holds a sign instead of a letter.
SIGN = "#"
#: How many of the most active words are told.
TOLD = 4

#: The strokes of every letter: 0 top, 1 foot, 2 and 3 left, 4 and 5 right, 6 and 7 the middle's halves, 8 and 9 the
#: upright's, 10 to 13 the slants from the middle to the corners (up left, up right, down left, down right).
LETTERS: dict[str, tuple[int, ...]] = {
    "A": (0, 2, 3, 4, 5, 6, 7),
    "B": (0, 1, 4, 5, 7, 8, 9),
    "C": (0, 1, 2, 3),
    "D": (0, 1, 4, 5, 8, 9),
    "E": (0, 1, 2, 3, 6, 7),
    "F": (0, 2, 3, 6, 7),
    "G": (0, 1, 2, 3, 5, 7),
    "H": (2, 3, 4, 5, 6, 7),
    "I": (0, 1, 8, 9),
    "J": (1, 3, 4, 5),
    "K": (2, 3, 6, 11, 13),
    "L": (1, 2, 3),
    "M": (2, 3, 4, 5, 10, 11),
    "N": (2, 3, 4, 5, 10, 13),
    "O": (0, 1, 2, 3, 4, 5),
    "P": (0, 2, 3, 4, 6, 7),
    "Q": (0, 1, 2, 3, 4, 5, 13),
    "R": (0, 2, 3, 4, 6, 7, 13),
    "S": (0, 1, 2, 5, 6, 7),
    "T": (0, 8, 9),
    "U": (1, 2, 3, 4, 5),
    "V": (2, 3, 11, 12),
    "W": (2, 3, 4, 5, 12, 13),
    "X": (10, 11, 12, 13),
    "Y": (9, 10, 11),
    "Z": (0, 1, 11, 12),
}

#: The words the model knows.
KNOWN = (
    "ABLE ACID ACRE AGED AIRY AJAR ALLY ALSO AMID ARCH AREA ARMY ATOM AUNT AUTO AWAY BABY BACK BAKE BALD BALL BAND BANK "
    "BARE BARK BARN BASE BATH BEAD BEAM BEAN BEAR BEAT BEEF BEER BELL BELT BEND BENT BEST BIKE BILL BIND BIRD BITE BLOW "
    "BLUE BOAT BODY BOIL BOLD BOLT BOMB BOND BONE BOOK BOOT BORE BORN BOSS BOTH BOWL BROW BUCK BULK BULL BURN BURY BUSH "
    "BUSY BUZZ CAFE CAGE CAKE CALF CALL CALM CAME CAMP CANE CAPE CARD CARE CART CASE CASH CAST CAVE CELL CHAT CHEF CHEW "
    "CHIN CHIP CITY CLAN CLAP CLAY CLIP CLUB CLUE COAL COAT CODE COIL COIN COLD COME COOK COOL COPE COPY CORD CORE CORK "
    "CORN COST COSY CRAB CREW CROP CROW CUBE CURE CURL DAME DAMP DARE DARK DART DASH DATA DATE DAWN DEAD DEAF DEAL DEAR "
    "DEBT DECK DEED DEEP DEER DENY DESK DIAL DICE DIET DIRT DISH DIVE DOCK DOSE DOWN DRAG DRAW DRIP DROP DRUM DUAL DUCK "
    "DUKE DULL DUMB DUMP DUSK DUST DUTY EACH EARN EASE EAST EASY ECHO EDGE EDIT ELSE ENVY EPIC EVEN EVER EVIL EXAM EXIT "
    "FACE FACT FADE FAIL FAIR FAKE FALL FAME FARE FARM FAST FATE FEAR FEED FEEL FELL FELT FERN FILE FILL FILM FIND FINE "
    "FIRE FIRM FISH FIST FIVE FLAG FLAT FLAW FLEA FLEE FLEW FLIP FLOW FOAM FOLD FOLK FOND FOOD FOOL FOOT FORD FORK FORM "
    "FORT FOUL FOUR FREE FROG FROM FUEL FULL FUND FUSE GAIN GAME GANG GATE GAVE GAZE GEAR GIFT GILL GIRL GIVE GLAD GLOW "
    "GLUE GOAL GOAT GOES GOLD GOLF GONE GOOD GOWN GRAB GRAY GREW GREY GRID GRIM GRIN GRIP GROW GULF HAIR HALF HALL HALT "
    "HAND HANG HARD HARE HARM HATE HAVE HAWK HAZE HEAD HEAL HEAP HEAR HEAT HEEL HELD HELL HELM HELP HERB HERD HERE HERO "
    "HIDE HIGH HIKE HILL HINT HIRE HOLD HOLE HOLY HOME HOOK HOPE HORN HOSE HOST HOUR HUGE HULL HUNG HUNT HURT IDEA IDLE "
    "INCH INTO IRON ISLE ITEM JAIL JAZZ JOIN JOKE JUMP JURY JUST KEEN KEEP KEPT KICK KILL KIND KING KISS KITE KNEE KNEW "
    "KNIT KNOT KNOW LACE LACK LADY LAID LAKE LAMB LAME LAMP LAND LANE LAST LATE LAWN LAZY LEAD LEAF LEAK LEAN LEAP LEFT "
    "LEND LENS LESS LIAR LIFT LIKE LIMB LIME LIMP LINE LINK LION LIST LIVE LOAD LOAF LOAN LOCK LOFT LONE LONG LOOK LOOP "
    "LORD LOSE LOSS LOST LOUD LOVE LUCK LUMP LUNG LURE MADE MAID MAIL MAIN MAKE MALE MALL MANE MANY MARK MASK MASS MAST "
    "MATE MAZE MEAL MEAN MEAT MEET MELT MENU MERE MESS MILD MILE MILK MILL MIND MINE MINT MISS MIST MOOD MOON MORE MOST "
    "MOTH MOVE MUCH MULE MUST MYTH NAIL NAME NAVY NEAR NEAT NECK NEED NERD NEST NEWS NEXT NICE NINE NONE NOON NORM NOSE "
    "NOTE NOUN OATH OBEY ODDS OKAY ONCE ONLY ONTO OPEN ORAL OVEN OVER PACE PACK PAGE PAID PAIN PAIR PALE PALM PARK PART "
    "PASS PAST PATH PAVE PEAK PEAR PEEL PEER PICK PILE PILL PINE PINK PINT PIPE PLAN PLAY PLEA PLOT PLUG PLUS POEM POET "
    "POLE POLL POND PONY POOL POOR POPE PORK PORT POSE POST POUR PRAY PREY PULL PULP PUMP PURE PUSH QUIT QUIZ RACE RACK "
    "RAGE RAID RAIL RAIN RANK RARE RATE READ REAL REAR RELY RENT REST RICE RICH RIDE RING RIOT RISE RISK ROAD ROAR ROBE "
    "ROCK RODE ROLE ROLL ROOF ROOM ROOT ROPE ROSE RUIN RULE RUSH RUST SACK SAFE SAID SAIL SAKE SALE SALT SAME SAND SAVE "
    "SCAN SCAR SEAL SEAM SEAT SEED SEEK SEEM SEEN SELF SELL SEND SENT SHED SHIP SHOE SHOP SHOT SHOW SHUT SICK SIDE SIGH "
    "SIGN SILK SING SINK SITE SIZE SKIN SKIP SLAB SLAM SLIM SLIP SLOW SNAP SNOW SOAP SOAR SOCK SOFT SOIL SOLD SOLE SOME "
    "SONG SOON SORE SORT SOUL SOUP SOUR SPIN SPIT SPOT STAR STAY STEM STEP STEW STIR STOP SUCH SUIT SURE SWAN SWIM TAIL "
    "TAKE TALE TALK TALL TAME TANK TAPE TASK TAXI TEAM TEAR TELL TEND TENT TERM TEST TEXT THAN THAT THEM THEN THEY THIN "
    "THIS THUS TIDE TIDY TILE TILL TIME TINY TIRE TOAD TOLL TOMB TONE TOOK TOOL TORN TOSS TOUR TOWN TRAP TRAY TREE TRIM "
    "TRIP TRUE TUBE TUNE TURN TWIN TYPE UGLY UNIT UPON URGE USED USER VAST VEIL VEIN VERB VERY VEST VIEW VINE VISA VOTE "
    "WAGE WAIT WAKE WALK WALL WAND WANT WARD WARM WARN WASH WAVE WEAK WEAR WEED WEEK WELL WENT WERE WEST WHAT WHEN WHIP "
    "WHOM WIDE WIFE WILD WILL WIND WINE WING WIPE WIRE WISE WISH WITH WOLF WOOD WOOL WORD WORE WORK WORM WORN WRAP YARD "
    "YARN YEAH YEAR YELL YOUR ZERO ZONE"
)
VOCABULARY = tuple(KNOWN.split())

#: What the page shows the model: the same E at the second place in a word, in a near-word, in the word's letters
#: shuffled, and among signs. The other letter offered is the O of ROAD.
SHOWN = {"word": "READ", "near": "YEAD", "jumble": "AEDR", "alone": "#E##"}
PLACE = 1
RIGHT = "E"
WRONG = "O"

#: 24 pairs of English words apart in one letter, six for each place: the visitor's test in English, and the list the
#: model is asked for its average.
PAIR_WORDS = (
    "HAND SAND COLD GOLD BOOK COOK NAIL TAIL MOON SOON COAT GOAT READ ROAD BALL BELL LAND LEND BOAT BEAT FARM FIRM LAST LOST "
    "WINE WIRE TAKE TALE SHIP SHOP ROPE ROSE POST PORT LAKE LATE WORK WORD FOOT FOOD RICE RICH PARK PART FISH FIST HEAR HEAT"
)
PAIRS = tuple(PAIR_WORDS.split())

#: The visitor's test: how a pair may come, how long the first flash stands, its limits, and the steps after a right
#: and a wrong answer, ms: one to three, so that right and wrong balance at 75 % (Kaernbach 1991).
KINDS = ("word", "jumble", "alone")
TRIALS = 24
FIRST_SHOW_MS = 100.0
SHOW_MS = (17.0, 300.0)
STEP_MS = (17.0, 51.0)


@dataclass(frozen=True)
class Setup:
    """What is shown (a key of ``SHOWN``), after how many cycles the mask comes, and how strongly words excite their letters."""

    kind: str = "word"
    mask_at: int = 15
    feedback: float = FEEDBACK

    def __post_init__(self) -> None:
        if self.kind not in SHOWN:
            raise ValueError("a word, a near-word, a jumble or a letter alone")
        if not (isinstance(self.mask_at, int) and MASK_AT[0] <= self.mask_at <= MASK_AT[1]):
            raise ValueError("the mask comes after 1 to 40 cycles")
        if not 0 <= self.feedback <= FEEDBACK:
            raise ValueError("the feedback is 0 to 0.3")


@dataclass(frozen=True)
class Moment:
    """After one cycle: the activation of the letter shown in every place (0 for a sign), the most active words with
    theirs, and how often the choice would be right if it were read out now."""

    letters: tuple[float, ...]
    words: tuple[tuple[str, float], ...]
    right: float


@dataclass(frozen=True)
class Flash:
    """The best the model does with a flash: how often its choice is right, and the letter's activation as the mask comes."""

    right: float
    active: float


@dataclass(frozen=True)
class Trial:
    """One flash of the visitor's: the pair's number, how it comes, and whether its first word is the one shown."""

    pair: int
    kind: str
    first: bool


def _moved(active: float, net: float, rest: float) -> float:
    """An activation one cycle on: the less room it has left, the less it is moved, and it falls back towards rest."""
    room = MOST - active if net > 0 else active - LEAST
    return min(MOST, max(LEAST, active + net * room - DECAY * (active - rest)))


def _from_strokes(sign: str) -> dict[str, float]:
    """What the strokes in one place push into every letter; a sign that is no letter has all of them, as the mask has."""
    seen = set(LETTERS.get(sign, range(STROKES)))
    against = {letter: len(seen ^ set(strokes)) for letter, strokes in LETTERS.items()}
    return {k: (STROKES - n) * FEATURE_LETTER - n * FEATURE_LETTER_AGAINST for k, n in against.items()}


def _choice(averages: dict[str, float], right: str, wrong: str) -> float:
    """How often the right one of two letters is chosen: the letter read out decides, and where it is neither, a coin."""
    strength = {letter: math.exp(OUTPUT_SCALE * a) for letter, a in averages.items()}
    whole = sum(strength.values())
    named = strength[right] / whole
    return named + 0.5 * (1 - named - strength[wrong] / whole)


def _words_moved(words: list[float], letters: list[dict[str, float]]) -> list[float]:
    """Every word's activation a cycle on, from the active letters and the other active words."""
    active = [{k: a for k, a in place.items() if a > 0} for place in letters]
    whole = sum(sum(place.values()) for place in active)
    busy = sum(a for a in words if a > 0)
    moved = []
    for word, a in zip(VOCABULARY, words, strict=True):
        fits = sum(place.get(letter, 0.0) for place, letter in zip(active, word, strict=True))
        others = busy - max(a, 0.0)
        net = LETTER_WORD * fits - LETTER_WORD_AGAINST * (whole - fits) - WORD_WORD_AGAINST * others
        moved.append(_moved(a, net, WORD_REST))
    return moved


def course(shown: str, place: int, wrong: str, mask_at: int, feedback: float, cycles: int = CYCLES) -> list[Moment]:
    """The ``cycles`` after ``shown`` flashes up, the mask ``mask_at`` cycles later; the choice is between the letter
    shown at ``place`` and ``wrong``. All cells move at once, each from the last cycle's activations."""
    letters = [dict.fromkeys(LETTERS, 0.0) for _ in range(PLACES)]
    averages = dict.fromkeys(LETTERS, 0.0)
    words = [WORD_REST] * len(VOCABULARY)
    strokes, mask = [_from_strokes(sign) for sign in shown], _from_strokes(SIGN)
    moments = [Moment(letters=(0.0,) * PLACES, words=(), right=_choice(averages, shown[place], wrong))]
    for cycle in range(cycles):
        back: list[defaultdict[str, float]] = [defaultdict(float) for _ in range(PLACES)]
        for word, a in zip(VOCABULARY, words, strict=True):
            if a > 0:
                for held, letter in zip(back, word, strict=True):
                    held[letter] += feedback * a
        if SIGN not in shown:
            words = _words_moved(words, letters)
        pushes = strokes if cycle < mask_at else [mask] * PLACES
        letters = [
            {k: _moved(a, push_in[k] + held[k], 0.0) for k, a in cells.items()}
            for cells, push_in, held in zip(letters, pushes, back, strict=True)
        ]
        averages = {k: a + OUTPUT_RATE * (letters[place][k] - a) for k, a in averages.items()}
        told = sorted(((w, a) for w, a in zip(VOCABULARY, words, strict=True) if a > 0), key=lambda one: -one[1])
        moments.append(
            Moment(
                letters=tuple(cells.get(sign, 0.0) for cells, sign in zip(letters, shown, strict=True)),
                words=tuple(told[:TOLD]),
                right=_choice(averages, shown[place], wrong),
            )
        )
    return moments


def flash(s: Setup) -> Flash:
    """The best readout of the page's flash. The model may choose its moment, as the paper's does."""
    moments = course(SHOWN[s.kind], PLACE, WRONG, s.mask_at, s.feedback)
    return Flash(right=max(m.right for m in moments), active=moments[s.mask_at].letters[PLACE])


def push(shown: str, word: str) -> float:
    """What fully active letters of ``shown`` push into ``word`` in a cycle: for each in its place, against each that is not."""
    fits = sum(a == b for a, b in zip(shown, word, strict=True))
    return LETTER_WORD * fits - LETTER_WORD_AGAINST * (PLACES - fits)


def over_pairs(mask_at: int = 15) -> tuple[float, float]:
    """How often the choice is right on average over the 48 words of ``PAIRS``: in the word, and the same letters alone."""
    in_words = alone = 0.0
    for k, shown in enumerate(PAIRS):
        other = PAIRS[k ^ 1]
        place = next(i for i in range(PLACES) if shown[i] != other[i])
        lone = "".join(letter if i == place else SIGN for i, letter in enumerate(shown))
        for text in (shown, lone):
            best = max(m.right for m in course(text, place, other[place], mask_at, FEEDBACK, mask_at + 2))
            if text is shown:
                in_words += best
            else:
                alone += best
    return in_words / len(PAIRS), alone / len(PAIRS)


def session(seed: int, run: int) -> list[Trial]:
    """The 24 flashes of the visitor's ``run``-th run (from 0): every pair once, eight of each kind and two of each kind
    for every place, shuffled. After three runs every pair has come in every kind."""
    if not run >= 0:
        raise ValueError("the runs are counted from 0")
    trials = [Trial(k, KINDS[(k + run) % len(KINDS)], draw(seed, k) < 0.5) for k in range(TRIALS)]
    for k in range(TRIALS - 1, 0, -1):
        j = int(draw(seed, TRIALS + k) * (k + 1))
        trials[k], trials[j] = trials[j], trials[k]
    return trials


def next_show_ms(show_ms: float, right: bool) -> float:
    """How long the next flash stands: a step shorter after a right answer, three longer after a wrong one."""
    shorter, longer = STEP_MS
    return min(SHOW_MS[1], max(SHOW_MS[0], show_ms - shorter if right else show_ms + longer))
