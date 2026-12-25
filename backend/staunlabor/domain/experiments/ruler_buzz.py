"""The ruler on the table's edge: held down with a finger and plucked, a shorter one sounds higher, and four times as high
at half the length.

**The ruler held at the edge.** The part that hangs over is a clamped-free Euler–Bernoulli beam: its lowest tone is
``f = 3.516/(2π·L²)·√(E·I/μ)`` (Wikipedia's "Euler–Bernoulli beam theory"), with ``√(I/A) = d/√12`` for a rectangle ``d``
thick (Selfridge et al. 2022, eq. 2), so ``f = 3.516/(2π)·d/L²·√(E/(12ρ))``. The width drops out.

**The finger a little behind the edge** (Selfridge et al. 2022, §3.4: the ruler strikes the desk when it passes the
horizontal, and "a second cantilever is formed by the edge hanging over the desk"). Two rulers take turns, half a swing each:

* the tip above the table's plane: the ruler lifts off the edge and swings from the finger on, a cantilever ``L + a`` long;
* the tip below it: the ruler lies on the edge. It is clamped at the finger, held at the edge and free at the tip. With
  ``x = βL`` and ``p = βa`` its lowest tone needs (derived from the slope and the bending moment being the same on both sides
  of the edge) ``(cosh p·sin p − sinh p·cos p)/(1 − cosh p·cos p) = (cosh x·sin x − sinh x·cos x)/(1 + cosh x·cos x)``.
  For a small ``a`` it swings as if it were ``a/4`` longer. Selfridge et al. take 0.7 of the ruler's length here instead.

A round lasts half a swing of each, so the tone is ``2/(1/f_up + 1/f_down)``.

**The slap.** When the ruler comes down on the edge, that one place is stopped. The lowest swing of the new kind takes over
the part of the motion that has its shape, ``(∫uv)²/(∫u²·∫v²)`` of the energy (derived: an impulse at the edge does no work on
a shape that is still there); the rest goes into overtones. The same share is lost to the lowest swing when it lifts off.

**Chosen:** steel, beech and polystyrene as the rulers' materials; that the swing fades by a quality factor of 50, the lower
end of the range Selfridge et al. let their listeners set (50 to 800).

**Left out:** the overtones' own motion after a slap and what it does to the next one, the rest of the ruler lifting off the
table, a finger that gives way, the table's own sound, swings so wide that the ruler is no longer nearly straight, the air.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The lowest root of ``cosh x·cos x + 1 = 0``: the cantilever's βL.
ROOT = 1.8751040687119611
#: Young's modulus, Pa, and density, kg/m³: steel A36 and the middle of 7750 to 8050 (Wikipedia); American beech (the Wood
#: Database); crystal polystyrene, the middle of 2.5 to 3.5 GPa, and its densest (Wikipedia).
MATERIALS: dict[str, tuple[float, float]] = {
    "steel": (200e9, 7900.0),
    "beech": (11.86e9, 720.0),
    "polystyrene": (3.0e9, 1050.0),
}
#: The sliders' ends: how far the ruler hangs over, how thick it is, how far behind the edge the finger presses.
LENGTH_CM = (8.0, 25.0)
THICKNESS_MM = (0.5, 3.0)
GAP_CM = (0.0, 3.0)
#: The swing's quality factor: chosen.
QUALITY = 50.0
#: The shapes are compared in this many steps (Simpson's rule).
STEPS = 400


@dataclass(frozen=True)
class Ruler:
    """A ruler on the table: what hangs over the edge, cm, its thickness, mm, the finger's distance behind the edge, cm."""

    length_cm: float = 15.0
    thickness_mm: float = 1.0
    gap_cm: float = 0.0
    material: str = "steel"


@dataclass(frozen=True)
class Motion:
    """One ruler's swing: the tones of its two halves and of the whole round, Hz; how far the tip comes up for 1 down; the
    share of the lowest swing's energy that each change of the two halves leaves it."""

    up_hz: float
    down_hz: float
    tone_hz: float
    rise: float
    kept: float


@dataclass(frozen=True)
class RulerFigures:
    #: The ruler as set, and one that hangs over half as far, the finger as far behind the edge.
    whole: Motion
    half: Motion
    #: How many times as high the half one sounds.
    ratio: float


def _check(ruler: Ruler) -> None:
    for value, (low, high), says in (
        (ruler.length_cm, LENGTH_CM, "the ruler hangs over by 8 to 25 cm"),
        (ruler.thickness_mm, THICKNESS_MM, "the ruler is 0.5 to 3 mm thick"),
        (ruler.gap_cm, GAP_CM, "the finger presses 0 to 3 cm behind the edge"),
    ):
        if not low <= value <= high:
            raise ValueError(says)
    if ruler.material not in MATERIALS:
        raise ValueError("the ruler is of steel, beech or polystyrene")


def down_root(gap_share: float) -> float:
    """``βL`` of the ruler that lies on the edge, the finger ``gap_share`` of the overhang behind it: halved between naught
    and the cantilever's own, until the bracket cannot be halved."""
    if gap_share == 0:
        return ROOT
    low, high = 0.0, ROOT
    while True:
        x = (low + high) / 2
        if x in (low, high):
            return x
        p = x * gap_share
        behind = (math.cosh(p) * math.sin(p) - math.sinh(p) * math.cos(p)) * (1 + math.cosh(x) * math.cos(x))
        over = (math.cosh(x) * math.sin(x) - math.sinh(x) * math.cos(x)) * (1 - math.cosh(p) * math.cos(p))
        if behind > over:
            low = x
        else:
            high = x


