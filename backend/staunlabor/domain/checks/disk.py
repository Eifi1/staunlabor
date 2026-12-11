"""Euler's disk, checked: the steady motion's whirr against ``Ω² = 4g/(a·α)``,
the energy against ``(3/2)·M·g·a·α``, the tilt's and the whirr's fall to the
end against Moffatt's exponents 1/3 and −1/6, the time until it lies flat
against his ``t₀ = α₀³·M/(2π·μ·a)``, and the lift-off against his ``τ``.

The module is the page's name (``disk``), as the fingerprint looks a check up
by it; the engine it measures is ``experiments/euler_disk.py``. What is
measured is what the page shows through its port (``simulate/disk.ts``): the
state at a time and the figures. The expected values are worked here from the
sources' formulas with the disc's own inputs, never from the engine's; the
lift-off is measured from the engine's tilt alone, by its second difference,
where the centre's fall speeds up at ``g``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import euler_disk as engine

_WIKI = "https://en.wikipedia.org/wiki/Euler%27s_Disk"
_BILDSTEN = "https://arxiv.org/abs/gr-qc/0102046"
_BILDSTEN_CITE = (
    "L. Bildsten, “Dissipation for Euler’s Disk and a Desktop Demonstration of Coalescing Neutron Stars”, "
    "arXiv:gr-qc/0102046 (2001), published as Phys. Rev. E 66, 056309 (2002)"
)
_THORNE = "https://arxiv.org/abs/2603.14520"
_THORNE_CITE = (
    "B. G. Thorne, A. Zareei, K. Mahadevan, S. M. Rubinstein, A. Amir, “Air Drag Controls the Finite-Time "
    "Singularity of Euler’s Disk”, arXiv:2603.14520 (2026)"
)

_STEADY = Source(
    cite=f"{_BILDSTEN_CITE}, §II",
    url=_BILDSTEN,
    quote="For small angles α between the base and disk, the frequency of wobble is Ω² = 4g/aα",
)
_STEADY_EXACT = Source(
    cite=f"{_THORNE_CITE}, Eq. (1)",
    url=_THORNE,
    quote="In the frictionless limit, a disk rolling about its center of mass has long been understood. "
    "Conservation of angular momentum yields a relation between the precession frequency of the point of contact "
    "Ω and the tilt angle θ: Ω² sin θ = 4g/R, (1) where R is the disk radius and g is the gravitational acceleration",
)
_STEADY_WIKI = Source(
    cite="Wikipedia, “Euler’s Disk”, §Physics, “Steady motion with the disk center at rest”, Eq. 2",
    url=_WIKI,
    quote="k = 1/2 for a disk with mass concentrated at the rim, k = 1/4 for a uniform disk (like Euler disk) "
    "[…] Plugging ω = −Ω sin α into equation (1) finally gets Ω² = g/(ak sin α)",
)
_TOY = Source(
    cite=f"{_BILDSTEN_CITE}, §I and Eq. (4)",
    url=_BILDSTEN,
    quote="Moffatt showed that a source of damping for “Euler’s disk” […] is viscous dissipation in the air flowing "
    "between the disk (of radius a = 3.75 cm) and the base it is oscillating upon at frequency Ω (see Figure 1 of "
    "Moffatt 2000). […] for the designed toy with M = 400 g.",
)
_ENERGY = Source(
    cite=f"{_BILDSTEN_CITE}, §II",
    url=_BILDSTEN,
    quote="The energy of the disk (of mass M) is E = 3Mgaα/2",
)
_ENERGY_SHARE = Source(
    cite=f"{_THORNE_CITE}, Eq. (2)",
    url=_THORNE,
    quote="The corresponding energy balance yields the dissipation rate Ė = (3/2)mgRθ̇, (2) where m is the mass of "
    "the disk. Here, 1/3 of the energy is kinetic, consistent with the virial theorem.",
)
_ENERGY_WIKI = Source(
    cite="Wikipedia, “Euler’s Disk”, §Physics, “Steady motion with the disk center at rest”",
    url=_WIKI,
    quote="E = Mga sin α + ½kMa²ω² = Mga sin α + ½Mka² (g sin α)/(ak) = (3/2)Mga sin α",
)
_MOFFATT = Source(
    cite=f"{_THORNE_CITE}, Eq. (3)",
    url=_THORNE,
    quote="Moffatt went on to suggest that the energy dissipation is due to viscous air drag in the thin gap beneath "
    "the disk, Φ_gap = πηgR²/θ², where η is the air viscosity. Substitution into Eq. 2 and integrating yields a "
    "power-law behavior Ω⁻² ∝ θ = A(t_f − t)ⁿ, (3) where A = (2πηR/m)^(1/3), n = 1/3 and t_f − t denotes the "
    "approximate time remaining before the disk stops.",
)
_WHIRR_WIKI = Source(
    cite="Wikipedia, “Euler’s Disk”, §Research, Moffatt",
    url=_WIKI,
    quote="Moffatt also showed that, if t₀ − t > τ, the finite-time singularity in Ω is given by Ω ∼ (t₀ − t)^(−1/6).",
)
_WHIRR_BILDSTEN = Source(
    cite=f"{_BILDSTEN_CITE}, Eq. (5)",
    url=_BILDSTEN,
    quote="For α > α_c the frequency should scale as Ω ∝ (t_c − t)^(−2/9), (5) different than Moffatt’s scaling, "
    "which had an exponent of −1/6.",
)
_WHIRR_RELATION = Source(
    cite=f"{_THORNE_CITE}, on Fig. 2",
    url=_THORNE,
    quote="This also confirms that the tilt-angle and frequency exponents are related by n_Ω = −n_θ/2.",
)
_STOP = Source(
    cite="Wikipedia, “Euler’s Disk”, §Research, Moffatt",
    url=_WIKI,
    quote="Using the above notation, the total spinning/rolling time is: t₀ = α₀³M/(2πμa) where α₀ is the initial "
    "inclination of the disk, measured in radians.",
)
_AIR = Source(
    cite="Wikipedia, “Viscosity”, §Air",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="Among the many possible approximate formulas for the temperature dependence (see Temperature dependence "
    "of viscosity), one is: η_air = 2.791 × 10⁻⁷ × T^0.7355 which is accurate in the range −20 °C to 400 °C. For "
    "this formula to be valid, the temperature must be given in kelvins; η_air then corresponds to the viscosity "
    "in Pa·s.",
)
_LIFT_OFF = Source(
    cite="Wikipedia, “Euler’s Disk”, §Research, Moffatt",
    url=_WIKI,
    quote="The singularity that this implies is not realized in practice, because the magnitude of the vertical "
    "acceleration cannot exceed the acceleration due to gravity (the disk loses contact with its support surface). "
    "Moffatt goes on to show that the theory breaks down at a time τ before the final settling time t₀, given by "
    "τ ≃ [(2a/9g)³ 2πμa/M]^(1/5) where a is the radius of the disk, g is the acceleration due to Earth's gravity, "
    "μ the dynamic viscosity of air, and M the mass of the disk.",
)
_LIFT_OFF_STUDENT = Source(
    cite="J. Bland-Hawthorn, R. Sudiwala, “Student project: Of spinning coins and merging black holes”, "
    "arXiv:1611.00070 (2016), §3, Eq. (19)",
    url="https://arxiv.org/abs/1611.00070",
    quote="Moffatt (2000) observes that the size of the vertical acceleration |aα̈| cannot exceed g such that the "
    "above formula breaks down at time τ before t₀ such that τ ≈ (2a/9g)^(3/5) (2πµa/M)^(1/5) (19)",
)
_PHYSICS_WORLD = Source(
    cite="Physics World, “The physics of a spinning coin” (20 April 2000)",
    url="https://physicsworld.com/a/the-physics-of-a-spinning-coin/",
    quote="It turned out that the theory broke down when the vertical acceleration of the disk exceeded the "
    "acceleration due to gravity. Moffatt calculated that this happened when the coin was rotating at about 100 "
    "times per second.",
)

#: The toy from 10°, as the page starts; from 5°; and a disc of 2.5 cm, the toy scaled.
_TOY_DISC = engine.scaled(0.0375, 10.0)
_TOY_LOW = engine.scaled(0.0375, 5.0)
_SMALL = engine.scaled(0.025, 10.0)

#: Where the exponents are read off: 10 s and 10 ms before the disc lies flat,
#: both before the lift-off, a decade and a half of ``(t₀ − t)`` apart, and three.
_FAR_S, _NEAR_S = 10.0, 0.01


def _setting(d: engine.Disc) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the disc's size, its mass with it, and the start tilt."""
    return {"radius_m": d.radius_m, "mass_kg": d.mass_kg, "tilt_deg": d.tilt_deg}


