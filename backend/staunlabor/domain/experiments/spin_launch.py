"""A sling into space: an arm spins a load in a vacuum, faster and faster, and lets go.

The page is ``spinlaunch``. SpinLaunch, a company, tested such a machine 33 m across and planned one of 100 m
(Aerospace Testing International, 13 April 2022): 2.1 km/s at the tip and some 10,000 g (Wikipedia, "SpinLaunch"), an
arm of 45 m, a load of 11,200 kg let go at 35 degrees (a school team's report,
team 1187, NZ Engineering Science Competition 2022, University of Auckland). What is modelled is the arm, the load's own
weight on it and the flight after the release.

**The turning.** The load runs on a circle of the arm's length ``R`` at the speed ``v``: ``n = v/(2πR)`` turns a second,
``a = v²/R`` towards the middle, a pull of ``m·v²/R`` on the tip of the arm.

**The arm** must hold the load and itself. Drawn to the stress ``σ/S`` everywhere (its strength over a safety factor), the
section ``A`` a distance ``r`` out obeys ``(σ/S)·dA/dr = −ρ·A·ω²·r``, so ``A(r) = A(R)·e^((v² − (ωr)²)/v_c²)`` with
the material's own speed ``v_c = √(2σ/(Sρ))``; summed up, its mass is ``m·√π·u·e^(u²)·erf(u)``, ``u = v/v_c``
(:func:`arm_loads`; US patent 6,290,186, eq. 1 and 2, gives both). The length has dropped out. An arm as thick all along
weighs ``m·2u²/(1 − u²)`` and cannot turn faster than ``v_c`` at any thickness: "the maximum speed at which an untapered
cable can rotate without breaking" (Howe, arXiv:1805.06438).

**The flight** (:func:`fly`) goes in the plane of the throw round a ball-shaped earth that does not turn: its pull
``GM/r²`` and the air's braking ``ρv²/(2B)``, ``B = m/(c_d·A)``, in an air that thins evenly with the height, constants
and air from ``reentry_heating.py``. Classical Runge-Kutta steps, short in the thick air, of a second above it. The drag
coefficient is assumed (:data:`DRAG`), the load's width too: no source gives either.

**What it leaves out.** The counterweight's own arm (this one's twin, or a shorter and heavier one), the resin that binds
the fibres, how the load is fastened, the arm's bending and ringing after the release; the heat at the nose; the speed
of sound in the drag; wind and the turning of the earth; and the rocket that has to do the rest of the way into an orbit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4
from staunlabor.domain.experiments.reentry_heating import EARTH_M, EARTH_M3_S2, G0, SCALE_M, air_kg_m3

#: What the arm can be made of: tensile strength, Pa, and density, kg/m³. Steel (maraging, 18Ni(350)), a composite of
#: carbon fibres and epoxy, and Toray's T1100G carbon fibre alone from Wikipedia's "Specific strength"; Spectra 2000, a
#: polyethylene fibre, from US patent 6,290,186.
MATERIALS: dict[str, tuple[float, float]] = {
    "steel": (2.45e9, 8200.0),
    "composite": (1.24e9, 1580.0),
    "spectra": (3.25e9, 970.0),
    "carbon": (7.0e9, 1790.0),
}
#: The load's drag coefficient: assumed, a slim body far above the speed of sound.
DRAG = 0.15
#: Where space begins by the Kármán line, m, and the speed that stays in an orbit near the ground, m/s.
SPACE_M = 100_000.0
ORBIT_M_S = 7_800.0
#: The steps: a second at most, and below this height, m, no more than this share of a scale height or of the braking.
STEP_S = 1.0
THICK_M = 150_000.0
SHARE = 0.1
#: The arm's mass is an integral, summed by Simpson's rule in so many panels.
PANELS = 400
#: Each setting's least and greatest.
BOUNDS: dict[str, tuple[float, float]] = {
    "speed_m_s": (300, 6000),
    "arm_m": (5, 100),
    "safety": (1, 4),
    "mass_kg": (100, 20_000),
    "width_m": (0.3, 1.5),
    "angle_deg": (20, 90),
}


@dataclass(frozen=True)
class Sling:
    #: v: how fast the tip runs when it lets go, m/s; R: the arm's length, m.
    speed_m_s: float = 2_100.0
    arm_m: float = 45.0
    #: What the arm is made of, and how many times stronger it is than it needs to be.
    material: str = "carbon"
    safety: float = 2.0
    #: The load: its mass, kg, and its width, m.
    mass_kg: float = 11_200.0
    width_m: float = 1.0
    #: How steeply it flies off, degrees above the horizontal.
    angle_deg: float = 35.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low} to {high}")
        if self.material not in MATERIALS:
            raise ValueError(f"the arm is one of {', '.join(MATERIALS)}")


def limit_m_s(material: str, safety: float) -> float:
    """``v_c = √(2σ/(Sρ))``: the tip speed at which an arm as thick all along breaks under itself alone."""
    strength, density = MATERIALS[material]
    return math.sqrt(2 * strength / (safety * density))


def thickness(share: float, u: float) -> float:
    """``A(r)/A(R) = e^(u²·(1 − (r/R)²))``: the arm's section at ``share`` of its length out, over its tip's."""
    return math.exp(u * u * (1 - share * share))


def arm_loads(u: float) -> float:
    """``√π·u·e^(u²)·erf(u)``: the mass of the arm that holds a load at ``u`` times ``v_c``, in loads. It is
    ``2u²·∫(A(r)/A(R))·dr/R``, summed along the arm by Simpson's rule."""
    total = thickness(0.0, u) + thickness(1.0, u)
    for k in range(1, PANELS):
        total += (4 if k % 2 else 2) * thickness(k / PANELS, u)
    return 2 * u * u * total / (3 * PANELS)


