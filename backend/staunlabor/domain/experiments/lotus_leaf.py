"""The leaf that washes itself (the page ``lotus``): how far a leaf has to be tilted before a drop runs off it, and whether the
drop takes the dirt along; on a rough waxy skin with air under the drop, on the same skin with the water pressed in, and on
smooth wax.

**The angle of the drop.** On smooth wax water stands at the angle ``θ``. On a rough skin whose tops alone touch the drop, a
share ``φ`` of the ground under it, it is Cassie and Baxter's ``cos θ* = φ·(cos θ + 1) − 1``; where the water fills the hollows
too, Wenzel's ``cos θ* = r·cos θ``, ``r`` the true surface over the ground it covers (both as Wikipedia, "Ultrahydrophobicity",
and A. Naga et al., "Drop Friction and Failure on Superhydrophobic and Slippery Surfaces", ACS Nano 2025, equation 5, have
them). The air stays by itself only above ``r = φ + (1 − φ)/(−cos θ)`` (Naga, equation 4); below that it is metastable, as on many
such surfaces. So the reader chooses the state. From 90° down water is drawn into the hollows, and no air stays.

**The drop's shape** (:func:`_drop`). Young and Laplace's equation with gravity, from the top down to the angle ``θ*`` by classical
Runge-Kutta in the slope, the curvature at the top halved in until the volume is right. It gives the width ``w`` on which the
drop stands: even a drop at 180° stands on a disc, not on a point, because it weighs something.

**What holds it.** Furmidge's equation, ``F = k·γ·w·(cos θr − cos θa)``, with ``k = 24/π³`` (Naga, equation 7 and the text to 8). The
difference of the cosines is on the tops ``(a/4)·φ·ln(π/φ)`` (M. Reyssat and D. Quéré 2009, not read; the law and their
``a = 3.8`` as B. Bolteau et al., arXiv 2310.10116, equation 2, tell them; Naga: good up to ``φ ≈ 0.4``). On smooth wax the two
angles are taken 6° above and below ``θ`` (**assumed**; Teflon's 122° and 110° by X. Li et al., as in :mod:`creeping_drop`), and with the
water pressed in Wenzel's factor is put on both cosines (assumed).

**The dirt.** F. Geyer et al., "When and how self-cleaning of superhydrophobic surfaces works" (Science Advances 6, eaaw9727,
2020): a grain of radius ``R`` clings to the skin with ``(3/2)·π·R·s·Δγ``, ``s`` the share of its contact that is real (0.2 on their
coating), ``Δγ = 0.11 N/m``; the drop's surface draws at it like a spring until it comes off, and with ``0.1/R²`` grains to an area the
work of it holds the drop back with :func:`_dirt_un`. Water can draw at a grain with ``2·π·R·γ`` at most, the whole rim upright
(derived): on the rough skin more than the grain's hold, on smooth wax (``s = 1``) less, whatever the size of the grain.

**Assumed, and said on the page**: ``φ = 2 %`` for the lotus, chosen so that a clean drop rolls at about the leaf's own angle; 105° for
its wax if it were smooth; ``r = 2``; grains of 25 μm in radius that cling to wax as to Geyer's coating. The leaf's two storeys, bumps
and wax tubules, are one share here.

**What it leaves out.** How fast the drop runs; its lean to the lower side; a drop already covered with grains, which gets stuck;
bumps of different heights, which let go of the water one by one and hold a real leaf's drop less (H. J. Ensikat et al., Beilstein J.
Nanotechnol. 2, 152, 2011); the blow of a falling drop; grains smaller than the gaps between the bumps.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Surface = Literal["air", "wet", "smooth"]
SURFACES: tuple[Surface, ...] = ("air", "wet", "smooth")

TENSION_N_M = 0.0728
DENSITY_KG_M3 = 998.0
G_M_S2 = 9.81
#: The capillary length, mm.
CAPILLARY_MM = 1000 * math.sqrt(TENSION_N_M / (DENSITY_KG_M3 * G_M_S2))
#: Furmidge's factor and Reyssat and Quéré's.
SHAPE = 24 / math.pi**3
PINNING = 3.8
#: Smooth wax: how far the angles at the two edges stand from the one between, degrees (assumed).
HALF_SPREAD_DEG = 6.0

#: The dirt: a grain's radius, m; its work of adhesion, N/m; what of its contact is real on the rough skin; grains to an area, in 1/R².
GRAIN_M = 25e-6
ADHESION_N_M = 0.11
REAL_CONTACT = 0.2
GRAIN_COVER = 0.1

#: The sliders' ends.
VOLUME_UL = (1.0, 50.0)
TILT_DEG = (0.0, 90.0)
WAX_DEG = (75.0, 115.0)
SHARE_PCT = (0.5, 40.0)
ROUGHNESS = (1.0, 2.0)

#: The drop's shape: steps from the top to the edge, and halvings of the curvature at the top.
STEPS = 120
HALVINGS = 60
TOP_MM = (1e-3, 1e2)


def _check(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Setup:
    """The page's start: a dusty lotus leaf, a little tilted, and a drop 2.7 mm across."""

    surface: Surface = "air"
    volume_ul: float = 10.0
    tilt_deg: float = 15.0
    #: The angle of water on the same wax, smooth.
    wax_deg: float = 105.0
    #: φ: how much of the ground under the drop is solid tops, percent.
    share_pct: float = 2.0
    #: r: the true surface over the ground it covers.
    roughness: float = 2.0
    dirty: bool = True

    def __post_init__(self) -> None:
        if self.surface not in SURFACES:
            raise ValueError("the skin is rough with air, rough and wet, or smooth")
        _check(self.volume_ul, VOLUME_UL, "the drop is 1 to 50 microlitres")
        _check(self.tilt_deg, TILT_DEG, "the leaf is tilted by 0 to 90 degrees")
        _check(self.wax_deg, WAX_DEG, "water stands on the wax at 75 to 115 degrees")
        _check(self.share_pct, SHARE_PCT, "0.5 to 40 percent of the ground is tops")
        _check(self.roughness, ROUGHNESS, "the surface is 1 to 2 times the ground")


