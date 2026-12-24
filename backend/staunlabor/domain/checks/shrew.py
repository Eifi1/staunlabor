"""Why the shrew is always eating, checked: what a common shrew and an elephant eat in a day against the figures of
J. C. Pernetta and of Wikipedia, the air at which a mouse at rest no longer needs to heat, the warmth a body of 100 g
loses against Herreid and Kessel's line worked by hand, how long a tenth of its weight in fat lasts the shrew, and the
mass from which rest alone keeps warm (derived).

**The food is no exact proof**: the animals' air is not in the tables, and the page's shrew stands at 10 °C.

There is no route: the page asks the port (``simulate/shrew.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import body_warmth as engine

_SHREWS = Source(
    cite="J. C. Pernetta, “Bioenergetics of British shrews in grassland”, Acta Theriologica 21(33), 481–497, 1976, §2",
    url="https://rcin.org.pl/ibs//Content/10355/PDF/BI002_2613_Cz-40-2_Acta-T21-nr33-481-497_o.pdf",
    quote="Substituting body weights of 7.5 and 4.0 g for S. araneus and S. minutus respectively, into the equation one "
    "obtains values for consumption of 10 g for S. araneus and 6 g/day for S. minutus.",
)
_ELEPHANT = Source(
    cite="Wikipedia, “African bush elephant”",
    url="https://en.wikipedia.org/wiki/African_bush_elephant",
    quote="The average adult consumes about 150 kg (330 lb) of vegetation and 230 L (51 imp gal; 61 US gal) of water each "
    "day.",
)
_ELEPHANT_MOST = Source(
    cite="Wikipedia, “Elephant”",
    url="https://en.wikipedia.org/wiki/Elephant",
    quote="They can eat as much as 300 kg (660 lb) of food and drink 40 L (11 US gal) of water in a day.",
)
_MOUSE = Source(
    cite="Wikipedia, “Thermal neutral zone”, after V. Škop et al., Cell Reports 31, 107501, 2020",
    url="https://en.wikipedia.org/wiki/Thermal_neutral_zone",
    quote="In mice, the lower critical temperature and upper critical temperature can be the same, creating a "
    "thermoneutral point instead of a thermoneutral zone. This point varies throughout the day depending on whether the "
    "mouse is in the active dark phase (33 °C) or the resting light phase (29 °C).",
)
_LINE = Source(
    cite="C. F. Herreid, B. Kessel, “Thermal conductance in birds and mammals”, Comparative Biochemistry and Physiology "
    "21(2), 405–414, 1967, abstract",
    url="https://doi.org/10.1016/0010-406x(67)90802-x",
    quote="The relationship for twenty-four species of mammals is log C = 0·691 - 0·505 log W.",
)
_KLEIBER = Source(
    cite="Wikipedia, “Kleiber's law”",
    url="https://en.wikipedia.org/wiki/Kleiber%27s_law",
    quote="BMR ≈ 3.4w^3/4 watts",
)
_FAT = Source(
    cite="Wikipedia, “Food energy”, table",
    url="https://en.wikipedia.org/wiki/Food_energy",
    quote="Fat: 37 kJ/g, 9 kcal/g",
)

#: The line's conductance of the whole body by hand, W/K, for so many grams.
_CAL_H_W = 4.184 / 3600


def _leak(grams: float) -> float:
    return 10 ** (0.691 - 0.505 * math.log10(grams)) * grams * _CAL_H_W


def _setting(**values: float) -> dict[str, float | str]:
    page: dict[str, float | str] = {"mass_kg": 0.008, "air_c": 10.0, "fur": 1.0, "fat": 0.1, "cold_h": 0.0}
    return page | values


CASES: tuple[Case, ...] = (
    Case(
        key="food",
        unit="g",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(engine.Setup(mass_kg=0.0075)).food_g,
        # The measured rows for this very species lie from 0.62 to 1.42 times the body's weight; the page 23 % off.
        tolerance=0.3,
        sources=(_SHREWS,),
        setting=_setting(mass_kg=0.0075),
    ),
    Case(
        key="elephant",
        unit="kg",
        expected=lambda: 150.0,
        measured=lambda: engine.figures(engine.Setup(mass_kg=6000.0)).food_g / 1000,
        # The average adult's green stuff, where the page reckons with a shrew's prey at 6 t: 14 % off.
        tolerance=0.2,
        sources=(_ELEPHANT, _ELEPHANT_MOST),
        setting=_setting(mass_kg=6000.0),
    ),
    Case(
        key="mouse",
        unit="°C",
        expected=lambda: 29.0,
        # A mouse of 20 g, assumed; 0.8 °C off.
        measured=lambda: engine.figures(engine.Setup(mass_kg=0.02)).critical_c,
        tolerance=0.04,
        sources=(_MOUSE,),
        setting=_setting(mass_kg=0.02),
    ),
    Case(
        key="loss",
        unit="W",
        # 10^(0.691 − 1.01) · 100 g · 27 °C = 1295 cal/h = 1.505 W.
        expected=lambda: _leak(100.0) * 27,
        measured=lambda: engine.figures(engine.Setup(mass_kg=0.1)).loss_w,
        tolerance=1e-9,
        sources=(_LINE,),
        setting=_setting(mass_kg=0.1),
    ),
    Case(
        key="fast",
        unit="h",
        # 0.8 g of fat at 37 kJ against 0.4312 W: 19.07 h.
        expected=lambda: 0.8 * 37_000 / (_leak(8.0) * 27) / 3600,
        measured=lambda: engine.figures(engine.Setup()).fast_h,
        tolerance=1e-9,
        sources=(_FAT, _LINE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="crossing",
        unit="kg",
        # 3.4·M^0.75 = 4.704·M^0.495, so M = (4.704/3.4)^(1/0.255) = 3.578 kg.
        expected=lambda: (_leak(1000.0) * 27 / 3.4) ** (1 / 0.255),
        measured=lambda: engine.figures(engine.Setup()).warm_from_kg,
        tolerance=1e-9,
        sources=(_KLEIBER, _LINE),
        derived=True,
        setting=_setting(mass_kg=3.578),
    ),
)