def _alpha0(d: engine.Disc) -> float:
    return d.tilt_deg * math.pi / 180


def _steady_hand(d: engine.Disc) -> float:
    """Bildsten's ``Ω² = 4g/(a·α)`` at the start tilt, as the frequency ``Ω/2π``."""
    return math.sqrt(4 * G / (d.radius_m * _alpha0(d))) / (2 * math.pi)


def _energy_hand(d: engine.Disc) -> float:
    """``E = 3·M·g·a·α/2``."""
    return 3 * d.mass_kg * G * d.radius_m * _alpha0(d) / 2


def _slope(d: engine.Disc, key: str) -> float:
    """The page's tilt or whirr at ``_FAR_S`` and ``_NEAR_S`` before ``t₀``: the
    slope of its logarithm against the logarithm of the time left."""
    t0 = engine.figures(d).stop_s
    # 10 ms before the end is still before the lift-off, 1.5 ms for the toy.
    far, near = engine.state(d, t0 - _FAR_S), engine.state(d, t0 - _NEAR_S)
    return math.log(getattr(far, key) / getattr(near, key)) / math.log(_FAR_S / _NEAR_S)


def _stop_hand(d: engine.Disc) -> float:
    """Wikipedia's ``t₀ = α₀³·M/(2π·μ·a)``, ``μ`` the air's at 20 °C by the
    "Viscosity" article's formula, rounded to the three figures the engine takes."""
    mu = round(2.791e-7 * 293.15**0.7355, 7)
    return _alpha0(d) ** 3 * d.mass_kg / (2 * math.pi * mu * d.radius_m)


