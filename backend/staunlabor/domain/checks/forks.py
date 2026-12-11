"""The balancing forks, checked: the common centre of mass of two forks and a
toothpick against the weighted average of their centres, the tilt at rest
against the plumb line through the rim, the hanging rest a valley of the
potential energy, the small swing against the compound pendulum's period, and
the toothpick burnt back to the rim as a negative mass.

By hand here, the engine's parts there: the hand takes each fork as one even
rod from its tines (its centre at the middle, about its end ``m·ℓ²/3``), the
engine as a head block and a handle rod, each about its own centre.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import balance_forks as engine

_SYSTEM = Source(
    cite="Wikipedia, “Center of mass”, §Definition, A system of particles",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="For a system of particles Pᵢ, i = 1, ..., n, the center of mass is defined as R = ∑ mᵢrᵢ / ∑ mᵢ, "
    "where mᵢ denotes the masses of the particles and rᵢ denotes the positions of the partices.",
)
_SHAPES = Source(
    cite="Wikipedia, “Center of mass”, §Determination, its opening and In two dimensions",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="In general, for any symmetry of a body, its center of mass will be a fixed point of that symmetry. … "
    "one can subdivide the complex shape into simpler, more elementary shapes, whose centers of mass are easy to "
    "find. If the total mass and center of mass can be determined for each area, then the center of mass of the "
    "whole is the weighted average of the centers.",
)
_PLUMB = Source(
    cite="Wikipedia, “Center of mass”, §Determination, In two dimensions, and §Center of gravity (figure)",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="An experimental method for locating the center of mass is to suspend the object from two different "
    "points, in series, and each time to drop a plumb line from the suspension point. The intersection of the two "
    "lines is the center of mass. … Diagram of an educational toy that balances on a point: The center of mass (C) "
    "settles below its support (P).",
)
_STABLE = Source(
    cite="Wikipedia, “Mechanical equilibrium”, §Stability, Potential energy stability test",
    url="https://en.wikipedia.org/wiki/Mechanical_equilibrium",
    quote="Second derivative > 0: The potential energy is at a local minimum. This is a stable equilibrium. The "
    "response to a small perturbation is forces that tend to restore the equilibrium.",
)
_COMPOUND = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Compound pendulum",
    url="https://en.wikipedia.org/wiki/Pendulum_(mechanics)",
    quote="A compound pendulum (or physical pendulum) is one where the rod is not massless, and may have extended "
    "size; that is, an arbitrarily shaped rigid body swinging by a pivot O. … The expression for α is of the same "
    "form as the conventional simple pendulum and gives a period of T = 2π √(I_O/(m g r⊕))",
)
_RODS = Source(
    cite="Wikipedia, “List of moments of inertia”, thin rod and thin rectangular plate",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin rod of length L and mass m, perpendicular to the axis of rotation, rotating about one end. "
    "I_end = 1/3 m L² … Thin rod of length L and mass m, perpendicular to the axis of rotation, rotating about its "
    "center. I_center = 1/12 m L² … Thin rectangular plate of height h, width w and mass m (Axis of rotation at the "
    "center) I_c = 1/12 m (h² + w²)",
)
_STEINER = Source(
    cite="Wikipedia, “Parallel axis theorem”, §Mass moment of inertia",
    url="https://en.wikipedia.org/wiki/Parallel_axis_theorem",
    quote="The parallel axis theorem states that if the body is made to rotate instead about a new axis z′, which is "
    "parallel to the first axis and displaced from it by a distance d, then the moment of inertia I with respect to "
    "the new axis is related to I_cm by I = I_cm + md².",
)
_HOLES = Source(
    cite="Wikipedia, “Center of mass”, §Determination, In two dimensions",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="If the total mass and center of mass can be determined for each area, then the center of mass of the "
    "whole is the weighted average of the centers. This method can even work for objects with holes, which can be "
    "accounted for as negative masses.",
)

#: The page's build: the joint 5 cm out from the rim, the forks 60° below the
#: toothpick; and the forks hanging straight down from it.
_BUILD = engine.ForkBalance()
_DOWN = engine.ForkBalance(angle_deg=90.0)


def _rod_centre(b: engine.ForkBalance) -> tuple[float, float]:
    """One fork's centre, the middle of an even rod from the tines at the
    joint, ``ℓ`` long, ``α`` below the toothpick, back towards the glass."""
    a = math.radians(b.angle_deg)
    half = b.fork.length_m / 2
    return b.crossing_m - half * math.cos(a), -half * math.sin(a)


def _stick(b: engine.ForkBalance, burnt: bool) -> tuple[float, float, float]:
    """The toothpick's mass, centre along it and length: from the joint back
    to its tip over the glass, or to the rim once burnt."""
    t = b.toothpick
    length = b.crossing_m if burnt else t.length_m
    return t.mass_kg * length / t.length_m, b.crossing_m - length / 2, length


def _centre_hand(b: engine.ForkBalance) -> tuple[float, float, float]:
    """``R = Σ mᵢrᵢ / Σ mᵢ`` over two forks and the toothpick: the mass and
    the centre's place along and across the toothpick."""
    fx, fz = _rod_centre(b)
    m_t, x_t, _ = _stick(b, b.burnt)
    m = 2 * b.fork.mass_kg + m_t
    return m, (2 * b.fork.mass_kg * fx + m_t * x_t) / m, 2 * b.fork.mass_kg * fz / m


