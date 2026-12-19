"""The floating ring magnets, checked: the push between two of Vokoun, Beleggia,
Heller and Šittner's cylinders at contact, against their closed form (eq. 10)
and against what they measured; two of the page's ferrite discs without a hole,
the upper floating where their force (eqs. 6 and 7) carries its weight
(derived: the balance is one step); their cylinder floating over another as a
point dipole would (derived, from the dipole force); and the balance under the
page's stack, which reads the weight of every floating ring, as in Purdue's
lecture demonstration.

The task's references were written from memory. Vokoun et al. (*J. Magn.
Magn. Mater.* 321, 3758, 2009) hold and were read in full (a copy of the
published PDF): their force is for cylinders, equal radii, uniform
magnetisation, and they measured NdFeB cylinders 3 mm across. No source read
gives the force between ring magnets; the engine's rings are its two walls'
sheets of current, which for a solid cylinder are exactly Vokoun's force, as
the first and the third case show. Wikipedia's "Force between magnets" gives
the dipole's ``3μ₀m₁m₂/(2πx⁴)`` and cites Vokoun et al.

There is no time loop: the page draws the browser port
(``simulate/stack.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`, the numbers the page shows. The
expected values are the sources' formulas worked by hand, never the engine's:
the elliptic integrals by the arithmetic-geometric mean, which the engine does
not use.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import ring_magnets as engine

_DOI_VOKOUN = "https://doi.org/10.1016/j.jmmm.2009.07.030"
_CITE_VOKOUN = (
    "D. Vokoun, M. Beleggia, L. Heller, P. Šittner, “Magnetostatic interactions and forces between cylindrical "
    "permanent magnets”, J. Magn. Magn. Mater. 321, 3758–3763 (2009)"
)

_FORCE = Source(
    cite=f"{_CITE_VOKOUN}, §2.1, eqs. (4), (6), (7)",
    url=_DOI_VOKOUN,
    quote="Fz = 8πKd R² ∫0^∞ J1²(q)/q sinh(qτ1) sinh(qτ2) e^(−qζ) dq, (4) where we have introduced the magnetostatic "
    "energy constant Kd = μ0M²/2 … After rewriting the hyperbolic function in terms of exponentials, the integral in "
    "(4) can be expressed as a combination of terms of type A011(ω,1,1) as follows: Fz = 2πKd R² Σi,j=±1 i·j "
    "A011(ζ + iτ1 + jτ2; 1, 1). (6) According to [9] A011(ω; 1, 1) = ω/(πk1) E(k1²) − (2 + 0.5ω²)k1ω/(2π) K(k1²) + "
    "1/2, (7) where k1² = 4/(4 + ω²), and K and E are complete elliptic integrals of the first and the second kind",
)
_SYMBOLS = Source(
    cite=f"{_CITE_VOKOUN}, §2.1",
    url=_DOI_VOKOUN,
    quote="where τi = ti/(2R), i = 1, 2, are the aspect ratios of the two cylinders, ζ = Z/R is the reduced distance "
    "between the centers of the two cylinders",
)
_CONTACT = Source(
    cite=f"{_CITE_VOKOUN}, §2.1, eq. (10)",
    url=_DOI_VOKOUN,
    quote="The contact force (F0) between two magnets is defined as the attraction force with zero axial and lateral "
    "gaps between the magnets. … F0 = 8Kd R² τ [ (1/l1)(E(l1²) − K(l1²)) − (1/l2)(E(l2²) − K(l2²)) ], (10) where "
    "l1 = 1/√(1 + 4τ²) and l2 = 1/√(1 + τ²).",
)
_MEASURED = Source(
    cite=f"{_CITE_VOKOUN}, §3 and Table 1",
    url=_DOI_VOKOUN,
    quote="Measured and calculated contact forces according to (10) and (12) … R = 1.5 mm, τ = 1: 2.63 ± 0.03 [N "
    "measured], 2.76 ± 0.04 [N according to (10)] … The saturation magnetization is equal to 0.859 MA/m.",
)
_FIVE = Source(
    cite=f"{_CITE_VOKOUN}, §4",
    url=_DOI_VOKOUN,
    quote="The measured force was in excellent agreement (below 1%) with that calculated using our expressions in "
    "spite of the seemingly unrealistic assumption of uniform magnetization, except when the gap between sets was "
    "very small (contact force) where deviations were closer to 5%.",
)
_ERROR = Source(
    cite=f"{_CITE_VOKOUN}, §3",
    url=_DOI_VOKOUN,
    quote="since M was measured with a 0.7% relative error, and the force depends on M², we assign a 1.4% relative "
    "error to the theoretical predictions.",
)
_DIPOLE = Source(
    cite="Wikipedia, “Force between magnets”, §Force between two cylindrical magnets",
    url="https://en.wikipedia.org/wiki/Force_between_magnets",
    quote="When L ≪ x the point dipole approximation is obtained, F(x) = (3πμ0/2) M² R⁴ L² (1/x⁴) = (3μ0/2π) M² V² "
    "(1/x⁴) = (3μ0/2π) m1 m2 (1/x⁴) Which matches the expression of the force between two magnetic dipoles.",
)
_MOMENT = Source(
    cite="Wikipedia, “Force between magnets”, §Force between two cylindrical magnets",
    url="https://en.wikipedia.org/wiki/Force_between_magnets",
    quote="The effective magnetic dipole moment can be written as m = MV where V is the volume of the magnet. For a "
    "cylinder this is V = πR²L, and M is the magnetisation field of the dipole.",
)
_PURDUE = Source(
    cite="Purdue University, Department of Physics and Astronomy, lecture demonstration 6A-02, “Weighing a "
    "Suspended Magnet”",
    url="https://www.physics.purdue.edu/demos/display_page.php?item=6A-02",
    quote="A second ring magnet, identical to the first, is placed over the dowel rod in such a way that the magnets "
    "repel each other. The second magnet is thus “floating” above the other. In this case the balance is upset and "
    "a weight equal to the weight of the second magnet is required to bring it back to balance.",
)
_FERRITE = Source(
    cite="Wikipedia, “Ferrite (magnet)”, §Hard ferrites",
    url="https://en.wikipedia.org/wiki/Ferrite_(magnet)",
    quote="The density of ferrite magnets is about 5 g/cm³.",
)

#: Vokoun et al.'s magnets: 3 mm across, two of 1.5 mm stacked (τ = 1), 0.859 MA/m.
_VOKOUN_M = 0.859e6
_VOKOUN = engine.Ring(
    outer_m=0.003, inner_m=0.0, thickness_m=0.003, remanence_t=4e-7 * math.pi * _VOKOUN_M, material="neodymium"
)
#: The page's ring without its hole: a ferrite disc 32 mm across, 6 mm thick.
_DISC = engine.Ring(inner_m=0.0)
#: Ferrite's 5 g/cm³ and its remanence, as the page takes them.
_FERRITE_KG_M3 = 5000.0
_FERRITE_T = 0.385
_MU0 = 4e-7 * math.pi


def _ke(m: float) -> tuple[float, float]:
    """``K(m)`` and ``E(m)``, parameter ``m = k²``, by the arithmetic-geometric
    mean (Abramowitz and Stegun 17.6): the engine sums no elliptic integral."""
    a, b, c2, power = 1.0, math.sqrt(1 - m), m / 2, 0.5
    for _ in range(60):
        c = (a - b) / 2
        a, b = (a + b) / 2, math.sqrt(a * b)
        power *= 2
        c2 += power * c * c
        if c < 1e-17:
            break
    k = math.pi / (2 * a)
    return k, k * (1 - c2)


def _a011(w: float) -> float:
    """Vokoun et al.'s eq. (7)."""
    k1 = math.sqrt(4 / (4 + w * w))
    big_k, big_e = _ke(k1 * k1)
    return w / (math.pi * k1) * big_e - (2 + 0.5 * w * w) * k1 * w / (2 * math.pi) * big_k + 0.5


