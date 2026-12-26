"""The jet breaks into drops (the page ``tapbeads``): a thin stream of water from a tap, the ripples on its skin, and where it falls apart.

**Which ripples grow.** On a stream of radius ``a`` a ripple of wavelength ``λ`` has ``x = 2πa/λ``. Its growth rate is Rayleigh's,
``ω² = σ/(ρa³)·x·I₁(x)/I₀(x)·(1 − x²)`` (Wikipedia, "Plateau–Rayleigh instability"; Eggers and Villermaux, *Rep. Prog. Phys.* 71,
036601, 2008, §3.2): only a ripple longer than the stream's circumference grows (:data:`THRESHOLD`, Plateau), and the one of 9.02 radii
grows fastest (:func:`fastest`).

**A falling stream.** It gets faster, ``v² = v₀² + 2gz``, and thinner, ``a = a₀·√(v₀/v)`` (Bush, MIT lecture 5, without his small term
for the surface tension), and it stretches every ripple with it, ``λ = λ₀·v/v₀``. A ripple's height as a share of the radius,
``s = ε/a``, grows by ``d ln s/dt = ω`` at the radius and the wavelength of the moment (Eggers and Villermaux, eq. 107, after Tomotika:
the stream taken as standing still while the ripple grows). The sum is taken in steps of a tenth of ``√(ρa₀³/σ)``, the rate in the
middle of each, until ``s = 1``: there the neck has closed. A ripple that is still too short to grow keeps its height until the fall has
stretched it.

**Where the ripples come from.** By itself the water's own heat makes them, ``δ₀ = √(kT/(√8 π²σ))``, under half an ångström (Kooij and
others, *Phys. Rev. Lett.* 135, 214001, 2025, eq. 6). All waves start that high, and the one that gets to the end first makes the drops:
the stream's own, looked for in steps of a tenth of a radius. A push at the tap adds one ripple of a chosen length and height; whichever
is first breaks the stream.

**Left out**: viscosity (for water under a hundredth of the time), air, the ripple's shape near the end (the necks grow long and leave
small drops between the big ones), the pull of the drop on the stream, the chance in the first ripples, which makes real drops unequal,
and dripping: below a Weber number of about 1 there is no stream. The page takes the 1.15 at which one tube of 2.16 mm was seen to jet
(Eggers and Villermaux, figure 26) for all of them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

G0 = 9.80665
#: Water at 20 °C: density, kg/m³, and surface tension, N/m.
WATER_KG_M3 = 998.2
WATER_N_M = 0.0728
BOLTZMANN_J_K = 1.380649e-23
ROOM_K = 293.15
#: The Weber number at which a tube of 1.08 mm radius was photographed as it began to jet.
JETTING = 1.15

#: Plateau's threshold: the shortest ripple that grows, in the stream's radii.
THRESHOLD = 2 * math.pi
#: A step of the sum, as a share of ``√(ρa₀³/σ)``.
STEP = 0.1
#: The lengths tried for the stream's own drops, in tenths of a radius at the tap: from, to, and by how much before every tenth
#: beside the best is tried.
TRIED = (10, 95, 5)
#: A ripple that has not closed a neck after so long never does, for the page.
LONGEST_S = 2.0
#: Terms of the Bessel functions' series, enough for ``x`` up to 2.
TERMS = 12

DIAMETER_M = (0.001, 0.0025)
SPEED_M_S = (0.4, 2.0)
HEIGHT_M = (0.05, 1.0)
WAVE_RADII = (3.0, 20.0)
RIPPLE_M = (1e-9, 1e-4)

Mode = Literal["still", "push"]
Kind = Literal["drips", "whole", "own", "pushed"]


def _between(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Stream:
    """The tap: how thick the stream leaves it, how fast, how far it falls, left alone or pushed with one ripple."""

    diameter_m: float = 0.002
    speed_m_s: float = 0.5
    height_m: float = 0.3
    mode: Mode = "still"
    #: The pushed ripple's length at the tap, in the stream's radii, and its height.
    wave_radii: float = 9.0
    ripple_m: float = 1e-6

    def __post_init__(self) -> None:
        if not _between(self.diameter_m, DIAMETER_M):
            raise ValueError("a stream of 1 to 2.5 mm")
        if not _between(self.speed_m_s, SPEED_M_S):
            raise ValueError("a speed of 0.4 to 2 m/s at the tap")
        if not _between(self.height_m, HEIGHT_M):
            raise ValueError("a fall of 5 cm to 1 m")
        if self.mode not in ("still", "push"):
            raise ValueError("left alone or pushed")
        if not _between(self.wave_radii, WAVE_RADII):
            raise ValueError("a pushed ripple 3 to 20 radii long")
        if not _between(self.ripple_m, RIPPLE_M):
            raise ValueError("a pushed ripple 1 nm to 0.1 mm high")


@dataclass(frozen=True)
class StreamFigures:
    """What the page shows of a stream."""

    #: ``ρv₀²a₀/σ`` at the tap, and the water it lets through.
    weber: float
    flow_ml_s: float
    #: Rayleigh's fastest ripple and Plateau's shortest growing one, in radii.
    fastest: float
    threshold: float
    #: How long the fastest ripple at the tap takes to grow ``e``-fold.
    efold_s: float
    #: The height of the ripples the water makes by itself.
    thermal_m: float
    #: What becomes of the stream, and when and where the ripple that is first closes a neck.
    kind: Kind
    break_s: float
    break_m: float
    #: How often its height was multiplied by ``e`` on the way.
    efolds: float
    #: The stream's thickness there without the ripple.
    width_m: float
    #: That ripple's length in radii, at the tap and where the stream breaks.
    wave: float
    stretched: float
    drops_per_s: float
    drop_m: float
    #: The share of its skin the water is rid of as the stretch of one ripple becomes a drop.
    saved: float


def _ratio(x: float) -> float:
    """``I₁(x)/I₀(x)`` by the two series."""
    term, i0, i1 = 1.0, 0.0, 0.0
    for n in range(TERMS):
        i0 += term
        i1 += term * x / (2 * (n + 1))
        term *= x * x / (4 * (n + 1) ** 2)
    return i1 / i0


def growth(radii: float) -> float:
    """``ω·√(ρa³/σ)`` of a ripple ``radii`` long: naught for one shorter than the circumference."""
    if not (math.isfinite(radii) and radii > 0):
        raise ValueError("a ripple has a length")
    if radii <= THRESHOLD:
        return 0.0
    x = 2 * math.pi / radii
    return math.sqrt(x * _ratio(x) * (1 - x * x))


def fastest() -> float:
    """The length, in radii, at which :func:`growth` is greatest: where ``1/q − q = 2x/(1 − x²)`` with ``q = I₁/I₀``, by halving."""
    low, high = 0.5, 0.9
    for _ in range(50):
        x = (low + high) / 2
        q = _ratio(x)
        if 1 / q - q > 2 * x / (1 - x * x):
            low = x
        else:
            high = x
    return 4 * math.pi / (low + high)


def thermal_m() -> float:
    """``δ₀ = √(kT/(√8·π²·σ))``: the ripples of the water's own heat."""
    return math.sqrt(BOLTZMANN_J_K * ROOM_K / (math.sqrt(8) * math.pi**2 * WATER_N_M))


