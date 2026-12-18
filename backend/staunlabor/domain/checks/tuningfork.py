"""The tuning fork's pure tone, checked: the page's fork's tone against the
tuning fork's formula with the clamped beam's tabled root; the clang's tone over
the fundamental against the tabled roots and Russell's 6.26; the clang's node
along the tine against the tabled shape (derived) and Russell's "roughly
one-fourth of the tine length from the free end"; the fundamental's decay time
against ``τ = 2Q/ω`` with a fork's ``Q`` of about 1000; and, close to the fork,
the linear quadrupole's quiet direction and how much quieter it is across the
tines than along them, against Russell's 54° and 5 dB at ``kr = 0.39``.

The plan's references were written from memory. Rossing, Russell & Brown
(*Am. J. Phys.* 60, 620, 1992) could not be read beyond their abstract, which
names the cantilever model and the linear quadrupole but no decay times: the
decay is Wikipedia's ``Q`` of a fork, the same for every mode (assumed). The
row's "silent along 45° directions" did not hold: Russell (2000) shows that
45° is the lateral quadrupole's, a misreading of the fork; the linear
quadrupole is quiet at about 54° close by and across the tines far off.

There is no time loop: the page draws the browser port
(``simulate/tuningfork.ts``), held to this engine by ``engine-cases.json``;
what is measured here is the engine the port copies: :func:`frequency_hz`,
:func:`ratio`, :func:`nodes`, :func:`decay_s`, :func:`quietest_deg` and
:func:`pattern`. The expected values are the sources' rounded roots and
formulas worked by hand, or the figures the sources state.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tuning_fork as engine

_URL_BEAM = "https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory"
_CITE_BEAM = (
    "Wikipedia, “Euler–Bernoulli beam theory”, §Dynamic beam equation, Free vibration, “Example: Cantilevered beam”"
)
_URL_FORK = "https://en.wikipedia.org/wiki/Tuning_fork"
_URL_RUSSELL = "https://doi.org/10.1119/1.1286661"
_CITE_RUSSELL = (
    "D. A. Russell, “On the sound field radiated by a tuning fork”, Am. J. Phys. 68 (12), 1139–1145 (2000), "
    "from the author's copy (acs.psu.edu/drussell/Publications/TuningFork.pdf)"
)
_URL_TODAY = "https://doi.org/10.1121/AT.2020.16.2.48"
_CITE_TODAY = "D. A. Russell, “The Tuning Fork: An Amazing Acoustics Apparatus”, Acoustics Today 16 (2), 48–55 (2020)"

_ROOTS = Source(
    cite=_CITE_BEAM,
    url=_URL_BEAM,
    quote="If we apply these conditions, non-trivial solutions are found to exist only if cosh(β_n L) cos(β_n L) + 1 = "
    "0. This nonlinear equation can be solved numerically. The first four roots are β₁L = 0.596864π, β₂L = "
    "1.49418π, β₃L = 2.50025π, and β₄L = 3.49999π.",
)
_SHAPE = Source(
    cite=_CITE_BEAM,
    url=_URL_BEAM,
    quote="The boundary conditions can also be used to determine the mode shapes from the solution for the "
    "displacement: ŵ_n = A₁[(cosh β_n x − cos β_n x) + (cos β_n L + cosh β_n L)/(sin β_n L + sinh β_n L)"
    "(sin β_n x − sinh β_n x)]",
)
_FORMULA = Source(
    cite="Wikipedia, “Tuning fork”, §Calculation of frequency",
    url=_URL_FORK,
    quote="Using the Euler-Bernoulli beam model, the fundamental frequency of the tuning fork is: f = α²/(2πL²) "
    "√(EI/(ρA)), where … α ≈ 1.875 is the smallest positive real solution to cos(α)cosh(α) = −1 … The ratio "
    "k² = I/A in the equation above, where k is the radius of gyration for the prongs, can be rewritten as r²/4 if "
    "the prongs are cylindrical with radius r, and b²/12 if the prongs have rectangular cross-section of width b "
    "along the direction of motion.",
)
_STEEL_E = Source(
    cite="Wikipedia, “Young's modulus”, §Approximate values, table “Approximate Young's modulus for various materials”",
    url="https://en.wikipedia.org/wiki/Young%27s_modulus",
    quote="Steel, A36 … 200 [GPa]",
)
_STEEL_RHO = Source(
    cite="Wikipedia, “Steel”, §Material properties",
    url="https://en.wikipedia.org/wiki/Steel",
    quote="The density of steel varies based on the alloying constituents but usually ranges between 7,750 and 8,050 "
    "kg/m3",
)
_TWO_BEAMS = Source(
    cite="T. D. Rossing, D. A. Russell, D. E. Brown, “On the acoustics of tuning forks”, Am. J. Phys. 60 (7), "
    "620–626 (1992), abstract",
    url="https://doi.org/10.1119/1.17116",
    quote="Symmetrical modes can be modeled by the motion of two cantilever beams, antisymmetrical modes by the motion "
    "of a beam with free ends. A tuning fork vibrating in its fundamental mode is approximately a linear quadrupole "
    "sound source",
)
_CLANG = Source(
    cite=f"{_CITE_TODAY}, §The Frequencies of the Fundamental and the “Clang” Mode",
    url=_URL_TODAY,
    quote="a theoretical analysis of the boundary conditions for a beam undergoing flexural bending vibrations "
    "indicates that the frequency of the second mode of a free-free bar is 2.78 times the fundamental, whereas the "
    "frequency of the second mode of a fixed-free cantilever bar is 6.26 times the fundamental.",
)
_NODE = Source(
    cite=f"{_CITE_TODAY}, §Flexural Bending Modes and Natural Frequencies",
    url=_URL_TODAY,
    quote="The second mode has a node roughly one-fourth of the tine length from the free end. An impact at this "
    "location will excite the fundamental but not the second mode; this is where to strike the fork to produce a "
    "pure tone.",
)
_FORK_Q = Source(
    cite="Wikipedia, “Q factor”, §Explanation",
    url="https://en.wikipedia.org/wiki/Q_factor",
    quote="Tuning forks have quality factors around 1000.",
)
_TAU = Source(
    cite="Wikipedia, “Q factor”, §Physical interpretation",
    url="https://en.wikipedia.org/wiki/Q_factor",
    quote="The envelope of oscillation decays proportional to e^(−αt) or e^(−t/τ), where α and τ can be expressed as: "
    "α = ω_N/(2Q) = ζω_N = 1/τ and τ = 2Q/ω_N = 1/(ζω_N) = 1/α.",
)
_FADE = Source(
    cite="Wikipedia, “Tuning fork”, §Description",
    url=_URL_FORK,
    quote="When the tuning fork is struck, little of the energy goes into the overtone modes; they also die out "
    "correspondingly faster, leaving a pure sine wave at the fundamental frequency.",
)
_QUADRUPOLE = Source(
    cite=f"{_CITE_RUSSELL}, §III, Eq. (4)",
    url=_URL_RUSSELL,
    quote="A combination of two dipole sources with opposite phase, such that the dipole axes lie along the same line, "
    "is called a linear, or longitudinal quadrupole source. … The exact expression for the pressure field radiated "
    "by a linear quadrupole may be derived as p(r,θ) = (A/r)[(1 − 3 cos² θ)(ik/r − 1/r² + k²/3) − k²/3]. (4)",
)
_NEAR = Source(
    cite=f"{_CITE_RUSSELL}, §III",
    url=_URL_RUSSELL,
    quote="Figure 5(b) is a polar plot showing the directivity pattern for a longitudinal quadrupole with an observer "
    "distance r = 0.05 m from a 426-Hz source, so that kr = 0.39. … There are four maxima, two in the plane of the "
    "fork and two perpendicular. However, the maxima perpendicular to the plane of the fork (at 90° and 270°) are "
    "approximately 5 dB lower than the maxima at 0° and 180°. … Furthermore, the minima are not symmetrically spaced "
    "at 45° from the plane of the fork as predicted by a lateral quadrupole model. Instead the first minima occurs "
    "at approximately 54°.",
)

#: The page's fork, written out again from the page's words, not taken from the
#: engine: steel tines 50 cm long and 4 cm thick, 200 GPa, 7900 kg/m³ (the
#: middle of the source's range), a quality factor of 1000.
_L_M = 0.5
_B_M = 0.04
_E_PA = 200e9
_RHO_KG_M3 = 7900.0
_Q = 1000.0
#: The roots as the source tables them, over π.
_BETA1 = 0.596864 * math.pi
_BETA2 = 1.49418 * math.pi
#: Russell's near field: 426 Hz heard 5 cm away. The page's tines for 426 Hz,
#: 27.63 cm long (its 4 cm thickness kept), give kr = 0.390.
_NEAR_L_M = 0.2763
_NEAR_R_M = 0.05
_PAGE = engine.Fork()
_NEAR_FORK = engine.Fork(length_m=_NEAR_L_M)


def _tone_hand_hz(beta_l: float) -> float:
    """``f = (βL)²/(2πL²)·√(EI/(ρA))`` with ``I/A = b²/12``."""
    return beta_l**2 / (2 * math.pi * _L_M**2) * math.sqrt(_E_PA * _B_M**2 / (12 * _RHO_KG_M3))


def _shape_hand(xi: float) -> float:
    """The source's second mode, ``A₁ = 1``, at ``ξ = x/L``."""
    b, bl = _BETA2 * xi, _BETA2
    sigma = (math.cos(bl) + math.cosh(bl)) / (math.sin(bl) + math.sinh(bl))
    return math.cosh(b) - math.cos(b) + sigma * (math.sin(b) - math.sinh(b))


