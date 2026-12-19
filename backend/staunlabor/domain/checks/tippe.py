"""The tippe top, checked: the spin above which Ueda, Sasaki and Watanabe's top
can no longer stay upright, against their eq. (4.18) and its "36 rad/sec"; the
angle their part-way top stops short of, against their θ_f = 2.21 rad; the
spin above which the page's top, once over, stays over, against Bou-Rabee,
Marsden and Romero's Theorem 4.1; the page's top's spin about its own axis
after the turn, against Jellett's integral and their inverted state (3.9); the
least spin whose energy pays for the climb (derived from the energy and
Jellett's integral); and the moment Ueda et al.'s top lies level, against
their Fig. 3.

The task's references were written from memory. Cohen (*Am. J. Phys.* 45, 12,
1977) could not be read (the publisher's site wants a subscription); his top's
numbers are taken as Rauch-Wojciechowski and Rutstam (*SIGMA* 10, 017, 2014)
give them, and they are the page's top. Bou-Rabee et al.'s paper of 2004 was
read in its reprint (*SIAM Rev.* 50, 325, 2008, the authors' copy at Caltech).
"Ueda, Sasaki & Watanabe 2005" is *SIAM J. Appl. Dyn. Syst.* 4, 1159, read as
arXiv:physics/0507198; it is a simulation, not a measurement. No measured
inversion time was found that could be read: Kager, Howald and Kuhl measured
the time to turn over against the friction (APS Ohio section, 2008), but only
a cut-off abstract is online, and Cross's "Dynamics of a spherical tippe top"
(*Eur. J. Phys.* 39, 035001, 2018) is behind a subscription.

What is measured is what the page shows: the engine's :func:`figures` and its
:func:`run` at the page's step. The expected values are the sources' formulas
worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import tippe_top as engine

_URL_UEDA = "https://arxiv.org/abs/physics/0507198"
_CITE_UEDA = (
    "T. Ueda, K. Sasaki, S. Watanabe, “Motion of the tippe top: gyroscopic balance condition and stability”, "
    "SIAM J. Appl. Dyn. Syst. 4, 1159 (2005), arXiv:physics/0507198"
)
_URL_BMR = "https://doi.org/10.1137/080716177"
_CITE_BMR = (
    "N. M. Bou-Rabee, J. E. Marsden, L. A. Romero, “Dissipation-induced heteroclinic orbits in tippe tops”, "
    "SIAM Rev. 50, 325 (2008), first in SIAM J. Appl. Dyn. Syst. 3, 352 (2004)"
)

_UEDA_FRICTION = Source(
    cite=f"{_CITE_UEDA}, §2, eq. (2.14)",
    url=_URL_UEDA,
    quote="In order to study the motion of the tippe top as realistically as possible and also to facilitate a "
    "linear stability analysis of steady states, we modify the expression of Coulomb friction (2.13) as "
    "F = −µN vP/|vP(Λ)|, with |vP(Λ)| = √(vPX² + vPY² + Λ²), so that F is continuous in vP and vanishes at vP = 0.",
)
_UEDA_N1 = Source(
    cite=f"{_CITE_UEDA}, §4.2.1, eq. (4.18)",
    url=_URL_UEDA,
    quote="In other words, the tippe top of Group II or III becomes unstable at θ = 0 if "
    "n(θ = 0) > n1 = √(Mga/(C{A/C − (1 − a/R)})) (1 − a/R)",
)
_UEDA_36 = Source(
    cite=f"{_CITE_UEDA}, §3.3, eq. (3.12) and Fig. 6",
    url=_URL_UEDA,
    quote="Input parameters are for both cases R = 1.5 cm, a = 0.15 cm, M = 15 g, g = 980 cm/sec², "
    "A = C = 2/5 MR², µ = 0.1 , Λ = 1cm/sec. … The critical value for the initial spin is given by n1 in (4.18) "
    "below and we have n1 =36 rad/sec for this case.",
)
_UEDA_GROUPS = Source(
    cite=f"{_CITE_UEDA}, §3.2, eqs. (3.9) to (3.11)",
    url=_URL_UEDA,
    quote="Accordingly, tippe tops are classified into three groups, depending on the values of A/C and a/R: "
    "Group I with A/C < 1 − a/R; Group II with 1 − a/R < A/C < 1 + a/R; and Group III with 1 + a/R < A/C. … "
    "θf = cos⁻¹(a/(R(1 − A/C))) and π/2 < θf < π.",
)
_UEDA_FIG8 = Source(
    cite=f"{_CITE_UEDA}, §3.3 and Fig. 8",
    url=_URL_UEDA,
    quote="In the simulation of Fig. 8(a), θ goes up to the asymptotic angle θasymp, which is below the fixed "
    "point θf (=2.21 rad.) derived from (3.11). … Input parameters are R = 1.5 cm, a = 0.225 cm (and thus "
    "a/R = 0.15), M = 15 g, g = 980 cm/sec², A/C = 1.25, C = 0.8 × (2/5)MR², µ = 0.1, Λ = 1 cm/sec.",
)
_UEDA_FIG3 = Source(
    cite=f"{_CITE_UEDA}, Fig. 3(i) (the curve θ read where it crosses π/2)",
    url=_URL_UEDA,
    quote="Figure 3: (i) Time evolution of the variable ξ and the inclination angle θ. Input parameters are "
    "R=1.5 cm, a=0.15 cm, M=15 g, g=980 cm/sec², A=C=2/5MR², µ=0.1, Λ=1 cm/sec. Initial conditions are "
    "θ0=0.1 rad, n0=100 rad/sec, θ̇0=Ω0=0, u0=0.",
)
_BMR_STABLE = Source(
    cite=f"{_CITE_BMR}, §3 and Theorem 4.1 (the authors' copy, p. 337)",
    url=_URL_BMR,
    quote="Introduce the following dimensionless parameters: σ = I3/I, Fr = Ω²R/g, µ = MR²/I, ν = c(R²/I)√(R/g) … "
    "The inverted state (n0 = 1, π0 = σFr(1−ε)/(1+ε)) is Lyapunov stable iff "
    "−εµ(1 + ε)⁴ + Fr²(1 − ε)²(σ(1 + ε) − 1) > 0.",
)
_BMR_JELLETT = Source(
    cite=f"{_CITE_BMR}, Theorem 3.2 and eqs. (3.8), (3.9)",
    url=_URL_BMR,
    quote="The following momentum map is conserved under the flow of (3.7): J = πᵀξ3 + επᵀe3 or J = −πᵀq. … "
    "π1 = σFr e3, ξ13 = −e3, which implies J = σFr(1−ε). The second fixed point on this level set of J "
    "corresponds to the inverted state and satisfies π2 = σFr (1−ε)/(1+ε) e3, ξ23 = e3.",
)
_BMR_ENERGY = Source(
    cite=f"{_CITE_BMR}, §1, Mechanism behind Tippe Top Inversion",
    url=_URL_BMR,
    quote="Yet, assuming J is some fixed value C, the rotational kinetic energy of the noninverted state is larger "
    "than the rotational kinetic energy of the inverted state. This is because in the inverted state the contact "
    "vector is longer, and hence from J = C the inverted state is spinning slower than the noninverted state. If "
    "the initial spin rate is fast enough, this drop in rotational kinetic energy overwhelms the increase in "
    "gravitational potential energy.",
)
_COHEN = Source(
    cite="S. Rauch-Wojciechowski, N. Rutstam, “Dynamics of an inverting tippe top”, SIGMA 10, 017 (2014), §5",
    url="https://doi.org/10.3842/SIGMA.2014.017",
    quote="The parameters are the same as used in Cohen [3] and they are close to values taken in Example 1. Here "
    "m = 0.015 kg, R = 0.025 m, α = 0.2, I1 = I3 = 2/5 mR² and µ = 0.3 with initial values θ(0) = 0.1 rad, "
    "θ̇(0) = ϕ̇(0) = 0, νx(0) = νy(0) = 0 and ω3(0) = 100 rad/s. We may note that Cohen uses a Coulomb-type gliding "
    "friction force",
)
_WIKI = Source(
    cite="Wikipedia, “Tippe top”, §Description",
    url="https://en.wikipedia.org/wiki/Tippe_top",
    quote="Once the top is spinning on its stem, it does not spin in the opposite direction to which its spin was "
    "initiated. For example, if the top was spun clockwise, as soon as it is on its stem, it will be spinning "
    "clockwise viewed from above. This constant spin direction is due to conservation of angular momentum.",
)
_WIKI_ENERGY = Source(
    cite="Wikipedia, “Tippe top”, §Description",
    url="https://en.wikipedia.org/wiki/Tippe_top",
    quote="What causes the inversion (and the increase in potential energy) is a torque due to surface friction, "
    "which also decreases the kinetic energy of the top, so the total energy does not actually increase.",
)
_APHO = Source(
    cite="Asian Physics Olympiad 2019 (Adelaide), Theoretical Problem 3, “Tippe top”, solution A.10",
    url="https://apho.olimpicos.net/pdf/APhO_2019_S3.pdf",
    quote="External torque given by 9, τext = a × (N ẑ + Ff) ⇒ τext · a = 0 … Thus, angular momentum in the "
    "direction of a must be constant, so v = a.",
)

#: Ueda et al.'s tops, by hand in SI units: the ball, the offset, the mass, C.
_UEDA_R = 0.015
_UEDA_M = 0.015
#: The page's top, Cohen's: 15 g, 2.5 cm, α = 0.2, A = C = (2/5)·M·R², 100 rad/s about an axis tilted 0.1 rad.
_PAGE = {"radius_m": 0.025, "mass_kg": 0.015, "offset": 0.2, "axial": 0.4, "ratio": 1.0, "friction": 0.3}
_PAGE_SPIN = 100.0
_PAGE_TILT = 0.1


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's top, spun as Cohen's, and
    what the case changes."""
    out: dict[str, float | str] = {**_PAGE, "spin_rad_s": _PAGE_SPIN, "tilt_rad": _PAGE_TILT}
    out.update(values)
    return out


