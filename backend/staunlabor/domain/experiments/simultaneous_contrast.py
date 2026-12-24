"""The same grey twice (the page ``samegrey``): two patches of one grey, one on a
dark ground and one on a light one, and the one on the light ground looks darker;
and the same two patches in black and white stripes, where a simple account of it
points the wrong way.

The visitor sets the right patch until both look alike, and then sees by how much
his two numbers differ. A sheet over everything but the patches shows that equal
numbers are equal.

**The greys** (:func:`lightness`). A grey is a number from 0 to 255, as the page
writes it into the screen. The sRGB curve gives its light, ``Y = ((c + 0.055)/
1.055)^2.4`` (below 0.04045 ``c/12.92``), and CIE 1976 the lightness ``L* = 116·
Y^(1/3) − 16`` (below ``(6/29)³`` a straight line), 0 for black to 100 for white:
a scale of about even steps for the eye, ten to a unit of Munsell's.

**The filter** (:func:`reading`). A cell of the eye answers to the light in a
small centre less the light about it: here the lightness ``g`` at the patch's
middle, the centre taken as small as a point, less ``w`` times the mean of the
lightness about it, weighted by a round Gaussian of spread ``s`` patch widths,
``E = g − w·M``. Of that mean the patch itself makes up ``P`` (:func:`own_part`),
the product of its shares across and up, each an error function
(:func:`within`). On a ground of lightness ``U`` without end, ``M = P·g +
(1 − P)·U``. In stripes one patch wide, ``A`` (:func:`own_stripes`) is the weight
on the stripes of the patch's own colour, the patch included, so ``M = P·g +
(A − P)·U_own + (1 − A)·U_other``.

**The match** (:func:`shift`). Two patches read alike when ``E`` is alike. With
the left patch in the dark and the right one in the light that asks for a right
patch lighter by ``D = w·k·(L − D₀)/(1 − w·P)``, where ``k = 1 − P`` on the two
grounds and ``k = 2A − 1 − P`` in the stripes (derived here). On the grounds
``k`` is above naught, as people see it. In the stripes the flanks of the other
colour outweigh the ends of the own one, for every spread, as long as the patch
is at least as tall as wide: ``k`` is below naught, and the filter calls the patch
in the dark stripe the darker one. People see it lighter (White's illusion).
With ``w = 1`` only the difference to the ground would count: ``D = L − D₀``.

**The numbers.** How strong the surround is was not taken from a cell: ``w`` is
set to :data:`EXHIBIT_WEIGHT`, so that the page's start gives the 0.64 Munsell
units Gilchrist (1988) measured on 39 students with paper greys on black and
white (:data:`GILCHRIST_MUNSELL`). His grounds and patches were not the page's.
The spread is assumed, one patch width.

**What it leaves out**, and the page says: the eye's many filter sizes and
directions and how they are weighed against one another, with which White's
stripes can be had right (Blakeslee and McCourt's model); what the brain makes of
shade, layers and what belongs together; the ground's end; the eye's and the
screen's light, taken as sRGB says; and that Gilchrist found no difference on
average where both patches were lighter than both grounds
(:data:`GILCHRIST_LIGHTER_MUNSELL`), where this filter still has one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.hermann_grid import erf

#: What the patches lie in: two grounds, or stripes.
SCENES = ("grounds", "stripes")
#: The greys a screen has.
LEVEL_MAX = 255
#: The patch's height over its width, in stripes; on the grounds it is square.
HEIGHT_MIN = 0.5
HEIGHT_MAX = 6.0
#: The surround's spread in patch widths.
SPREAD_MIN = 0.1
SPREAD_MAX = 5.0
#: How far out the stripes are summed, in spreads: erf(6) is 1 to 2·10⁻¹⁷.
REACH = 9.0
#: Gilchrist (1988), experiment 2: how many Munsell units apart two equal greys
#: were judged on black and on white (display A), and both lighter than their
#: grounds (display C); by how many students.
GILCHRIST_MUNSELL = 0.64
GILCHRIST_LIGHTER_MUNSELL = 0.0
GILCHRIST_STUDENTS = 39
#: Steps of L* to a unit of Munsell's value.
LIGHTNESS_PER_MUNSELL = 10
#: The surround's weight at the start, set to Gilchrist's 0.64 units.
EXHIBIT_WEIGHT = 0.092
#: The rounds of the match: the left patch's level, where the right one starts.
ROUNDS = ((118, 170), (140, 90), (105, 160), (132, 185), (124, 80), (146, 100))
#: The spreads the chart runs over, in patch widths.
SPREADS = tuple(k / 10 for k in range(1, 41))


@dataclass(frozen=True)
class Scene:
    scene: str = "grounds"
    #: The two grounds', or the stripes', levels.
    dark: int = 38
    light: int = 242
    #: The patches' levels: the left one lies in the dark, the right one in the light.
    left: int = 128
    right: int = 128
    #: w: how much the surround counts against the centre.
    weight: float = EXHIBIT_WEIGHT
    #: s: the surround's spread, patch widths.
    spread: float = 1.0
    #: A patch's height over its width, in the stripes.
    height: float = 2.0

    def __post_init__(self) -> None:
        if self.scene not in SCENES:
            raise ValueError("the patches lie on two grounds or in stripes")
        for level in (self.dark, self.light, self.left, self.right):
            _whole(level)
        if self.dark >= self.light:
            raise ValueError("the dark ground is darker than the light one")
        if not 0 <= self.weight <= 1:
            raise ValueError("the surround's weight is 0 to 1")
        if not SPREAD_MIN <= self.spread <= SPREAD_MAX:
            raise ValueError("the surround spreads over 0.1 to 5 patch widths")
        if not HEIGHT_MIN <= self.height <= HEIGHT_MAX:
            raise ValueError("a patch is 0.5 to 6 times as tall as wide")


def _whole(level: int) -> None:
    if isinstance(level, bool) or not isinstance(level, int) or not 0 <= level <= LEVEL_MAX:
        raise ValueError("a grey is a whole number from 0 to 255")


def light_of(level: int) -> float:
    """``Y``: a grey's light, of white's, by the sRGB curve."""
    _whole(level)
    c = level / LEVEL_MAX
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lightness(level: int) -> float:
    """``L* = 116·f(Y) − 16``, ``f`` the cube root, near black a straight line."""
    y = light_of(level)
    f = y ** (1 / 3) if y > (6 / 29) ** 3 else y * (29 / 6) ** 2 / 3 + 4 / 29
    return 116 * f - 16


def level_near(target: float) -> int | None:
    """The grey whose lightness is nearest ``target``; None beyond black or white."""
    if not 0 <= target <= 100:
        return None
    low, high = 0, LEVEL_MAX
    while high - low > 1:
        middle = (low + high) // 2
        if lightness(middle) <= target:
            low = middle
        else:
            high = middle
    return low if target - lightness(low) <= lightness(high) - target else high


def within(half: float, spread: float) -> float:
    """The share of a Gaussian of ``spread`` within ``half`` to either side of its middle."""
    return erf(half / (spread * math.sqrt(2)))


def own_part(s: Scene) -> float:
    """``P``: the patch's own share of its surround's mean."""
    tall = 1.0 if s.scene == "grounds" else s.height
    return within(0.5, s.spread) * within(tall / 2, s.spread)


def own_stripes(spread: float) -> float:
    """``A``: the surround's weight on the stripes of the patch's own colour, one
    patch wide each, every second one, the patch's in the middle."""
    total = within(0.5, spread)
    inner = 1.5
    while inner <= REACH * spread:
        total += within(inner + 1, spread) - within(inner, spread)
        inner += 2
    return total


