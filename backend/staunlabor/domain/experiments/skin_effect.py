"""Current runs on the outside (the page ``hollowwire``): a thick bar with alternating current in it, and beside it the same bar with its middle
drilled out. How is the current spread over the cross-section, and what does the hole cost?

**The model.** A long, straight, round conductor that is not magnetic, alone in space, at 20 °C. The changing current has a changing magnetic field
in and around it, and that induces a voltage that holds the current back, most in the middle. Together with Ohm's law the current density ``J``
obeys ``J″ + J′/r = (2i/δ²)·J`` (Wikipedia, "Skin effect", §Round wire, with ``k² = −2i/δ²``), where the skin depth is ``δ = √(ρ/(π·f·µ₀))``.
Measured in skin depths, ``x = r/δ``, no metal and no frequency is left in it: ``J′ = Q/x``, ``Q′ = 2i·x·J``. At the axis, and at the wall of
the hole, no field crosses, so ``Q = 0`` there; the total current is ``Q/(2i)`` at the surface, up to a factor.

**How it is solved** (:func:`march`). Runge and Kutta's classical method from the axis, or from the hole, out to the surface, in steps of a fortieth
of a skin depth or finer. What lies deeper than 30 skin depths is left empty: the density there is under a billionth of a thousandth of the surface's.

**The resistance.** The voltage along the surface over the current, its part in step: ``Re(i·X²·J/Q)`` times that of the solid bar with direct
current, ``X`` being the bar's radius in skin depths. The same number holds for the bar with a hole, so the two compare directly.

**Sources.** Wikipedia, "Skin effect" and "Litz wire"; Bureau of Standards, Circular 74, "Radio Instruments and Measurements" (2nd ed. 1924), whose
tables 17 and 20 give the resistance of round wires and of thin tubes. Resistivities at 20 °C: Wikipedia, "Electrical resistivity and conductivity".

**Left out.** The conductor the current comes back in and any other near it, which push the current to one side (the proximity effect); the metal's
warming, with which it conducts worse; magnetic metals such as iron, whose skin is much thinner; strands, bends and joints.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The magnetic constant, V·s/(A·m), and the metals' resistivity at 20 °C, Ω·m.
MU_0 = 4e-7 * math.pi
METALS = {"copper": 1.68e-8, "aluminium": 2.82e-8}

#: The integration's step and the fewest steps; how deep it starts at most, and how deep the drawing shows, all in skin depths.
STEP = 0.025
LEAST_STEPS = 200
DEEPEST = 30.0
SHOWN = 8.0
#: The drawing's layers.
LAYERS = 40

#: The sliders' ends.
DIAMETER_MM = (1.0, 60.0)
FREQUENCY_HZ = (1.0, 1e6)
HOLE_PCT = (0, 95)


@dataclass(frozen=True)
class Setup:
    """The bar's diameter, mm; the current's frequency, Hz; the hole's diameter as a share of the bar's, %; the metal."""

    diameter_mm: float = 50.0
    frequency_hz: float = 50.0
    hole_pct: int = 0
    metal: str = "copper"

    def __post_init__(self) -> None:
        if not DIAMETER_MM[0] <= self.diameter_mm <= DIAMETER_MM[1]:
            raise ValueError(f"the diameter, mm, must be {DIAMETER_MM[0]:g} to {DIAMETER_MM[1]:g}")
        if not FREQUENCY_HZ[0] <= self.frequency_hz <= FREQUENCY_HZ[1]:
            raise ValueError("the frequency, Hz, must be 1 to a million")
        if (
            isinstance(self.hole_pct, bool)
            or not isinstance(self.hole_pct, int)
            or not HOLE_PCT[0] <= self.hole_pct <= HOLE_PCT[1]
        ):
            raise ValueError(f"the hole, %, must be a whole number from {HOLE_PCT[0]} to {HOLE_PCT[1]}")
        if self.metal not in METALS:
            raise ValueError("the metal is copper or aluminium")


@dataclass(frozen=True)
class HollowwireFigures:
    """``skin_mm``: the skin depth. ``wall_mm``: the wall that the hole leaves. ``saved``: the share of the metal drilled out. ``middle``: the
    solid bar's current density on its axis, as a share of its surface's (amplitudes). ``solid_times``: the solid bar's resistance over its
    own with direct current. ``hollow_share``: the drilled bar's resistance over the solid one's, both at this frequency."""

    skin_mm: float
    wall_mm: float
    saved: float
    middle: float
    solid_times: float
    hollow_share: float


def skin_m(s: Setup) -> float:
    """``δ = √(ρ/(π·f·µ₀))``."""
    return math.sqrt(METALS[s.metal] / (math.pi * s.frequency_hz * MU_0))


def march(radius: float, hole: float) -> list[tuple[float, complex, complex]]:
    """``(x, J, Q)`` at every step from the hole's edge (or the axis, or 30 skin depths down) to the surface; ``radius`` and ``hole`` are radii in
    skin depths, and ``J`` is 1 where it starts."""
    start = max(hole, radius - DEEPEST)
    steps = max(LEAST_STEPS, math.ceil((radius - start) / STEP))
    h = (radius - start) / steps

    def slopes(x: float, j: complex, q: complex) -> tuple[complex, complex]:
        return (q / x if x > 0 else 0j), 2j * x * j

    j, q = 1 + 0j, 0j
    path = [(start, j, q)]
    for k in range(steps):
        x = start + k * h
        j1, q1 = slopes(x, j, q)
        j2, q2 = slopes(x + h / 2, j + h / 2 * j1, q + h / 2 * q1)
        j3, q3 = slopes(x + h / 2, j + h / 2 * j2, q + h / 2 * q2)
        j4, q4 = slopes(x + h, j + h * j3, q + h * q3)
        j += h / 6 * (j1 + 2 * j2 + 2 * j3 + j4)
        q += h / 6 * (q1 + 2 * q2 + 2 * q3 + q4)
        path.append((x + h, j, q))
    return path


def times_direct(radius: float, hole: float) -> float:
    """The resistance over that of the *solid* bar with direct current: ``Re(i·X²·J/Q)`` at the surface."""
    _, j, q = march(radius, hole)[-1]
    return (1j * radius * radius * j / q).real


def steady_share(hole_pct: int) -> float:
    """With direct current: the drilled bar's resistance over the solid one's, ``1/(1 − h²)``, the metal that is left."""
    return 1 / (1 - (hole_pct / 100) ** 2)


def curve(s: Setup) -> list[float]:
    """:attr:`HollowwireFigures.hollow_share` for a hole of 0, 1, 2 … 95 % of the bar."""
    radius = s.diameter_mm / 2000 / skin_m(s)
    solid = times_direct(radius, 0.0)
    return [times_direct(radius, pct / 100 * radius) / solid for pct in range(HOLE_PCT[0], HOLE_PCT[1] + 1)]


def layers(s: Setup, hole_pct: int) -> list[tuple[float, float, float]]:
    """The current density in :data:`LAYERS` steps from inside to the surface: the radius as a share of the bar's, and the density's two parts, in
    step with the whole current and a quarter of a cycle off it, as shares of the surface's amplitude."""
    radius = s.diameter_mm / 2000 / skin_m(s)
    path = march(radius, hole_pct / 100 * radius)
    last = len(path) - 1
    deep = min(last, math.ceil(SHOWN * last / (radius - path[0][0])))
    _, surface, q = path[last]
    current = q / 2j
    turn = current.conjugate() / abs(current) / abs(surface)
    shown = [path[last - deep + k * deep // LAYERS] for k in range(LAYERS + 1)]
    return [(x / radius, (j * turn).real, (j * turn).imag) for x, j, _ in shown]


def figures(s: Setup) -> HollowwireFigures:
    skin = skin_m(s)
    radius = s.diameter_mm / 2000 / skin
    share = s.hole_pct / 100
    path = march(radius, 0.0)
    solid = times_direct(radius, 0.0)
    return HollowwireFigures(
        skin_mm=1000 * skin,
        wall_mm=s.diameter_mm / 2 * (1 - share),
        saved=share * share,
        # Beyond 30 skin depths the model leaves the middle empty.
        middle=1 / abs(path[-1][1]) if radius <= DEEPEST else 0.0,
        solid_times=solid,
        hollow_share=times_direct(radius, share * radius) / solid,
    )