def _vokoun_n(radius: float, length: float, magnetisation: float, gap: float) -> float:
    """Eq. (6) for two equal cylinders ``gap`` apart: their push, like poles
    together (the paper's attraction, turned over)."""
    kd = _MU0 * magnetisation**2 / 2
    tau = length / (2 * radius)
    zeta = (length + gap) / radius
    terms = sum(i * j * _a011(zeta + i * tau + j * tau) for i in (-1, 1) for j in (-1, 1))
    return 2 * math.pi * kd * radius**2 * terms


def _contact_n(radius: float, length: float, magnetisation: float) -> float:
    """Eq. (10)."""
    kd = _MU0 * magnetisation**2 / 2
    tau = length / (2 * radius)
    l1, l2 = 1 / math.sqrt(1 + 4 * tau * tau), 1 / math.sqrt(1 + tau * tau)
    (k1, e1), (k2, e2) = _ke(l1 * l1), _ke(l2 * l2)
    return 8 * kd * radius**2 * tau * ((e1 - k1) / l1 - (e2 - k2) / l2)


def _disc_floats_m() -> float:
    """Where eq. (6) carries one disc's weight: the gap, halved 80 times."""
    radius, length = 0.016, 0.006
    weight = _FERRITE_KG_M3 * math.pi * radius**2 * length * G
    return bisect(lambda g: _vokoun_n(radius, length, _FERRITE_T / _MU0, g) > weight, 0.0, 1.0, 80)