@dataclass(frozen=True)
class LotusFigures:
    #: How the drop really sits: at 90° and less on the wax no air stays.
    state: Surface
    #: θ*, the angle the drop shows, degrees; its width on the ground and its height.
    apparent_deg: float
    base_mm: float
    height_mm: float
    #: cos θr − cos θa.
    spread: float
    #: What holds the drop: its own edge, and the grains it lifts; its weight.
    hold_un: float
    dirt_un: float
    weight_un: float
    #: The tilt at which it runs; none where it stays on an upright leaf.
    roll_deg: float | None
    rolls: bool
    #: A grain's hold on the skin over the most that water can draw at it, and whether the drop lifts the grains.
    grip: float
    lifts: bool
    #: How many grains lie on a centimetre of the drop's way.
    grains_per_cm: float
    #: From which roughness on the air stays by itself; none where it never does.
    air_from: float | None


@dataclass(frozen=True)
class _Drop:
    volume_ul: float
    #: From the top to the edge: how far from the middle, how far under the top, mm.
    line: list[tuple[float, float]]


def _drop(top_mm: float, angle: float) -> _Drop:
    """The drop whose top is curved with the radius ``top_mm``, down to where its side has turned by ``angle``."""

    def rates(turned: float, x: float, z: float) -> tuple[float, float, float]:
        bend = 1 / top_mm if x == 0 else 2 / top_mm + z / CAPILLARY_MM**2 - math.sin(turned) / x
        out, down = math.cos(turned) / bend, math.sin(turned) / bend
        return out, down, math.pi * x * x * down

    x = z = volume = 0.0
    step = angle / STEPS
    line = [(x, z)]
    for k in range(STEPS):
        at = k * step
        a = rates(at, x, z)
        b = rates(at + step / 2, x + step / 2 * a[0], z + step / 2 * a[1])
        c = rates(at + step / 2, x + step / 2 * b[0], z + step / 2 * b[1])
        d = rates(at + step, x + step * c[0], z + step * c[1])
        x += step / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
        z += step / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
        volume += step / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2])
        line.append((x, z))
    return _Drop(volume, line)


