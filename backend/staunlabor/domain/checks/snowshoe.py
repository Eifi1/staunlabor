"""Why the hare does not sink in, checked: Gold's two formulas for the strength of snow, at 300 and at 100 kg/m³; the density from which
a coyote, a wolf and a moose hardly sink, against Sullender's tracks; and how far a person sinks, worked by hand from the strength and
CRREL's sinkage (derived).

What is measured is the engine's :func:`snowshoe_pressure.figures`, which the browser port (``simulate/snowshoe.ts``) is held to. The
three animals compare the model with nature, and their tolerances are the difference: 15 % for the coyote, 4 % for the wolf, 12.5 % for
the moose. They are not to be tightened, and the wolf's is luck: the caribou, which is on the page and not a case, is 27 % off.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import snowshoe_pressure as engine

_GOLD = "L. W. Gold, “The strength of snow in compression”, Journal of Glaciology 2 (20), 1956, p. 722"
_GOLD_URL = "https://doi.org/10.3189/S0022143000024953"
_SETTLED = Source(
    cite=_GOLD,
    url=_GOLD_URL,
    quote="Between the densities of 0·2 gm./cm.³ and 0·4 gm./cm.³ the relation between hardness and density can be expressed by the "
    "equation: H̄ = 3·55 × 10⁴ ρ̄^3·92, where H̄ is the hardness defined by the mean logarithm and ρ̄ is the mean density.",
)
_FRESH = Source(
    cite=_GOLD,
    url=_GOLD_URL,
    quote="Below the density 0·15 gm./cm.³ the relationship is given by: H̄ = 6·67 e^(10·24 ρ̄)",
)
_THESIS = "B. K. Sullender, “Living on Winter’s Edge: Snow Ecology of Large Mammals in Northern Ecosystems” (dissertation, University of "
_THESIS += "Washington, 2023)"
_THESIS_URL = (
    "https://digital.lib.washington.edu/server/api/core/bitstreams/d1fecbd9-1ad0-4909-a58d-0e85de281f19/content"
)
_LOADS = Source(
    cite=f"{_THESIS}, table 2.1: foot loading 160 g/cm² for the coyote, 180 for the wolf, 650 for the adult moose",
    url=_THESIS_URL,
    quote="hind limb length and foot loading values should be considered as general estimates rather than precise values.",
)
_PREDATORS = Source(
    cite=f"{_THESIS}, §2.4.3",
    url=_THESIS_URL,
    quote="220 kg/m3 (95% CI: 200-230 kg/m3) for coyotes, and 270 kg/m3 (95% CI: 240-300 kg/m3) for wolves",
)
_MOOSE = Source(
    cite=f"{_THESIS}, §2.4.3",
    url=_THESIS_URL,
    quote="This threshold of support for adult moose was 410 kg/m3 (95% CI: 380-450 kg/m3), which corresponded to an inflection point in "
    "the GAM curve",
)
_SINKAGE = Source(
    cite="CRREL Report 97-3, “Vehicle mobility in snow”, equation 2",
    url="https://coldregionsresearch.tpub.com/CR97_03/CR97_030013.htm",
    quote="Sinkage z is predicted by z = h [1 – (ρ0/ρf)] (2) where h = snow depth ρ0 = undisturbed snow density ρf = the pressure bulb "
    "density.",
)
_SHOES = Source(
    cite="Wikipedia, “Ground pressure”, table (“Average human, flat shoes”, kPa)",
    url="https://en.wikipedia.org/wiki/Ground_pressure",
    quote="17",
)

_OLD_SNOW = engine.Walk("person", 1.0, 300.0, 60.0)
_NEW_SNOW = engine.Walk("person", 1.0, 100.0, 60.0)
_COYOTE = engine.Walk("coyote")
_WOLF = engine.Walk("wolf")
_BULL = engine.Walk("moose")
_PERSON = engine.Walk()

CASES: tuple[Case, ...] = (
    Case(
        key="settled",
        unit="g/cm²",
        expected=lambda: 3.55e4 * 0.3**3.92,
        measured=lambda: engine.figures(_OLD_SNOW).strength,
        tolerance=1e-6,
        sources=(_SETTLED,),
        setting=asdict(_OLD_SNOW),
    ),
    Case(
        key="fresh",
        unit="g/cm²",
        expected=lambda: 6.67 * 2.718281828459045**1.024,
        measured=lambda: engine.figures(_NEW_SNOW).strength,
        tolerance=1e-6,
        sources=(_FRESH,),
        setting=asdict(_NEW_SNOW),
    ),
    Case(
        key="coyote",
        unit="kg/m³",
        expected=lambda: 220.0,
        measured=lambda: engine.figures(_COYOTE).carries,
        # Real tracks: the model asks for snow 15 % denser than the measured animals did.
        tolerance=0.15,
        sources=(_PREDATORS, _LOADS),
        setting=asdict(_COYOTE),
    ),
    Case(
        key="wolf",
        unit="kg/m³",
        expected=lambda: 270.0,
        measured=lambda: engine.figures(_WOLF).carries,
        # Real tracks, 4 % off.
        tolerance=0.04,
        sources=(_PREDATORS, _LOADS),
        setting=asdict(_WOLF),
    ),
    Case(
        key="moose",
        unit="kg/m³",
        expected=lambda: 410.0,
        measured=lambda: engine.figures(_BULL).carries,
        # Real tracks: the model's snow is 12 % lighter than what the measured animals needed.
        tolerance=0.125,
        sources=(_MOOSE, _LOADS),
        setting=asdict(_BULL),
    ),
    Case(
        key="sink",
        unit="cm",
        # 17 kPa are 173.35 g/cm², which Gold's formula gives at 0.2573 g/cm³; 60 cm of 0.15 g/cm³ shrink to 60·0.15/0.2573.
        expected=lambda: 60 * (1 - 0.15 / (17 / 0.0980665 / 3.55e4) ** (1 / 3.92)),
        measured=lambda: engine.figures(_PERSON).sink_cm,
        tolerance=1e-6,
        sources=(_SETTLED, _SINKAGE, _SHOES),
        derived=True,
        setting=asdict(_PERSON),
    ),
)
