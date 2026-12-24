"""The gecko on the pane, checked: the force of one hair and the grip of one toe against
measurements on tokay geckos; the pull per area of tightly packed tips against the estimate of
Autumn et al.; the tenfold force of a hundredfold division against Arzt et al.; and the fewest
tips that hold the animal (derived), by the pull per area instead of the sum over the tips.

Read on 2026-12-24: Autumn et al., Nature 405, 681 (2000), in the authors' own copy; Autumn et
al., PNAS 99, 12252 (2002); Arzt, Gorb and Spolenak, PNAS 100, 10603 (2003); Huber et al., PNAS
102, 16293 (2005); Gravish et al., J. R. Soc. Interface 5, 339 (2008); Wikipedia's "Gecko",
"Gecko feet", "Synthetic setae" and "Van der Waals force". Only the abstracts of Autumn and
Peattie (2002) and of Autumn et al., "Frictional adhesion" (2006): their pages ask whether a
person is reading.

The hair's agreement is not the model's accuracy: a single tip measured by Huber et al. held
11 nN on glass, and the model's tip holds 92. The hair and the toe agree because the tips'
real number, size and shape are off together.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gecko_foot as engine

_PNAS02 = "K. Autumn et al., “Evidence for van der Waals adhesion in gecko setae”, PNAS 99, 12252–12256 (2002)"
_PNAS02_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC129431/"

_HAIR = Source(
    cite=_PNAS02,
    url=_PNAS02_URL,
    quote="Adhesion of a single gecko seta on the hydrophobic MEMS cantilever (41.3 μN ± 0.18; x̄ ± SE; n = 61) "
    "differed by only 2% from that measured on the hydrophilic sensor (40.4 μN ± 0.13; x̄ ± SE; n = 70)",
)
_FOOT = Source(
    cite="K. Autumn et al., “Adhesive force of a single gecko foot-hair”, Nature 405, 681–685 (2000), the authors’ copy",
    url="https://www.cs.cmu.edu/~msitti/papers/nature00.pdf",
    quote="Microscopy has shown that a gecko’s foot possesses nearly five hundred thousand keratinous hairs or setae. … "
    "with approximately 100 mm2 of pad area … Since the number of spatulae per seta varies from 100 to 1000 … The feet "
    "of a Tokay gecko (Gekko gecko) contain approximately one billion spatulae",
)
_TOE = Source(
    cite=_PNAS02,
    url=_PNAS02_URL,
    quote="Parallel stress of live gecko toes on GaAs (0.213 N/mm2 ± 0.007; x̄ ± SE; n = 39) and Si (0.218 N/mm2 "
    "±0.008; x̄ ± SE; n = 49) semiconductors was not significantly different",
)
_STRESS = Source(
    cite=_PNAS02,
    url=_PNAS02_URL,
    quote="adhesive stress from our force measurements is ≈576,000 N/m2 … F = 3/2πRW per sphere … If the spatulae are "
    "tightly packed together, the stress will be approximately (3/2)πRW/πR2 = (3/2)W/R. Using a typical adhesion energy "
    "for van der Waals surfaces (W = 50–60 mJ/m2), we can calculate the predicted radii … R = 0.13–0.16 μm.",
)
_SPLIT = Source(
    cite="E. Arzt, S. Gorb, R. Spolenak, “From micro to nano contacts in biological attachment devices”, PNAS 100, "
    "10603–10606 (2003), eq. 4",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC196850/",
    quote="by splitting up the contact into n subcontacts (setae), each with radius R/√n (self-similar scaling), the total "
    "adhesion force is increased to F′_C = √n·F_C.",
)
_WEIGHT = Source(
    cite="Wikipedia, “Gecko”, § Adhesion ability",
    url="https://en.wikipedia.org/wiki/Gecko",
    quote="The setae of a typical mature 70-gram (2.5 oz) gecko would be capable of supporting a weight of 133 kilograms",
)

#: "nearly five hundred thousand" hairs on a foot.
_HAIRS = 5.0e5
#: The middle of the 0.13 to 0.16 µm the paper finds.
_RADIUS_M = 0.145e-6


def _setting(tips: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the gecko alone, every tip on the glass."""
    return {"tips": tips, "load_kg": 0.0, "touching_pct": 100.0}


def _shown(tips: float) -> engine.GeckoFigures:
    return engine.figures(engine.Setup(tips))


def _tips_of(radius_m: float) -> float:
    return engine.SOLE_M2 / (math.pi * radius_m**2)


def _fewest() -> float:
    """The tips of the radius at which 3/2·W/R over the sole is the gecko's weight."""
    return _tips_of(1.5 * 0.055 * 1.0e-4 / (0.070 * 9.80665))


CASES: tuple[Case, ...] = (
    Case(
        key="hair",
        unit="µN",
        expected=lambda: 40.4,
        measured=lambda: _shown(engine.GECKO_TIPS).foot_n / _HAIRS * 1e6,
        # W is known to 50 to 60 mJ/m² and the tips of a hair to 100 to 1000; 46.2 comes out.
        tolerance=0.15,
        sources=(_HAIR, _FOOT),
        setting=_setting(engine.GECKO_TIPS),
    ),
    Case(
        key="toe",
        unit="N/cm²",
        expected=lambda: 21.8,
        measured=lambda: _shown(engine.GECKO_TIPS).foot_n / (engine.SOLE_M2 * 1e4),
        # Measured along the glass, reckoned straight off it; and W is as uncertain as above.
        tolerance=0.1,
        sources=(_TOE, _FOOT),
        setting=_setting(engine.GECKO_TIPS),
    ),
    Case(
        key="stress",
        unit="kPa",
        expected=lambda: 576.0,
        measured=lambda: _shown(_tips_of(_RADIUS_M)).foot_n / engine.SOLE_M2 / 1000,
        # The paper's own radii run from 0.13 to 0.16 µm, a tenth to either side of the one set.
        tolerance=0.1,
        sources=(_STRESS,),
        setting=_setting(_tips_of(_RADIUS_M)),
    ),
    Case(
        key="hundred",
        unit="",
        expected=lambda: math.sqrt(100),
        measured=lambda: _shown(1.0e6).foot_n / _shown(1.0e4).foot_n,
        tolerance=1e-9,
        sources=(_SPLIT,),
        setting=_setting(1.0e6),
    ),
    Case(
        key="threshold",
        unit="",
        expected=_fewest,
        measured=lambda: _shown(1.0).needed_tips,
        tolerance=1e-9,
        sources=(_STRESS, _FOOT, _WEIGHT),
        derived=True,
        setting=_setting(220_384.0),
    ),
)
