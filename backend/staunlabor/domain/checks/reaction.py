"""The pulsing reaction, checked: the Oregonator's rate equations as published,
its resting state and the eigenvalues there, the two edges of the oscillation
and where they go as the organic step slows, and the period the page shows.

Everything expected here is worked from the sources' formulas with Field's
rate constants (Scholarpedia, Fig. 2), not from the engine's closed forms:
the resting state by the textbook quadratic formula, the Hopf point as the
root of a cubic in ``x`` this module derives, the period by an implicit Euler
of this module's own, at two steps, extrapolated to step zero.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reaction as engine

_WIKI = Source(
    cite="Wikipedia, “Oregonator”, the reactions and their rate equations",
    url="https://en.wikipedia.org/wiki/Oregonator",
    quote="d[X]/dt = k_I [A] [Y] − k_II [X] [Y] + k_III [A] [X] − 2k_IV [X]² "
    "d[Y]/dt = −k_I [A] [Y] − k_II [X] [Y] + ½ f k_V [B] [Z] "
    "d[Z]/dt = 2k_III [A] [X] − k_V [B] [Z]",
)
_SCHOLARPEDIA = "R. J. Field, “Oregonator”, Scholarpedia 2(5):1386 (2007), doi:10.4249/scholarpedia.1386"
_URL = "http://www.scholarpedia.org/article/Oregonator"
_SCALING = Source(
    cite=f"{_SCHOLARPEDIA}, “Dynamic Equations”, the scaling of Eqs. (4)–(6)",
    url=_URL,
    quote="The scaling relationships and parameters in Eqs. (4)–(6) are x = 2k_4X/(k_3A), y = k_2Y/(k_3A), "
    "z = k_ck_4BZ/(k_3A)², τ = k_cBt, ε = k_cB/(k_3A) = 9.90 × 10⁻³, ε' = 2k_ck_4B/(k_2k_3A) = 1.98 × 10⁻⁵, "
    "q = 2k_1k_4/(k_2k_3) = 7.62 × 10⁻⁵",
)
_NUMBERS = Source(
    cite=f"{_SCHOLARPEDIA}, “Oscillation”, Figure 2",
    url=_URL,
    quote="A = 0.06 M, B = 0.02 M. k_1 = 1.28 M⁻¹s⁻¹, k_2 = 2.4×10⁶ M⁻¹s⁻¹, k_3 = 33.6 M⁻¹s⁻¹, "
    "k_4 = 2400 M⁻¹s⁻¹. k_c = 1 M⁻¹s⁻¹ and f = 1.",
)
_REDUCED = Source(
    cite=f"{_SCHOLARPEDIA}, “Simple Modifications”, Eqs. (7)–(9)",
    url=_URL,
    quote="The relatively small value of ε' compared to ε and to one allows the steady-state approximation (Tyson "
    "and Fife, 1980; Espenson, 1995) to be made for y in Eq. (5), yielding y = y_ss = fz/(q + x) (7) and the dynamic "
    "equations ε(dx/dτ) = x(1 − x) − fz(x − q)/(q + x) (8) dz/dτ = x − z. (9)",
)
_BORDERS = Source(
    cite=f"{_SCHOLARPEDIA}, “Bifurcations”",
    url=_URL,
    quote="The borders of the region of instability are Hopf bifurcations where the real part of a pair of "
    "complex-conjugate eigenvalues passes through zero.",
)
_LIMIT = Source(
    cite=f"{_SCHOLARPEDIA}, “Bifurcations”",
    url=_URL,
    quote="As k_c → 0 the instability range approaches 0.5 < f < 1 + 2^1/2.",
)
_EIGEN = Source(
    cite="Wikipedia, “Eigenvalue algorithm”, §2×2 matrices",
    url="https://en.wikipedia.org/wiki/Eigenvalue_algorithm",
    quote="Thus the eigenvalues can be found by using the quadratic formula: λ = (tr(A) ± √(tr²(A) − 4 det(A)))/2.",
)
_HOPF = Source(
    cite="Wikipedia, “Hopf bifurcation”",
    url="https://en.wikipedia.org/wiki/Hopf_bifurcation",
    quote="When this matrix has a pair of complex-conjugate eigenvalues that cross the imaginary axis as a parameter "
    "is varied, that point is the bifurcation.",
)

# Field's numbers, written out here from the source (Fig. 2), in M and 1/(M·s).
_A = 0.06
_B = 0.02
_K1 = 1.28
_K2 = 2.4e6
_K3 = 33.6
_K4 = 2400.0

#: The page's beaker, as it opens: f = 1, k_c = 1/(M·s).
_PAGE = engine.Reaction()
#: Past the upper edge: the mix rests, reduced (red).
_RESTING = engine.Reaction(f=3.0)
#: Just inside the upper edge: the resting state unstable, turning slowly away.
_TURNING = engine.Reaction(f=2.3)
#: The organic step a millionth as fast: ε of 10⁻⁸, the source's limit.
_SLOW = engine.Reaction(kc=1e-6)

#: The run the page shows, in τ (``SHOWN_TAU`` on the page).
SHOWN_TAU = 30.0


def _eps(kc: float) -> float:
    return kc * _B / (_K3 * _A)


def _q() -> float:
    return 2 * _K1 * _K4 / (_K2 * _K3)


def _resting_x(f: float) -> float:
    """Eqs. (8)–(9) at rest: z = x and x(1 − x) = f·x(x − q)/(x + q), so
    x² + (f + q − 1)x − q(1 + f) = 0; its positive root."""
    q = _q()
    p = f + q - 1
    return (-p + math.sqrt(p * p + 4 * q * (1 + f))) / 2


def _trace_det(f: float, kc: float) -> tuple[float, float]:
    """The Jacobian of Eqs. (8)–(9) at rest, by hand: its trace and determinant."""
    eps, q = _eps(kc), _q()
    x = _resting_x(f)
    a = (1 - 2 * x - 2 * q * f * x / (x + q) ** 2) / eps
    b = -f * (x - q) / ((x + q) * eps)
    return a - 1, -a - b


# ── the rate equations ───────────────────────────────────────────────────────

#: A mix with 0.1 mM HBrO₂ and 1 mM of the oxidised catalyst.
_X_M = 1e-4
_Z_M = 1e-3
#: One implicit Euler step of a billionth of a τ (50 ns): the rate it takes is
#: the rate at its end, which lies 6·10⁻⁸ from the start's.
_TINY_TAU = 1e-9


def _wiki_rate() -> float:
    """dX/dt in M/s from the first of the published rate equations, bromide
    at its steady value: dY/dt = 0 gives Y = ½·f·k_V·B·Z/(k_I·A + k_II·X)."""
    f = _PAGE.f
    y = 0.5 * f * _PAGE.kc * _B * _Z_M / (_K1 * _A + _K2 * _X_M)
    return _K1 * _A * y - _K2 * _X_M * y + _K3 * _A * _X_M - 2 * _K4 * _X_M**2


def _engine_rate() -> float:
    """The engine's time loop, one tiny step from the same mix, scaled back:
    X = x·k₃A/(2k₄), t = τ/(k_c·B)."""
    x0 = 2 * _K4 * _X_M / (_K3 * _A)
    z0 = _PAGE.kc * _K4 * _B * _Z_M / (_K3 * _A) ** 2
    x1, _ = engine.implicit_step(_PAGE.f, engine.epsilon(_PAGE), engine.Q, x0, z0, _TINY_TAU)
    return (x1 - x0) / _TINY_TAU * (_K3 * _A / (2 * _K4)) * _PAGE.kc * _B


# ── the eigenvalues, in the time loop ────────────────────────────────────────


def _growth_hand(r: engine.Reaction) -> float:
    """The real part of the eigenvalues, (tr ± √(tr² − 4 det))/2: here they are
    complex, so tr/2."""
    tr, det = _trace_det(r.f, r.kc)
    if tr * tr - 4 * det >= 0:
        raise ValueError("the case wants a turning deviation")
    return tr / 2


#: The check's own nudge: at the page's 10⁻³ the resting state lies so near
#: the knee of the x-nullcline (x* = 2.5·q) that the first turn is already
#: bent by 0.7 %; at 10⁻⁷ the deviation stays linear.
_SMALL_NUDGE = 1e-7


def _growth_loop(r: engine.Reaction) -> float:
    """The resting state nudged by :data:`_SMALL_NUDGE` and stepped as the
    page steps it: ln of the heights of ``x`` over its resting value at the
    first two maxima, over the time between."""
    eps = engine.epsilon(r)
    rest = engine.steady_x(r.f, engine.Q)
    x, z = rest * (1 + _SMALL_NUDGE), rest
    h = engine.STEP_TAU
    seen: list[tuple[float, float]] = []
    before = [x - rest, x - rest]
    i = 0
    while len(seen) < 2:
        x, z = engine.implicit_step(r.f, eps, engine.Q, x, z, h)
        i += 1
        now = x - rest
        if before[1] > before[0] and before[1] >= now:
            seen.append(((i - 1) * h, before[1]))
        before = [before[1], now]
    (t1, a1), (t2, a2) = seen
    return math.log(a2 / a1) / (t2 - t1)


# ── the edge of the oscillation ──────────────────────────────────────────────


def _hopf_x(kc: float) -> float:
    """Where the trace vanishes, written in x alone: with f = (1 − x)(x + q)/(x − q)
    from the resting state, tr = 0 becomes
    2x³ − (1 − ε + 2q)x² + 2q(1 − q)x + (1 − ε)q² = 0.
    Its smallest root above q (the upper edge in f), by bisection."""
    eps, q = _eps(kc), _q()

    def cubic(x: float) -> float:
        return 2 * x**3 - (1 - eps + 2 * q) * x**2 + 2 * q * (1 - q) * x + (1 - eps) * q**2

    lo, hi = q * (1 + 1e-9), 0.01
    if not (cubic(lo) > 0 > cubic(hi)):
        raise ValueError("no edge between q and 0.01")
    for _ in range(200):
        mid = (lo + hi) / 2
        if cubic(mid) > 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def _upper_edge_hand(kc: float) -> float:
    q = _q()
    x = _hopf_x(kc)
    return (1 - x) * (x + q) / (x - q)


def _upper_edge_engine(r: engine.Reaction) -> float:
    edges = engine.onset(r)
    if edges is None:
        raise ValueError("the engine finds no oscillation")
    return edges[1]


# ── the period ───────────────────────────────────────────────────────────────

#: The steps of this module's own implicit Euler, in τ, and its run: past the
#: third flash, the first being the start's.
_OWN_STEPS = (1e-3, 5e-4)
_OWN_TAU = 15.5


def _own_period_tau(f: float, kc: float, h: float) -> float:
    """Eqs. (8)–(9) by an implicit Euler of this module's own: each step's x
    by Newton's method on (x + q)·(ε(x − x₀) − h·R(x, z(x))), kept inside a
    bracket that halves where Newton would leave it, to 10⁻¹¹ of x; the gap
    between the second and third time x rises through 0.1."""
    eps, q = _eps(kc), _q()
    x = _resting_x(f)
    z = x
    x *= 1 + 1e-3
    flashes: list[float] = []
    for i in range(round(_OWN_TAU / h)):
        x0, z0 = x, z

        def p(v: float, x0: float = x0, z0: float = z0) -> tuple[float, float]:
            zz = (z0 + h * v) / (1 + h)
            r = v * (1 - v) - f * zz * (v - q) / (v + q)
            dr = 1 - 2 * v - f * zz * 2 * q / (v + q) ** 2 - f * (h / (1 + h)) * (v - q) / (v + q)
            g = eps * (v - x0) - h * r
            return (v + q) * g, g + (v + q) * (eps - h * dr)

        lo, hi = 0.0, max(1.0, x0)
        v = x0
        for _ in range(100):
            pv, dp = p(v)
            if pv > 0:
                hi = v
            else:
                lo = v
            nxt = v - pv / dp if dp > 0 else (lo + hi) / 2
            if not lo < nxt < hi:
                nxt = (lo + hi) / 2
            if abs(nxt - v) <= 1e-11 * v:
                v = nxt
                break
            v = nxt
        x, z = v, (z0 + h * v) / (1 + h)
        if x0 < 0.1 <= x:
            flashes.append((i + (0.1 - x0) / (x - x0)) * h)
    if len(flashes) < 3:
        raise ValueError("fewer than three flashes")
    return flashes[2] - flashes[1]


def _period_hand_min(r: engine.Reaction) -> float:
    """Richardson's extrapolation of the two first-order runs, 2·T(h/2) − T(h),
    in minutes: one τ is 1/(k_c·B) seconds."""
    coarse, fine = (_own_period_tau(r.f, r.kc, h) for h in _OWN_STEPS)
    return (2 * fine - coarse) / (r.kc * _B) / 60


def _period_page_min(r: engine.Reaction) -> float:
    period = engine.period_tau(engine.run(r, SHOWN_TAU))
    if period is None:
        raise ValueError("the page's beaker does not flash twice")
    return period * engine.tau_s(r) / 60


def _setting(r: engine.Reaction) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the factor f."""
    return {"f": r.f}


