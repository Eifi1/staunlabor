"""The terrella, checked: the gyroradius at the globe's equator against the
cyclotron radius, the magnet's field on the globe against the dipole's, Störmer's
length against Shepherd & Kress's, the lowest latitude the page's electrons
strike against Störmer's boundary, and the speed at the end of the longest
flight against the speed it started with.

What is measured is what the page draws from: the engine's figures, its field
(which every step of every path uses) and its stream of electrons, flown step by
step as the port flies them (``simulate/terrella.ts`` is held to it bit for
bit). The expected values are worked out here from the sources' formulas, the
constants written out again rather than taken from the engine; the build (the
globe's size, the field at its equator, the electrons' energy) is the page's,
which no source states.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import terrella as engine

_CYCLOTRON = Source(
    cite="Wikipedia, “Cyclotron motion”, §Relativistic case",
    url="https://en.wikipedia.org/wiki/Cyclotron_motion",
    quote="For relativistic particles the classical equation needs to be interpreted in terms of particle momentum "
    "p=γmv: r_c = p⊥/(|q| B) = γ m v⊥/(|q| B) where γ is the Lorentz factor. This equation is correct also in the "
    "non-relativistic case.",
)
_KINETIC = Source(
    cite="Wikipedia, “Kinetic energy”, §Relativistic kinetic energy",
    url="https://en.wikipedia.org/wiki/Kinetic_energy",
    quote="E = γmc², where γ = 1/√(1 − v²/c²) and m is the object's (rest) mass, v speed, and c the speed of light in "
    "vacuum. … The kinetic energy can then be defined as the total energy minus the rest energy: (kinetic energy) = "
    "(energy) − (rest energy).",
)
_ELECTRON = Source(
    cite="NIST, The NIST Reference on Constants, Units and Uncertainty, CODATA 2022, “electron mass”",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?me",
    quote="electron mass Numerical value 9.109 383 7139 x 10⁻³¹ kg",
)
_DIPOLE = Source(
    cite="Wikipedia, “Magnetic dipole”, §External magnetic field produced by a magnetic dipole moment",
    url="https://en.wikipedia.org/wiki/Magnetic_dipole",
    quote="The magnetic flux density (strength of the B-field) is then B(r) = ∇ × A = μ0/(4π) [3r(m·r)/r^5 − m/r^3]. "
    "… with the magnetic moment aligned with the z-axis, then the field strength can more simply be expressed as "
    "H(r) = |m|/(4π r^3) (2 cos θ r̂ + sin θ θ̂).",
)
_SHEPHERD_CITE = (
    "S. G. Shepherd and B. T. Kress, “Störmer theory applied to magnetic spacecraft shielding”, Space Weather 5, "
    "S04001 (2007)"
)
_SHEPHERD_URL = "https://doi.org/10.1029/2006SW000273"
_LENGTH = Source(
    cite=f"{_SHEPHERD_CITE}, §2, Eq. (4)",
    url=_SHEPHERD_URL,
    quote="From equation (3), we see that the extent of the surface bounding the forbidden region for a given M is "
    "determined by the so-called rigidity of the particle R ≡ γmvc/q. The factor C_st ≡ √(Mqμ0/(4πγmv)) = "
    "√((M/R)(μ0c/4π)) (4) has the dimensions of length and is called the Störmer length.",
)
_BOUNDARY = Source(
    cite=f"{_SHEPHERD_CITE}, §2, Eq. (3)",
    url=_SHEPHERD_URL,
    quote="Störmer shows the existence of an inner forbidden region that a particle arriving from a large distance "
    "away cannot access. The boundary of this region is defined by the equation r = √(Mqμ0/(4πγmv)) · "
    "cos²λ/(1 + √(1 + cos³λ)), (3) where λ is the magnetic latitude (π/2 − θ) and r is the radial distance from "
    "the center of the dipole in spherical coordinates.",
)
_CONSTANT_SPEED = Source(
    cite=f"{_SHEPHERD_CITE}, §2",
    url=_SHEPHERD_URL,
    quote="While γ is more generally part of the derivative in equation (1), the Lorentz force in the case of a "
    "static magnetic field with no electric field is always perpendicular to the particle trajectory and the speed "
    "of the particle is therefore constant.",
)
_BORIS = Source(
    cite="Wikipedia, “Particle-in-cell”, §The particle mover",
    url="https://en.wikipedia.org/wiki/Particle-in-cell",
    quote="(v_{k+1/2} − v_{k−1/2})/Δt = q/m (E_k + (v_{k+1/2} + v_{k−1/2})/2 × B_k) … The equations of the Boris "
    "scheme which are substitute in the above equations are: x_{k+1} = x_k + Δt v_{k+1/2}, v_{k+1/2} = u′ + q′E_k, "
    "where u′ = u + (u + (u × h)) × s, u = v_{k−1/2} + q′E_k, h = q′B_k, s = 2h/(1 + h²), q′ = Δt·q/(2m).",
)

#: The constants, written out again: the elementary charge, C; the electron's
#: mass, kg (CODATA 2022); the speed of light, m/s; μ₀/(4π), T·m/A.
_E = 1.602176634e-19
_M = 9.1093837139e-31
_C = 299792458.0
_MU0_4PI = 1e-7

#: The page's build: a globe 10 cm across, 34 mT at its equator, electrons
#: of 1 keV; the stream's first 3000 electrons.
_A = 0.05
_B0 = 0.034
_ENERGY_EV = 1000.0
_ELECTRONS = 3000

#: The dipole case: the magnet tilted 30°, the field at 50° magnetic latitude.
_TILT_DEG = 30.0
_LATITUDE_DEG = 50.0


def _gamma_m_v(energy_ev: float) -> float:
    """``γ·m·v`` from the kinetic energy: ``γ = 1 + E_K/(mc²)``, ``v = c·√(1 − 1/γ²)``."""
    gamma = 1 + energy_ev * _E / (_M * _C * _C)
    return gamma * _M * _C * math.sqrt(1 - 1 / (gamma * gamma))


def _speed_hand_m_s(energy_ev: float) -> float:
    gamma = 1 + energy_ev * _E / (_M * _C * _C)
    return _C * math.sqrt(1 - 1 / (gamma * gamma))


def _moment(field_t: float) -> float:
    """The dipole's field on its equator at ``a`` is ``μ₀M/(4πa³)`` (θ = 90°)."""
    return field_t * _A**3 / _MU0_4PI


