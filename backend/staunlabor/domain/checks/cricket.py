"""The cricket thermometer, checked: A. E. Dolbear's own example of 1897; the pace T. J. Walker gives for 25 °C; the
rates four crickets kept at 66.5 °F in Nebraska in 1897, counted by C. A. and E. A. Bessey; one from Oregon and
Riley's tree cricket, counted by B. B. Fulton; and how many times faster the cricket is at 25 °C than at 15 °C,
worked out from Walker's printed line (derived).

Read on 2026-12-24: Dolbear's and the Besseys' notes in JSTOR's free Early Journal Content at the Internet Archive,
Fulton 1925 and Walker 1962 as scans at the Orthopterists' Society. The counts of the Besseys and of Fulton did not
go into the lines the engine uses for those crickets, so their cases are held with the scatter such counts have,
two to three in a hundred; Fulton's for Riley's cricket sums up the data its line was drawn from.

There is no time loop: the page draws the browser port (``simulate/cricket.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cricket_thermometer as engine

_DOLBEAR = Source(
    cite="A. E. Dolbear, “The Cricket as a Thermometer”, The American Naturalist 31 (1897), p. 970–971",
    url="https://archive.org/details/jstor-2453256",
    quote="One may express this relation between temperature and chirp rate thus. Let T. stand for temperature and N, "
    "the rate per minute. T. = 50 + (N − 40)/4. For example. What is the temperature when the concert of crickets is "
    "100 per minute? T. = 50 + (100 − 40)/4 = 65°.",
)
_SINA = Source(
    cite="T. J. Walker, “Snowy tree cricket”, Singing Insects of North America",
    url="https://orthsoc.org/sina/585a.htm",
    quote="Song at 25°C: Regular, melodious chirps at ca. 2.8 ch/sec. in the east and ca 3.1 ch/sec. in the west.",
)
_BESSEY = Source(
    cite="C. A. Bessey and E. A. Bessey, “Further Notes on Thermometer Crickets”, The American Naturalist 32 (1898), "
    "p. 263–264",
    url="https://archive.org/details/jstor-2452666",
    quote="For example, we found that at a temperature of 66.5° F., B chirped 122, E 121, F 122, and G 118 times per "
    "minute.",
)
_FULTON_URL = "https://orthsoc.org/sina/s576lf25.pdf"
_FULTON_ROOM = Source(
    cite="B. B. Fulton, “Physiological Variation in the Snowy Tree-Cricket, Oecanthus niveus De Geer”, Ann. Entomol. "
    "Soc. Am. 18 (1925), p. 377",
    url=_FULTON_URL,
    quote="Counts of the three species taken within a half hour, with the temperature of the room holding close to "
    "71° F., gave the following: Ohio 130, Arizona 140, Oregon A, 155.",
)
_FULTON_RACES = Source(
    cite="B. B. Fulton, “Physiological Variation in the Snowy Tree-Cricket, Oecanthus niveus De Geer”, Ann. Entomol. "
    "Soc. Am. 18 (1925), p. 374",
    url=_FULTON_URL,
    quote="For instance, at 70° F., race A stridulates at a rate of about 160 notes per minute, while race B has only "
    "90 notes per minute.",
)
_WALKER_NAMES = Source(
    cite="T. J. Walker, Ann. Entomol. Soc. Am. 55 (1962), p. 303–322, here p. 309",
    url="https://orthsoc.org/sina/s576lw62.pdf",
    quote="O. rileyi and the following species, O. fultoni, were first differentiated by Fulton (1925), who considered "
    "them “physiological varieties” of the snowy tree cricket.",
)
_WALKER_LINE = Source(
    cite="T. J. Walker, Ann. Entomol. Soc. Am. 55 (1962), p. 303–322, here Fig. 12, p. 316",
    url="https://orthsoc.org/sina/s576lw62.pdf",
    quote="Regression line Ŷ = 4.560 X − 184.53. Fig. 12.—Effect of temperature on chirp rate in Oecanthus fultoni, "
    "laboratory recordings.",
)
_Q10 = Source(
    cite="Wikipedia, “Q10 (temperature coefficient)”",
    url="https://en.wikipedia.org/wiki/Q10_(temperature_coefficient)",
    quote="Q₁₀ is a unitless quantity, as it is the factor by which a rate changes.",
)


def _c(temp_f: float) -> float:
    return (temp_f - 32) / 1.8


#: Where the page's eastern cricket sings Dolbear's 100 a minute.
_HUNDRED_C = _c((100 + 184.53) / 4.560)


def _setting(temp_c: float, singer: str = "east", recipe: str = "celsius") -> dict[str, float | str]:
    return {"temp_c": temp_c, "singer": singer, "recipe": recipe}


def _figures(temp_c: float, singer: str = "east", recipe: str = "celsius") -> engine.CricketFigures:
    return engine.figures(engine.Setup(temp_c, singer, recipe))


CASES: tuple[Case, ...] = (
    Case(
        key="dolbear",
        unit="°C",
        # 65 °F = 18.33 °C.
        expected=lambda: _c(50 + (100 - 40) / 4),
        measured=lambda: _figures(_HUNDRED_C, recipe="dolbear").reading_c or 0.0,
        tolerance=1e-9,
        sources=(_DOLBEAR,),
        setting=_setting(_HUNDRED_C, recipe="dolbear"),
    ),
    Case(
        key="second",
        unit="1/s",
        # The engine: 2.777; the source gives two figures, "ca."
        expected=lambda: 2.8,
        measured=lambda: _figures(25.0).rate_min / 60,
        tolerance=0.02,
        sources=(_SINA,),
        setting=_setting(25.0),
    ),
    Case(
        key="nebraska",
        unit="1/min",
        # The four's mean, 120.75; the engine 118.7: the Besseys' crickets differ by four among themselves.
        expected=lambda: (122 + 121 + 122 + 118) / 4,
        measured=lambda: _figures(_c(66.5)).rate_min,
        tolerance=0.03,
        sources=(_BESSEY,),
        setting=_setting(_c(66.5)),
    ),
    Case(
        key="oregon",
        unit="1/min",
        # The engine: 158.4, two in a hundred more.
        expected=lambda: 155.0,
        measured=lambda: _figures(_c(71.0), "west").rate_min,
        tolerance=0.03,
        sources=(_FULTON_ROOM,),
        setting=_setting(_c(71.0), "west", "west"),
    ),
    Case(
        key="riley",
        unit="1/min",
        # The engine: 91.3; Fulton's 90 is a round figure.
        expected=lambda: 90.0,
        measured=lambda: _figures(_c(70.0), "riley").rate_min,
        tolerance=0.03,
        sources=(_FULTON_RACES, _WALKER_NAMES),
        setting=_setting(_c(70.0), "riley"),
    ),
    Case(
        key="doubling",
        unit="",
        # 25 °C is 77 °F, 15 °C is 59 °F: 166.59/84.51 = 1.971.
        expected=lambda: (4.560 * 77 - 184.53) / (4.560 * 59 - 184.53),
        measured=lambda: _figures(25.0).q10,
        tolerance=1e-9,
        sources=(_WALKER_LINE, _Q10),
        derived=True,
        setting=_setting(25.0),
    ),
)
