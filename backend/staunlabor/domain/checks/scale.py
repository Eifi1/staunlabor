"""The chain falling on a scale, checked: the page's ideal chain half-way
through its fall against Hamm and Géminard's ``W = 3w(t)``; their own chain,
taken as ideal, as its last link lands, against their ``3Mg`` and a
demonstration's "three times the force of the stationary chain"; their ball
chain's fall time with their ``γ = 0.83``, against Pantaleone's closed form of
their equation and their own ``τ ≃ 0.94``; the same against the 38 ms they
measured; and the ball chain's reading late in its fall against Newton's second
law for the whole chain, the hanging part stepped by Runge–Kutta (derived: the
pull fading over the last link is the page's, after Pantaleone).

The task's references were written from memory. Hamm and Géminard (2010) hold
and were read from arXiv (1005.2887v1, the preprint of the article); Calkin and
March (1989), Schagerl et al. (1997) and Wong and Yasui (2006) are about a chain
folded with both ends held, which this page does not show, and were not read;
David Morin's solution sheet at Harvard refused the request and is not used.
Found while reading: Pantaleone's two articles (2019, from arXiv 1910.02523;
2021, from arXiv 2207.02692) and Corbin et al. (2018, from arXiv 1712.05778).

What is measured is what the page shows: the engine's figures and its moment
at the clock's time, the ideal chain in closed form, a real one by its time
integral and halving. The expected values are the sources' formulas worked by
hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import chain_scale as engine

_URL_HG = "https://arxiv.org/abs/1005.2887"
_CITE_HG = (
    "E. Hamm, J.-C. Géminard, “The weight of a falling chain, revisited”, Am. J. Phys. 78, 828–833 (2010), "
    "doi:10.1119/1.3429983; arXiv:1005.2887v1"
)
_URL_P19 = "https://arxiv.org/abs/1910.02523"
_CITE_P19 = (
    "J. Pantaleone, “Understanding how a falling ball chain can be speeded up by impact onto a surface”, "
    "Proc. R. Soc. A 475, 20180578 (2019), doi:10.1098/rspa.2018.0578; arXiv:1910.02523"
)

_THEORY = Source(
    cite=f"{_CITE_HG}, §I",
    url=_URL_HG,
    quote="Theory predicts that during the fall, the scale will display an increasing weight equal to three times the "
    "weight of the deposited part of the chain and then a sudden drop to the chain weight once the chain lays "
    "completely motionless on the pan.",
)
_EQ12 = Source(
    cite=f"{_CITE_HG}, §II, eqs. (1) and (2)",
    url=_URL_HG,
    quote="The reading of the scale corresponds to the norm of F: W ≡ |F| = µgx + µv². (1) This result holds if µ is "
    "constant and the links that collide with the pan stop. It is usually further assumed that the chain experiences "
    "free fall. In this case, x = gt²/2, v = ẋ = gt, and we obtain W = 3/2 µg²t² = 3w(t). (2) During the fall, the "
    "apparent weight of the chain, W, increases quadratically in time and equals, at each instant, three times the "
    "weight w of the part of the chain already deposited on the scale pan.",
)
_LAST = Source(
    cite=f"{_CITE_HG}, §II",
    url=_URL_HG,
    quote="The duration of the free-fall over the length L equals T = √(2L/g). At t = T, the last link touches the pan "
    "and a maximum value of 3Mg is attained (M denotes the mass of the entire chain). At this time the apparent weight "
    "W instantaneously drops to Mg, the weight of the chain which sits at rest on the scale pan.",
)
_WESLEYAN = Source(
    cite="Wesleyan University, Dept. of Physics, Physics Demos, “1Q20.60 Falling Chain”",
    url="https://physicsdemos.site.wesleyan.edu/home/mechanics/1q/1q20-60-falling-chain/",
    quote="Drop a chain on a scale and see that just as the end of the chain hits the scale the scale shows three "
    "times the force of the stationary chain.",
)
_CHAIN = Source(
    cite=f"{_CITE_HG}, §III",
    url=_URL_HG,
    quote="The ball chain consists of stainless-steel identical links (length ℓ = (4.46 ± 0.01) 10−3 m) … The total "
    "length of the chain is L = 1.898 ± 0.001 m, the number of links is N = 413, and the total mass M = (29.6 ± 0.1) × "
    "10−3 kg.",
)
_EQ5 = Source(
    cite=f"{_CITE_HG}, §V, eqs. (5), (7) and (8)",
    url=_URL_HG,
    quote="ÿ = −g + (γ − 1) ẏ²/y, (5) where the geometrical factor γ accounts for the shape of the curl. … W = µ(L − "
    "y)g + γµẏ². (7) … The numerical solution of Eq. (8) best interpolates the measured values of the free-end "
    "position for γ = 0.83 (see Fig. 8). The associated duration of the fall is τ ≃ 0.94, which corresponds to the "
    "free end reaching the bottom 36 ms earlier than expected for free fall.",
)
_TAU = Source(
    cite=f"{_CITE_P19}, §3, eqs. (2), (5) and (9)",
    url=_URL_P19,
    quote="The y-component of the tension force can approximately be parameterized as Ty ≈ αλ[dy/dt]² (2) … This "
    "expression has a much simpler form for the most common form of the experiment in Ref. [15], the case when the "
    "chain is released from the rest with the lower end of the chain just barely touching the surface. Then the "
    "initial velocity vanishes so β0 = 0 and τf = (1/2)√(π/(1+2α)) Γ[(1+α)/(1+2α)] / Γ[(3+4α)/(2+4α)] (9) … Reference "
    "[14] called this part the “dynamical force” and parameterized it using the dimensionless constant γ = 1-α.",
)
_EARLY = Source(
    cite=f"{_CITE_HG}, §IV",
    url=_URL_HG,
    quote="Whatever the condition at the bottom, the free end of the chain falls faster than expected. The difference "
    "is significant, about 38 ms, corresponding to 12% of the total length of the chain.",
)
_SENSOR = Source(
    cite=f"{_CITE_HG}, §III",
    url=_URL_HG,
    quote="Thus, we chose a sensor with a resonant frequency of nearly 500 Hz, which makes it possible to obtain a "
    "temporal resolution of about 2 ms.",
)
_EQ3 = Source(
    cite=f"{_CITE_HG}, §V, eqs. (3) and (12)",
    url=_URL_HG,
    quote="d/dt(µyẏ) = −µyg + f, (3) where µy corresponds to the falling mass and ẏ to its vertical velocity. … Also "
    "whatever the value of γ, the total force applied to the curl equals (Γ(−y)+f) = µẏ².",
)
_FADE = Source(
    cite=f"{_CITE_P19}, §2 and §4",
    url=_URL_P19,
    quote="one obvious problem with Eq. (2) is that it does not account for the fact that the tension at the free end "
    "of the chain is always zero, so Ty must vanish when y goes to zero. … The model above indicates that this effect "
    "is only relevant when the mass of the chain above the pivot point is comparable to the mass of a single sphere.",
)

#: Hamm and Géminard's ball chain, written out again from their §III and §V.
_HG_L = 1.898
_HG_M = 29.6e-3
_HG_LINK = 4.46e-3
_HG_GAMMA = 0.83
#: Their measured head start, s, and their sensor's resolution.
_HG_EARLY_S = 38e-3
_SENSOR_S = 2e-3
#: The page's chain: 1 m and 100 g; the moment the momentum case looks at.
_PAGE_L = 1.0
_PAGE_M = 0.1
_LATE_S = 0.5
#: The check's own Runge–Kutta step, s.
_RK_STEP_S = 1e-5


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the chain, its length and mass, and the
    clock (naught: let go afresh)."""
    out: dict[str, float | str] = {"chain": "ideal", "length_m": _PAGE_L, "mass_kg": _PAGE_M, "t_s": 0.0}
    out.update(values)
    return out