def _state(setup: Setup) -> Surface:
    return "wet" if setup.surface == "air" and setup.wax_deg <= 90 else setup.surface


def _cosines(setup: Setup) -> tuple[float, float]:
    """The cosine of the angle the drop shows, and the difference of the cosines at its two edges."""
    state, wax, half = _state(setup), math.radians(setup.wax_deg), math.radians(HALF_SPREAD_DEG)
    if state == "air":
        share = setup.share_pct / 100
        return share * (math.cos(wax) + 1) - 1, PINNING / 4 * share * math.log(math.pi / share)
    factor = setup.roughness if state == "wet" else 1.0
    advancing = max(-1.0, factor * math.cos(wax + half))
    return factor * math.cos(wax), factor * math.cos(wax - half) - advancing


def _sitting(setup: Setup) -> _Drop:
    """The drop of the wanted volume at the angle it shows."""
    angle = math.acos(_cosines(setup)[0])
    low, high = TOP_MM
    for _ in range(HALVINGS):
        middle = math.sqrt(low * high)
        if _drop(middle, angle).volume_ul < setup.volume_ul:
            low = middle
        else:
            high = middle
    return _drop(math.sqrt(low * high), angle)


def _dirt_un(base_mm: float) -> float:
    """What lifting the grains in its way holds a drop back with (Geyer's equations 1 to 4)."""
    spring = 2 * math.pi * TENSION_N_M / (0.81 - math.log(1000 * GRAIN_M / CAPILLARY_MM))
    grip_n = 1.5 * math.pi * GRAIN_M * REAL_CONTACT * ADHESION_N_M
    return 1000 * base_mm * GRAIN_COVER / GRAIN_M**2 * grip_n**2 / (2 * spring)


def figures(setup: Setup) -> LotusFigures:
    state = _state(setup)
    cosine, spread = _cosines(setup)
    base, height = _sitting(setup).line[-1]
    width = 2 * base
    contact = 1.0 if state == "smooth" else REAL_CONTACT
    grip = 1.5 * contact * ADHESION_N_M / (2 * TENSION_N_M)
    lifts = state == "air" and grip < 1
    hold = 1000 * SHAPE * TENSION_N_M * width * spread
    dirt = _dirt_un(width) if lifts and setup.dirty else 0.0
    weight = DENSITY_KG_M3 * G_M_S2 * setup.volume_ul / 1000
    needed = (hold + dirt) / weight
    roll = math.degrees(math.asin(needed)) if needed <= 1 else None
    share, wax = setup.share_pct / 100, math.cos(math.radians(setup.wax_deg))
    return LotusFigures(
        state=state,
        apparent_deg=math.degrees(math.acos(cosine)),
        base_mm=width,
        height_mm=height,
        spread=spread,
        hold_un=hold,
        dirt_un=dirt,
        weight_un=weight,
        roll_deg=roll,
        rolls=roll is not None and setup.tilt_deg >= roll,
        grip=grip,
        lifts=lifts,
        grains_per_cm=GRAIN_COVER / GRAIN_M**2 * width / 1000 / 100,
        air_from=share + (1 - share) / -wax if setup.wax_deg > 90 else None,
    )


def outline(setup: Setup) -> list[tuple[float, float]]:
    """The drop's side as it is drawn: from the top to the edge, how far from the middle and how high over the ground, mm."""
    line = _sitting(setup).line
    height = line[-1][1]
    return [(x, height - z) for x, z in line]
