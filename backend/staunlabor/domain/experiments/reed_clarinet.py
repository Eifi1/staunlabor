"""Why the clarinet sounds so low (the page ``clarinet``): three tubes of one length, and the reed that keeps one going.

**The tubes** (:func:`open_hz`, :func:`closed_hz`). A tube open at both ends, the flute, holds half a wave and its
multiples, ``n·c/(2L)``; a tube shut at one end, the clarinet at its reed, a quarter wave and its odd multiples,
``(2n − 1)·c/(4L)``; a cone shut at its tip, roughly an oboe or a saxophone, the same tones as the open tube (UNSW,
"Open vs closed pipes" and "Pipes and harmonics"; Wikipedia, "Acoustic resonance"). In laps of a pulse
(:func:`pulse`): an open end sends pressure back upside down, a shut end the right way up, so a pulse is itself again
after two laps in the flute and after four in the clarinet. In the cone the pressure times the distance from the tip
runs like the pressure in a cylinder and is naught at the tip, which turns it over as an open end does: two laps.

**The reed** (:func:`mouthpiece`) is the model of Bergeot and others, "Response of an artificially blown clarinet to
different blowing pressure profiles" (arXiv:1310.8045), and Taillard and Kergomard (arXiv:1307.6325). The reed is a
spring without mass that mouth pressure presses shut; ``γ`` is the mouth's pressure over the one that shuts it, ``p``
the mouthpiece's on the same scale. The flow through the slit follows Bernoulli, ``u = ζ·(1 − Δp)·√Δp`` with
``Δp = γ − p``, and is naught from ``Δp = 1`` on. The wave that left comes back ``2L/c`` later upside down and weaker by
``λ = exp(−2αL)``, ``α = 3·10⁻⁵·√f/R``. Out of it comes the least pressure that sounds (:func:`threshold`), a third of
the shutting pressure without losses. The time loop starts as the tongue lets go: the mouth's pressure is there at once.

**One thing is added here:** each way through the tube rounds the wave's corners, by the weights ¼, ½, ¼ over three
steps of a sixtieth of the way. The papers' loss is the same for every tone and leaves perfect squares; real tubes take
more from high tones. The weights are chosen, not measured.

**What it leaves out.** The ends' corrections, the bell, the holes and the mouthpiece's taper, which make a real B-flat
clarinet's lowest note D3 a tone less than an octave below the flute's C4; the reed's mass and its squeak; the
player's mouth; the weak even partials a real clarinet has in its low notes; a real cone's cut-off tip. The flute's jet
is the organ pipe's (``organ_pipes.py``), a reed on the cone is not computed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Sound in warm, moist air, m/s, as UNSW takes it inside an instrument.
SOUND_M_S = 350.0
#: The flute and the cone beside the clarinet: "A flute is about 0.6 m long" (UNSW).
COMPARED_M = 0.6
#: The clarinet's bore: 15 mm across.
BORE_RADIUS_M = 0.0075
#: The walls' loss: α = 3·10⁻⁵·√f/R per metre.
WALL_LOSS = 3e-5
#: The rounding of a wave's corners on each way there and back: the weight of the step before and after.
ROUNDING = 0.25
#: Steps of one way there and back, how many periods pass before the page looks, and the halvings that find the pressure.
STEPS = 60
PERIODS = 120
HALVINGS = 40
#: The partials shown.
PARTIALS = 9

#: The page's bounds: the clarinet's length, the mouth's pressure over the one that shuts the reed, and ζ.
SHORTEST_M, LONGEST_M = 0.2, 0.7
SOFTEST, HARDEST = 0.1, 1.2
NARROWEST, WIDEST = 0.1, 0.5
TUBES = ("flute", "clarinet", "cone")


@dataclass(frozen=True)
class Setup:
    #: The clarinet's sounding length, m; the flute's and the cone's stay 0.6 m.
    length_m: float = 0.6
    #: γ: the pressure in the mouth over the pressure that shuts the reed.
    blow: float = 0.6
    #: ζ: how wide the slit at the reed is, as the flow it lets through against what the tube takes.
    opening: float = 0.4

    def __post_init__(self) -> None:
        if not SHORTEST_M <= self.length_m <= LONGEST_M:
            raise ValueError(f"the clarinet is {SHORTEST_M:g} to {LONGEST_M:g} m long")
        if not SOFTEST <= self.blow <= HARDEST:
            raise ValueError(f"the mouth presses with {SOFTEST:g} to {HARDEST:g} times what shuts the reed")
        if not NARROWEST <= self.opening <= WIDEST:
            raise ValueError(f"the reed's opening lies between {NARROWEST:g} and {WIDEST:g}")


@dataclass(frozen=True)
class Pulse:
    #: Where the pulse is, from the mouth's end 0 to the far end 1.
    at: float
    #: 1 for pressed air, −1 for thinned.
    sign: int
    #: How many times it has come home as it left.
    cycles: int


@dataclass(frozen=True)
class ClarinetFigures:
    #: The lowest tones: the flute's (and the cone's) and the clarinet's; how far the clarinet's lies below, semitones.
    flute_hz: float
    tone_hz: float
    below_semitones: float
    #: The next tone the same tube can take: the flute's and the clarinet's.
    flute_next_hz: float
    next_hz: float
    #: The least pressure that sounds, on ``blow``'s scale; ``hiss`` below it, ``sounds``, or ``shut``.
    threshold: float
    state: str
    #: One period of the pressure in the mouthpiece, on the same scale, two ways there and back of STEPS each.
    wave: list[float]
    #: Its highest less its lowest, and the share of the time the reed lies shut.
    swing: float
    shut_share: float
    #: The partials' strengths against the first; empty where nothing sounds.
    partials: list[float]


def open_hz(length_m: float, n: int) -> float:
    """``n·c/(2L)``: a tube open at both ends, and a cone shut at its tip."""
    return n * SOUND_M_S / (2 * length_m)


def closed_hz(length_m: float, n: int) -> float:
    """``(2n − 1)·c/(4L)``: a tube shut at one end."""
    return (2 * n - 1) * SOUND_M_S / (4 * length_m)


def pulse(tube: str, laps: float) -> Pulse:
    """A pulse of pressed air that has run ``laps`` lengths of its tube."""
    if tube not in TUBES:
        raise ValueError("the pulse runs in the flute, the clarinet or the cone")
    if not (math.isfinite(laps) and laps >= 0):
        raise ValueError("a pulse has run no lap or more")
    lap = math.floor(laps)
    way = laps - lap
    at = way if lap % 2 == 0 else 1 - way
    if tube == "clarinet":
        # Turned over at the far end only.
        return Pulse(at=at, sign=1 if lap % 4 in (0, 3) else -1, cycles=lap // 4)
    return Pulse(at=at, sign=1 if lap % 2 == 0 else -1, cycles=lap // 2)


def wall_loss(length_m: float) -> float:
    """``αL`` at the tube's lowest tone: what the walls take on one length."""
    return WALL_LOSS * math.sqrt(closed_hz(length_m, 1)) / BORE_RADIUS_M * length_m


