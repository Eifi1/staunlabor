"""Water that stands, checked: the least gelatine that sets, against the half per cent from which Djabourov, Leblond and
Papon saw solutions gel; the middle of the melting of a jelly set at 26.5 °C and the helices left at 28 °C, against
their measurements; the stiffness of a 10 % gel, against Baumberger, Caroli and Martina; what a Bloom tester would read
(derived); and the temperature at which the net falls apart, found another way (derived).

Not one of these numbers went into the model: its line of melting stands on 10 °C and on collagen, its stiffness on one
value at 14 % helices, its threshold on 4.7 % gelatine.

There is no route: the page draws the browser port (``simulate/jelly.ts``), held to this engine by ``simulate/cases``;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gelatin_gel as engine

_CITE_ONE = (
    "M. Djabourov, J. Leblond, P. Papon, “Gelation of aqueous gelatin solutions. I. Structural investigation”, "
    "J. Phys. France 49, 319 (1988), doi:10.1051/jphys:01988004902031900"
)
_URL_ONE = "https://hal.science/jpa-00210699v1"
_CITE_TWO = (
    "M. Djabourov, J. Leblond, P. Papon, “Gelation of aqueous gelatin solutions. II. Rheology of the sol-gel "
    "transition”, J. Phys. France 49, 333 (1988), doi:10.1051/jphys:01988004902033300"
)
_URL_TWO = "https://hal.science/jpa-00210700v1"
_CITE_CRACK = (
    "T. Baumberger, C. Caroli, D. Martina, “Fracture of a biopolymer gel as a viscoplastic disentanglement process”, "
    "arXiv:cond-mat/0607113 (2006)"
)
_URL_CRACK = "https://arxiv.org/abs/cond-mat/0607113"

_HALF = Source(
    cite=f"{_CITE_ONE}, introduction",
    url=_URL_ONE,
    quote="Starting with low concentrations, half a percent, and rising up to 50 %, the gelatin + water solutions form "
    "homogeneous systems which gel by lowering the temperature below 30 °C, say roughly at room temperature.",
)
_PEAKS = Source(
    cite=f"{_CITE_ONE}, figure 6b",
    url=_URL_ONE,
    quote="Tm = 32 °C … Concentration c = 4.7 % g/g and different annealing temperatures : a) T = 22 °C, b) T = 26.5 °C",
)
_LINE = Source(
    cite=f"{_CITE_ONE}, §1.2.4",
    url=_URL_ONE,
    quote="Tm is a linear increasing function of Tq which can be extrapolated to the melting temperature of collagen "
    "for a gel ideally formed at 36 °C. However for the highest gelation temperatures (Tq = 26.5 and Tq = 28.2 °C), the "
    "thermal stability is actually improved as compared with the extrapolation line. The bimodal behaviour is observed.",
)
_JUMP = Source(
    cite=f"{_CITE_ONE}, §1.2.3",
    url=_URL_ONE,
    quote="We can see in figure 5 that a great number of helices disappears in less than 10 min, the helix amount "
    "decreasing to χ = 0.30. Then a much slower « melting » proceeds within 10 h leading to a minimum at χ = 0.18",
)
_THRESHOLD = Source(
    cite=f"{_CITE_TWO}, §2.1",
    url=_URL_TWO,
    quote="for helix amounts above χ ≈ 7 %, the modulus increases strongly with the helix amount and the medium is "
    "almost purely elastic",
)
_ELEVEN = Source(
    cite=f"{_CITE_CRACK}, caption of figure 1",
    url=_URL_CRACK,
    quote="Nominal stress σ = F/(e0 L0) versus stretching ratio λ for a c = 10 wt%, φ = 0 wt% sample plate. The dashed "
    "line is the extrapolation of the small strain linear response. Its slope is four times the effective shear "
    "modulus µ∗ = 11 kPa",
)
_HISTORY = Source(
    cite=f"{_CITE_CRACK}, §2.1",
    url=_URL_CRACK,
    quote="The mould is set at 2±0.5 °C for 15 h, then clamped to the mechanical testing set-up and left at room "
    "temperature (19±1 °C) for 1 h.",
)
_BLOOM = Source(
    cite="Wikipedia, “Gelatin dessert”",
    url="https://en.wikipedia.org/wiki/Gelatin_dessert",
    quote="It is defined by the force in grams required to press a 12.5 mm (0.49 in) diameter plunger 4 mm (0.16 in) "
    "into 112 g (4.0 oz) of a standard 6.67% w/v gelatine gel at 10 °C (50 °F).",
)
_RANGE = Source(
    cite="Wikipedia, “Gelatin”",
    url="https://en.wikipedia.org/wiki/Gelatin",
    quote="Commercial gelatin will have a gel strength of around 90 to 300 grams Bloom using the Bloom test of gel "
    "strength.",
)


def _with(gelatine_g: float, set_c: float, now_c: float | None = None) -> engine.JellyFigures:
    return engine.figures(engine.Jelly(gelatine_g, set_c, set_c if now_c is None else now_c))


def _setting(gelatine_g: float, set_c: float, now_c: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the gelatine, the temperature it set at and the one it has."""
    return {"gelatine_g": gelatine_g, "set_c": set_c, "now_c": set_c if now_c is None else now_c}