def _half_time() -> float:
    """Half the page's chain's fall, ``√(2L/g)/2``."""
    return math.sqrt(2 * _PAGE_L / G) / 2


def _tau_eq9(alpha: float) -> float:
    """Pantaleone's eq. (9): the fall time over the free fall's, released from rest."""
    a = 1 + 2 * alpha
    return 0.5 * math.sqrt(math.pi / a) * math.gamma((1 + alpha) / a) / math.gamma((3 + 4 * alpha) / (2 + 4 * alpha))


def _ball_hg() -> engine.Chain:
    return engine.Chain(length_m=_HG_L, mass_kg=_HG_M, gamma=_HG_GAMMA, link_m=_HG_LINK)


def _by_newton() -> float:
    """The ball chain's reading at 0.5 s by Newton's second law for the whole
    chain: the hanging part ``ÿ = −g − (1 − γ)·ẏ²/(y + ℓ)`` stepped from rest by
    Runge–Kutta; then the scale's push less the chain's weight is the rate of its
    momentum, ``d(µyẏ)/dt = µ·(ẏ² + y·ÿ)``."""
    mu = _HG_M / _HG_L

    def accel(y: float, v: float) -> float:
        return -G - (1 - _HG_GAMMA) * v * v / (y + _HG_LINK)

    y, v, h = _HG_L, 0.0, _RK_STEP_S
    for _ in range(round(_LATE_S / h)):
        k1y, k1v = v, accel(y, v)
        k2y, k2v = v + h / 2 * k1v, accel(y + h / 2 * k1y, v + h / 2 * k1v)
        k3y, k3v = v + h / 2 * k2v, accel(y + h / 2 * k2y, v + h / 2 * k2v)
        k4y, k4v = v + h * k3v, accel(y + h * k3y, v + h * k3v)
        y += h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y)
        v += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
    return _HG_M * G + mu * (v * v + y * accel(y, v))