def _top(setting: dict[str, float | str]) -> engine.Top:
    return engine.Top(**{k: float(v) for k, v in setting.items()})


#: Ueda et al.'s Fig. 3 top, and their Group III top of Fig. 8.
_UEDA = _setting(radius_m=_UEDA_R, mass_kg=_UEDA_M, offset=0.1, axial=0.4, ratio=1.0, friction=0.1)
_UEDA_III = _setting(radius_m=_UEDA_R, mass_kg=_UEDA_M, offset=0.15, axial=0.8 * 0.4, ratio=1.25, friction=0.1)


def _n1_by_hand() -> float:
    """Their (4.18) with R = 1.5 cm, a = 0.15 cm, M = 15 g, A = C = (2/5)·M·R²."""
    a, c = 0.0015, 0.4 * _UEDA_M * _UEDA_R**2
    return math.sqrt(_UEDA_M * G * a / (c * (1.0 - (1 - a / _UEDA_R)))) * (1 - a / _UEDA_R)


def _inverted_by_hand() -> float:
    """Their condition turned round for the page's top: ``Fr² = εµ(1 + ε)⁴/((1 − ε)²(σ(1 + ε) − 1))``,
    σ = I3/I = 1, µ = MR²/I = 1/0.4, ε = 0.2; the spin ``Ω = Fr·√(g/R)``."""
    eps, sigma, mu = 0.2, 1.0, 1 / 0.4
    fr2 = eps * mu * (1 + eps) ** 4 / ((1 - eps) ** 2 * (sigma * (1 + eps) - 1))
    return math.sqrt(fr2 * G / 0.025)