def _dipole_floats_m() -> float:
    """Where ``3μ₀m²/(2πx⁴)`` carries Vokoun's cylinder's weight, less its
    length: the gap between the faces."""
    volume = math.pi * 0.0015**2 * 0.003
    moment = _VOKOUN_M * volume
    weight = 7500.0 * volume * G
    return (3 * _MU0 * moment**2 / (2 * math.pi * weight)) ** 0.25 - 0.003


def _four_rings_n() -> float:
    """The four floating rings of the page's stack: 32 mm across, a 17 mm hole,
    6 mm, ferrite."""
    return 4 * _FERRITE_KG_M3 * math.pi * (0.016**2 - 0.0085**2) * 0.006 * G


def _setting(ring: engine.Ring, rings: int = 2) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ring, how many, no push."""
    return {
        "outer_m": ring.outer_m,
        "inner_m": ring.inner_m,
        "thickness_m": ring.thickness_m,
        "remanence_t": ring.remanence_t,
        "material": ring.material,
        "rings": float(rings),
        "push_n": 0.0,
    }


def _two(ring: engine.Ring) -> engine.StackFigures:
    return engine.figures(ring, engine.Stack(rings=2))


CASES: tuple[Case, ...] = (
    Case(
        key="contact",
        unit="N",
        # Eq. (10) for R = 1.5 mm, τ = 1, 0.859 MA/m: 2.758 N, Table 1's 2.76 ± 0.04 N.
        expected=lambda: _contact_n(0.0015, 0.003, _VOKOUN_M),
        measured=lambda: _two(_VOKOUN).contact_n,
        # A closed form against twelve-point sums on panels: the last digits.
        tolerance=1e-9,
        sources=(_CONTACT, _SYMBOLS, _MEASURED),
        setting=_setting(_VOKOUN),
    ),
    Case(
        key="measured",
        unit="N",
        # Table 1: 2.63 N measured; the page's 2.758 N is 4.9 % more.
        expected=lambda: 2.63,
        measured=lambda: _two(_VOKOUN).contact_n,
        # The 5 % the authors found at contact, and their 1.4 % on the calculation.
        tolerance=0.065,
        sources=(_MEASURED, _FIVE, _ERROR),
        setting=_setting(_VOKOUN),
    ),
    Case(
        key="disc",
        unit="m",
        # Eqs. (6) and (7) carry a 24.1 g ferrite disc 36.22 mm over another.
        expected=_disc_floats_m,
        measured=lambda: _two(_DISC).gaps_m[0],
        # Two closed forms' last digits, and 80 halvings of a metre.
        tolerance=1e-9,
        sources=(_FORCE, _SYMBOLS, _PURDUE, _FERRITE),
        derived=True,
        setting=_setting(_DISC),
    ),
    Case(
        key="dipole",
        unit="m",
        # As point dipoles Vokoun's cylinder would float 15.90 mm over another; the page's 15.95 mm, 0.3 % more.
        expected=_dipole_floats_m,
        measured=lambda: _two(_VOKOUN).gaps_m[0],
        # A good five diameters apart the dipole is the leading term; 1 % for what follows it.
        tolerance=0.01,
        sources=(_DIPOLE, _MOMENT, _PURDUE),
        derived=True,
        setting=_setting(_VOKOUN),
    ),
    Case(
        key="balance",
        unit="N",
        # Four rings of 17.3 g: 0.6793 N under the lowest.
        expected=_four_rings_n,
        measured=lambda: engine.figures(engine.Ring(), engine.Stack()).scale_n,
        # The stack's balance is solved to a millionth of a millionth of each gap's load.
        tolerance=1e-9,
        sources=(_PURDUE, _FERRITE),
        setting=_setting(engine.Ring(), 5),
    ),
)