def even_loads(u: float) -> float | None:
    """``2u²/(1 − u²)``: the same for an arm as thick all along; ``None`` where none holds."""
    return 2 * u * u / (1 - u * u) if u < 1 else None


@dataclass(frozen=True)
class Flight:
    """The way of the load, a point a step: when, s, how far over the ground, m, how high, m; and its highest point, m."""

    time_s: list[float]
    along_m: list[float]
    height_m: list[float]
    top_m: float


def fly(s: Sling, air: bool) -> Flight:
    """From the ground back to the ground, with the air or without."""
    load = s.mass_kg / (DRAG * math.pi * s.width_m**2 / 4)

    def rates(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        x, up, vx, vy = y
        r = math.hypot(x, up)
        pull = EARTH_M3_S2 / r**3
        braking = air_kg_m3(r - EARTH_M) * math.hypot(vx, vy) / (2 * load) if air else 0.0
        return vx, vy, -pull * x - braking * vx, -pull * up - braking * vy

    angle = math.radians(s.angle_deg)
    y: tuple[float, ...] = (0.0, EARTH_M, s.speed_m_s * math.cos(angle), s.speed_m_s * math.sin(angle))
    t, height, top = 0.0, 0.0, 0.0
    times, along, heights = [0.0], [0.0], [0.0]
    while True:
        speed = math.hypot(y[2], y[3])
        step = STEP_S
        if height < THICK_M:
            step = min(step, SHARE * SCALE_M / speed)
            if air:
                step = min(step, SHARE * 2 * load / (air_kg_m3(height) * speed))
        after = rk4(rates, t, y, step)
        rises, rose = (_rising(state) for state in (after, y))
        if rose > 0 >= rises:
            # The highest point lies between two steps: a parabola through the climb's end.
            top = height + rose * rose * step / (2 * (rose - rises))
        higher = math.hypot(after[0], after[1]) - EARTH_M
        ground = EARTH_M * math.atan2(after[0], after[1])
        if higher <= 0:
            part = height / (height - higher)
            times.append(t + part * step)
            along.append(along[-1] + part * (ground - along[-1]))
            heights.append(0.0)
            return Flight(times, along, heights, top)
        y, t, height = after, t + step, higher
        times.append(t)
        along.append(ground)
        heights.append(height)


def _rising(y: tuple[float, ...]) -> float:
    """How fast the height grows, m/s."""
    return (y[0] * y[2] + y[1] * y[3]) / math.hypot(y[0], y[1])


@dataclass(frozen=True)
class SpinlaunchFigures:
    #: Turns a second, and the load's weight on the arm: as a multiple of its own and in newtons.
    turns_s: float
    load_g: float
    pull_n: float
    #: v_c, and v over it.
    limit_m_s: float
    share: float
    #: The arm's section at the axle over its tip's, its mass in loads and in kg, and an even arm's in loads.
    hub: float
    arm_loads: float
    arm_kg: float
    even_loads: float | None
    #: v²/2, J/kg, and the shares of an orbit's speed and energy.
    energy_j_kg: float
    orbit_speed: float
    orbit_energy: float
    #: The highest points with and without the air, m, whether the first is in space, how far, m, and how long, s.
    top_m: float
    free_top_m: float
    in_space: bool
    along_m: float
    lasts_s: float


def figures(s: Sling, flight: Flight, free: Flight) -> SpinlaunchFigures:
    """The page's numbers for ``s`` and its flights with and without the air."""
    v = s.speed_m_s
    limit = limit_m_s(s.material, s.safety)
    u = v / limit
    loads = arm_loads(u)
    return SpinlaunchFigures(
        turns_s=v / (2 * math.pi * s.arm_m),
        load_g=v * v / s.arm_m / G0,
        pull_n=s.mass_kg * v * v / s.arm_m,
        limit_m_s=limit,
        share=u,
        hub=thickness(0.0, u),
        arm_loads=loads,
        arm_kg=loads * s.mass_kg,
        even_loads=even_loads(u),
        energy_j_kg=v * v / 2,
        orbit_speed=v / ORBIT_M_S,
        orbit_energy=(v / ORBIT_M_S) ** 2,
        top_m=flight.top_m,
        free_top_m=free.top_m,
        in_space=flight.top_m >= SPACE_M,
        along_m=flight.along_m[-1],
        lasts_s=flight.time_s[-1],
    )