def _distance_hand(b: engine.ForkBalance) -> float:
    _, x, z = _centre_hand(b)
    return math.hypot(x, z)


def _tilt_hand_deg(b: engine.ForkBalance) -> float:
    """Hung from the rim, the centre lies on the plumb line through it: the
    toothpick turns until the centre's place along it, ``x·cos θ + z·sin θ``,
    is nought, ``tan θ = x/(−z)``."""
    _, x, z = _centre_hand(b)
    return math.degrees(math.atan(x / -z))


def _stiffness_hand(b: engine.ForkBalance) -> float:
    """The potential ``V(θ) = m·g·h(θ)``; turned about the rim, the centre
    keeps its distance ``d``, ``h = −d·cos(θ − θ₀)``, and ``V''(θ₀) = m·g·d``."""
    m, x, z = _centre_hand(b)
    return m * G * math.hypot(x, z)


#: The second difference's step, rad: its truncation is ``δ²/12`` of the
#: curvature, 8 · 10⁻⁸; its rounding ``ε·h/δ²``, 10⁻¹¹.
_DELTA = 1e-3


def _stiffness_engine(b: engine.ForkBalance) -> float:
    """The engine's height of the centre above the rim, differenced twice
    about the engine's rest, times ``m·g``."""
    rest = engine.rest_tilt_rad(b)
    if rest is None:
        return math.nan
    h = [engine.centre_height_m(b, rest + k * _DELTA) for k in (-1, 0, 1)]
    return engine.mass_kg(b) * G * (h[0] - 2 * h[1] + h[2]) / _DELTA**2


def _inertia_hand(b: engine.ForkBalance) -> float:
    """About the rim: each fork a thin rod about its end at the joint,
    ``m·ℓ²/3``, moved to its centre and on to the rim by the parallel axes,
    its head's height as a plate's ``m_k·h²/12`` besides; the toothpick a thin
    rod about its middle, moved to the rim."""
    f = b.fork
    cx, cz = _rod_centre(b)
    rod = f.mass_kg * f.length_m**2 / 3 - f.mass_kg * (f.length_m / 2) ** 2 + f.mass_kg * (cx**2 + cz**2)
    head_kg = f.mass_kg * f.head_m / f.length_m
    plate = head_kg * f.head_height_m**2 / 12
    m_t, x_t, length = _stick(b, b.burnt)
    stick = m_t * length**2 / 12 + m_t * x_t**2
    return 2 * (rod + plate) + stick


