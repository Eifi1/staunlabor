"""Three balls on a string, checked: the page's string's lowest critical speed,
against the zeros of the Laguerre polynomial ``L_3`` (Müller's multiple
pendulum); the third shape's lowest ball, against his ``q_j = L_{n−j}`` and the
museum guide's ball that "is moving not at all"; the same speed against
DLMF's lower bound for the zeros, ``j_{0,1}²/(4n + 2)``; a hundred balls on the
page's length, against Kolodner's uniform chain, ``ω²L/g = σ_1²/4``; one ball
without crank or air, against the conical pendulum's period; and the power the
crank puts in at the two-part whirl, against what the air takes (derived).

The task's references were written from memory. Kolodner's paper (Comm. Pure
Appl. Math. 8, 1955) was not read: his result is taken as Amore, Boyd and
Márquez quote it. "The n-link hanging pendulum's eigenvalues (a textbook)":
Müller's DINAME 2007 paper gives them as the zeros of ``L_N`` (after Braun 2003
and Gantmacher and Krein), read from its PDF; neither Braun nor Gantmacher and
Krein were read.

The whirls are root-found by the engine (``whirl.py``); the page draws the
browser port (``simulate/whirl.ts``), held to the engine by
``engine-cases.json``. The expected values are the sources' formulas worked by
hand: the cubic ``L_3`` solved in closed form, the conical pendulum's angle
from its period, never the engine's halving.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import whirl as engine

_URL_MUELLER = "https://www.abcm.org.br/anais/diname/2007/PDF/DIN07-0055.pdf"
_CITE_MUELLER = (
    "P. C. Müller, “On Natural Frequencies of Conservative Multi-Degree-of-Freedom Mass-Spring Vibration Systems”, "
    "Proceedings of DINAME 2007, ABCM, Ilhabela"
)
_URL_AMORE = "https://arxiv.org/abs/2202.13476"
_CITE_AMORE = (
    "P. Amore, J. P. Boyd, A. Márquez, “The heterogeneous helicoseir”, Physica D (2023), "
    "doi:10.1016/j.physd.2023.133669, arXiv:2202.13476, Introduction"
)

_MULTIPLE = Source(
    cite=f"{_CITE_MUELLER}, §3 “Multiple pendulum”, eqs. (15) and (19)",
    url=_URL_MUELLER,
    quote="In the paper (Braun, 2003) some properties of a multiple pendulum has been discussed. As a special case the "
    "multiple pendulum is considered for N equal masses (mi = 1), which are uniformly spaced at distances a = L/N where "
    "L is the total length of the multiple pendulum. … The natural frequencies are given by Ω² = (a/g)ω². … and ω² is "
    "defined by the roots of LN(x): ω²k : LN(ω²k) = 0, k = 1, …, N. (19)",
)
_LAGUERRE = Source(
    cite=f"{_CITE_MUELLER}, §3, eqs. (17) and (18)",
    url=_URL_MUELLER,
    quote="Comparing Eq.(16) with the recurrence relation of Laguerre polynomials Li(x) = Σ_{j=0}^{i} (i over j) "
    "(−x)^j/j!, i = 1, 2, …, (17) cf. (Gantmacher, Krein, 1960, as well as Müller, Gürgöze, 2006), then "
    "qj = LN−j(ω²), j = 1, …, N, (18)",
)
_PHAENO = Source(
    cite="phaeno Wolfsburg, “Three balls on a string”, Norman Tuck, the exhibit's sheet, p. 2",
    url="https://exponate.phaeno.de/media/pages/experimente/1780/e12fea0b38-1714643268/1780_Three_Balls_On_a_String_en.pdf",
    quote="The three balls run in several steady or irregular loops. Sometimes one of the balls is moving not at all.",
)
_DLMF = Source(
    cite="NIST Digital Library of Mathematical Functions, §18.16(iv), eq. 18.16.10, and §18.15, eq. 18.15.17",
    url="https://dlmf.nist.gov/18.16",
    quote="x_{n,m} > j²_{α,m}/ν, m = 1, 2, …, n, (18.16.10) … the constant j²_{α,m} is the best possible since the "
    "ratio of the two sides of this inequality tends to 1 as n→∞. … ν = 4n + 2α + 2, (18.15.17)",
)
_ZEROS = Source(
    cite="E. W. Weisstein, “Bessel Function Zeros”, MathWorld, the table of the zeros of Jn(x), column J0(x)",
    url="https://mathworld.wolfram.com/BesselFunctionZeros.html",
    quote="k J0(x) … 1 2.4048 … 2 5.5201 … 3 8.6537",
)
_KOLODNER = Source(
    cite=_CITE_AMORE,
    url=_URL_AMORE,
    quote="Kolodner proved for the uniform string that for λn < ω²l/g ≤ λn+1, with λn ≡ σn²/4 (σn is the nth zero of "
    "the Bessel function of order 0), the nonlinear eigenvalue equation has exactly n non-trivial solutions (theorem 1 "
    "of ref. [4]). … The special values λn found by Kolodner are the eigenvalues of the linearized problem",
)
_CONICAL = Source(
    cite="Wikipedia, “Conical pendulum”, §Analysis",
    url="https://en.wikipedia.org/wiki/Conical_pendulum",
    quote="T sin θ = mv²/r … T cos θ = mg … Substituting this value for r yields a formula whose only varying "
    "parameter is the suspension angle θ: t = 2π √(L cos θ / g)",
)
_DRAG = Source(
    cite="Wikipedia, “Drag coefficient”, §Definition and §General",
    url="https://en.wikipedia.org/wiki/Drag_coefficient",
    quote="Fd = ½ρu²cdA … For example, for a sphere A = πr² (note this is not the surface area = 4πr²). … A smooth "
    "sphere, for example, has a cd that varies from high values for laminar flow to 0.47 for turbulent flow.",
)

#: The page's string: three pieces of 0.8 m, its balls and crank.
_LINK = 0.8
_PAGE = engine.Balls()
#: J₀'s first zero to MathWorld's four places.
_J01 = 2.4048
#: A hundred balls on the page's 2.4 m.
_MANY = engine.Balls(link_m=3 * _LINK / 100, count=100)
#: One ball, no crank, no air, turned at twice √(g/ℓ).
_ONE = engine.Balls(count=1, diameter_m=0.0, crank_m=0.0)
_ONE_OMEGA = 2 * math.sqrt(G / _LINK)


def _laguerre_zeros() -> tuple[float, float, float]:
    """The zeros of ``L_3(x) = 1 − 3x + 3x²/2 − x³/6``, i.e. of
    ``x³ − 9x² + 18x − 6``: with ``x = t + 3`` the cubic ``t³ − 9t − 6 = 0``,
    solved by Viète's cosines, smallest first."""
    p, q = -9.0, -6.0
    radius = 2 * math.sqrt(-p / 3)
    angle = math.acos(3 * q / (2 * p) * math.sqrt(-3 / p)) / 3
    roots = sorted(3 + radius * math.cos(angle - 2 * math.pi * k / 3) for k in range(3))
    return roots[0], roots[1], roots[2]