def threshold(setup: Setup) -> float:
    """``γ = (t + √(3 + t²))²/9``, ``t = tanh(αL)/ζ``: the least pressure from which a tone grows."""
    t = math.tanh(wall_loss(setup.length_m)) / setup.opening
    return (t + math.sqrt(3 + t * t)) ** 2 / 9


def flow(across: float, opening: float) -> float:
    """``ζ·(1 − Δp)·√Δp``, backwards where the tube presses harder than the mouth, naught where the reed is shut."""
    if across >= 1:
        return 0.0
    through = opening * (1 - across) * math.sqrt(abs(across))
    return through if across > 0 else -through


def pressure(blow: float, opening: float, back: float) -> float:
    """The mouthpiece's ``p`` with ``p − 2p⁻ = u(γ − p)``: it lies between twice the wave coming back and ``γ``."""
    low, high = min(back, blow), max(back, blow)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle - back > flow(blow - middle, opening):
            high = middle
        else:
            low = middle
    return (low + high) / 2


def mouthpiece(setup: Setup) -> list[float]:
    """One period of the pressure in the mouthpiece, PERIODS after the tongue let go."""
    kept = math.exp(-2 * wall_loss(setup.length_m))
    side, middle = kept * ROUNDING, kept * (1 - 2 * ROUNDING)
    # What left for the far end, two steps more than are still on their way.
    sent = [0.0] * (STEPS + 2)
    wave: list[float] = []
    for _ in range(2 * STEPS * PERIODS):
        coming = -side * sent[1] - middle * sent[2] - side * sent[3]
        p = pressure(setup.blow, setup.opening, 2 * coming)
        sent = [*sent[1:], p - coming]
        wave.append(p)
    return wave[-2 * STEPS :]


def partials(wave: list[float]) -> list[float]:
    """The first PARTIALS of a period, each against the first."""
    size = []
    for n in range(1, PARTIALS + 1):
        turn = 2 * math.pi * n / len(wave)
        across = sum(p * math.cos(turn * i) for i, p in enumerate(wave))
        up = sum(p * math.sin(turn * i) for i, p in enumerate(wave))
        size.append(math.hypot(across, up))
    return [s / size[0] for s in size]


def figures(setup: Setup) -> ClarinetFigures:
    """The page's numbers for one clarinet and one breath."""
    least = threshold(setup)
    state = "shut" if setup.blow >= 1 else "sounds" if setup.blow > least else "hiss"
    wave = mouthpiece(setup)
    tone, flute = closed_hz(setup.length_m, 1), open_hz(COMPARED_M, 1)
    return ClarinetFigures(
        flute_hz=flute,
        tone_hz=tone,
        below_semitones=12 * math.log2(flute / tone),
        flute_next_hz=open_hz(COMPARED_M, 2),
        next_hz=closed_hz(setup.length_m, 2),
        threshold=least,
        state=state,
        wave=wave,
        swing=max(wave) - min(wave),
        # A reed shut from the start stays so; exactly at the edge the halvings would leave it a hair open.
        shut_share=1.0 if state == "shut" else sum(setup.blow - p >= 1 for p in wave) / len(wave),
        partials=partials(wave) if state == "sounds" else [],
    )
