"""The bag full of gas, checked: Scientific American's handful, 130 g for 67 litres; a university's worked example, 173 g for
75 litres at 1.30 atmospheres; the same handful's litres in hot gas (derived); today's tablets by their equation (derived); a
patent's test in a closed tank against the way a tablet burns (derived); and the moment the bag is full, against the tablet taken
off layer by layer (derived).

``tank`` is the weak place and meant to show. The test's tablets were flat, 6.35 mm wide and 2.03 mm high, and burnt at 21.5 mm/s
(the patent's Table III); the engine only knows tablets as high as wide. Burning from every side the real ones would be gone after
47 ms, where the tank took about 85. So the case does not take them but one of 7.65 mm, which at the page's 45 mm/s burns as long as
the test ran, and what is compared is only the shape of the rise.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gas_generator as engine

_AIRBAG = "https://en.wikipedia.org/wiki/Airbag"
_HANDFUL = Source(
    cite="Scientific American, “How do air bags work?” (October 25, 1999)",
    url="https://www.scientificamerican.com/article/how-do-airbags-work/",
    quote="A handful (130 grams) of sodium azide will produce 67 liters of nitrogen gas",
)
_LAB = Source(
    cite="Florida State University, General Chemistry I laboratory manual, “Gas law”, Background, Example Problem",
    url="https://www.chem.fsu.edu/chemlab/chm1045lmanual/gaslaw/background.html",
    quote=(
        "We need to find out how many grams of NaN3 are needed to completely fill a 75.0-L airbag to a pressure of 1.30-atm at "
        "25.0°C with N2. … we calculate that we need 3.99-mol of nitrogen gas. … Therefore, we need ~173 g of sodium azide to "
        "produce 75.0 L of N2."
    ),
)
_HOT = Source(
    cite="Wikipedia (de), “Airbag”, §Pyrotechnische Gasgeneratoren",
    url="https://de.wikipedia.org/wiki/Airbag",
    quote=("Durch die Expansion beträgt die Temperatur des in den Luftsack strömenden Gases nur noch rund 150 °C."),
)
_TODAY = Source(
    cite="Wikipedia, “Airbag”",
    url=_AIRBAG,
    quote=(
        "Modern airbags use guanidine nitrate to generate gas through the following reaction: "
        "[C(NH2)3]NO3 (s) → 3 H2O (g) + 2 N2 (g) + C (s)"
    ),
)
_TANK = Source(
    cite="F. E. Schneiter, R. D. Taylor, US Patent 4,836,255, “Azide gas generant formulations” (1989)",
    url="https://patents.google.com/patent/US4836255A/en",
    quote=(
        "80 grams of the pellets of Example 9 were placed in an inflator, the outlet of which was connected to a sixty liter tank. "
        "… after 20 milliseconds the gas pressure in the tank was 12.9 N/cm 2 , and by about 85 milliseconds the pressure reached "
        "its ultimate value of 25.3 N/cm 2 . … TABLE III … Example … 9 … Pellet Data diameter (mm) 6.35 … thickness (mm) 2.03 … "
        "Burn Rate: 2.15 … measured in cm/sec at a pressure of 690 N/cm 2"
    ),
)
_RATE = Source(
    cite="N. Katsuda, S. Tomiyama, US Patent 6,406,060, “Gas generator for airbag and airbag system” (2002)",
    url="https://patents.google.com/patent/US6406060B1/en",
    quote=(
        "The azide-containing gas generating agent (such as NaN 3 /CuO) has a relatively high linear burning velocity, for "
        "example, about 45-50 mm/sec under a pressure of 70 kg/cm 2 ."
    ),
)

#: The page's settings: what the sources give stands in each case.
_PAGE: dict[str, float | str] = {
    "fuel": "azide",
    "grams": 80.0,
    "bag_l": 60.0,
    "temp_c": 150.0,
    "tablet_mm": 4.5,
    "clock_ms": 50.0,
}
_R, _AIR = 8.314462618, 101_325.0


def _layers_ms() -> float:
    """The page's tablet, 4.5 mm high and wide, taken off layer by layer, top, bottom and side, until 60 L have come."""
    needed = 60.0 / (1.5 * 80.0 / 65.0099 * _R * 423.15 / _AIR * 1000)
    layers = 5000
    thin = 4.5 / 2 / layers
    goal, gone = needed * math.pi * 4.5**3 / 4, 0.0
    for k in range(layers):
        across = 4.5 - 2 * (k + 0.5) * thin
        # Two discs and the side: 2·π·d²/4 + π·d·d.
        shell = 1.5 * math.pi * across**2 * thin
        if gone + shell >= goal:
            return (k + (goal - gone) / shell) * thin / 45.0 * 1000
        gone += shell
    raise ArithmeticError("the tablet has too little gas")


