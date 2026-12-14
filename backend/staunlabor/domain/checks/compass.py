"""The compass needles, checked: a needle's field at a neighbour against the
dipole's, two needles side by side against the pair energy, the endless square
and triangular lattices' lowest energies against Batle & Ciftja's, and a lone
needle's swing in the Earth's field at Winterthur against the damped
oscillator's.

What is measured is what the page draws from: the engine's fields and energies
over every pair (``simulate/compass.ts`` is held to it bit for bit), its sum of
the endless lattices, and its time loop frame by frame. The expected values are
worked out here from the sources' formulas and numbers, written out again
rather than taken from the engine; the build (a needle's moment, inertia and
brake, the spacing) is the page's, which no source states.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import compass_needles as engine

_DIPOLE = Source(
    cite="Wikipedia, “Magnetic dipole”, §External magnetic field produced by a magnetic dipole moment",
    url="https://en.wikipedia.org/wiki/Magnetic_dipole",
    quote="The magnetic flux density (strength of the B-field) is then B(r) = ∇ × A = μ0/(4π) [3r(m·r)/r^5 − m/r^3]. "
    "… with the magnetic moment aligned with the z-axis, then the field strength can more simply be expressed as "
    "H(r) = |m|/(4π r^3) (2 cos θ r̂ + sin θ θ̂).",
)
_PAIR = Source(
    cite="Wikipedia, “Magnetic dipole–dipole interaction”, §In classical magnetostatics",
    url="https://en.wikipedia.org/wiki/Magnetic_dipole%E2%80%93dipole_interaction",
    quote="one dipole can interact with the field produced by the other such that the potential energy landscape is "
    "given by: U_ij = −m_i·B_j, … H = −μ0/(4π|r|^3) [3(m1·r̂)(m2·r̂) − m1·m2] − μ0 (2/3) m1·m2 δ(r)",
)
_BATLE_CITE = (
    "J. Batle and O. Ciftja, “Minimum and maximum energy for crystals of magnetic dipoles”, Sci. Rep. 10, 19113 (2020)"
)
_BATLE_URL = "https://doi.org/10.1038/s41598-020-76029-x"
_SQUARE = Source(
    cite=f"{_BATLE_CITE}, §Two-dimensional case, simple square lattice, Eqs. (4), (10) and (11)",
    url=_BATLE_URL,
    quote="the equilibrium configuration, for a fixed row j, is the one corresponding to θ = [(−1)^j − 1]π/2 for all "
    "dipoles in the i column. With other words, the x − y plane is divided in alternating stripes of dipoles, each "
    "stripe having all its dipoles pointing left or right. … {V = −2.54944 ± 4.386e − 008; S = 1.83867 ± 2.21e − 005; "
    "α = 1.16065 ± 0.002329}. … Energy is given in units of μ0μ²/(4πa³).",
)
_VORTEX = Source(
    cite="I. Stanković, M. Dašić, J. A. Otálora and C. García, “A platform for nanomagnetism – assembled "
    "ferromagnetic and antiferromagnetic dipolar tubes”, Nanoscale 10 (2018), §III A (arXiv:1808.10390)",
    url="https://doi.org/10.1039/C8NR06936K",
    quote="For square two dimensional lattice, similarly, there is a continuous degeneracy of its ground state … The "
    "ground states found are obviously antiferromagnetic, with the total dipole moment within the cell conserved and "
    "equal to zero. The most striking is the so-called vortex state for θ = π/4 with a fully enclosed circulation of "
    "the magnetic dipole moment within the unit cell. The ground state cohesive energy value is uAA ≃ −2.549459.",
)
_TRIANGULAR = Source(
    cite=f"{_BATLE_CITE}, §Two-dimensional case, hexagonal lattice, Eq. (12)",
    url=_BATLE_URL,
    quote="we obtain the following values for the fitting constants: {V = −2.75854 ± 8.223e − 009; S = 1.22402 ± "
    "7.662e −006; α = 3.30666 ± 0.001497}. … provide for the first time, to the best of our knowledge, the ground "
    "state energy value of a 2D hexagonal lattice, −2.75854 with exact decimal digits for this level of accuracy.",
)
_PARALLEL = Source(
    cite="P. Politi, M. G. Pini and R. L. Stamps, “Dipolar ground state of planar spins on triangular lattices”, "
    "Phys. Rev. B 73, 020405(R) (2006), abstract and p. 1 (arXiv:cond-mat/0510534)",
    url="https://doi.org/10.1103/PhysRevB.73.020405",
    quote="An infinite triangular lattice of classical dipolar spins is usually considered to have a ferromagnetic "
    "ground state. … ii) a vortex state is energetically favored in the thermodynamic limit of an infinite number "
    "of spins … Spin chains are ferromagnetically coupled in a triangular lattice and antiferromagnetically "
    "coupled in a square lattice.",
)
_WINTERTHUR = Source(
    cite="British Geological Survey, World Magnetic Model 2025 calculator, 47.5 °N, 8.72 °E, 0.44 km, 2026-12-14",
    url="https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=47.5&longitude=8.72&altitude=0.44"
    "&date=2026-12-14&format=json",
    quote='"model": "wmm", "model_revision": "2025" … "declination": {"units": "deg (east)", "value": 3.709} … '
    '"north-intensity": {"units": "nT", "value": 21464}, "east-intensity": {"units": "nT", "value": 1391} … '
    '"horizontal-intensity": {"units": "nT", "value": 21509}',
)
_COMPASS_SWING = Source(
    cite="University of Jyväskylä, DigiPhysLab, “Coupled compass oscillations”, student version (14.2.2023), p. 3",
    url="https://www.jyu.fi/sites/default/files/2023-06/Coupled%20compasses_Student_English.pdf",
    quote="𝜔0 is the fundamental frequency of the magnetic needle oscillating in the Earth's magnetic field described "
    "by the expression 𝜔0² = µ𝐵/𝐼 where µ is the magnetic moment of the needle, 𝐵 the horizontal component of the "
    "Earth's magnetic field, and 𝐼 the moment of inertia of the needle.",
)
_DAMPED = Source(
    cite="Wikipedia, “Harmonic oscillator”, §Damped harmonic oscillator",
    url="https://en.wikipedia.org/wiki/Harmonic_oscillator",
    quote='ω0 = √(k/m) is called the "undamped angular frequency of the oscillator", ζ = c/(2√(mk)) is called the '
    '"damping ratio". … The angular frequency of the underdamped harmonic oscillator is given by '
    "ω1 = ω0√(1 − ζ²)",
)

#: μ₀/(4π), T·m/A, and the calculator's horizontal field, T, written out again.
_MU0_4PI = 1e-7
_HORIZONTAL_T = 21509e-9

#: The page's build: a needle of 0.01 A·m², 2 cm and 0.1 g, its swing falling
#: to 1/e in a second, the needles 2.5 cm apart.
_M = 0.01
_INERTIA = 1e-4 * 0.02 * 0.02 / 12
_GAMMA = 2 * _INERTIA / 1.0
_A = 0.025

#: Where the triangular lattice's neighbour stands, up and to the right.
_SIXTY = (0.5, math.sqrt(3) / 2)


def _two(second: tuple[float, float], first_east: float, second_east: float) -> tuple[engine.Pairs, engine.Needles]:
    """Two needles at the page's spacing, the first at the centre pointing
    east or west, the second at ``second`` (in spacings)."""
    p = engine.place(((0.0, 0.0), second), _A)
    return p, engine.Needles((first_east, second_east), (0.0, 0.0), (0.0, 0.0))


def _field_engine_ut() -> float:
    """A needle at the centre pointing east: its field at the triangular
    lattice's neighbour 60° round, µT (the engine's field there, the Earth's
    taken off)."""
    p, needles = _two(_SIXTY, 1.0, 1.0)
    bx, by = engine.fields_t(p, needles.east, needles.north, None)
    return math.hypot(bx[1] - engine.FIELD_EAST_T, by[1] - engine.FIELD_NORTH_T) * 1e6


def _field_hand_ut() -> float:
    """|H|·μ₀ from the polar form: ``μ₀m/(4πr³)·√(4cos²θ + sin²θ)``, θ = 60°."""
    theta = math.radians(60)
    return _MU0_4PI * _M / _A**3 * math.sqrt(4 * math.cos(theta) ** 2 + math.sin(theta) ** 2) * 1e6


def _pair_engine_uj() -> float:
    """Two needles side by side (the second north of the first), both pointing
    east, then the second turned west: what turning it saves, µJ."""
    same_p, same = _two((0.0, 1.0), 1.0, 1.0)
    p, opposite = _two((0.0, 1.0), 1.0, -1.0)
    unit = engine.unit_j(_A) * 2 * 1e6
    return (engine.mutual_eps(same_p, same, _A) - engine.mutual_eps(p, opposite, _A)) * unit


def _pair_hand_uj() -> float:
    """``H = −μ₀/(4πr³)·[3(m₁·r̂)(m₂·r̂) − m₁·m₂]`` with ``m·r̂ = 0`` side by
    side: ``+μ₀m²/(4πr³)`` pointing the same way, ``−μ₀m²/(4πr³)`` opposite."""
    one = _MU0_4PI * _M * _M / _A**3
    return (one - (-one)) * 1e6


def _swing_engine_s() -> float:
    """One needle let go 2° east of where the field points, frame by frame:
    the mean time between its crossings of the field's direction, upwards,
    over the first four swings."""
    p = engine.place(((0.0, 0.0),), _A)
    ex, ny = engine.north_unit()
    off = math.radians(2)
    east = ex * math.cos(off) + ny * math.sin(off)
    north = -ex * math.sin(off) + ny * math.cos(off)
    needles = engine.Needles((east,), (north,), (0.0,))
    ups: list[float] = []
    last = east * ny - north * ex
    while len(ups) < 5:
        nxt = engine.advance(p, needles, engine.FRAME_S)
        side = nxt.east[0] * ny - nxt.north[0] * ex
        if last < 0 <= side:
            ups.append(needles.t + engine.FRAME_S * last / (last - side))
        needles, last = nxt, side
    return (ups[-1] - ups[0]) / (len(ups) - 1)


def _swing_hand_s() -> float:
    """``ω₀² = m·B/I``, ``ζ = γ/(2√(I·m·B))``, ``T = 2π/(ω₀√(1 − ζ²))``."""
    w0 = math.sqrt(_M * _HORIZONTAL_T / _INERTIA)
    zeta = _GAMMA / (2 * math.sqrt(_INERTIA * _M * _HORIZONTAL_T))
    return 2 * math.pi / (w0 * math.sqrt(1 - zeta * zeta))


def _setting(lattice: str, spacing_m: float = _A) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the lattice and the spacing."""
    return {"lattice": lattice, "spacing_m": spacing_m}