def _period_hand_s(b: engine.ForkBalance) -> float:
    """``T = 2π·√(I_O/(m·g·r⊕))``, ``r⊕`` the centre's distance from the rim."""
    m, _, _ = _centre_hand(b)
    return 2 * math.pi * math.sqrt(_inertia_hand(b) / (m * G * _distance_hand(b)))


def _period_engine_s(b: engine.ForkBalance) -> float:
    period = engine.period_s(b)
    return math.nan if period is None else period


def _tilt_engine_deg(b: engine.ForkBalance) -> float:
    tilt = engine.figures(b).tilt_deg
    return math.nan if tilt is None else tilt


def _burnt_shift_hand_um(b: engine.ForkBalance) -> float:
    """The part of the toothpick over the glass taken away as a negative
    mass: ``R' = (m·R − m_in·r_in)/(m − m_in)``, the shift ``|R' − R|``."""
    m, x, z = _centre_hand(b)
    m_in = b.toothpick.mass_kg * (b.toothpick.length_m - b.crossing_m) / b.toothpick.length_m
    x_in = -(b.toothpick.length_m - b.crossing_m) / 2
    x_burnt = (m * x - m_in * x_in) / (m - m_in)
    z_burnt = m * z / (m - m_in)
    return math.hypot(x_burnt - x, z_burnt - z) * 1e6


def _burnt_shift_engine_um(b: engine.ForkBalance) -> float:
    whole = engine.centre_m(b)
    burnt = engine.centre_m(engine.ForkBalance(b.fork, b.toothpick, b.crossing_m, b.angle_deg, burnt=True))
    return math.dist(whole, burnt) * 1e6


def _setting(b: engine.ForkBalance, toothpick: str = "whole") -> dict[str, float | str]:
    """What the page's "Set it up" sets: where the forks hold the toothpick,
    their angle below it, and whether the toothpick is burnt back to the rim."""
    return {"crossing_m": b.crossing_m, "angle_deg": b.angle_deg, "toothpick": toothpick}


CASES: tuple[Case, ...] = (
    Case(
        key="centre",
        unit="cm",
        expected=lambda: _distance_hand(_BUILD) * 100,
        measured=lambda: engine.figures(_BUILD).distance_m * 100,
        # A head block and a handle rod of one weight per length sum to the
        # even rod exactly: rounding only.
        tolerance=1e-12,
        sources=(_SYSTEM, _SHAPES),
        setting=_setting(_BUILD),
    ),
    Case(
        key="rest_tilt",
        unit="°",
        expected=lambda: _tilt_hand_deg(_BUILD),
        measured=lambda: _tilt_engine_deg(_BUILD),
        # The same centre, by atan here and atan2 there: rounding only.
        tolerance=1e-12,
        sources=(_PLUMB,),
        derived=True,
        setting=_setting(_BUILD),
    ),
    Case(
        key="stable",
        unit="N·m/rad",
        expected=lambda: _stiffness_hand(_DOWN),
        measured=lambda: _stiffness_engine(_DOWN),
        # The second difference at a milliradian: 8 · 10⁻⁸ of truncation.
        tolerance=1e-6,
        sources=(_STABLE,),
        derived=True,
        setting=_setting(_DOWN),
    ),
    Case(
        key="period",
        unit="s",
        expected=lambda: _period_hand_s(_BUILD),
        measured=lambda: _period_engine_s(_BUILD),
        # Rods about an end here, about their centres there: rounding only.
        tolerance=1e-12,
        sources=(_COMPOUND, _RODS, _STEINER),
        derived=True,
        setting=_setting(_BUILD),
    ),
    Case(
        key="burnt",
        unit="µm",
        expected=lambda: _burnt_shift_hand_um(_BUILD),
        measured=lambda: _burnt_shift_engine_um(_BUILD),
        # A difference of two centres 9 cm from the rim, 35 µm apart: the
        # rounding of each, 10⁻¹⁷ m, is 10⁻¹² of the shift.
        tolerance=1e-9,
        sources=(_HOLES,),
        derived=True,
        setting=_setting(_BUILD, "burnt"),
    ),
)