def _held(z: float, end: float, bent: float) -> float:
    """A beam clamped at naught, ``z = β·s`` along it: ``cosh z − cos z − c·(sinh z − sin z)``, ``c`` such that it is naught
    at ``end`` (``bent`` = −1) or bends no more there (``bent`` = 1)."""
    c = (math.cosh(end) + bent * math.cos(end)) / (math.sinh(end) + bent * math.sin(end))
    return math.cosh(z) - math.cos(z) - c * (math.sinh(z) - math.sin(z))


def _over(x: float) -> tuple[float, float, float]:
    """The part over the edge while the ruler lies on it, ``b·sinh z + c·sin z + d·(cosh z − cos z)`` from the edge on: naught
    there, neither moment nor shear at the tip ``x``, and 1 at the tip."""
    most, least = math.cosh(x) + math.cos(x), math.sinh(x) - math.sin(x)
    det = math.cosh(x) * math.sin(x) - math.sinh(x) * math.cos(x)
    b = (most * math.cos(x) - math.sin(x) * least) / det
    c = (math.cosh(x) * most - math.sinh(x) * least) / det
    tip = b * math.sinh(x) + c * math.sin(x) + math.cosh(x) - math.cos(x)
    return b / tip, c / tip, 1 / tip


def shape(length_cm: float, gap_cm: float, above: bool, along: float) -> float:
    """How far the ruler is out of line, for 1 at the tip, at the share ``along`` of the way from the finger to the tip: while
    the tip is above the table's plane, or while it is below."""
    if not 0 <= along <= 1:
        raise ValueError("a place lies between the finger and the tip")
    if above or gap_cm == 0:
        return _held(ROOT * along, ROOT, 1) / _held(ROOT, ROOT, 1)
    x = down_root(gap_cm / length_cm)
    s, beta = along * (length_cm + gap_cm), x / length_cm
    b, c, d = _over(x)
    if s >= gap_cm:
        z = beta * (s - gap_cm)
        return b * math.sinh(z) + c * math.sin(z) + d * (math.cosh(z) - math.cos(z))
    # Behind the edge the ruler bows the other way: as steep at the edge as the part over it.
    end = beta * gap_cm
    turned = (math.cosh(end) - math.cos(end)) / (math.sinh(end) - math.sin(end))
    steep = math.sinh(end) + math.sin(end) - turned * (math.cosh(end) - math.cos(end))
    return _held(beta * s, end, -1) * (b + c) / steep


def _shared(length_cm: float, gap_cm: float) -> tuple[float, float, float]:
    """``∫u²``, ``∫v²`` and ``∫uv`` of the shapes above and below, by Simpson's rule."""
    uu = vv = uv = 0.0
    for n in range(STEPS + 1):
        weight = 1 if n in (0, STEPS) else 4 if n % 2 else 2
        u = shape(length_cm, gap_cm, True, n / STEPS)
        v = shape(length_cm, gap_cm, False, n / STEPS)
        uu += weight * u * u
        vv += weight * v * v
        uv += weight * u * v
    return uu, vv, uv


def _motion(ruler: Ruler) -> Motion:
    young, density = MATERIALS[ruler.material]
    metres, gap = ruler.length_cm / 100, ruler.gap_cm / 100
    stiff = ruler.thickness_mm / 1000 * math.sqrt(young / (12 * density)) / (2 * math.pi)
    up = stiff * (ROOT / (metres + gap)) ** 2
    down = stiff * (down_root(gap / metres) / metres) ** 2
    tone = 2 / (1 / up + 1 / down)
    if gap == 0:
        return Motion(up, down, tone, 1.0, 1.0)
    uu, vv, uv = _shared(ruler.length_cm, ruler.gap_cm)
    return Motion(up, down, tone, uv / uu * down / up, uv * uv / (uu * vv))


def figures(ruler: Ruler) -> RulerFigures:
    """The page's numbers for this ruler and one half as long."""
    _check(ruler)
    whole = _motion(ruler)
    half = _motion(replace(ruler, length_cm=ruler.length_cm / 2))
    return RulerFigures(whole, half, half.tone_hz / whole.tone_hz)


def swing(motion: Motion, t_s: float) -> float:
    """Where the tip is ``t_s`` after it was let go from 1 below the table's plane: below it a piece of the slower or faster
    cosine, above it one of the other; each round the lowest swing keeps ``kept`` of its height, and all of it fades."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from the letting go")
    down, up = 1 / motion.down_hz, 1 / motion.up_hz
    # From the round's middle below the plane on: a quarter below, half a swing above, a quarter below.
    rounds, rest = divmod(t_s * motion.tone_hz, 1.0)
    rest /= motion.tone_hz
    height = motion.kept**rounds * math.exp(-math.pi * motion.tone_hz * t_s / QUALITY)
    if rest < down / 4:
        return -height * math.cos(2 * math.pi * rest / down)
    if rest < down / 4 + up / 2:
        return height * motion.rise * math.sin(2 * math.pi * (rest - down / 4) / up)
    return -height * motion.kept * math.sin(2 * math.pi * (rest - down / 4 - up / 2) / down)
