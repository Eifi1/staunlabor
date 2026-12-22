"""The lynx and the hare, checked: the hares' mean over the page's cycle
against Volterra's law of the means; a cycle's length near the balance against
``2π/√(αγ)`` (English Wikipedia; Lotka 1925); the lynxes' lag there against
Wikipedia's 90°; ``V`` after a hundred years against its value at the start;
the page's misses against the pelts of 1900–1920 against Howard's error for
his fit; and, with food limited, the lynxes after two hundred years against
the balance German Wikipedia's formula gives.

The task's references were written from memory. Lotka's *Elements of Physical
Biology* (1925) was read from the Internet Archive's scan (ch. VIII, p. 90);
Volterra (1926) through German Wikipedia's account of his *Leçons* (1931);
MacLulich (1937) and Elton and Nicholson (1942) were not found in a readable
copy, and Murray's *Mathematical Biology* is behind a paywall: the pelts are
Howard's Table 2.6 (his lecture notes, through the Internet Archive), which
Carpenter's Stan case study traces to Purves et al.'s textbook.

There is no time loop on the page that is not the engine's: the page draws the
browser port (``simulate/predator.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's
:func:`~staunlabor.domain.experiments.predator_prey.figures` and
:func:`~staunlabor.domain.experiments.predator_prey.run`. The expected values
are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import predator_prey as engine

_URL_EN = "https://en.wikipedia.org/wiki/Lotka%E2%80%93Volterra_equations"
_URL_DE = "https://de.wikipedia.org/wiki/Lotka-Volterra-Gleichungen"
_URL_HOWARD = "https://web.archive.org/web/20160611230105/http://www.math.tamu.edu/~phoward/m442/modbasics.pdf"
_CITE_HOWARD = "P. Howard, “Modeling Basics”, lecture notes for Math 442, Texas A&M University, fall 2009"

_MODEL = Source(
    cite="Wikipedia, “Lotka–Volterra equations”",
    url=_URL_EN,
    quote="The populations change through time according to the pair of equations: dx/dt = αx − βxy, dy/dt = −γy "
    "+ δxy, where the variable x is the population density of prey (for example, the number of rabbits per square "
    "kilometre); the variable y is the population density of some predator",
)
_FIXED = Source(
    cite="Wikipedia, “Lotka–Volterra equations”, §Population equilibrium",
    url=_URL_EN,
    quote="The above system of equations yields two solutions: {y = 0, x = 0} and {y = α/β, x = γ/δ}. Hence, there "
    "are two equilibria.",
)
_MEANS = Source(
    cite="Wikipedia (de), “Lotka-Volterra-Gleichungen”, §Erhaltung der Mittelwerte (after Volterra, Leçons, 1931)",
    url=_URL_DE,
    quote="Loi de la conservation des moyennes. – Les moyennes pendant une période des nombres des individus des "
    "deux espèces sont independent des conditions initiales, et égales aux nombres qui correspondent à l'ètat "
    "stationnaire … Das bedeutet, die zeitlichen Mittelwerte erfüllen die Gleichungen N̄₁ = ε₂/γ₂ und N̄₂ = ε₁/γ₁.",
)
_PERIOD = Source(
    cite="Wikipedia, “Lotka–Volterra equations”, §Second fixed point (oscillations)",
    url=_URL_EN,
    quote="The eigenvalues of this matrix are λ1 = i√(αγ), λ2 = −i√(αγ). … Thus orbits about the fixed point are "
    "closed and elliptic, so the solutions are periodic, oscillating on a small ellipse around the fixed point, "
    "with a frequency ω = √(λ1λ2) = √(αγ) and period T = 2π/(√(λ1λ2)).",
)
_LOTKA = Source(
    cite="A. J. Lotka, Elements of Physical Biology (Williams and Wilkins, Baltimore, 1925), ch. VIII, p. 90, "
    "eq. (36) and note 8, read from the Internet Archive's scan",
    url="https://archive.org/details/elementsofphysic017171mbp",
    quote="The course of events represented by these curves is evidently a cyclic or periodic process, corresponding "
    "to a circulation around the closed curves. The period of oscillation, near the origin, is given by T = "
    "2π/√(r₁d₂) … The expression given by him loc. cit. for the period of oscillation holds only in the "
    "neighborhood of x = y = 0.",
)
_LAG = Source(
    cite="Wikipedia, “Lotka–Volterra equations”, §Solutions to the equations",
    url=_URL_EN,
    quote="A linearization of the equations yields a solution similar to simple harmonic motion with the population "
    "of predators trailing that of prey by 90° in the cycle.",
)
_V = Source(
    cite="Wikipedia, “Lotka–Volterra equations”, §A simple example",
    url=_URL_EN,
    quote="It is amenable to separation of variables: integrating (βy − α)/y dy + (δx − γ)/x dx = 0 yields the "
    "implicit relationship V = δx − γ ln(x) + βy − α ln(y), where V is a constant quantity depending on the "
    "initial conditions and conserved on each curve.",
)
_TABLE = Source(
    cite=_CITE_HOWARD + ", §2.6.1, Table 2.6, read from the Internet Archive's copy",
    url=_URL_HOWARD,
    quote="One famous example that it does model fairly well is the interaction between lynx (a type of wildcat) and "
    "hare (mammals in the same biological family as rabbits), as measured by pelts collected by the Hudson Bay "
    "Company between 1900 and 1920. … Table 2.6: Number of pelts collected by the Hudson Bay Company (in 1000’s).",
)
_FIT = Source(
    cite=_CITE_HOWARD + ", §2.6.2, Example 2.7",
    url=_URL_HOWARD,
    quote="We can now determine optimal values for the parameters p by minimizing the error, E(p) = Σ |y(tj; p) − "
    "yj|² … y1′ = p1 y1 − p2 y1 y2, y2′ = − p4 y2 + p3 y1 y2 … [t,y]=ode45(@lvpe,[0,20],[30.0; 4.0],[],p); … error = "
    "744.7935 … We find the parameter values a = .5486, b = .0283, c = .0264, and r = .8375.",
)
_LIMITED = Source(
    cite="Wikipedia (de), “Lotka-Volterra-Gleichungen”, §Intraspezifische Konkurrenzterme",
    url=_URL_DE,
    quote="Eine erste Erweiterung der Lotka-Volterra-Gleichungen entsteht durch Subtraktion von Termen proportional "
    "zu N₁² bzw. N₂², die die intraspezifische Konkurrenz modellieren. … Durch die Annahme, die (ungestörte) "
    "Wachstumsrate einer Population sei proportional zur Differenz zwischen einer Kapazitätsgrenze und der "
    "tatsächlichen Populationszahl. … dN₁/dt = N₁(ε₁ − γ₁N₂ − α₁N₁), dN₂/dt = N₂(−ε₂ + γ₂N₁ − α₂N₂) … (N₁*, N₂*) = "
    "1/(α₁α₂ + γ₁γ₂)·(α₂ε₁ + γ₁ε₂, γ₂ε₁ − α₁ε₂), der unter der Bedingung γ₂ε₁ > α₁ε₂ im ersten Quadranten liegt. … "
    "Daraus folgt, dass dieser Gleichgewichtspunkt jetzt asymptotisch stabil ist.",
)

#: Howard's fit, written out again by hand: a (α), b (β), c (δ), r (γ); his start.
_A, _B, _C, _R = 0.5486, 0.0283, 0.0264, 0.8375
_HARES, _LYNXES = 30.0, 4.0
#: His error with ode45, thousands squared.
_HOWARD_E = 744.7935
#: Near the balance (31.72 and 19.39 thousand): about 1 % off it.
_NEAR = {"hares": 32.0, "lynxes": 19.4}
#: The food's limit for the last case, thousands of hares, and the years run.
_K = 100.0
_SETTLED_YR = 200.0
_V_YR = 100.0

_PAGE = engine.Woods()
_NEAR_W = engine.Woods(**_NEAR)
_FED = engine.Woods(limited=True, capacity=_K)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Howard's fit from 1900's pelts, food
    unlimited; and what the case changes."""
    out: dict[str, float | str] = {
        "alpha": _A,
        "beta": _B,
        "gamma": _R,
        "delta": _C,
        "hares": _HARES,
        "lynxes": _LYNXES,
        "limited": "off",
        "capacity": _K,
    }
    out.update(values)
    return out