def _node_hand() -> float:
    """Where the source's second mode crosses naught inside the tine: positive
    at the middle, negative at the tip, the bracket halved 60 times."""
    lo, hi = 0.5, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if _shape_hand(mid) > 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def _near_kr() -> float:
    """The page's ``kr`` for Russell's setting: the 426 Hz tines' tone, 5 cm away."""
    return engine.wavenumber(engine.frequency_hz(_NEAR_FORK, 1)) * _NEAR_R_M


def _setting(**over: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the fork as it starts, struck hard at
    the tip and heard 5 cm away along the tines, with ``over`` changed."""
    out: dict[str, float | str] = {
        "length_m": engine.LENGTH_M,
        "mallet": "hard",
        "at": engine.START_AT,
        "distance_m": engine.START_DISTANCE_M,
        "turn_deg": engine.START_TURN_DEG,
    }
    out.update(over)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="fundamental",
        unit="Hz",
        # (0.596864π)²/(2π·0.25) · 0.04·√(200·10⁹/(12·7900)) = 1.11921 · 58.100 = 130.047 Hz.
        expected=lambda: _tone_hand_hz(_BETA1),
        measured=lambda: engine.frequency_hz(_PAGE, 1),
        # The root rounded to six figures: 8.4·10⁻⁷ of it, twice that squared.
        tolerance=3e-6,
        sources=(_FORMULA, _ROOTS, _STEEL_E, _STEEL_RHO),
        setting=_setting(),
    ),
    Case(
        key="clang",
        unit="",
        # (1.49418/0.596864)² = 6.26693: Russell's 6.26, cut short.
        expected=lambda: (_BETA2 / _BETA1) ** 2,
        measured=lambda: engine.ratio(2),
        # Two roots rounded to six figures: 3.3·10⁻⁶ and 8.4·10⁻⁷ of them, each twice.
        tolerance=1e-5,
        sources=(_ROOTS, _CLANG, _TWO_BEAMS),
        setting=_setting(),
    ),
    Case(
        key="node",
        unit="",
        # The source's second shape is naught at 0.78345 of the tine: 0.217 from its tip.
        expected=_node_hand,
        measured=lambda: engine.nodes(2)[0],
        # The root rounded to six figures moves the node by 3·10⁻⁶ of the tine.
        tolerance=1e-5,
        sources=(_SHAPE, _ROOTS, _NODE),
        derived=True,
        setting=_setting(at=engine.nodes(2)[0]),
    ),
    Case(
        key="decay",
        unit="s",
        # τ = 2Q/ω = 1000/(π·130.047 Hz) = 2.4476 s.
        expected=lambda: 2 * _Q / (2 * math.pi * _tone_hand_hz(_BETA1)),
        measured=lambda: engine.decay_s(_PAGE, 1),
        # As the fundamental's: the root's rounding.
        tolerance=3e-6,
        sources=(_TAU, _FORK_Q, _FADE),
        setting=_setting(),
    ),
    Case(
        key="quiet_near",
        unit="°",
        expected=lambda: 54.0,
        # Russell's eq. (4) least at 53.82° for kr = 0.390.
        measured=lambda: engine.quietest_deg(_near_kr()),
        # "Approximately 54°": half a degree, 0.93 %.
        tolerance=0.01,
        sources=(_NEAR, _QUADRUPOLE),
        setting=_setting(length_m=_NEAR_L_M, turn_deg=54.0),
    ),
    Case(
        key="across",
        unit="dB",
        expected=lambda: 5.0,
        # Russell's eq. (4) along the tines over across them, kr = 0.390: 5.43 dB.
        measured=lambda: -engine.decibels(engine.pattern(_near_kr(), 90.0)),
        # "Approximately 5 dB": half a decibel, 10 %.
        tolerance=0.1,
        sources=(_NEAR, _QUADRUPOLE),
        setting=_setting(length_m=_NEAR_L_M, turn_deg=90.0),
    ),
)