def _pace_s(stream: Stream) -> float:
    """``√(ρa₀³/σ)``: the time the surface tension needs at the tap's radius."""
    return math.sqrt(WATER_KG_M3 * (stream.diameter_m / 2) ** 3 / WATER_N_M)


def _gain(stream: Stream, wave: float, n: int) -> float:
    """What step ``n`` adds to ``ln s`` of a ripple ``wave`` radii long at the tap, the stream ``q`` times as fast by then."""
    q = 1 + G0 * (n + 0.5) * STEP * _pace_s(stream) / stream.speed_m_s
    return STEP * q**0.75 * growth(wave * q**1.5)


def _closes_s(stream: Stream, wave: float, needed: float, until: float) -> float | None:
    """When a ripple has grown by ``e^needed``, or None if not before ``until``."""
    step = STEP * _pace_s(stream)
    grown, n = 0.0, 0
    while n * step < until:
        more = _gain(stream, wave, n)
        if grown + more >= needed:
            return (n + (needed - grown) / more) * step
        grown += more
        n += 1
    return None


def _winner(stream: Stream) -> tuple[Mode, float, float, float]:
    """Whose ripple closes a neck first, its length at the tap, its growth ``ln(a₀/ε₀)`` and when."""
    radius = stream.diameter_m / 2
    needed = math.log(radius / thermal_m())
    low, high, by = TRIED
    best, first = low, LONGEST_S
    for tenths in range(low, high + 1, by):
        at = _closes_s(stream, tenths / 10, needed, first)
        if at is not None and at < first:
            best, first = tenths, at
    middle = best
    for tenths in range(max(low, middle - by + 1), middle + by):
        at = _closes_s(stream, tenths / 10, needed, first)
        if at is not None and at < first:
            best, first = tenths, at
    if stream.mode == "push":
        pushed = math.log(radius / stream.ripple_m)
        at = _closes_s(stream, stream.wave_radii, pushed, first)
        if at is not None and at < first:
            return "push", stream.wave_radii, pushed, at
    return "still", best / 10, needed, first


def course(stream: Stream) -> list[float]:
    """``ln s`` of the ripple that is first after every step, from its start until the neck has closed (naught): what the page draws."""
    _, wave, needed, at = _winner(stream)
    steps = math.ceil(at / (STEP * _pace_s(stream)))
    out = [-needed]
    for n in range(steps):
        out.append(min(0.0, out[-1] + _gain(stream, wave, n)))
    return out


def _kind(weber: float, break_m: float, stream: Stream, who: Mode) -> Kind:
    if weber < JETTING:
        return "drips"
    if break_m >= stream.height_m:
        return "whole"
    return "pushed" if who == "push" else "own"


def figures(stream: Stream) -> StreamFigures:
    """All the page shows of a stream."""
    a, v = stream.diameter_m / 2, stream.speed_m_s
    who, wave, needed, at = _winner(stream)
    faster = 1 + G0 * at / v
    stretched = wave * faster**1.5
    weber = WATER_KG_M3 * v * v * a / WATER_N_M
    break_m = v * at + G0 * at * at / 2
    best = fastest()
    return StreamFigures(
        weber=weber,
        flow_ml_s=math.pi * a * a * v * 1e6,
        fastest=best,
        threshold=THRESHOLD,
        efold_s=_pace_s(stream) / growth(best),
        thermal_m=thermal_m(),
        kind=_kind(weber, break_m, stream, who),
        break_s=at,
        break_m=break_m,
        efolds=needed,
        width_m=2 * a / math.sqrt(faster),
        wave=wave,
        stretched=stretched,
        drops_per_s=v / (wave * a),
        drop_m=(6 * wave) ** (1 / 3) * a,
        # A drop of radius r = (3λa²/4)^(1/3): 4πr² against the cylinder's 2πaλ.
        saved=1 - 2 * 0.75 ** (2 / 3) / stretched ** (1 / 3),
    )
