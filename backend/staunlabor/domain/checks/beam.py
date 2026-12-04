"""The bent electron beam, checked: the page's traced circle against CODATA's
``e/m`` by the fine-beam tube's own formula, the coils' field in the middle
against Helmholtz's, the circle's radius at a stated voltage and field, a
turned gun's helix against its pitch, the magnet's two poles far off against
the dipole, and the speed the magnetic force leaves alone.

The page draws the browser port (``simulate/beam.ts``), held to this engine by
``engine-cases.json``. What is measured here is what the page shows: the
traced beam (:func:`trace`), the coils' field and the circle's radius as its
figures give them (:func:`figures`), the magnet's field (:func:`magnet_field_t`).
The expected values are worked out here from the sources' formulas, with the
sources' own constants: CODATA's quotient ``e/m`` and Wikipedia's
``μ₀ = 4π·10⁻⁷``, which CODATA 2022's differs from by 1.3·10⁻¹⁰.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import beam as engine

_CODATA = Source(
    cite="NIST, The NIST Reference on Constants, Units and Uncertainty, CODATA 2022, "
    "“electron charge to mass quotient”",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?esme",
    quote="electron charge to mass quotient Numerical value -1.758 820 008 38 x 10¹¹ C kg⁻¹ Standard uncertainty "
    "0.000 000 000 55 x 10¹¹ C kg⁻¹ … Source: 2022 CODATA recommended values",
)
_TELTRON = Source(
    cite="Wikipedia, “Teltron tube”, §Determination of the specific electron charge",
    url="https://en.wikipedia.org/wiki/Teltron_tube",
    quote="The determination of the velocity is performed using the energy conservation law e U = ½ m v² "
    "This is finally followed by e/m = 2U/(r² B²)",
)
_HELMHOLTZ = Source(
    cite="Wikipedia, “Helmholtz coil”, §Mathematics and §Derivation",
    url="https://en.wikipedia.org/wiki/Helmholtz_coil",
    quote="If the radius is R, the number of turns in each coil is n and the current through the coils is I, then "
    "the magnetic field B at the midpoint between the coils will be given by B = (4/5)^(3/2) μ₀nI/R, where μ₀ is "
    "the permeability of free space (4π × 10⁻⁷ T·m/A). … Start with the formula for the on-axis field due to a "
    "single wire loop which is itself derived from the Biot–Savart law: B₁(x) = μ₀IR²/(2(R²+x²)^(3/2))",
)
_RADIUS = Source(
    cite="Wikipedia, “Cyclotron motion”, lead",
    url="https://en.wikipedia.org/wiki/Cyclotron_motion",
    quote="For a particle with charge q and mass m initially moving with speed v⊥ perpendicular to the direction "
    "of a uniform magnetic field B, the cyclotron radius is: r_c = m v⊥/(|q| B)",
)
_HELIX = Source(
    cite="Wikipedia, “Cyclotron motion”, §Cyclotron frequency",
    url="https://en.wikipedia.org/wiki/Cyclotron_motion",
    quote="The time it takes the particle to complete one revolution, called the period, can be calculated to be "
    "T_c = 2π r_c/v⊥. … That is, in the direction parallel to the magnetic field, the motion is uniform, whereas "
    "in the plane perpendicular to the magnetic field the movement is circular. The sum of these two motions "
    "gives a trajectory in the shape of a helix.",
)
_DIPOLE = Source(
    cite="Wikipedia, “Magnetic dipole”, lead and §External magnetic field produced by a magnetic dipole moment",
    url="https://en.wikipedia.org/wiki/Magnetic_dipole",
    quote="All magnets can be described as being a magnetic dipole for sufficiently large distances from the "
    "magnet. … The 'ideal' magnetic dipole then is modeled by shrinking the distance between the poles while "
    "increasing the magnetic pole strength such that product of the two (the magnetic dipole moment) remains at "
    "the given value for that dipole. … The magnetic flux density (strength of the B-field) is then "
    "B(r) = ∇×A = (μ₀/4π)[3r(m·r)/r⁵ − m/r³].",
)
_NO_WORK = Source(
    cite="Wikipedia, “Lorentz force”, §Definition and properties, Point particle",
    url="https://en.wikipedia.org/wiki/Lorentz_force",
    quote="While the magnetic force affects the direction of a particle's motion, it does no mechanical work on "
    "the particle. … Here, the magnetic term vanishes because a vector is always perpendicular to its cross "
    "product with another vector; the scalar triple product v·(v × B) is zero.",
)

#: CODATA 2022's quotient, without its sign, and Wikipedia's μ₀, written out
#: again from their sources rather than taken from the engine.
_E_OVER_M = 1.75882000838e11
_MU0 = 4 * math.pi * 1e-7

#: The exhibit's tube: 130 turns of 15 cm radius, a bulb 16 cm across, the
#: gun's hole 5 cm below its middle; 200 V and 1.5 A.
_TUBE = engine.Tube()
#: The magnet as the page holds it, and held 30 cm off the glass.
_MAGNET = engine.Magnet()
_FAR = engine.Magnet(gap_m=0.3)
#: Steps a turn in the coils' even field: the circle's top is half of them.
_TURN = 240


def _helmholtz_t(turns: int, current_a: float, radius_m: float) -> float:
    """``B = (4/5)^(3/2)·μ₀·n·I/R``, as the source prints it."""
    return (4 / 5) ** 1.5 * _MU0 * turns * current_a / radius_m


def _speed(voltage_v: float) -> float:
    """``e·U = ½·m·v²`` for ``v``."""
    return math.sqrt(2 * _E_OVER_M * voltage_v)


def _traced_e_over_m() -> float:
    """The fine-beam tube's measurement, on the page's traced beam: the
    circle's diameter from the gun's hole to its top (its 120th step), and
    ``e/m = 2U/(r²B²)`` with the page's field."""
    beam = engine.trace(_TUBE)
    diameter = beam.y_m[_TURN // 2] - beam.y_m[0]
    r = diameter / 2
    return 2 * _TUBE.voltage_v / (r * r * engine.coil_field_t(_TUBE) ** 2)


def _traced_pitch_cm() -> float:
    """How far the turned gun's beam has gone along the field after one turn,
    on the page's trace (its 240th step), in cm."""
    beam = engine.trace(engine.Tube(tilt_deg=10.0))
    return (beam.z_m[_TURN] - beam.z_m[0]) * 100


def _pitch_hand_cm() -> float:
    """The speed along the field, ``v·sin β``, for one period
    ``T = 2π·r/v⊥ = 2π/((e/m)·B)``, in cm."""
    field = _helmholtz_t(130, 1.5, 0.15)
    return _speed(200.0) * math.sin(math.radians(10.0)) * 2 * math.pi / (_E_OVER_M * field) * 100


def _radius_hand_cm() -> float:
    """``r = m·v/(e·B)`` at 100 V and 1 A, ``v`` from ``e·U = ½·m·v²``, in cm."""
    return _speed(100.0) / (_E_OVER_M * _helmholtz_t(130, 1.0, 0.15)) * 100


def _magnet_middle() -> tuple[float, float, float]:
    """The far magnet's middle: the glass at its axis, ``√(R² − x² − y²)`` in
    front of the beam's plane, then the gap and half its length."""
    x, y = _FAR.x_m, _FAR.y_m
    glass = math.sqrt(0.08**2 - x * x - y * y)
    return x, y, glass + _FAR.gap_m + _FAR.length_m / 2


def _dipole_hand_ut() -> float:
    """The dipole's field at the gun's hole, its moment towards the glass
    (north in), by the source's formula, in µT."""
    mx, my, mz = _magnet_middle()
    x, y, z = 0.0 - mx, -0.05 - my, 0.0 - mz
    m = (0.0, 0.0, -_FAR.moment_a_m2)
    r = math.sqrt(x * x + y * y + z * z)
    dot = m[0] * x + m[1] * y + m[2] * z
    b = [_MU0 / (4 * math.pi) * (3 * c * dot / r**5 - mc / r**3) for c, mc in zip((x, y, z), m, strict=True)]
    return math.sqrt(sum(c * c for c in b)) * 1e6


def _poles_ut() -> float:
    """The page's magnet, two poles, at the gun's hole, in µT."""
    hole, _ = engine.gun(_TUBE)
    b = engine.magnet_field_t(engine.poles(_TUBE, _FAR), *hole)
    return math.sqrt(sum(c * c for c in b)) * 1e6


def _setting(
    voltage_v: float = 200.0,
    current_a: float = 1.5,
    tilt_deg: float = 0.0,
    magnet: str = "none",
    gap_m: float = _MAGNET.gap_m,
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the voltage, the current, how far the
    gun is turned, and the magnet ("none", "north" or "south" towards the
    glass) where the page holds it, so far off the glass."""
    return {
        "voltage_v": voltage_v,
        "current_a": current_a,
        "tilt_deg": tilt_deg,
        "magnet": magnet,
        "magnet_x_m": _MAGNET.x_m,
        "magnet_y_m": _MAGNET.y_m,
        "gap_m": gap_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="charge_to_mass",
        unit="C/kg",
        expected=lambda: _E_OVER_M,
        measured=_traced_e_over_m,
        # The traced circle's top against the formula's: 1.3·10⁻¹⁰ over half a
        # turn of Runge–Kutta, 2.7·10⁻¹⁰ in e/m.
        tolerance=1e-8,
        sources=(_CODATA, _TELTRON),
        setting=_setting(),
    ),
    Case(
        key="helmholtz",
        unit="mT",
        expected=lambda: _helmholtz_t(130, 2.0, 0.15) * 1000,
        measured=lambda: engine.coil_field_t(engine.Tube(current_a=2.0)) * 1000,
        # The two loops' fields added up against the closed form; μ₀ is
        # CODATA 2022's on the page, 4π·10⁻⁷ in the source: 1.3·10⁻¹⁰.
        tolerance=1e-9,
        sources=(_HELMHOLTZ,),
        setting=_setting(current_a=2.0),
    ),
    Case(
        key="radius",
        unit="cm",
        expected=_radius_hand_cm,
        measured=lambda: (engine.figures(engine.Tube(voltage_v=100.0, current_a=1.0)).radius_m or 0.0) * 100,
        # As above: μ₀.
        tolerance=1e-9,
        sources=(_RADIUS, _TELTRON, _HELMHOLTZ),
        derived=True,
        setting=_setting(voltage_v=100.0, current_a=1.0),
    ),
    Case(
        key="pitch",
        unit="cm",
        expected=_pitch_hand_cm,
        measured=_traced_pitch_cm,
        # As above: μ₀; along the field the speed does not change.
        tolerance=1e-8,
        sources=(_HELIX, _TELTRON, _HELMHOLTZ),
        derived=True,
        setting=_setting(tilt_deg=10.0),
    ),
    Case(
        key="dipole",
        unit="µT",
        expected=_dipole_hand_ut,
        measured=_poles_ut,
        # Two poles 6 cm apart seen from 39 cm: 1.2 % over the dipole, the
        # ``ℓ²/(2r²)`` a finite magnet keeps.
        tolerance=0.02,
        sources=(_DIPOLE,),
        setting=_setting(current_a=0.0, magnet="north", gap_m=_FAR.gap_m),
    ),
    Case(
        key="no_work",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.trace(_TUBE, engine.Magnet(north_in=False)).speed_share,
        # Runge–Kutta keeps the speed to 1.5·10⁻⁹ over the 276 steps.
        tolerance=1e-6,
        sources=(_NO_WORK,),
        setting=_setting(magnet="south"),
    ),
)