def _speed(x: float, link_m: float = _LINK) -> float:
    """Müller's ``Ω² = (a/g)·ω²`` turned round: ``ω = √(x·g/a)``."""
    return math.sqrt(x * G / link_m)


def _rpm(omega: float) -> float:
    return omega * 60 / (2 * math.pi)


def _laguerre_2(x: float) -> float:
    """``L_2(x) = 1 − 2x + x²/2`` from Müller's (17)."""
    return 1 - 2 * x + x * x / 2


def _crank_power() -> float:
    """What the crank puts in at the page's two-part whirl: the top piece pulls
    its end with ``T·(z_1 − z_0)/ℓ``, ``T·h_1/ℓ`` the weight of all three balls,
    so across the crank with ``g·3m·(y_1 − y_0)/h_1``; the end moves at
    ``a·ω`` across it."""
    omega = engine.critical_speeds(_PAGE)[1]
    w = engine.sweep(_PAGE, omega)
    pull = G * 3 * _PAGE.mass_kg * (w.ys[0] - w.ys[1]) / (w.depths[1] - w.depths[0])
    return pull * _PAGE.crank_m * omega


def _air_power() -> float:
    omega = engine.critical_speeds(_PAGE)[1]
    return engine.figures(_PAGE, omega, engine.sweep(_PAGE, omega)).power_w


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's three balls on 0.8 m, and
    what the case changes; the motor's speed in turns a minute."""
    out: dict[str, float | str] = {"count": 3.0, "link_m": _LINK, "rpm": 0.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="laguerre",
        unit="rad/s",
        # x₁ = 0.415775 of L₃: √(0.415775 · 9.80665/0.8) = 2.2576 rad/s, 21.56 turns a minute.
        expected=lambda: _speed(_laguerre_zeros()[0]),
        measured=lambda: engine.critical_speeds(_PAGE)[0],
        # Sixty halvings of a bracket 49 rad²/s² wide: far below the tolerance.
        tolerance=1e-9,
        sources=(_MULTIPLE, _LAGUERRE),
        setting=_setting(rpm=_rpm(_speed(_laguerre_zeros()[0]))),
    ),
    Case(
        key="third_mode",
        unit="",
        # 1/L₂(6.28995) = 1/8.2018 = 0.1219: the lowest ball an eighth as far out as the top one.
        expected=lambda: 1 / _laguerre_2(_laguerre_zeros()[2]),
        measured=lambda: engine.modes(_PAGE)[2][2] / engine.modes(_PAGE)[2][0],
        tolerance=1e-9,
        sources=(_LAGUERRE, _MULTIPLE, _PHAENO),
        setting=_setting(rpm=_rpm(_speed(_laguerre_zeros()[2]))),
    ),
    Case(
        key="bound",
        unit="rad/s",
        # √(2.4048²/14 · g/ℓ) = 2.2502 rad/s, 0.33 % under the page's 2.2576.
        expected=lambda: _speed(_J01 * _J01 / (4 * 3 + 2)),
        measured=lambda: engine.critical_speeds(_PAGE)[0],
        # A lower bound, its ratio tending to 1 with many balls: for three 0.33 % (0.65 % in x).
        tolerance=0.005,
        sources=(_DLMF, _ZEROS, _MULTIPLE),
        setting=_setting(rpm=_rpm(_speed(_J01 * _J01 / 14))),
    ),
    Case(
        key="kolodner",
        unit="rad/s",
        # σ₁/2·√(g/L) = 1.2024 · √(9.80665/2.4) = 2.4307 rad/s for a uniform chain of 2.4 m.
        expected=lambda: _J01 / 2 * math.sqrt(G / (3 * _LINK)),
        measured=lambda: engine.critical_speeds(_MANY)[0],
        # A hundred balls lie 0.25 % under the chain, the bound four millionths under them.
        tolerance=0.01,
        sources=(_KOLODNER, _ZEROS, _DLMF),
        setting=_setting(count=100.0, link_m=3 * _LINK / 100, rpm=_rpm(_J01 / 2 * math.sqrt(G / (3 * _LINK)))),
    ),
    Case(
        key="conical",
        unit="m",
        # cos θ = g/(ω²ℓ) = 1/4 at twice √(g/ℓ): r = ℓ·sin θ = 0.8 · √(15/16) = 0.7746 m.
        expected=lambda: _LINK * math.sqrt(1 - (G / (_ONE_OMEGA * _ONE_OMEGA * _LINK)) ** 2),
        measured=lambda: engine.whirls(_ONE, _ONE_OMEGA)[-1].xs[1],
        # Fifty-two halvings of a cell of the scan.
        tolerance=1e-9,
        sources=(_CONICAL,),
        setting=_setting(count=1.0, crank_m=0.0, diameter_m=0.0, rpm=_rpm(_ONE_OMEGA)),
    ),
    Case(
        key="power",
        unit="W",
        # At the second critical speed, 50.6 turns a minute: 6.75 mW in at the crank, the same out to the air.
        expected=_crank_power,
        measured=_air_power,
        # The whirl is a root to the halvings' last digits; the balance holds to them.
        tolerance=1e-9,
        sources=(_DRAG,),
        derived=True,
        setting=_setting(rpm=_rpm(engine.critical_speeds(_PAGE)[1])),
    ),
)