CASES: tuple[Case, ...] = (
    Case(
        key="handful",
        unit="L",
        expected=lambda: 67.0,
        measured=lambda: engine.figures(engine.Generator(grams=130.0, bag_l=67.0, temp_c=0.0)).gas_l,
        # The source rounds to whole litres, and does not say that it reckons at 0 °C.
        tolerance=0.0075,
        sources=(_HANDFUL,),
        setting=_PAGE | {"grams": 130.0, "bag_l": 67.0, "temp_c": 0.0},
    ),
    Case(
        key="lab",
        unit="atm",
        expected=lambda: 1.30,
        measured=lambda: engine.figures(engine.Generator(grams=173.0, bag_l=75.0, temp_c=25.0)).end_share,
        # The source's 1.30 is given to a hundredth.
        tolerance=0.004,
        sources=(_LAB,),
        setting=_PAGE | {"grams": 173.0, "bag_l": 75.0, "temp_c": 25.0, "clock_ms": 100.0},
    ),
    Case(
        key="hot",
        unit="g",
        # 130 g fill 67 L at 0 °C; at 150 °C the same litres take 273.15/423.15 of them: 83.9 g.
        expected=lambda: 130.0 * 273.15 / 423.15,
        measured=lambda: engine.figures(engine.Generator(bag_l=67.0)).needed_g,
        # The source's whole litres again.
        tolerance=0.0075,
        sources=(_HANDFUL, _HOT),
        derived=True,
        setting=_PAGE | {"bag_l": 67.0},
    ),
    Case(
        key="today",
        unit="L",
        # 122.084 g are a mole and give 3 + 2 moles of gas; 45 g of it at 150 °C: 64.0 L.
        expected=lambda: 45.0 / 122.084 * (3 + 2) * _R * 423.15 / _AIR * 1000,
        measured=lambda: engine.figures(engine.Generator(fuel="guanidine", grams=45.0)).gas_l,
        tolerance=1e-9,
        sources=(_TODAY, _HOT),
        derived=True,
        setting=_PAGE | {"fuel": "guanidine", "grams": 45.0},
    ),
    Case(
        key="tank",
        unit="%",
        expected=lambda: 100 * 12.9 / 25.3,
        # Not the test's tablet, see above: 7.65 mm at 45 mm/s burn for 85 ms; 20 ms after the lighting is 35 ms on the page's clock.
        measured=lambda: 100 * engine.moment(engine.Generator(tablet_mm=7.65), 35.0).burnt,
        # The shape of a measured rise against a tablet burning at one steady rate: the pressure in the generator is not steady.
        tolerance=0.1,
        sources=(_TANK, _RATE),
        derived=True,
        setting=_PAGE | {"tablet_mm": 7.65, "clock_ms": 35.0},
    ),
    Case(
        key="layers",
        unit="ms",
        expected=_layers_ms,
        measured=lambda: engine.figures(engine.Generator()).full_ms or 0.0,
        tolerance=1e-6,
        sources=(_RATE, _HOT),
        derived=True,
        setting=_PAGE,
    ),
)