def _end_own_by_hand() -> float:
    """Jellett's ``λ = L·(R·ẑ − a·k)`` at the start, ``C·n₀·(R·cos θ₀ − a)``, and once over,
    ``C·ω₃·(−R − a)``: the spin about the axis then."""
    r, a = 0.025, 0.2 * 0.025
    return -_PAGE_SPIN * (r * math.cos(_PAGE_TILT) - a) / (r + a)


def _energy_by_hand() -> float:
    """The least start spin whose energy, less the turned top's, pays for G's climb: halving
    on ``½·C·n² + M·g·(R − a·cos θ₀) = ½·C·ω² + M·g·(R + a)``, ω Jellett's spin once over."""
    m, r, a = 0.015, 0.025, 0.005
    c = 0.4 * m * r * r

    def pays(n: float) -> bool:
        over = n * (r * math.cos(_PAGE_TILT) - a) / (r + a)
        return 0.5 * c * n * n + m * G * (r - a * math.cos(_PAGE_TILT)) < 0.5 * c * over * over + m * G * (r + a)

    return bisect(pays, 0.0, 500.0, 80)


CASES: tuple[Case, ...] = (
    Case(
        key="upright",
        unit="rad/s",
        # √(0.015 · 9.80665 · 0.0015/(1.35·10⁻⁶ · 0.1)) · 0.9 = 40.43 · 0.9 = 36.39 rad/s: their "36 rad/sec".
        expected=_n1_by_hand,
        measured=lambda: engine.figures(_top(_UEDA)).upright_rad_s or 0.0,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_UEDA_N1, _UEDA_36, _UEDA_GROUPS),
        setting=_UEDA,
    ),
    Case(
        key="part_way",
        unit="rad",
        # arccos(0.15/(1 − 1.25)) = arccos(−0.6) = 2.2143 rad, 126.9°: their 2.21 rad.
        expected=lambda: math.acos(0.15 / (1 - 1.25)),
        measured=lambda: engine.figures(_top(_UEDA_III)).limit_rad or 0.0,
        tolerance=1e-12,
        sources=(_UEDA_GROUPS, _UEDA_FIG8),
        setting=_UEDA_III,
    ),
    Case(
        key="inverted",
        unit="rad/s",
        # Fr² = 0.2 · 2.5 · 1.2⁴/(0.8² · 0.2) = 8.1, Ω = √(8.1 · 9.80665/0.025) = 56.37 rad/s.
        expected=_inverted_by_hand,
        measured=lambda: engine.figures(_top(_setting())).inverted_rad_s or 0.0,
        # Their dimensionless condition against the engine's n₄ in rad/s: rounding only.
        tolerance=1e-9,
        sources=(_BMR_STABLE, _COHEN),
        setting=_setting(),
    ),
    Case(
        key="jellett",
        unit="rad/s",
        # −100 · (0.025 · cos 0.1 − 0.005)/0.03 = −66.25 rad/s: as fast seen from above, backwards about the axis.
        expected=_end_own_by_hand,
        measured=lambda: engine.run(_top(_setting())).own_rad_s[-1],
        # After 12 s the axis still nods some 5° off the vertical: the end state is 3·10⁻⁴ away.
        tolerance=1e-3,
        sources=(_BMR_JELLETT, _APHO, _WIKI, _COHEN),
        setting=_setting(),
    ),
    Case(
        key="energy",
        unit="rad/s",
        # ½ · 3.75·10⁻⁶ · n² · (1 − 0.6625²) = 0.015 · 9.80665 · 0.005 · (1 + cos 0.1): n = 37.35 rad/s.
        expected=_energy_by_hand,
        measured=lambda: engine.figures(_top(_setting())).energy_rad_s,
        # Halving 80 times from 500 rad/s: far below the last digit.
        tolerance=1e-9,
        sources=(_BMR_ENERGY, _BMR_JELLETT, _WIKI_ENERGY),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="level",
        unit="s",
        # The curve θ of their Fig. 3(i) crosses π/2 at 2.33 s, read from the figure.
        expected=lambda: 2.33,
        measured=lambda: engine.run(_top(_UEDA)).half_s or 0.0,
        # Read to ±0.02 s, and the curve's nodding blurs it by as much: 2 % allowed.
        tolerance=0.02,
        sources=(_UEDA_FIG3, _UEDA_FRICTION, _UEDA_36),
        setting=_UEDA,
    ),
)
