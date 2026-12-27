"""The wave that does not spread (the page ``soliton``): one hump of water in a canal that keeps its
shape, a tall one that passes a low one, and what either half of the balance would do to it alone.

**The equation.** Korteweg and de Vries's, "as used for water waves and in dimensional form"
(Wikipedia, "Cnoidal wave"): ``η_t + c₀·η_x + (3c₀/2h)·η·η_x + (c₀h²/6)·η_xxx = 0``, ``c₀ = √(g·h)``.
The third term lets high water overtake low and steepens a front; the fourth holds short waves
back and draws a hump apart. All is told from the rider's place, who keeps up with the wave.

**The lone wave** (:func:`crest`). ``η = H·sech²((x − c·t)/Δ)`` with ``Δ = h·√(4h/3H)`` (ibid.) and
``c = c₀·(1 + H/2h)`` (put into the equation; derived): the taller, the faster and the narrower.

**Two of them** (:func:`pair`). The equation's exact two-soliton solution, in Hirota's form
``η = (4h³/3)·∂²ln F/∂x²``, written about the moment and place of the meeting:
``F ~ cosh(θ₁ + θ₂) + s·cosh(θ₁ − θ₂)``, ``s = (κ₁ + κ₂)/(κ₁ − κ₂)``, ``κ = 1/Δ``. There the water
stands ``H₁ − H₂`` high (derived). Afterwards the tall one is ``ln s/κ₁`` further on than it
would have been, the low one ``ln s/κ₂`` further back (P. Suret et al., "Soliton Gas:
Theory, Numerics and Experiments", 2023, eq. 4, in this page's units).

**Only the spreading** (:func:`spread`). Without the third term every wavelength runs for itself; the
hump is its Fourier integral, ``η/H = ∫ q/sinh(πq/2)·cos(qY + q³T) dq``, with ``Y`` in widths from the
place that runs at ``c₀`` and ``T = c₀h²t/(6Δ³)``. Summed by the midpoint rule.

**Only the steepening** (:func:`steepened`). Without the fourth term each height runs at its own speed,
``c₀·(1 + 3η/2h)``, until the front stands upright (:func:`breaking_s`; "Burgers' equation",
Wikipedia). There the model ends.

**The start.** 40 cm, Russell's "a foot to a foot and a half"; he does not say how deep the canal was.
The 1.2 m are chosen so that the wave runs at his "eight or nine miles an hour".

**What it leaves out.** Friction, which shrank Russell's wave within a mile or two; the canal's
banks and bends; heights near the depth, where waves break: the equation is made for low, long
waves. And in real water two solitary waves come out of a meeting "changed a bit in amplitude",
with small ripples left behind; exactly unchanged they are in the equation only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Gravity, m/s².
G = 9.81

KINDS = ("alone", "two", "spread", "steep")
#: The sliders' ends: the canal's depth and the tall wave's height, m, the low one's height as a share of it.
DEPTH_M = (0.8, 2.5)
HEIGHT_M = (0.1, 0.4)
SHARE = (0.2, 0.8)

#: How long one hump is watched, as the spreading counts time: Δ³ over c₀h²/6.
WATCH = 4.0
#: How far apart the two start, and how much is seen, both in the two waves' widths together.
APART = 5.0
SEEN = 9.0
#: What is seen of one hump, in its widths: from the rider back and ahead.
VIEWS = {"alone": (12.0, 12.0), "spread": (36.0, 8.0), "steep": (6.0, 6.0)}
#: The Fourier sum: its step and its number of terms, in one over the width.
WAVE_STEP = 0.02
WAVES = 400


@dataclass(frozen=True)
class Setup:
    """The canal, the tall wave, the low wave and what runs."""

    depth_m: float = 1.2
    height_m: float = 0.4
    share: float = 0.3
    kind: str = "two"

    def __post_init__(self) -> None:
        for value, (low, high), name in (
            (self.depth_m, DEPTH_M, "depth, m,"),
            (self.height_m, HEIGHT_M, "height, m,"),
            (self.share, SHARE, "low wave's share"),
        ):
            if not low <= value <= high:
                raise ValueError(f"the {name} must be {low:g} to {high:g}")
        if self.kind not in KINDS:
            raise ValueError("what runs is alone, two, spread or steep")


def calm_speed(s: Setup) -> float:
    """``c₀ = √(g·h)``: the speed of a wave that is long and very low."""
    return math.sqrt(G * s.depth_m)


def width(s: Setup, height_m: float) -> float:
    """``Δ = h·√(4h/3H)``: from the crest to where 42 % of the height is left."""
    return s.depth_m * math.sqrt(4 * s.depth_m / (3 * height_m))


def lead(s: Setup, height_m: float) -> float:
    """``c₀·H/2h``: how much faster than ``c₀`` a wave this high runs."""
    return calm_speed(s) * height_m / (2 * s.depth_m)


def breaking_s(s: Setup) -> float:
    """When the front of the hump stands upright if nothing spreads it: one over the steepest
    slope of ``(3c₀/2h)·η``, and sech² is nowhere steeper than ``4/(3√3)`` of its height a width."""
    return width(s, s.height_m) / (3 * lead(s, s.height_m) * 4 / (3 * math.sqrt(3)))


def run_s(s: Setup) -> float:
    """How long it is watched: until the two are as far apart again, a while, or to the upright front."""
    if s.kind == "two":
        low = s.share * s.height_m
        apart = APART * (width(s, s.height_m) + width(s, low))
        return 2 * apart / (lead(s, s.height_m) - lead(s, low))
    if s.kind == "steep":
        return breaking_s(s)
    return WATCH * 6 * width(s, s.height_m) ** 3 / (calm_speed(s) * s.depth_m**2)


def rider_lead(s: Setup) -> float:
    """How much faster than ``c₀`` the rider goes: with the lone wave, or midway between the two."""
    tall = lead(s, s.height_m)
    return (tall + lead(s, s.share * s.height_m)) / 2 if s.kind == "two" else tall


def seen(s: Setup) -> tuple[float, float]:
    """What is seen back from the rider and ahead of him, m."""
    if s.kind == "two":
        half = SEEN * (width(s, s.height_m) + width(s, s.share * s.height_m)) / 2
        return half, half
    back, ahead = VIEWS[s.kind]
    return back * width(s, s.height_m), ahead * width(s, s.height_m)


def crest(s: Setup, height_m: float, x: float) -> float:
    """``H·sech²(x/Δ)``: the wave's height ``x`` metres from its crest."""
    return height_m / math.cosh(x / width(s, height_m)) ** 2