def _cycle(w: engine.Woods) -> engine.Cycle:
    c = engine.figures(w).cycle
    if c is None:  # pragma: no cover - the cases' woods all close their cycles
        raise AssertionError("a cycle without a limit to the food")
    return c


def _v_by_hand(x: float, y: float) -> float:
    """``V = δx − γ ln x + βy − α ln y``, Howard's numbers."""
    return _C * x - _R * math.log(x) + _B * y - _A * math.log(y)


def _v_after() -> float:
    """``V`` of the page's numbers after a hundred years."""
    r = engine.run(_PAGE, _V_YR)
    return _v_by_hand(r.hares[-1], r.lynxes[-1])


def _fed_lynxes_by_hand() -> float:
    """German Wikipedia's ``N₂* = (γ₂ε₁ − α₁ε₂)/(α₁α₂ + γ₁γ₂)`` with ``ε₁ = α``,
    ``γ₁ = β``, ``α₁ = α/K``, ``ε₂ = γ``, ``γ₂ = δ`` and no limit on the lynxes,
    ``α₂ = 0``."""
    eps1, gam1, alp1, eps2, gam2, alp2 = _A, _B, _A / _K, _R, _C, 0.0
    return (gam2 * eps1 - alp1 * eps2) / (alp1 * alp2 + gam1 * gam2)


