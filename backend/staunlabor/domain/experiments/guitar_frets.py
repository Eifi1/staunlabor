"""The frets that move closer (the page ``frets``): where a guitar's frets stand, and how far each note misses.

**The places** (:func:`places_mm`). A string sounds the higher the shorter it is, ``f ∝ 1/L`` (Mersenne), and equal
temperament multiplies the frequency by the twelfth root of two at every fret. So every fret leaves the same share of what
was left, ``x_n = X·q^n`` with ``q = 2^(−1/12)``, and takes one part in 17.817 of it. The luthiers' old "rule of 18" takes
one part in 18 (Varieschi and Gower, arXiv:0906.0127, eq. 4; R. M. Mottola, "Calculating Fret Positions"). The third rule is
the wrong guess the page starts from: equal steps, twelve of them to the middle.

**The miss** (:func:`figures`). Pressing a string to a fret stretches it, and a stiff string sounds higher than an ideal one.

* The stretch. The string runs level with the frets' tops at the nut and rises to twice its height over the twelfth fret at
  the saddle, which stands ``c`` further away than reckoned. Pressed, it is a straight piece along the frets and a slanted
  one to the saddle. Its tension grows by ``EA`` times the share it is stretched by.
* The stiffness. Where a string is held clamped it does not move over the last ``b = √(EI/T)``, so that much is missing from
  its sounding length (derived from the stiff string's static bend; Morse's formula in Varieschi and Gower's eq. 10 has it
  for two clamped ends, ``2b``). The page counts one end, nut or fret, and lets the string turn freely over the saddle.
  Counted so, the saddle's shift agrees within 6 % with Mottola's calculator for all six strings of his steel-strung guitar.

Both misses, and the saddle's shift against them, grow from fret to fret as ``1/x − 1/X``, so one shift cures all frets
nearly at once: :attr:`Figures.needed_mm` is the one that puts the octave right.

Left out: the nut's height over the frets and the finger's push below the fret's top, which both stretch the string more, at
the first frets above all (Varieschi and Gower measured the most there); the wound strings' windings, which are taken as mass
without stiffness; the fret's own width; that a real neck bends. Closed forms and one bisection, the standard library only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = ["FRETS", "RULES", "STRINGS", "Figures", "Setup", "figures", "misses", "places_mm"]

#: Frets on the neck.
FRETS = 20
#: How the frets are laid: by the twelfth root of two, by the rule of 18, or in equal steps.
RULES = ("root", "eighteen", "even")
_OCTAVE = 12
#: Steel's modulus of elasticity, Pa (Varieschi and Gower, table I: 2.00·10¹² dyn/cm²).
STEEL_PA = 200e9
#: The six strings of a steel-strung guitar, the highest first: pitch in Hz, mass in g/m, the steel's (a wound string's
#: core's) thickness in mm. From Mottola's compensation calculator ("Guitar, acoustic steel string"), there in lb/in and in.
STRINGS = (
    (329.628, 0.5697, 0.3048),
    (246.942, 1.0127, 0.4064),
    (195.998, 2.0862, 0.3302),
    (146.832, 3.7534, 0.3810),
    (110.0, 6.5579, 0.4064),
    (82.407, 10.1722, 0.4318),
)
#: The sliders' ends, mm: the reckoned length, the height over the twelfth fret, the saddle's shift.
SCALE_MM = (550.0, 700.0)
ACTION_MM = (0.0, 5.0)
SETBACK_MM = (-6.0, 18.0)


@dataclass(frozen=True)
class Setup:
    """The neck and the string: the rule, the reckoned string length, the string (1 the highest), its height over the
    twelfth fret, how much further away the saddle stands, and the fret pressed."""

    rule: str = "root"
    scale_mm: float = 648.0
    string: int = 6
    action_mm: float = 3.2
    setback_mm: float = 0.0
    fret: int = 12

    def __post_init__(self) -> None:
        if self.rule not in RULES:
            raise ValueError("the frets are laid by the root, by eighteen or evenly")
        for value, (low, high), what in (
            (self.scale_mm, SCALE_MM, "the string is 550 to 700 mm long"),
            (self.action_mm, ACTION_MM, "the string lies 0 to 5 mm over the twelfth fret"),
            (self.setback_mm, SETBACK_MM, "the saddle stands -6 to 18 mm further away"),
        ):
            if not low <= value <= high:
                raise ValueError(what)
        if self.string not in range(1, len(STRINGS) + 1):
            raise ValueError("a guitar has the strings 1 to 6")
        if self.fret not in range(1, FRETS + 1):
            raise ValueError("the neck has the frets 1 to 20")


@dataclass(frozen=True)
class Figures:
    """What the page shows of the pressed fret."""

    #: From the nut to the fret, from the fret before to it, and from it to the reckoned saddle.
    place_mm: float
    gap_mm: float
    left_mm: float
    #: The gap is one part in so many of what was left.
    part: float
    #: The note wanted, and the note's miss in cents: by the lengths alone, by the stretch, by the stiffness, in all.
    wanted_hz: float
    by_length: float
    by_stretch: float
    by_stiffness: float
    miss: float
    #: The saddle's shift that puts the octave right.
    needed_mm: float


def places_mm(rule: str, scale_mm: float) -> list[float]:
    """From the nut to every fret, the nut itself first."""
    if rule == "even":
        return [scale_mm * n / (2 * _OCTAVE) for n in range(FRETS + 1)]
    q = 17 / 18 if rule == "eighteen" else 2 ** (-1 / _OCTAVE)
    return [scale_mm * (1 - q**n) for n in range(FRETS + 1)]


def _tension_n(s: Setup, setback_mm: float) -> float:
    """What tunes the open string: ``T = μ·(2·L·f)²``."""
    hz, grams, _ = STRINGS[s.string - 1]
    return grams / 1000 * (2 * (s.scale_mm + setback_mm) / 1000 * hz) ** 2


def _parts(s: Setup, fret: int, setback_mm: float) -> tuple[float, float, float]:
    """The miss at a fret in cents: by the lengths, by the stretch, by the stiffness."""
    _, _, thick = STRINGS[s.string - 1]
    tension = _tension_n(s, setback_mm)
    pull = STEEL_PA * math.pi / 4 * (thick / 1000) ** 2
    dead = math.sqrt(pull / tension) * thick / 4
    rise = 2 * s.action_mm
    place = places_mm(s.rule, s.scale_mm)[fret]
    open_mm = math.hypot(s.scale_mm + setback_mm, rise)
    sounding = math.hypot(s.scale_mm - place + setback_mm, rise)
    stretch = (place + sounding - open_mm) / open_mm
    return (
        1200 * math.log2(open_mm / sounding) - 100 * fret,
        600 * math.log2(1 + pull / tension * stretch),
        1200 * math.log2((open_mm - dead) / (sounding - dead) * sounding / open_mm),
    )


def misses(s: Setup) -> list[float]:
    """By how many cents every note from the first fret on is too high."""
    return [sum(_parts(s, n, s.setback_mm)) for n in range(1, FRETS + 1)]


def _needed_mm(s: Setup) -> float:
    """The saddle's shift at which the twelfth fret sounds the octave: the miss falls as the saddle moves away."""
    low, high = -20.0, 40.0
    for _ in range(50):
        middle = (low + high) / 2
        if sum(_parts(s, _OCTAVE, middle)) > 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(s: Setup) -> Figures:
    places = places_mm(s.rule, s.scale_mm)
    place, before = places[s.fret], places[s.fret - 1]
    by_length, by_stretch, by_stiffness = _parts(s, s.fret, s.setback_mm)
    return Figures(
        place_mm=place,
        gap_mm=place - before,
        left_mm=s.scale_mm - place,
        part=(s.scale_mm - before) / (place - before),
        wanted_hz=STRINGS[s.string - 1][0] * 2 ** (s.fret / _OCTAVE),
        by_length=by_length,
        by_stretch=by_stretch,
        by_stiffness=by_stiffness,
        miss=by_length + by_stretch + by_stiffness,
        needed_mm=_needed_mm(s),
    )