def pull(s: Scene) -> float:
    """``k``: which way the surroundings push, and how hard: ``1 − P`` on the
    grounds, ``2A − 1 − P`` in the stripes."""
    if s.scene == "grounds":
        return 1 - own_part(s)
    return 2 * own_stripes(s.spread) - 1 - own_part(s)


def contrast(s: Scene) -> float:
    """How much lighter the light ground is than the dark one, in L*."""
    return lightness(s.light) - lightness(s.dark)


def shift(s: Scene) -> float:
    """``D = w·k·(L − D₀)/(1 − w·P)``: by how much lighter than the left patch the
    right one must be for the filter to read both alike, in L*."""
    return s.weight * pull(s) * contrast(s) / (1 - s.weight * own_part(s))


def reading(s: Scene, side: str) -> float:
    """``E = g − w·M``: the filter's answer at the middle of the ``left`` patch
    (in the dark) or the ``right`` one (in the light)."""
    if side not in ("left", "right"):
        raise ValueError("a patch is the left or the right one")
    grey = lightness(s.left if side == "left" else s.right)
    own, other = lightness(s.dark), lightness(s.light)
    if side == "right":
        own, other = other, own
    part = own_part(s)
    mine = 1.0 if s.scene == "grounds" else own_stripes(s.spread)
    return grey - s.weight * (part * grey + (mine - part) * own + (1 - mine) * other)


def weight_for(s: Scene, difference: float) -> float | None:
    """The surround's weight that would ask for just this ``difference`` in L*:
    ``w = D/(k·(L − D₀) + D·P)``. None where no weight from 0 to 1 does."""
    if difference == 0:
        return 0.0
    below = pull(s) * contrast(s) + difference * own_part(s)
    if below == 0:
        return None
    w = difference / below
    return w if 0 <= w <= 1 else None


@dataclass(frozen=True)
class SamegreyFigures:
    #: The patches' and the grounds' lightness, L*.
    left: float
    right: float
    dark: float
    light: float
    #: The right patch's lightness over the left one's.
    difference: float
    #: P and k.
    own_part: float
    pull: float
    #: D: what the filter would ask for, and the grey that is, None beyond black or white.
    shift: float
    match_level: int | None
    #: E at the two patches.
    reads_left: float
    reads_right: float
    #: The weight that would explain the difference set, None if none does.
    weight_for: float | None


def figures(s: Scene) -> SamegreyFigures:
    left, right = lightness(s.left), lightness(s.right)
    asked = shift(s)
    return SamegreyFigures(
        left=left,
        right=right,
        dark=lightness(s.dark),
        light=lightness(s.light),
        difference=right - left,
        own_part=own_part(s),
        pull=pull(s),
        shift=asked,
        match_level=level_near(left + asked),
        reads_left=reading(s, "left"),
        reads_right=reading(s, "right"),
        weight_for=weight_for(s, right - left),
    )


def spread_path(s: Scene) -> list[tuple[float, float, float]]:
    """The spread, and what the filter asks for on the grounds and in the stripes,
    over :data:`SPREADS`."""
    return [
        (
            spread,
            shift(replace(s, scene="grounds", spread=spread)),
            shift(replace(s, scene="stripes", spread=spread)),
        )
        for spread in SPREADS
    ]