def pair(s: Setup, x: float, after_s: float) -> float:
    """The water's height ``x`` metres ahead of the rider, ``after_s`` seconds after the meeting (before it: below naught)."""
    low = s.share * s.height_m
    k1, k2 = 1 / width(s, s.height_m), 1 / width(s, low)
    half = (lead(s, s.height_m) - lead(s, low)) * after_s / 2
    a, b = k1 * (x - half), k2 * (x + half)
    p, m = k1 + k2, k1 - k2
    # Every term over e to the largest power, or cosh runs out of the floats' range.
    top = max(abs(a + b), abs(a - b))
    up, down = math.exp(a + b - top), math.exp(-a - b - top)
    fore, aft = math.exp(a - b - top), math.exp(b - a - top)
    total = up + down + p / m * (fore + aft)
    slope = p * (up - down + fore - aft) / total
    bend = p * (p * (up + down) + m * (fore + aft)) / total
    return 4 * s.depth_m**3 / 3 * (bend - slope * slope)


def spread(y: float, t: float) -> float:
    """The hump's height as a share of its first one if it only spreads: ``y`` widths ahead of the
    place that runs at ``c₀``, after ``t`` units of time."""
    total = 0.0
    for i in range(WAVES):
        q = (i + 0.5) * WAVE_STEP
        total += q / math.sinh(math.pi * q / 2) * math.cos(q * (y + q * q * t))
    return total * WAVE_STEP


def steepened(s: Setup, x: float, t_s: float) -> tuple[float, float]:
    """Where the water that started ``x`` metres from the crest is seen from the rider if the hump
    only steepens, m, and its height, which stays."""
    height = crest(s, s.height_m, x)
    return x + (3 * lead(s, height) - lead(s, s.height_m)) * t_s, height


def surface(s: Setup, x: float, t_s: float) -> tuple[float, float]:
    """A point of the water ``t_s`` seconds into the run: metres ahead of the rider, height in m."""
    if s.kind == "alone":
        return x, crest(s, s.height_m, x)
    if s.kind == "two":
        return x, pair(s, x, t_s - run_s(s) / 2)
    if s.kind == "steep":
        return steepened(s, x, t_s)
    wide = width(s, s.height_m)
    y = (x + lead(s, s.height_m) * t_s) / wide
    return x, s.height_m * spread(y, WATCH * t_s / run_s(s))


def spread_height() -> float:
    """What is left of the height at the end of the watch if the hump only spreads: the highest of
    the first crest, which lies one to four widths behind the place that runs at ``c₀``."""
    low, high = -4.0, -1.0
    for _ in range(40):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        if spread(a, WATCH) < spread(b, WATCH):
            low = a
        else:
            high = b
    return spread((low + high) / 2, WATCH)


@dataclass(frozen=True)
class SolitonFigures:
    #: The tall (or lone) wave: its speed, m/s, and its length at half its height, m.
    speed_m_s: float
    length_m: float
    #: The low one: height, speed and length.
    low_m: float
    low_speed_m_s: float
    low_length_m: float
    #: The water's height midway at the meeting, m, and whether one crest stands there or two beside it.
    meeting_m: float
    one_crest: bool
    #: How far the meeting puts the tall one on and the low one back, m.
    jump_m: float
    setback_m: float
    #: How long it is watched, s, how far the rider comes, m, and the highest water at the end, m.
    run_s: float
    ride_m: float
    end_m: float


def figures(s: Setup) -> SolitonFigures:
    """The page's numbers."""
    calm, low = calm_speed(s), s.share * s.height_m
    wide, low_wide = width(s, s.height_m), width(s, low)
    shift = math.log((low_wide + wide) / (low_wide - wide))
    # sech² is a half where cosh is √2.
    half = 2 * math.acosh(math.sqrt(2))
    run = run_s(s)
    return SolitonFigures(
        speed_m_s=calm + lead(s, s.height_m),
        length_m=half * wide,
        low_m=low,
        low_speed_m_s=calm + lead(s, low),
        low_length_m=half * low_wide,
        meeting_m=s.height_m - low,
        # Midway the surface bends down only if the tall one is more than three times as high.
        one_crest=3 * s.share < 1,
        jump_m=wide * shift,
        setback_m=low_wide * shift,
        run_s=run,
        ride_m=(calm + rider_lead(s)) * run,
        end_m=s.height_m * (spread_height() if s.kind == "spread" else 1.0),
    )