CASES: tuple[Case, ...] = (
    Case(
        key="rates",
        unit="mol/(l·s)",
        expected=_wiki_rate,
        measured=_engine_rate,
        # The step's rate is the one at its end, 6·10⁻⁸ further on (h times
        # ∂ẋ/∂x, some 50 per τ here); the subtraction x₁ − x₀ of a change of
        # 10⁻⁸ loses some 10⁻⁸ of it to rounding.
        tolerance=5e-7,
        sources=(_WIKI, _SCALING, _NUMBERS, _REDUCED),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="resting",
        unit="",
        expected=lambda: _resting_x(_RESTING.f),
        measured=lambda: engine.run(_RESTING, SHOWN_TAU).x[-1],
        # The page's nudge dies as e^(−4.5 τ); after 30 τ only rounding is left.
        tolerance=1e-9,
        sources=(_REDUCED, _NUMBERS),
        derived=True,
        setting=_setting(_RESTING),
    ),
    Case(
        key="growth",
        unit="1/τ",
        expected=lambda: _growth_hand(_TURNING),
        measured=lambda: _growth_loop(_TURNING),
        # Implicit Euler damps a turning deviation: its growth per step,
        # 1/(1 − hλ), falls short of e^(hλ) by h·(Im²λ − Re²λ)/2 per τ, here
        # 0.0097 of 2.87 (3.4·10⁻³); the maxima, read to a step, add 10⁻⁴.
        tolerance=5e-3,
        sources=(_REDUCED, _EIGEN, _HOPF),
        derived=True,
        setting=_setting(_TURNING),
    ),
    Case(
        key="edge",
        unit="",
        expected=lambda: _upper_edge_hand(_PAGE.kc),
        measured=lambda: _upper_edge_engine(_PAGE),
        # The engine bisects the trace in f, this module the cubic in x: both
        # to the last digit.
        tolerance=1e-9,
        sources=(_REDUCED, _BORDERS, _HOPF),
        derived=True,
        setting={},
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: 1 + math.sqrt(2),
        measured=lambda: _upper_edge_engine(_SLOW),
        # The source's limit is for q → 0 as well; Field's q of 7.6·10⁻⁵ keeps
        # the edge 3.1·10⁻⁴ below 1 + √2.
        tolerance=1e-3,
        sources=(_LIMIT, _SCALING),
        setting={},
    ),
    Case(
        key="period",
        unit="min",
        expected=lambda: _period_hand_min(_PAGE),
        measured=lambda: _period_page_min(_PAGE),
        # Implicit Euler is first order: at the page's step of 2.5·10⁻⁴ τ its
        # period runs 1.2·10⁻⁴ short; the extrapolation leaves 4·10⁻⁷.
        tolerance=2e-4,
        sources=(_REDUCED, _NUMBERS, _SCALING),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
