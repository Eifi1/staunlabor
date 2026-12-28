"""The skin as a screen (the page ``camouflage``): a square millimetre of cuttlefish skin whose dots of pigment are pulled
open by muscles, the colour that makes from afar, and how near it comes to the ground the animal lies on.

A chromatophore is an elastic sac of pigment with muscles all round it. When they pull, the sac is spread to a wide thin
disc; when they let go, it springs back to a small one. No pigment is made or lost: only the area it covers changes, and
the eye, too far away to see the single dots, sees the mixture, as in a printed picture.

**A dot** (:func:`_area_mm2`). Wide open a dot of *Sepia* is up to 300 µm across (Hanlon and Messenger 1988, by way of
Hadjisolomou and others 2021); its area changes by 500 % (Deravi and others 2014), read here as growing *by* that much,
to six times. So at rest it is ``300/√6 = 122`` µm across. In between, the page's slider is the share of the way in area.

**The cover** (:func:`_cover`). ``n`` dots of area ``a`` on a square millimetre, thrown at random, leave ``e^(−n·a)`` of it
free (the Boolean model). *Sepia* has 35 to 50 on a square millimetre; the page takes 42: 11 yellow, 11 red, 20 brown, a
sharing-out of its own choosing. In the animal the dots do not lie at random: light and dark ones alternate (Reiter and
others 2018).

**The colour** (:func:`skin`). The dots of the three kinds lie over each other (yellow on top, brown deepest) and over a layer that throws all
colours back alike (leucophores). Light passes a dot or misses it, kind by kind and independently, which is what the
printers' Demichel equations say; the sum of their eight cases is the product ``R₀·Π(1 − c_i·(1 − T_i))``. What a dot
lets through of red, green and blue light (:data:`PIGMENTS`), the layer's 80 % and the four grounds are the page's own colours,
not measured ones.

**The difference** (:func:`difference`) is the distance in CIELAB (CIE 1976); about 2.3 is just noticeable. These are
human eyes, not a fish's.

**The change** (:func:`moved`). In a sedated *Sepia* filmed at 20 pictures a second an opening took 4.41 pictures on average, a
closing 5.90 (Renard and others 2026), measured on slices of ten far smaller dots and over movements of various widths. That a whole
large dot takes exactly that long, however far it goes, its area changing evenly, is the page's assumption.

Left out: the glittering iridophores, which throw back single colours, blue and green among them; the skin's own
relief; a pigment layer growing paler as it is stretched; how the animal finds the pattern. It is colour-blind.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from functools import lru_cache
from itertools import product

Triple = tuple[float, float, float]

#: A dot wide open, µm across, and how many times its area at rest that is.
OPEN_UM = 300.0
GROWTH = 6.0
#: Dots on a square millimetre: yellow, red, brown.
DOTS = (11, 11, 20)
#: What a dot of each kind lets through of red, green and blue light, there and back.
PIGMENTS: tuple[Triple, Triple, Triple] = ((0.88, 0.62, 0.08), (0.72, 0.16, 0.06), (0.07, 0.045, 0.03))
#: What the layer under the dots throws back, of every colour.
LAYER = 0.8
#: What the grounds throw back of red, green and blue light.
GROUNDS: dict[str, Triple] = {
    "sand": (0.59, 0.46, 0.31),
    "gravel": (0.27, 0.19, 0.11),
    "rock": (0.2, 0.105, 0.055),
    "weed": (0.11, 0.19, 0.06),
}
#: The least difference in CIELAB that is just noticeable, about.
JUST = 2.3
#: Pictures a second of the film, and how many of them an opening and a closing took.
FILM_PER_S = 20.0
OPENING = 4.41
CLOSING = 5.90

#: From the screen's linear red, green and blue to X, Y, Z (sRGB, D65).
_TO_XYZ: tuple[Triple, Triple, Triple] = ((0.4124, 0.3576, 0.1805), (0.2126, 0.7152, 0.0722), (0.0193, 0.1192, 0.9505))


@dataclass(frozen=True)
class Setup:
    """How far the dots of each kind are open, per cent of the way in area, and the ground."""

    yellow: float = 0.0
    red: float = 0.0
    brown: float = 0.0
    ground: str = "gravel"

    def __post_init__(self) -> None:
        # Written so that not-a-number is refused too.
        if not all(0 <= share <= 100 for share in self.shares):
            raise ValueError("a dot is open 0 to 100 per cent")
        if self.ground not in GROUNDS:
            raise ValueError(f"the ground is one of {', '.join(GROUNDS)}")

    @property
    def shares(self) -> Triple:
        return self.yellow, self.red, self.brown


@dataclass(frozen=True)
class CamouflageFigures:
    #: How wide a dot of each kind is, µm.
    wide_um: Triple
    #: The share of the skin that any dot covers.
    covered: float
    #: What the skin throws back of red, green and blue light, and of brightness (Y).
    skin: Triple
    light: float
    ground: Triple
    #: The distance in CIELAB, and what the eye makes of it: same, lighter, darker or tint.
    difference: float
    looks: str


def _area_mm2(share: float) -> float:
    """A dot's area, ``share`` per cent of the way from its area at rest to the open one."""
    widest = math.pi * (OPEN_UM / 2000) ** 2
    rest = widest / GROWTH
    return rest + share / 100 * (widest - rest)


