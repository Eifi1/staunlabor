"""Faraday's waves (the page ``faradaywaves``): a dish of liquid shaken up and down, and the standing ripples that swing at half its beat.

**Which ripple** (:func:`figures`). In the dish's own frame the weight of the liquid swells and shrinks with the shaking,
``g + a·cos Ωt``, and the height ``ζ`` of a ripple with the wave number ``k`` obeys a damped Mathieu equation (Benjamin and Ursell 1954,
as quoted by Terwagne and Bush, arXiv:1106.6348, eq. (8) and (12); Müller et al., arXiv:patt-sol/9610006, eq. (4))::

    ζ'' + 2σ·ζ' + [ω₀² + a·k·tanh(kh)·cos Ωt]·ζ = 0,   ω₀² = tanh(kh)·(g·k + T·k³/ρ)

Of all ripples a wide dish offers, the one grows first that swings by itself at half the beat, ``ω = Ω/2``.

**Friction** (:func:`_friction`). Müller et al.'s expansion for a thin liquid, their eq. (6), with ``ε = ν·k²/ω``: the boundary layer at the
bottom, the bulk and the boundary layer at the surface. Its imaginary part gives the damping ``σ = ½·ω·Im X``. Its real part would
shift the ripple's own swing (their eq. (10)); it is left out: against the full reckoning for deep oil it shortens the ripple too much, by
a tenth at 0.3 cm²/s and 60 shakes a second, where the plain ``ω₀ = ω`` is within a hundredth.

**How hard** (:func:`threshold_g`). Their eq. (9): ``a_c = 2ω²·coth(kh)·Im X/k``, the same as Clamond and Rajchenbach's ``F = 4σ/ω`` (30th
International Workshop on Water Waves and Floating Bodies, 2015). Above it the ripple grows as ``e^{rt}`` with ``r = σ·(a/a_c − 1)`` (their
eigenvalue ``−σ + F·ω/4`` with the ripple in tune), below it fades. For the thinner oil it comes within 5 % of what Kudrolli and Gollub
measured (:data:`READ_OFF`); against the full reckoning for deep oil it is up to 8 % low for the thicker one.

**Why half the beat** (:func:`gain`, derived). The added weight ``a·cos Ωt`` gives the ripple power as ``−cos Ωt·ζ·ζ'``: it gives while the
ripple falls back to the flat under more weight and climbs away from it under less. A ripple at half the beat that lags 45° of its own swing is fed at every
moment; at any other share of the beat giving and taking cancel.

**The pattern** (:func:`pattern`) is not the model's: it is what A. Kudrolli and J. P. Gollub, Physica D 97, 133 (1996), Table 1, saw just
above the threshold in silicone oil, 3 mm deep. For water it is Rayleigh's two sets of ridges at right angles (Phil. Mag. 16, 50 (1883)), seen
at 31 shakes a second; at other beats the page assumes them.

**What it leaves out.** The theory is of the first order: small ripples, a thin liquid, shaking not far above the threshold. How high the
ripples get in the end it does not say: :func:`swell` stops at a height the page has chosen. Left out as well: the wall and the wave it
sends in, a film on the water, drops that fly off, the disorder of stronger shaking, and very thin layers, in which the ripple can swing at the
full beat (Müller et al.).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: The liquids: viscosity/density, m²/s, and surface tension/density, m³/s². Water at 20 °C; two silicone oils of 0.1 and 0.3 cm²/s, two of
#: Kudrolli and Gollub's, their tension and density those of Müller et al.'s oil (19.8 mN/m, 0.929 g/cm³), as the former do not give them.
LIQUIDS: dict[str, tuple[float, float]] = {
    "water": (1.0016e-3 / 998.2, 72.8e-3 / 998.2),
    "thin": (0.1e-4, 19.8e-3 / 929.0),
    "thick": (0.3e-4, 19.8e-3 / 929.0),
}
#: The threshold of the thinner oil, 3 mm deep: shakes a second and g, read by the site off Kudrolli and Gollub's Fig. 2, to some 3 %.
READ_OFF = ((20.0, 0.38), (40.0, 0.74), (60.0, 1.41), (100.0, 3.30))
#: The bounds: shakes a second, the depth, mm, the shaking's highest acceleration in g.
HZ = (20.0, 100.0)
DEPTH_MM = (2.0, 10.0)
SHAKE_G = (0.05, 15.0)
#: The wave numbers searched, 1/m, and the halvings that place one.
WAVE_NUMBERS = (10.0, 20000.0)
HALVINGS = 60
#: The trembling that is always there, from which ripples start and to which they fade, as a share of the height at which the page stops
#: their growth (both chosen).
REST = 0.05
#: The ripple's lag at which the shaking feeds it best, rad: 45° (derived).
LAG = math.pi / 4


@dataclass(frozen=True)
class Setup:
    #: ``water``, ``thin`` or ``thick`` (the two oils).
    liquid: str = "water"
    #: Full up-and-down shakes of the dish a second.
    hz: float = 60.0
    depth_mm: float = 3.0
    #: The highest acceleration of the dish, in g.
    shake_g: float = 0.5

    def __post_init__(self) -> None:
        if self.liquid not in LIQUIDS:
            raise ValueError("liquid must be water, thin or thick")
        for name, (lowest, highest) in (("hz", HZ), ("depth_mm", DEPTH_MM), ("shake_g", SHAKE_G)):
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class RippleFigures:
    #: From ridge to ridge, mm.
    wave_mm: float
    #: Full swings of the ripple a second: half the shakes.
    ripple_hz: float
    #: The least shaking at which it grows, g.
    threshold_g: float
    #: What friction alone takes: the height falls as ``e^{−σt}``, 1/s.
    damping_s: float
    #: ``r``: the height goes as ``e^{rt}``, 1/s; below naught it fades.
    growth_s: float
    #: Shakes in which the height doubles, or halves where it fades; none exactly at the threshold.
    double_shakes: float | None
    #: How far the dish moves from its middle, mm.
    stroke_mm: float
    pattern: str


def free_hz(liquid: str, wave_mm: float, depth_mm: float) -> float:
    """The swings a second of a ripple left to itself, without friction: ``ω₀/2π``."""
    k = 2000 * math.pi / wave_mm
    return math.sqrt(_free(LIQUIDS[liquid][1], k, depth_mm / 1000)) / (2 * math.pi)


def _free(tension: float, k: float, depth_m: float) -> float:
    """``ω₀² = tanh(kh)·(g·k + T·k³/ρ)``."""
    return math.tanh(k * depth_m) * (G0 * k + tension * k**3)


def _friction(viscosity: float, k: float, depth_m: float, omega: float) -> float:
    """Müller et al.'s ``Im X`` at the ripple's own swing, eq. (6): at the bottom, in the bulk, at the surface."""
    eps = viscosity * k * k / omega
    tanh = math.tanh(k * depth_m)
    coth = 1 / tanh
    bottom = math.sqrt(eps / 2) / (math.sinh(k * depth_m) * math.cosh(k * depth_m))
    surface = eps**1.5 / (2 * math.sqrt(2)) * (-15 * tanh + 5 * coth + 2 * coth**3)
    return bottom + eps * (3 + coth**2) + surface


def _in_tune(liquid: str, hz: float, depth_m: float) -> float:
    """The wave number whose own swing is half the beat: ``ω₀ = ω = Ω/2``."""
    tension = LIQUIDS[liquid][1]
    omega = math.pi * hz
    low, high = WAVE_NUMBERS
    for _ in range(HALVINGS):
        k = (low + high) / 2
        low, high = (k, high) if _free(tension, k, depth_m) < omega**2 else (low, k)
    return (low + high) / 2


def _limit(liquid: str, hz: float, depth_m: float, k: float) -> tuple[float, float]:
    """The damping ``σ = ½·ω·Im X``, 1/s, and the threshold ``a_c = 4σω/(k·tanh kh)``, g."""
    omega = math.pi * hz
    damping = omega * _friction(LIQUIDS[liquid][0], k, depth_m, omega) / 2
    return damping, 4 * damping * omega / (k * math.tanh(k * depth_m)) / G0


def threshold_g(liquid: str, hz: float, depth_mm: float) -> float:
    """The least shaking at which ripples grow, g."""
    depth_m = depth_mm / 1000
    return _limit(liquid, hz, depth_m, _in_tune(liquid, hz, depth_m))[1]


def pattern(liquid: str, hz: float) -> str:
    """What was seen just above the threshold: Kudrolli and Gollub's Table 1 for the oils, Rayleigh's squares for water."""
    if liquid == "water":
        return "squares"
    if hz < 25:
        return "hexagons"
    return "stripes" if liquid == "thick" and hz > 50 else "squares"


def figures(s: Setup) -> RippleFigures:
    """The page's numbers for ``s``."""
    depth_m = s.depth_mm / 1000
    k = _in_tune(s.liquid, s.hz, depth_m)
    damping, limit = _limit(s.liquid, s.hz, depth_m, k)
    growth = damping * (s.shake_g / limit - 1)
    return RippleFigures(
        wave_mm=2000 * math.pi / k,
        ripple_hz=s.hz / 2,
        threshold_g=limit,
        damping_s=damping,
        growth_s=growth,
        double_shakes=None if growth == 0 else math.log(2) * s.hz / abs(growth),
        stroke_mm=1000 * s.shake_g * G0 / (2 * math.pi * s.hz) ** 2,
        pattern=pattern(s.liquid, s.hz),
    )


def swell(s: Setup, growth_s: float, height: float, shakes: float) -> float:
    """How high the ripples swing ``shakes`` shakes after they swung ``height`` high, both as shares of the height at which the page stops
    them."""
    if not (REST <= height <= 1 and shakes >= 0):
        raise ValueError(f"height must be {REST:g} to 1 and shakes naught or more")
    return min(1.0, max(REST, height * math.exp(min(10.0, growth_s * shakes / s.hz))))


def dish(shakes: float) -> float:
    """Where the dish is, −1 (lowest, the liquid heaviest) to 1."""
    return -math.cos(2 * math.pi * shakes)


def ripple(beat_share: float, shakes: float) -> float:
    """Where a ripple that swings at ``beat_share`` of the beat is after ``shakes`` shakes, −1 to 1: ``cos(ωt + 45°)``."""
    return math.cos(2 * math.pi * beat_share * shakes + LAG)


def gain(beat_share: float, shakes: float) -> float:
    """What the shaking gives such a ripple (above naught) or takes from it at this moment, −1 to 1: ``cos Ωt·sin(2ωt + 90°)``, the added
    weight times the ripple's fall."""
    return -dish(shakes) * math.sin(4 * math.pi * beat_share * shakes + 2 * LAG)
