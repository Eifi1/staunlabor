"""The fish and its bubble of gas, checked: the volume that balances a cod and the depths between which it swims at no extra cost,
against the paper the model is taken from; the bladder of a fish pulled up, against Boyle's law; how fast a cod in balance sinks,
against tagged fish in the North Sea (all sourced); the height up to which a perch swims freely, and the hours until a pulled-up fish
is in balance, worked by hand from the sources' figures (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import swim_bladder as engine

_PAPER = "https://bio.uib.no/te/papers/Strand_2005_Modelling_buoyancy.pdf"
_CITE = "E. Strand, C. Jørgensen, G. Huse, “Modelling buoyancy regulation in fishes with swimbladders”, Ecological Modelling 185 (2005)"
_NEUTRAL = Source(
    cite=f"{_CITE}, § 2.2",
    url=_PAPER,
    quote="A submerged fish has neutral buoyancy when it displaces a volume of water with a mass equal to its body mass "
    "(Archimedes’ principle).",
)
_FLESH = Source(
    cite=f"{_CITE}, § 2.7",
    url=_PAPER,
    quote="A value of 1081 kg m−3 was used for cod tissue density (Harden Jones and Scholes, 1985).",
)
_EASY = Source(
    cite=f"{_CITE}, § 4.2",
    url=_PAPER,
    quote="be able to freely deviate within 89 and 106% of optimal swimbladder volume. Adapted to 100 m, this means that moving "
    "between 93 and 114 m would be without additional energetic costs.",
)
_OVAL = Source(
    cite=f"{_CITE}, § 2.5",
    url=_PAPER,
    quote="Second, the pressure gradient between the swimbladder and the arterial blood (in this model calculated as P − P0) "
    "determines the amount of gas that can be physically dissolved. Third, available oxygen-binding sites on haemoglobin can "
    "transport additional oxygen.",
)
_CRITICAL = Source(
    cite=f"{_CITE}, § 2.7",
    url=_PAPER,
    quote="was chosen so that a 2-kg cod would have a critical depth zc ≈ 533 m.",
)
_BOYLE = Source(
    cite="Wikipedia, “Boyle's law”",
    url="https://en.wikipedia.org/wiki/Boyle%27s_law",
    quote="Boyle's law states that when the temperature of a given mass of confined gas is constant, the product of its pressure and "
    "volume is also constant.",
)
_TAGGED = Source(
    cite="G. P. Arnold, M. Greer Walker, “Vertical movements of cod (Gadus morhua L.) in the open sea and the hydrostatic function of "
    "the swimbladder”, ICES Journal of Marine Science 49 (1992) 357–372, abstract",
    url="https://doi.org/10.1093/icesjms/49.3.357",
    quote="Most fish spent long periods in midwater and a third of them increased their depth slowly and steadily, suggesting that "
    "they were maintaining neutral buoyancy and at the same time secreting swimbladder gas. The rates of descent, which ranged from "
    "0.3 to 0.8 mh−1, were consistent with predictions made from measurements of gas secretion rates of small cod in the laboratory. … "
    "conclude that most fish are negatively buoyant on the sea bed and only in neutral buoyancy at the top of their vertical range. "
    "These ascents … involved … pressure reductions of 30–70%, sufficient in two cases to have burst the swimbladder had it "
    "initially been fully inflated.",
)
_PERCH = Source(
    cite="F. R. Harden Jones, “The Swimbladder and the Vertical Movements of Teleostean Fishes”, Journal of Experimental Biology 29 "
    "(1952) 94–109, abstract",
    url="https://doi.org/10.1242/jeb.29.1.94",
    quote="Perch can only swim freely above their plane of equilibrium within a narrow zone whose height is equivalent to a 16% "
    "(one-sixth) reduction in the total pressure to which they are adapted. Excursions from this zone would not involve more than a "
    "33 % reduction of the total pressure.",
)

_HOME = engine.Fish()
_PULLED = engine.Fish(balance_m=30.0, depth_m=10.0)
_DEEP = engine.Fish(balance_m=100.0, depth_m=100.0)
_SINKS = engine.Fish(balance_m=20.0, depth_m=30.0)
#: Equation 1 by hand, ml.
_RIGHT_ML = 2.0 * (1 / 1026 - 1 / 1081) * 1e6


def _hours_by_hand() -> float:
    """Two atmospheres' worth of gas too much, over what blood and wall take away at 10 m, where the bladder is an atmosphere above
    the blood: a quarter of 26.6 ml of blood a minute, 0.04/0.63 of it dissolved gas and 0.10·0.15 bound; and the wall's leak."""
    blood = 26.6 * 0.25 * (0.04 / 0.63 + 0.10 * 0.15)
    half = (3 * _RIGHT_ML * 1e-6 / (40 * math.pi)) ** (1 / 3)
    e = math.sqrt(0.99)
    leak = 1.5e-9 * 2 * math.pi * half**2 * (1 + 10 * math.asin(e) / e) * 6e7
    return 2 * _RIGHT_ML / (blood + leak) / 60


CASES: tuple[Case, ...] = (
    Case(
        key="right",
        unit="ml",
        expected=lambda: _RIGHT_ML,
        measured=lambda: engine.figures(_HOME).right_ml,
        tolerance=1e-9,
        sources=(_NEUTRAL, _FLESH),
        setting=dict(asdict(_HOME)),
    ),
    Case(
        key="doubled",
        unit="ml",
        # From 4 atmospheres to 2.
        expected=lambda: _RIGHT_ML * 4 / 2,
        measured=lambda: engine.figures(_PULLED).bladder_ml,
        tolerance=1e-9,
        sources=(_BOYLE,),
        setting=dict(asdict(_PULLED)),
    ),
    Case(
        key="easy",
        unit="m",
        expected=lambda: 114.0,
        measured=lambda: engine.figures(_DEEP).easy_bottom_m,
        # The paper gives whole metres.
        tolerance=0.5 / 114,
        sources=(_EASY,),
        setting=dict(asdict(_DEEP)),
    ),
    Case(
        key="sinking",
        unit="m/h",
        # The middle of 0.3 to 0.8, allowed as far as its ends.
        expected=lambda: 0.55,
        measured=lambda: engine.figures(_SINKS).drift_m_h,
        tolerance=0.25 / 0.55,
        sources=(_TAGGED,),
        setting=dict(asdict(_SINKS)),
    ),
    Case(
        key="perch",
        unit="m",
        # 4 atmospheres less 16 %: 3.36, that is 2.36 of water.
        expected=lambda: 23.6,
        measured=lambda: engine.figures(_HOME).perch_top_m,
        tolerance=1e-9,
        sources=(_PERCH,),
        setting=dict(asdict(_HOME)),
        derived=True,
    ),
    Case(
        key="hours",
        unit="h",
        expected=_hours_by_hand,
        measured=lambda: engine.figures(_PULLED).hours,
        tolerance=1e-9,
        sources=(_OVAL, _CRITICAL),
        setting=dict(asdict(_PULLED)),
        derived=True,
    ),
)