CASES: tuple[Case, ...] = (
    Case(
        key="field",
        unit="µT",
        expected=_field_hand_ut,
        measured=_field_engine_ut,
        # The same formula in other coordinates: only the last bits differ.
        tolerance=1e-12,
        sources=(_DIPOLE,),
        setting=_setting("triangular"),
    ),
    Case(
        key="pair",
        unit="µJ",
        expected=_pair_hand_uj,
        measured=_pair_engine_uj,
        tolerance=1e-12,
        sources=(_PAIR,),
        derived=True,
        setting=_setting("square"),
    ),
    Case(
        key="square",
        unit="ε",
        expected=lambda: -2.54944,
        measured=lambda: engine.lattice_energy_eps("square", "rows"),
        # The source's six digits leave ±2 · 10⁻⁶; the circle of 100
        # spacings, 2.3 · 10⁻⁶ off its value.
        tolerance=1e-5,
        sources=(_SQUARE, _VORTEX),
        setting=_setting("square"),
    ),
    Case(
        key="triangular",
        unit="ε",
        expected=lambda: -2.75854,
        measured=lambda: engine.lattice_energy_eps("triangular", "parallel"),
        # The sum to 100 spacings with the smooth sheet beyond: 3.2 · 10⁻⁶ off.
        tolerance=1e-5,
        sources=(_TRIANGULAR, _PARALLEL),
        setting=_setting("triangular"),
    ),
    Case(
        key="swing",
        unit="s",
        expected=_swing_hand_s,
        measured=_swing_engine_s,
        # The leapfrog step at the page's 3.3 ms shortens the swing by a part
        # in 10⁴ or less, the 2° swing's own lengthening (θ²/16, 7.6 · 10⁻⁵
        # at the start, less as it dies) adds a little: 2.7 · 10⁻⁵ in all.
        tolerance=1e-4,
        sources=(_COMPASS_SWING, _DAMPED, _WINTERTHUR),
        derived=True,
        setting=_setting("square", engine.MAX_SPACING_M),
    ),
)
