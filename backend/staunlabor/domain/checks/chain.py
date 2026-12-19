"""The chain fountain, checked: the steady height and speed against Biggins and
Warner's principal result (``h₂/h₁ = α/(1 − α − β)``, ``v² = h₁g/(1 − α − β)``)
with Biggins' fitted α and β; the classical pick-up without a push, against
their energy ratio, which keeps half; their three-bead link, α = 1/6 and a
fifth of the drop; their measured fountains' linear fit, 0.14 of the drop; and
Pantaleone's measured speed against the speed the model gives his measured
height.

The task's references held: Biggins and Warner (Proc. R. Soc. A 470, 20130689,
2014) and Biggins (EPL 106, 44001, 2014), read from arXiv:1310.4056v2 and
arXiv:1401.5810v2, the publisher's pages refusing a reader without a browser.
Pantaleone (*Am. J. Phys.* 85, 414, 2017, read from arXiv:1910.03125) was
found while reading and gives the measured speeds. Mould's videos are history
only. The museum's list has no chain fountain.

What is measured is what the page shows: the engine's start-up loop
(:func:`run`, the steps the page takes), run until the beaker is empty, and its
last moment's height and speeds. The expected values are the sources' formulas
worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chain_fountain as engine

_URL_BW = "https://arxiv.org/abs/1310.4056"
_CITE_BW = (
    "J. S. Biggins, M. Warner, “Understanding the chain fountain”, Proc. R. Soc. A 470, 20130689 (2014), "
    "doi:10.1098/rspa.2013.0689, read from arXiv:1310.4056v2"
)
_URL_B = "https://arxiv.org/abs/1401.5810"
_CITE_B = (
    "J. S. Biggins, “Growth and shape of a chain fountain”, EPL 106, 44001 (2014), "
    "doi:10.1209/0295-5075/106/44001, read from arXiv:1401.5810v2"
)
_URL_P = "https://arxiv.org/abs/1910.03125"
_CITE_P = (
    "J. Pantaleone, “A quantitative analysis of the chain fountain”, Am. J. Phys. 85, 414 (2017), "
    "doi:10.1119/1.4980071, read from arXiv:1910.03125"
)

_PRINCIPAL = Source(
    cite=f"{_CITE_BW}, eqs. (0.4)–(0.6)",
    url=_URL_BW,
    quote="The momentum of the chain that is being picked up is now provided by both R and TT giving TT + R = λv². "
    "(0.4) On dimensional grounds all the forces must be proportional to λv² so we write R = αλv² TF = βλv², (0.5) "
    "where setting α = β = 0 recovers the traditional view. We can now straightforwardly solve our equations to "
    "yield h2/h1 = α/(1 − α − β), v² = h1g/(1 − α − β), (0.6) our principal results.",
)
_FIT = Source(
    cite=f"{_CITE_B}, p. 4",
    url=_URL_B,
    quote="Fixing h1 and θp to their experimental values, a good match is achieved for large-angle fountains, and "
    "the height of all fountains, by taking α = 0.12 and β = 0.11, consistent with [4] and [11].",
)
_LEVEL = Source(
    cite=f"{_CITE_B}, eqs. (8)–(9)",
    url=_URL_B,
    quote="v = √(gh1/(1 − α − β)) … The fountain height above the pot is simply h2 = y(b): h2 = αh1(1 − sin(θp))/"
    "(1 − α − β). (9) … If the pot is level (θp = 0) the height is maximal and w = 0 so the fountain is vertical.",
)
_GROWTH = Source(
    cite=f"{_CITE_B}, p. 4",
    url=_URL_B,
    quote="Experimental data for fountain growth was obtained, again using a 1.8m drop, by recording the height of "
    "the apex above the level of beads in the pot every 0.17s. … The fountain was initiated with the chain touching "
    "the ground to match the theory. The total length of the chain was 50m, and the fountain lasted 12s.",
)
_ENERGY = Source(
    cite=f"{_CITE_BW}, eq. (0.7)",
    url=_URL_BW,
    quote="A unit length of chain gains kinetic energy ½λv² and releases potential energy λgh1. The ratio of the "
    "two is KE/PE = ½v²/(gh1) = 1/(2(1 − α − β)), (0.7) … Classically α = β = 0, this ratio is 1/2 and half the "
    "potential energy is dissipated in the pickup process.",
)
_NO_FOUNTAIN = Source(
    cite=f"{_CITE_BW}, p. 1",
    url=_URL_BW,
    quote="Traditionally we would expect this momentum to be provided by the tension TT in the chain immediately "
    "above the table, giving TT = λv². Combining this with eqns. (0.1) and (0.2) we immediately see that h2 = 0; "
    "there is no fountain.",
)
_LINK = Source(
    cite=f"{_CITE_BW}, eq. (0.10) and p. 4",
    url=_URL_BW,
    quote="α = R/(λv²) = ½(1 − I/(¼mb²)). (0.10) One can estimate I of a link by recognizing that large bend in our "
    "chain is only achievable over about 6 beads, so we model one link in the chain as three connected beads (fig. "
    "3). The moment of inertia about the center of mass is I = 2(m/3)(b/2)² = mb²/6 which yields α = 1/6. If β is "
    "small this yields h2 ∼ h1/5.",
)
_LINEAR = Source(
    cite=f"{_CITE_BW}, Fig. 2",
    url=_URL_BW,
    quote="Fountain height h2 plotted against drop h1, the linear fit has h2 = 0.14h1. The data was collected using "
    "a 50m nickel-plated brass ball-chain consisting of balls of diameter 4.5mm connected by rods of length 2mm",
)
_SIMILAR = Source(
    cite=f"{_CITE_P}, §II",
    url=_URL_P,
    quote="These results are consistent with those in Ref. 18, which measured a value habove/hbelow = 0.14 for a "
    "chain with dimensions similar to the large-ball chain used here",
)
_SPEEDS = Source(
    cite=f"{_CITE_P}, Table 2",
    url=_URL_P,
    quote="Measured and predicted observables for the chain fountain. The measured values are the averages of the "
    "dimensionless ratios plotted in Fig. 4. All uncertainties are statistical only. … Measured: habove/hbelow, "
    "V/Vfree-fall; Predicted: habove/hbelow, V/Vfree-fall, θc (degrees) … Large ball 0.12 ± 0.01 0.69 ± 0.03 0.13 "
    "0.748 ± 0.003 16",
)
_FREE_FALL = Source(
    cite=f"{_CITE_P}, §II, eq. (1)",
    url=_URL_P,
    quote="For each chain type, the chain fountain was observed for three different average heights below the "
    "container (hbelow): 1.29 m, 2.35 m and 3.57 meters … The free-fall speed was calculated using Vfree-fall = "
    "√(2ghbelow) (1) This is the speed the chain would have if mechanical energy were conserved.",
)
_DRAG = Source(
    cite=f"{_CITE_P}, §III.A and §V",
    url=_URL_P,
    quote="The predicted values are slightly larger, but generally in reasonable agreement, with the measured "
    "values. … The discrepancy could be due to a drag force acting on the moving chain. … The simultaneous "
    "measurements of chain speed and habove/hbelow presented here suggest that the effects of any downward force on "
    "the chain where it impacts the floor can be neglected.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.80665
_ALPHA = 0.12
_BETA = 0.11
#: Pantaleone's large-ball chain: its rise over its drop, its middle drop, its length.
_P_RISE = 0.12
_P_DROP = 2.35
_P_CHAIN = 30.0
#: A chain long enough that the fountain has settled to the last digits before the beaker is empty.
_LONG = 200.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's chain, 1 m above the floor,
    50 m long, and what the case changes."""
    out: dict[str, float | str] = {"drop_m": 1.0, "alpha": _ALPHA, "beta": _BETA, "chain_m": 50.0}
    out.update(values)
    return out