def _bloom_g() -> float:
    """A flat stamp pressed into something that keeps its volume: ``F = 8·G·a·d``, as grams."""
    return 8 * _with(6.67, 10.0).stiffness_pa * 0.00625 * 0.004 / 9.80665 * 1000


def _runs_by_hand() -> float:
    """2 g set at 5 °C, warmed until 0.329 g of its 1.23 g of helices are left: halving, the source's numbers anew."""
    middle = 36 - 31 * 10.5 / 26
    step = (2 + 31 * 7 / 26) / (2 * math.log(3 + math.sqrt(8)))
    low, high = 5.0, 45.0
    for _ in range(80):
        mid = (low + high) / 2
        left = (1 + math.exp((5 - middle) / step)) / (1 + math.exp((mid - middle) / step))
        low, high = (mid, high) if 2 * 0.615 * left > 0.329 else (low, mid)
    return (low + high) / 2


def _runs() -> float:
    runs = _with(2.0, 5.0).runs_c
    assert runs is not None
    return runs


CASES: tuple[Case, ...] = (
    Case(
        key="least",
        unit="g",
        expected=lambda: 0.5,
        measured=lambda: _with(0.5, 5.0).least_g,
        # "Half a percent" is a round number: 7 % off.
        tolerance=0.1,
        sources=(_HALF, _THRESHOLD),
        setting=_setting(0.5, 5.0),
    ),
    Case(
        key="peak",
        unit="°C",
        expected=lambda: 32.0,
        measured=lambda: _with(4.7, 26.5).melting_c,
        # 0.2 °C off; the peak's middle is read to half a degree. The source's second peak, at 36 °C, is not in the model.
        tolerance=0.016,
        sources=(_PEAKS, _LINE),
        setting=_setting(4.7, 26.5),
    ),
    Case(
        key="warmed",
        unit="%",
        expected=lambda: 30.0,
        measured=lambda: 100 * _with(4.7, 20.0, 28.0).share,
        # The value after ten minutes; 5 % off. It had 48 % at the start, after 260 hours, the page 44.5 after 100.
        tolerance=0.1,
        sources=(_JUMP,),
        setting=_setting(4.7, 20.0, 28.0),
    ),
    Case(
        key="firm",
        unit="Pa",
        expected=lambda: 11000.0,
        measured=lambda: _with(10.0, 5.0, 19.0).stiffness_pa,
        # Carried on from one value at 150 Pa, with the helices of four days instead of their 15 hours (at 2 °C, where
        # the page has 5 at the least), and for another gelatine: 1.7 times as much. It holds the order only.
        tolerance=0.9,
        sources=(_ELEVEN, _HISTORY),
        setting=_setting(10.0, 5.0, 19.0),
    ),
    Case(
        key="bloom",
        unit="g",
        # The middle of 90 to 300.
        expected=lambda: 195.0,
        measured=_bloom_g,
        # The whole of the trade's range; no single value is stated.
        tolerance=105 / 195,
        sources=(_BLOOM, _RANGE),
        derived=True,
        setting=_setting(6.67, 10.0),
    ),
    Case(
        key="falls",
        unit="°C",
        expected=_runs_by_hand,
        measured=_runs,
        # The same root by another way.
        tolerance=1e-9,
        sources=(_LINE, _THRESHOLD),
        derived=True,
        setting=_setting(2.0, 5.0),
    ),
)
