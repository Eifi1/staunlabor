"""How chance makes an eye (the page ``eyesteps``): a flat patch of light-sensitive cells changes blindly, by one
small step at a time, and only what sees more finely stays.

The idea is D.-E. Nilsson and S. Pelger's, "A pessimistic estimate of the time required for an eye to evolve" (Proc.
R. Soc. B 256, 1994, 53-58): steps of one per cent, each a little better, first a cup, then a narrow opening, then a
lens. Their paper is not open; it is known here by its abstract and by the passages others quote. **The eye reckoned
here is a smaller one of our own**, with two parts that can change, and its number of steps is not theirs.

**The eye** (:func:`look`). A strip of light-sensitive cells of length 1 bends into an arc, dark outside; its two ends
are the opening's edges. With ``φ`` half the arc's angle the opening is ``a = sin φ/φ`` and the depth
``d = (1 − cos φ)/(2φ)``. One step narrows or widens the opening by one per cent, or adds or takes a hundredth of a
fish's lens in it. A finished one brings light together 2.55 of its radii behind it (Matthiessen's ratio), so a lens of
strength ``s`` does at ``1.275·a/s``, and a distant point leaves a spot ``a·|1 − s·d/(1.275·a)|`` wide on the back.
Together with a cell's own width that is the angle ``Δ`` from which one cell gets light.

**What it can tell apart.** Stripes of period ``p`` keep the contrast ``exp(−(πΔ/p)²/(4 ln 2))`` in a field of view
``Δ`` wide at half its height (:func:`contrast`). Light comes in grains: of ``N`` photons a cell counts, ``√N`` is
chance. The finest stripes are those whose contrast is still ``1/√N``. ``N`` is the scene's light times the opening's
area times the solid angle of ``Δ`` (:func:`cone_sr`).

**Two eyes** (:func:`tried`, :func:`evolve`). Both meet the same blind draws, Mulberry32 from a seed. One keeps a
change only if it tells finer stripes apart, the other keeps every change.

**Generations** (:func:`generations`). The breeder's equation as the paper uses it: a trait changes by ``h²·i·V`` of
itself a generation, 0.005 % with its deliberately low values; a step of one per cent takes 199 of them.

What it leaves out: the genes, and where the changes come from; what an eye costs; the brain that has to use it; the
growth of the eye; diffraction; how light-sensitive cells and see-through tissue came about in the first place.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: One step: one per cent of the opening, or a hundredth of a finished lens.
STEP = 0.01
LENS_STEPS = 100
#: The furthest the opening is narrowed, in steps: to a quarter of a per cent.
NARROWEST = 600
#: A cell's width, the strip being 1 long: 5 micrometres in a millimetre.
CELL = 0.005
#: How far behind a fish's lens the light meets, in the lens's radii.
MATTHIESSEN = 2.55
#: The stripes the page holds up to the eyes: their periods, degrees.
PERIODS = (90.0, 30.0, 10.0, 3.0, 1.0)
#: Nilsson and Pelger's heritability and coefficient of variation, and their number of steps.
HERITABILITY = 0.5
VARIATION = 0.01
PAPER_STEPS = 1829
#: The bounds: the scene's light (powers of ten), the intensity of selection, the tries of one run.
LIGHT_LOG10 = (4.0, 8.0)
INTENSITY = (0.001, 0.1)
MOST_TRIES = 4000
#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_ADDED = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    #: The scene's light: photons while one cell looks, for a strip's square and a steradian, as a power of ten.
    light_log10: float = 6.0
    #: Whether a lens can come about, or the opening alone changes.
    lens: bool = True
    #: Nilsson and Pelger's intensity of selection: how far the parents lie above the average, in spreads.
    intensity: float = 0.01

    def __post_init__(self) -> None:
        if not LIGHT_LOG10[0] <= self.light_log10 <= LIGHT_LOG10[1]:
            raise ValueError(f"the light is 10^{LIGHT_LOG10[0]:g} to 10^{LIGHT_LOG10[1]:g} photons")
        if not INTENSITY[0] <= self.intensity <= INTENSITY[1]:
            raise ValueError(f"the intensity of selection is {INTENSITY[0]:g} to {INTENSITY[1]:g}")


@dataclass(frozen=True)
class Eye:
    #: By how many steps the opening is narrower than the flat strip, and how many hundredths of a lens there are.
    narrowed: int = 0
    lens: int = 0

    def __post_init__(self) -> None:
        if not (0 <= self.narrowed <= NARROWEST and 0 <= self.lens <= LENS_STEPS):
            raise ValueError(f"an eye has 0 to {NARROWEST} steps of narrowing and 0 to {LENS_STEPS} of lens")


@dataclass(frozen=True)
class EyeFigures:
    #: Half the arc's angle, 0 flat, 90 half a ball.
    bend_deg: float
    #: The opening, the depth and a distant point's spot on the back, the strip being 1 long.
    opening: float
    depth: float
    spot: float
    #: The angle from which one cell gets light.
    angle_deg: float
    #: Photons one cell counts at a look.
    photons: float
    #: The period of the finest stripes it tells apart; none if it counts no photon.
    finest_deg: float | None
    #: What is left of the contrast of the stripes of :data:`PERIODS`, 0 to 1.
    stripes: tuple[float, ...]


@dataclass(frozen=True)
class Pair:
    """The two eyes after so many tries: the one that keeps the better, the one that keeps everything."""

    better: Eye = Eye()
    any: Eye = Eye()
    tries: int = 0
    #: How many changes the first one has kept.
    kept: int = 0


def cone_sr(angle_deg: float) -> float:
    """The solid angle of a cone ``angle_deg`` across."""
    return 2 * math.pi * (1 - math.cos(math.radians(angle_deg) / 2))


def contrast(angle_deg: float, period_deg: float) -> float:
    """What is left of the contrast of stripes ``period_deg`` apart if a cell sees ``angle_deg`` at once."""
    return math.exp(-((math.pi * angle_deg / period_deg) ** 2) / (4 * math.log(2)))


def _bend(opening: float) -> float:
    """``φ`` with ``sin φ/φ = opening``: the opening only narrows as the strip bends, so halving finds it."""
    low, high = 0.0, math.pi
    for _ in range(60):
        middle = (low + high) / 2
        if math.sin(middle) > opening * middle:
            low = middle
        else:
            high = middle
    return low


def look(s: Setup, eye: Eye) -> EyeFigures:
    """What this eye makes of the scene."""
    opening = (1 + STEP) ** -eye.narrowed
    bend = _bend(opening) if eye.narrowed else 0.0
    depth = (1 - math.cos(bend)) / (2 * bend) if eye.narrowed else 0.0
    focused = eye.lens / LENS_STEPS * depth / (MATTHIESSEN / 2 * opening)
    spot = opening * abs(1 - focused)
    angle = math.degrees(2 * math.atan2(math.hypot(spot, CELL), 2 * depth))
    photons = 10**s.light_log10 * math.pi / 4 * opening**2 * cone_sr(angle)
    finest = None
    if photons > 1:
        finest = angle * math.pi / (2 * math.sqrt(math.log(2) * math.log(photons) / 2))
    return EyeFigures(
        bend_deg=math.degrees(bend),
        opening=opening,
        depth=depth,
        spot=spot,
        angle_deg=angle,
        photons=photons,
        finest_deg=finest,
        stripes=tuple(contrast(angle, period) for period in PERIODS),
    )


def _finer(s: Setup, new: Eye, old: Eye) -> bool:
    told, before = look(s, new).finest_deg, look(s, old).finest_deg
    return told is not None and (before is None or told < before)


def _changed(eye: Eye, choice: int) -> Eye:
    """The eye with one part changed: opening narrower or wider, lens stronger or weaker; at an end it stays."""
    narrowed = eye.narrowed + (1, -1, 0, 0)[choice]
    lens = eye.lens + (0, 0, 1, -1)[choice]
    return Eye(min(max(narrowed, 0), NARROWEST), min(max(lens, 0), LENS_STEPS))


def choices(s: Setup) -> int:
    """How many different changes a draw can bring."""
    return 4 if s.lens else 2


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _ADDED) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def tried(s: Setup, pair: Pair, seed: int) -> Pair:
    """One more blind change, the same for both eyes."""
    if pair.tries >= MOST_TRIES:
        raise ValueError(f"a run has at most {MOST_TRIES} tries")
    choice = math.floor(_draw(seed, pair.tries) * choices(s))
    new = _changed(pair.better, choice)
    keeps = _finer(s, new, pair.better)
    return Pair(
        better=new if keeps else pair.better,
        any=_changed(pair.any, choice),
        tries=pair.tries + 1,
        kept=pair.kept + keeps,
    )


def evolve(s: Setup, seed: int, tries: int) -> Pair:
    """Both eyes after ``tries`` changes, from the flat strip."""
    pair = Pair()
    for _ in range(tries):
        pair = tried(s, pair, seed)
    return pair


def settled(s: Setup, eye: Eye) -> bool:
    """Whether no single step makes this eye any better."""
    return not any(_finer(s, _changed(eye, choice), eye) for choice in range(choices(s)))


def route(s: Setup) -> tuple[Eye, ...]:
    """The shortest way up: at every step the best of the possible changes, until none is better."""
    way = [Eye()]
    while not settled(s, way[-1]):
        options = [_changed(way[-1], choice) for choice in range(choices(s))]
        way.append(min(options, key=lambda eye: look(s, eye).finest_deg or math.inf))
    return tuple(way)


def odds_log10(s: Setup, steps: int) -> float:
    """One chance in ten to this power: so many draws in a row that all bring the one change wanted."""
    return steps * math.log10(choices(s))


def response(intensity: float) -> float:
    """``h²·i·V``: by what share of itself a trait changes in one generation."""
    return HERITABILITY * intensity * VARIATION


def generations(steps: int, intensity: float) -> float:
    """How many generations so many steps of one per cent take, one after the other."""
    return steps * math.log1p(STEP) / math.log1p(response(intensity))