CASES: tuple[Case, ...] = (
    Case(
        key="means",
        unit="",
        # γ/δ = 0.8375/0.0264 = 31.72 thousand hares, the mean over the page's cycle.
        expected=lambda: _R / _C,
        measured=lambda: _cycle(_PAGE).hares_mean,
        # Runge–Kutta's sum over a cycle of 2060 steps, the turn's end placed by halving.
        tolerance=1e-9,
        sources=(_MEANS, _FIXED, _MODEL),
        setting=_setting(),
    ),
    Case(
        key="small",
        unit="a",
        # 2π/√(0.5486 · 0.8375) = 9.27 years, about 1 % off the balance.
        expected=lambda: 2 * math.pi / math.sqrt(_A * _R),
        measured=lambda: _cycle(_NEAR_W).period_yr,
        # The formula holds only near the balance: 1 % off it, 8·10⁻⁶ off; allowed 10⁻³.
        tolerance=1e-3,
        sources=(_PERIOD, _LOTKA),
        setting=_setting(**_NEAR),
    ),
    Case(
        key="quarter",
        unit="",
        # 90° of 360°: the lynxes' peak a quarter of a cycle after the hares'.
        expected=lambda: 0.25,
        measured=lambda: _cycle(_NEAR_W).lag_share,
        # Lopsided already 1 % off the balance: 0.249, 0.4 % short of a quarter; allowed 1 %.
        tolerance=0.01,
        sources=(_LAG,),
        setting=_setting(**_NEAR),
    ),
    Case(
        key="conserved",
        unit="",
        # V of 1900's 30.0 and 4.0 thousand, −2.704, and of the numbers a hundred years on.
        expected=lambda: _v_by_hand(_HARES, _LYNXES),
        measured=_v_after,
        # Runge–Kutta at 200 steps a year: 7·10⁻¹² off over a hundred years; allowed 10⁻⁹.
        tolerance=1e-9,
        sources=(_V,),
        setting=_setting(),
    ),
    Case(
        key="pelts",
        unit="",
        # Howard's 744.79, his misses against the 21 years of pelts, against the page's 757.9.
        expected=lambda: _HOWARD_E,
        measured=lambda: engine.figures(_PAGE).misfit,
        # His four printed digits and ode45 against 200 steps a year: 1.8 % off, allowed 3 %.
        tolerance=0.03,
        sources=(_FIT, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="food",
        unit="",
        # Food for 100 thousand hares: the lynxes settle at 13.24 thousand, not 19.39.
        expected=_fed_lynxes_by_hand,
        measured=lambda: engine.run(_FED, _SETTLED_YR).lynxes[-1],
        # The spiral's distance halves every 7.97 years: 2.6·10⁻⁸ left after 200; allowed 10⁻⁶.
        tolerance=1e-6,
        sources=(_LIMITED, _MODEL),
        setting=_setting(limited="on"),
    ),
)