def _three_beads_alpha() -> float:
    """The source's ``α = ½(1 − I/(¼mb²))`` with its ``I = 2·(m/3)·(b/2)² = mb²/6``."""
    inertia = 2 * (1 / 3) * 0.5**2
    return 0.5 * (1 - inertia / 0.25)


def _end(**values: float) -> engine.Moment:
    """The page's run of the case's chain, to the moment its beaker is empty."""
    return engine.run(engine.Fountain(**values)).end


CASES: tuple[Case, ...] = (
    Case(
        key="steady",
        unit="m",
        # 1 m · 0.12/(1 − 0.12 − 0.11) = 0.155844 m: the fountain stands 15.6 cm over the beaker.
        expected=lambda: 1.0 * _ALPHA / (1 - _ALPHA - _BETA),
        measured=lambda: _end(chain_m=_LONG).height_m,
        # After 56 s the start has died away to the last bits.
        tolerance=1e-9,
        sources=(_PRINCIPAL, _FIT, _LEVEL),
        setting=_setting(chain_m=_LONG),
    ),
    Case(
        key="speed",
        unit="m/s",
        # √(1.8 m · 9.80665 m/s² / 0.77) = 4.78797 m/s: Biggins' drop for the fountain's growth.
        expected=lambda: math.sqrt(1.8 * _G / (1 - _ALPHA - _BETA)),
        measured=lambda: _end(drop_m=1.8, chain_m=_LONG).fall_m_s,
        tolerance=1e-9,
        sources=(_PRINCIPAL, _FIT, _GROWTH),
        setting=_setting(drop_m=1.8, chain_m=_LONG),
    ),
    Case(
        key="classical",
        unit="",
        # α = β = 0: v = √(gh₁), ½v²/(gh₁) = ½, and no fountain.
        expected=lambda: 1 / (2 * (1 - 0 - 0)),
        measured=lambda: 0.5 * _end(alpha=0.0, beta=0.0).fall_m_s ** 2 / (_G * 1.0),
        tolerance=1e-9,
        sources=(_ENERGY, _NO_FOUNTAIN),
        setting=_setting(alpha=0.0, beta=0.0),
    ),
    Case(
        key="three_beads",
        unit="m",
        # I = 2·(m/3)·(b/2)² = mb²/6, α = ½(1 − 4/6) = 1/6; with β = 0, h₂ = (1/6)/(5/6)·1 m = 0.2 m.
        expected=lambda: 1.0 * _three_beads_alpha() / (1 - _three_beads_alpha() - 0.0),
        measured=lambda: _end(alpha=engine.link_alpha(engine.THREE_BEADS), beta=0.0, chain_m=_LONG).height_m,
        tolerance=1e-9,
        sources=(_LINK, _PRINCIPAL),
        setting=_setting(alpha=1 / 6, beta=0.0, chain_m=_LONG),
    ),
    Case(
        key="linear_fit",
        unit="m",
        # The measured fountains' fit, 0.14 of the drop: 14 cm under a beaker 1 m up. The page's chain: 15.6 cm.
        expected=lambda: 0.14 * 1.0,
        measured=lambda: _end(chain_m=_LONG).height_m,
        # Pantaleone measured 0.12 for a chain of the same size, 15 % under Biggins and Warner's 0.14.
        tolerance=0.15,
        sources=(_LINEAR, _SIMILAR, _FIT),
        setting=_setting(chain_m=_LONG),
    ),
    Case(
        key="measured_speed",
        unit="",
        # Pantaleone measured 0.69 ± 0.03 of √(2gh) at a rise of 0.12 of the drop; the model, with
        # α/(1 − α) = 0.12 and β = 0, gives √(1.12/2) = 0.748.
        expected=lambda: 0.69,
        measured=lambda: (
            _end(drop_m=_P_DROP, alpha=_P_RISE / (1 + _P_RISE), beta=0.0, chain_m=_P_CHAIN).fall_m_s
            / math.sqrt(2 * _G * _P_DROP)
        ),
        # Three of the measurement's standard deviations, 0.09 of 0.69.
        tolerance=0.09 / 0.69,
        sources=(_SPEEDS, _FREE_FALL, _DRAG, _PRINCIPAL),
        setting=_setting(drop_m=_P_DROP, alpha=_P_RISE / (1 + _P_RISE), beta=0.0, chain_m=_P_CHAIN),
    ),
)
