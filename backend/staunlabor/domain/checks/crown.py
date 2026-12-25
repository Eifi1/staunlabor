"""Is the crown gold?, checked: C. Rorres's example, 1000 g with 300 g silver, on the balance under water (13.0 g) and at the
water's edge of a vessel 20 cm across (0.41 mm); jewellers' 18 carat gold against the density the London Bullion Market
Association states; tungsten beside gold; air on pure gold; and the assumed beam's tilt, its torques balanced by search.

All sources were read on 2026-12-25. The jewellers' gold is the one case that holds the model to a stated property of a real
alloy; the others hold its sums to another hand's. Not read: "The density of gold-silver-copper alloys and its calculation
from the chemical composition" (Gold Bulletin), whose publisher gave out no text.

There is no time loop: the page draws the browser port (``simulate/crown.ts``), held to this engine by ``simulate/cases``;
what is measured here is the engine's :func:`figures`. The expected values are the sources' numbers worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crown_density as engine

_RORRES = "C. Rorres, “The Golden Crown (Introduction)”, Archimedes Home Page, New York University"
_URL_RORRES = "https://math.nyu.edu/~crorres/Archimedes/Crown/CrownIntro.html"

_BALANCE = Source(
    cite=_RORRES,
    url=_URL_RORRES,
    quote="Its apparent mass in water is thus 1000 minus 64.8 grams, or 935.2 grams. Next, 1000 grams of pure gold has a "
    "volume of 51.8 cubic centimeters, and so its apparent mass in water is 1000 minus 51.8 grams, or 948.2 grams. Thus, "
    "when both ends of the scale are immersed in water, there is an apparent mass of 935.2 grams at one end and an "
    "apparent mass of 948.2 grams at the other end, an imbalance of 13.0 grams.",
)
_LEVEL = Source(
    cite=_RORRES,
    url=_URL_RORRES,
    quote="The difference in the level of water displaced by the wreath and the gold is thus 0.206 minus 0.165 "
    "centimeters, or 0.41 millimeters. This is much too small a difference to accurately observe directly or measure the "
    "overflow from considering the possible sources of error due to surface tension, water clinging to the gold upon "
    "removal, air bubbles being trapped in the lacy wreath, and so forth.",
)
_VITRUVIUS = Source(
    cite="Vitruvius, The Ten Books on Architecture, book IX, introduction, 12, translated by M. H. Morgan (1914), Project "
    "Gutenberg",
    url="https://www.gutenberg.org/cache/epub/20239/pg20239.txt",
    quote="Finally, filling the vessel again and dropping the crown itself into the same quantity of water, he found that "
    "more water ran over for the crown than for the mass of gold of the same weight.",
)
_LBMA = Source(
    cite="London Bullion Market Association, “Density of Gold”, §Density and Alloying",
    url="https://www.lbma.org.uk/wonders-of-gold/items/density-of-gold",
    quote="18 carat gold (ie, with a fineness of 750) with equal proportions of silver and copper has a density of 15.4. "
    "… It is the dependence of density on alloy composition that allows the use of the Archimedes principle for detecting "
    "counterfeit or under-title gold.",
)
_WEIGHING = Source(
    cite="Wikipedia, “Hydrostatic weighing”, §Method",
    url="https://en.wikipedia.org/wiki/Hydrostatic_weighing",
    quote="Relative density (with respect to the liquid) can be calculated using the following formula: … RD = W_air / "
    "(W_air − W_liquid)",
)
_TUNGSTEN = Source(
    cite="Wikipedia, “Gold”, §Characteristics",
    url="https://en.wikipedia.org/wiki/Gold",
    quote="Gold has a density of 19.3 g/cm³, almost identical to that of tungsten at 19.25 g/cm³; as such, tungsten has "
    "been used in the counterfeiting of gold bars, such as by plating a tungsten bar with gold.",
)
_PRINCIPLE = Source(
    cite="Wikipedia, “Archimedes' principle”, §Formula",
    url="https://en.wikipedia.org/wiki/Archimedes%27_principle",
    quote="apparent immersed weight = weight of object − weight of displaced fluid",
)
_CAVITY = Source(
    cite="Wikipedia, “Hydrostatic weighing”, §Examples",
    url="https://en.wikipedia.org/wiki/Hydrostatic_weighing",
    quote="Consider a larger block of the same stone material as in Example 1 but with a 1-liter cavity inside of the "
    "same amount of stone. The block would still weigh 3 kilograms on dry land (ignoring the weight of air in the cavity) "
    "but it would now displace 2 liters of water so its immersed weight would be only 1 kilogram (at 4 °C).",
)
_MALTA = Source(
    cite="University of Malta, Science Museum, “SM052 Analytical Balance”, §Mechanics",
    url="https://staff.um.edu.mt/rlib1/sm/balance.htm",
    quote="With the beam horizontal, the centre of gravity to be in the same vertical plane with the edge of the fulcrum "
    "and a little distance below, to achieve stable equilibrium. The balance is delicate or sensitive when a small "
    "difference between weights in the pans causes a sensible deflection of the pointer.",
)

#: The sources' densities, g/cm³, written out again by hand.
_GOLD, _SILVER, _TUNGSTEN_CM3 = 19.3, 10.5, 19.25
_PAGE = engine.Crown()


def _rest_angle(lighter_g: float) -> float:
    """Where the beam's torques balance, found by halving: the lighter side's lack on an arm of 25 cm against 500 g hung
    25 mm under the pivot; degrees."""
    low, high = 0.0, math.pi / 2
    for _ in range(80):
        middle = (low + high) / 2
        turning = lighter_g * 25.0 * math.cos(middle)
        righting = 500.0 * 2.5 * math.sin(middle)
        low, high = (middle, high) if turning > righting else (low, middle)
    return math.degrees(low)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's crown under water, and what the case changes."""
    out: dict[str, float | str] = {
        "mass_g": 1000.0,
        "metal": "silver",
        "share": 0.3,
        "air_cm3": 0.0,
        "opening_cm": 20.0,
        "dipped": 1.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="balance",
        unit="g",
        # 948.2 g − 935.2 g.
        expected=lambda: 948.2 - 935.2,
        measured=lambda: engine.figures(_PAGE, 1.0).lighter_g,
        # The source rounds both weights to a tenth of a gram: the difference may be off by 0.1 g, 0.8 %.
        tolerance=0.008,
        sources=(_BALANCE,),
        setting=_setting(),
    ),
    Case(
        key="level",
        unit="mm",
        # 2.06 mm − 1.65 mm.
        expected=lambda: 2.06 - 1.65,
        measured=lambda: engine.figures(_PAGE, 1.0).level_mm,
        # The source rounds both levels to a hundredth of a millimetre: 0.01 mm of 0.41 mm, 2.5 %.
        tolerance=0.025,
        sources=(_LEVEL, _VITRUVIUS),
        setting=_setting(),
    ),
    Case(
        key="jewellery",
        unit="g/cm³",
        expected=lambda: 15.4,
        measured=lambda: engine.figures(engine.Crown(metal="both", share=0.25), 1.0).density,
        # The source gives three digits: half a unit of the last is 0.3 %.
        tolerance=0.0033,
        sources=(_LBMA, _WEIGHING),
        setting=_setting(metal="both", share=0.25),
    ),
    Case(
        key="tungsten",
        unit="g",
        # 1000 g/19.25 − 1000 g/19.3 = 51.948 − 51.813 = 0.135 cm³, as many grams of water.
        expected=lambda: 1000 / _TUNGSTEN_CM3 - 1000 / _GOLD,
        measured=lambda: engine.figures(engine.Crown(metal="tungsten", share=1.0), 1.0).lighter_g,
        # The difference of two nearly equal numbers: rounding only.
        tolerance=1e-9,
        sources=(_TUNGSTEN, _PRINCIPLE),
        derived=True,
        setting=_setting(metal="tungsten", share=1.0),
    ),
    Case(
        key="air",
        unit="%",
        # 5 cm³ over the 1000/10.5 − 1000/19.3 = 43.4 cm³ that a crown of silver takes more: 11.5 %.
        expected=lambda: 100 * 5 / (1000 / _SILVER - 1000 / _GOLD),
        measured=lambda: 100 * engine.figures(engine.Crown(share=0.0, air_cm3=5.0), 1.0).as_silver,
        tolerance=1e-9,
        sources=(_CAVITY, _BALANCE),
        derived=True,
        setting=_setting(share=0.0, air_cm3=5.0),
    ),
    Case(
        key="tilt",
        unit="°",
        # 1000·0.3·(1/10.5 − 1/19.3) = 13.03 g on 25 cm against 500 g on 2.5 cm: 14.6°.
        expected=lambda: _rest_angle(300 / _SILVER - 300 / _GOLD),
        measured=lambda: math.degrees(engine.figures(_PAGE, 1.0).tilt_rad),
        tolerance=1e-9,
        sources=(_MALTA, _PRINCIPLE),
        derived=True,
        setting=_setting(),
    ),
)