CASES: tuple[Case, ...] = (
    Case(
        key="three_times",
        unit="N",
        # Half-way through the fall, t = 0.2258 s: 3/2 · 0.1 kg/m · g² · t² = 0.7355 N, three times the 25 cm on the pan.
        expected=lambda: 1.5 * (_PAGE_M / _PAGE_L) * G**2 * _half_time() ** 2,
        measured=lambda: engine.moment(engine.chain_of("ideal", _PAGE_L, _PAGE_M), _half_time()).reading_n,
        # The same closed form by another hand: rounding only.
        tolerance=1e-12,
        sources=(_THEORY, _EQ12),
        setting=_setting(t_s=_half_time()),
    ),
    Case(
        key="last_link",
        unit="N",
        # Their 29.6 g as an ideal chain: 3 · 0.0296 kg · g = 0.8708 N, 88.8 g on the scale, then 29.6 g.
        expected=lambda: 3 * _HG_M * G,
        measured=lambda: engine.figures(engine.chain_of("ideal", _HG_L, _HG_M)).end_n,
        tolerance=1e-12,
        sources=(_LAST, _WESLEYAN, _CHAIN),
        setting=_setting(length_m=_HG_L, mass_kg=_HG_M),
    ),
    Case(
        key="ball_time",
        unit="",
        # α = 1 − 0.83 = 0.17 in eq. (9): 0.93973 of the free fall; the page 0.94042.
        expected=lambda: _tau_eq9(1 - _HG_GAMMA),
        measured=lambda: engine.figures(_ball_hg()).share,
        # Half a percent, Hamm and Géminard's own two digits; the page's pull fades over the last link, eq. 9's does not.
        tolerance=5e-3,
        sources=(_EQ5, _TAU, _CHAIN),
        setting=_setting(chain="ball", length_m=_HG_L, mass_kg=_HG_M),
    ),
    Case(
        key="measured_early",
        unit="s",
        # Measured: the force dropped about 38 ms before a free fall's end; the page's ball chain lands 37.1 ms early.
        expected=lambda: _HG_EARLY_S,
        measured=lambda: engine.figures(_ball_hg()).early_s,
        # Their sensor's 2 ms in 38 ms: 5.3 %.
        tolerance=_SENSOR_S / _HG_EARLY_S,
        sources=(_EARLY, _SENSOR, _EQ5),
        setting=_setting(chain="ball", length_m=_HG_L, mass_kg=_HG_M),
    ),
    Case(
        key="momentum",
        unit="N",
        # At 0.5 s 0.601 m still hangs at 5.68 m/s; µ·(ẏ² + y·ÿ) + M·g = 0.6160 N, 2.12 times the chain's weight.
        expected=_by_newton,
        measured=lambda: engine.moment(_ball_hg(), _LATE_S).reading_n,
        # Simpson's sums and the halving against Runge–Kutta every 10 µs: well under a millionth.
        tolerance=1e-7,
        sources=(_EQ3, _EQ5, _FADE),
        derived=True,
        setting=_setting(chain="ball", length_m=_HG_L, mass_kg=_HG_M, t_s=_LATE_S),
    ),
)