def _stormer_hand_m(energy_ev: float = _ENERGY_EV, field_t: float = _B0) -> float:
    """``C_st = √(M·q·μ₀/(4π·γmv))``."""
    return math.sqrt(_moment(field_t) * _E * _MU0_4PI / _gamma_m_v(energy_ev))


def _gyroradius_hand_mm() -> float:
    """``r_c = γmv/(|q|·B)`` across the field at the globe's equator."""
    return _gamma_m_v(_ENERGY_EV) / (_E * _B0) * 1000


def _dipole_point() -> tuple[float, float, float]:
    """On the globe at 50° magnetic latitude, in the plane of the tilt, on the
    side the north pole leans to, m."""
    tilt = math.radians(_TILT_DEG)
    colatitude = math.radians(90 - _LATITUDE_DEG)
    # The magnet's axis leans towards −x; turned from it by the colatitude, away from the stream.
    angle = tilt - colatitude
    return -_A * math.sin(angle), 0.0, _A * math.cos(angle)


def _dipole_engine_mt() -> float:
    t = engine.Terrella(tilt_deg=_TILT_DEG)
    return math.hypot(*engine.field_t(t, _dipole_point())) * 1000


def _dipole_hand_mt() -> float:
    """``μ₀|m|/(4πr³)·√(4cos²θ + sin²θ)``, θ from the magnet's axis."""
    theta = math.radians(90 - _LATITUDE_DEG)
    return _MU0_4PI * _moment(_B0) / _A**3 * math.sqrt(4 * math.cos(theta) ** 2 + math.sin(theta) ** 2) * 1000


@cache
def _flights() -> tuple[engine.Flight, ...]:
    """The page's first 3000 electrons, flown."""
    return engine.stream(engine.Terrella(), engine.SEED, 0, _ELECTRONS)


def _ring_engine_deg() -> float:
    lowest = engine.lowest_latitude_deg(engine.Terrella(), _flights())
    if lowest is None:
        raise ValueError("no electron of the stream struck the globe")
    return lowest


def _ring_hand_deg() -> float:
    """Where Störmer's boundary, Eq. (3), meets the globe: the latitude at which
    ``C_st·cos²λ/(1 + √(1 + cos³λ))`` falls to ``a``, found by halving."""
    c_st = _stormer_hand_m()

    def forbidden(lat_deg: float) -> bool:
        c = math.cos(math.radians(lat_deg))
        return c_st * c * c / (1 + math.sqrt(1 + c**3)) > _A

    return bisect(forbidden, 0.0, 90.0, 60)


def _speed_engine_mm_s() -> float:
    """The longest flight's last direction, a unit vector at the start, times
    the speed it started with: what is left of the speed, Mm/s."""
    longest = max(_flights(), key=lambda flight: flight.steps)
    ux, uy, uz = longest.direction
    return math.sqrt(ux * ux + uy * uy + uz * uz) * engine.speed_m_s(_ENERGY_EV) / 1e6


def _setting(tilt_deg: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the field, the energy and the tilt."""
    return {"field_t": _B0, "energy_ev": _ENERGY_EV, "tilt_deg": tilt_deg}


CASES: tuple[Case, ...] = (
    Case(
        key="gyroradius",
        unit="mm",
        expected=_gyroradius_hand_mm,
        measured=lambda: engine.figures(engine.Terrella()).gyroradius_m * 1000,
        # The same relativity in other variables: only the last bits differ.
        tolerance=1e-12,
        sources=(_CYCLOTRON, _KINETIC, _ELECTRON),
        setting=_setting(),
    ),
    Case(
        key="dipole",
        unit="mT",
        expected=_dipole_hand_mt,
        measured=_dipole_engine_mt,
        tolerance=1e-12,
        sources=(_DIPOLE,),
        setting=_setting(_TILT_DEG),
    ),
    Case(
        key="stormer",
        unit="cm",
        expected=lambda: _stormer_hand_m() * 100,
        measured=lambda: engine.figures(engine.Terrella()).stormer_m * 100,
        tolerance=1e-12,
        sources=(_LENGTH, _DIPOLE, _KINETIC),
        setting=_setting(),
    ),
    Case(
        key="ring",
        unit="°",
        expected=_ring_hand_deg,
        measured=_ring_engine_deg,
        # One-sided: no strike lies below the boundary, and the lowest of the
        # first 3000 electrons' 40 strikes lies 1.3° (3.1 %) above it.
        tolerance=0.05,
        sources=(_BOUNDARY, _LENGTH),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="speed",
        unit="Mm/s",
        expected=lambda: _speed_hand_m_s(_ENERGY_EV) / 1e6,
        measured=_speed_engine_mm_s,
        # A rotation each step, rounded each step: 6 · 10⁻¹⁶ after 3161 steps.
        tolerance=1e-12,
        sources=(_BORIS, _CONSTANT_SPEED, _KINETIC),
        derived=True,
        setting=_setting(),
    ),
)