def _cover(dots: float, area_mm2: float) -> float:
    """``c = 1 − e^(−n·a)``: what ``dots`` discs a square millimetre cover, thrown at random."""
    return -math.expm1(-dots * area_mm2)


def skin(shares: Triple) -> Triple:
    """``R = R₀·Π(1 − c_i·(1 − T_i))``, for red, green and blue light."""
    covers = [_cover(n, _area_mm2(share)) for n, share in zip(DOTS, shares, strict=True)]
    red, green, blue = (
        LAYER * math.prod(1 - c * (1 - t[k]) for c, t in zip(covers, PIGMENTS, strict=True)) for k in range(3)
    )
    return red, green, blue


def _bend(t: float) -> float:
    """CIELAB's cube root, straight near naught."""
    return t ** (1 / 3) if t > 216 / 24389 else (24389 / 27 * t + 16) / 116


def lab(colour: Triple) -> Triple:
    """CIELAB's ``L*, a*, b*`` of a linear colour; the screen's white is the white."""
    x, y, z = (_bend(sum(m * c for m, c in zip(row, colour, strict=True)) / sum(row)) for row in _TO_XYZ)
    return 116 * y - 16, 500 * (x - y), 200 * (y - z)


def difference(one: Triple, other: Triple) -> float:
    """``ΔE = √(ΔL*² + Δa*² + Δb*²)``."""
    return math.dist(lab(one), lab(other))


def _looks(one: Triple, other: Triple) -> str:
    """What the eye makes of ``one`` upon ``other``. Compared as the page writes the difference, to one decimal."""
    apart = difference(one, other)
    if math.floor(10 * apart + 0.5) / 10 <= JUST:
        return "same"
    lift = lab(one)[0] - lab(other)[0]
    if abs(lift) < apart / 2:
        return "tint"
    return "lighter" if lift > 0 else "darker"


def figures(setup: Setup) -> CamouflageFigures:
    areas = [_area_mm2(share) for share in setup.shares]
    yellow, red, brown = (2000 * math.sqrt(area / math.pi) for area in areas)
    now, ground = skin(setup.shares), GROUNDS[setup.ground]
    return CamouflageFigures(
        wide_um=(yellow, red, brown),
        covered=_cover(1.0, sum(n * area for n, area in zip(DOTS, areas, strict=True))),
        skin=now,
        light=sum(m * c for m, c in zip(_TO_XYZ[1], now, strict=True)),
        ground=ground,
        difference=difference(now, ground),
        looks=_looks(now, ground),
    )


@lru_cache(maxsize=len(GROUNDS))
def match(ground: str) -> Setup:
    """The openings, in whole per cent, whose skin comes nearest to ``ground``: tried in tens, then round the best in threes
    and in ones."""
    aim = GROUNDS[ground]
    best = min(product(range(0, 101, 10), repeat=3), key=lambda shares: difference(skin(shares), aim))
    for step in (3, 1):
        near = [[min(100, max(0, share + step * k)) for k in range(-3, 4)] for share in best]
        best = min(product(*near), key=lambda shares: difference(skin(shares), aim))
    return Setup(*(float(share) for share in best), ground=ground)


def _takes_s(start: float, end: float) -> float:
    """How long a dot takes: its mean opening or closing, and nothing if it stays."""
    if start == end:
        return 0.0
    return (OPENING if end > start else CLOSING) / FILM_PER_S


def change_s(start: Setup, end: Setup) -> float:
    """How long until the last dot has arrived."""
    return max(_takes_s(a, b) for a, b in zip(start.shares, end.shares, strict=True))


def moved(start: Setup, end: Setup, seconds: float) -> Setup:
    """The skin ``seconds`` after the muscles were told to go from ``start`` to ``end``, on ``end``'s ground."""
    if not seconds >= 0:
        raise ValueError("the time since the change began is not negative")

    def now(a: float, b: float) -> float:
        takes = _takes_s(a, b)
        return b if seconds >= takes else a + (b - a) * seconds / takes

    yellow, red, brown = (now(a, b) for a, b in zip(start.shares, end.shares, strict=True))
    return replace(end, yellow=yellow, red=red, brown=brown)