def _lift_off_hand(d: engine.Disc) -> float:
    """Wikipedia's ``τ = [(2a/9g)³·2π·μ·a/M]^(1/5)``."""
    mu = round(2.791e-7 * 293.15**0.7355, 7)
    return ((2 * d.radius_m / (9 * G)) ** 3 * 2 * math.pi * mu * d.radius_m / d.mass_kg) ** 0.2


def _fall(d: engine.Disc, t: float) -> float:
    """``a·|α̈|`` from the engine's tilt alone: its second difference over
    steps of a thousandth of the time left."""
    h = 1e-3 * (engine.figures(d).stop_s - t)
    return d.radius_m * abs(engine.tilt_rad(d, t + h) - 2 * engine.tilt_rad(d, t) + engine.tilt_rad(d, t - h)) / h**2


def _lift_off_page(d: engine.Disc) -> float:
    """How long before ``t₀`` the centre's fall, read off the engine's tilt,
    speeds up at ``g``: halved 60 times between the start and a microsecond
    before the end."""
    t0 = engine.figures(d).stop_s
    reached = bisect(lambda t: _fall(d, t) < G, 0.0, t0 - 1e-6, 60)
    return t0 - reached


CASES: tuple[Case, ...] = (
    Case(
        key="steady",
        unit="Hz",
        expected=lambda: _steady_hand(_TOY_DISC),
        measured=lambda: engine.state(_TOY_DISC, 0.0).whirr_rad_s / (2 * math.pi),
        # The same small-tilt formula on both sides: rounding. The exact
        # steady motion (Ω² sin α = 4g/a) is 0.25 % faster at 10°; the words say so.
        tolerance=1e-12,
        sources=(_STEADY, _STEADY_EXACT, _STEADY_WIKI, _TOY),
        setting=_setting(_TOY_DISC),
    ),
    Case(
        key="energy",
        unit="J",
        expected=lambda: _energy_hand(_TOY_DISC),
        measured=lambda: engine.figures(_TOY_DISC).energy_j,
        # The engine adds height and motion, the motion from the whirr: rounding.
        tolerance=1e-12,
        sources=(_ENERGY, _ENERGY_SHARE, _ENERGY_WIKI, _TOY),
        setting=_setting(_TOY_DISC),
    ),
    Case(
        key="tilt_law",
        unit="",
        expected=lambda: 1 / 3,
        measured=lambda: _slope(_TOY_DISC, "tilt_rad"),
        # A power law read off at two points: rounding in the cube root and the logarithms.
        tolerance=1e-9,
        sources=(_MOFFATT,),
        setting=_setting(_TOY_DISC),
    ),
    Case(
        key="whirr_law",
        unit="",
        expected=lambda: -1 / 6,
        measured=lambda: _slope(_TOY_DISC, "whirr_rad_s"),
        tolerance=1e-9,
        sources=(_WHIRR_WIKI, _WHIRR_BILDSTEN, _WHIRR_RELATION),
        setting=_setting(_TOY_DISC),
    ),
    Case(
        key="stop",
        unit="s",
        expected=lambda: _stop_hand(_TOY_LOW),
        measured=lambda: engine.figures(_TOY_LOW).stop_s,
        tolerance=1e-12,
        sources=(_STOP, _AIR, _MOFFATT, _TOY),
        setting=_setting(_TOY_LOW),
    ),
    Case(
        key="lift_off",
        unit="s",
        expected=lambda: _lift_off_hand(_SMALL),
        measured=lambda: _lift_off_page(_SMALL),
        # The second difference over a thousandth of the time left is off by
        # about (h/s)²·(5/3)(8/3)/12 = 3.7·10⁻⁷ of the fall, 2.2·10⁻⁷ of τ.
        tolerance=1e-5,
        sources=(_LIFT_OFF, _LIFT_OFF_STUDENT, _PHYSICS_WORLD, _AIR),
        setting=_setting(_SMALL),
    ),
)
