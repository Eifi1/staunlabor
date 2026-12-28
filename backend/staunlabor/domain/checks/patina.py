"""The green copper roof, checked: the copper a town and an industrial place took from the plates of a field test; the layers after twenty years,
the age at which a roof is green, with today's sheet and with a historic one's ratio, and the age from which the layer stays as it is, each worked
by hand from the sources' numbers.

Read on 2026-12-28: D. Stoevska-Gogovska 2022 (open, whole), T. Chang and others 2017 (open, whole), Wikipedia on copper, cuprite and
brochantite. C. Karlén and others 2002 and C. Leygraf and others 2019 are behind a paywall: of both only the abstract was read.

No measurement of the age at which a roof of known loss turned green was found, so those cases are derived. The field test's tables give the series
of Veles the exponent 0.76 in the text and 0.78 in table 6; its own calculated losses fit 0.76. Its fits miss single plates by up to a third; the two
cases here are the last plates of their series.

The expected values are the sources' numbers worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import copper_patina as engine

_PLATES_CITE = (
    "D. Stoevska-Gogovska, “Atmospheric Corrosion of Copper, Interpretation and Modeling”, International Journal of Formal Sciences: "
    "Current and Future Research Trends 13 (1), 74 (2022)"
)
_PLATES_URL = (
    "https://repository.ukim.mk/bitstream/20.500.12188/17136/1/633-Author%20Article-382-1-10-20220314%20%282%29.pdf"
)
_BITOLA = Source(
    cite=f"{_PLATES_CITE}, tables 5 and 6",
    url=_PLATES_URL,
    quote="Bitola … 2384 [days] 440.00 [mg·dm⁻², measured] 431.17 [calculated] … Table 6: Calculated values of a and n in K = a·tⁿ for all "
    "testing sites. … Bitola 2.3 0.673 0.998",
)
_VELES = Source(
    cite=f"{_PLATES_CITE}, § 3 and table 3",
    url=_PLATES_URL,
    quote="For the series exposed at 19.04.1984: K = 1.13·t 0.76 … 3170 [days] 477.77 [mg·dm⁻², measured] 517.46 [calculated] 8.3 [%]",
)
_RAIN = Source(
    cite="C. Karlén et al., “Runoff rates, chemical speciation and bioavailability of copper released from naturally patinated copper”, "
    "Environmental Pollution 120, 691 (2002), abstract",
    url="https://doi.org/10.1016/s0269-7491(02)00179-3",
    quote="The results show annual runoff rates between 1.0 and 1.5 g/m2 year for naturally patinated copper of varying age.",
)
_COLOUR = Source(
    cite="C. Leygraf et al., “The origin and evolution of copper patina colour”, Corrosion Science 157, 337 (2019), abstract",
    url="https://doi.org/10.1016/j.corsci.2019.05.025",
    quote="The characteristic green-blue appearance is due to the colour forming Cu(II)-ion in the outer patina layer which needs to be "
    "12 ± 2 μm to fully cover the inner cuprite layer.",
)
_RATIO = Source(
    cite="T. Chang et al., “Analysis of Historic Copper Patinas. Influence of Inclusions on Patina Uniformity”, Materials 10, 298 (2017)",
    url="https://doi.org/10.3390/ma10030298",
    quote="When extrapolating the data to a maximum inclusion size of 0 μm, a thickness ratio of around 1.1 is obtained.",
)
_OLD_RATIO = Source(
    cite="T. Chang et al. 2017, table 3, brochantite/antlerite over cuprite",
    url="https://doi.org/10.3390/ma10030298",
    quote="Royal Summer Palace, Prague 4.2 ± 3.3 (1.2, 8.2) 42.5 ± 11.8 (30.7, 52.5) 10.6 ± 6.1",
)
_GREEN = Source(
    cite="Wikipedia, “Brochantite”, infobox",
    url="https://en.wikipedia.org/wiki/Brochantite",
    quote="formula = Cu4SO4(OH)6 … gravity = 3.97",
)
_BROWN = Source(
    cite="Wikipedia, “Cuprite”, infobox",
    url="https://en.wikipedia.org/wiki/Cuprite",
    quote="gravity = 6.14",
)

#: Copper, 8.935 g/cm³; the losses of Bitola and what the rain takes, µm of copper, by the sources' numbers.
_COPPER = 8.935
_RAIN_UM = 1.3 / _COPPER
#: Volumes of the two layers per volume of the copper in them: Cu₂O 143.091 g/mol, Cu₄SO₄(OH)₆ 452.282 g/mol.
_BROWN_SWELL = (143.091 / 2 / 6.14) / (63.546 / _COPPER)
_GREEN_SWELL = (452.282 / 4 / 3.97) / (63.546 / _COPPER)


def _bitola_um(years: float) -> float:
    return 2.3 * (365.25 * years) ** 0.673 / 10 / _COPPER


def _copper_needed_um(ratio: float) -> float:
    """The copper that must stay on the roof for 12 µm of green over ``12/ratio`` µm of brown."""
    return 12 / _GREEN_SWELL + 12 / ratio / _BROWN_SWELL


def _green_age(ratio: float) -> float:
    """``t = ((H + r·t)/A)^(1/n)``, put into itself until it no longer moves."""
    first, t = _bitola_um(1), 1.0
    for _ in range(2000):
        t = ((_copper_needed_um(ratio) + _RAIN_UM * t) / first) ** (1 / 0.673)
    return t


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"place": s.place, "years": s.years, "runoff": s.runoff, "ratio": s.ratio}


_TOWN = engine.Setup(years=2384 / 365.25)
_INDUSTRY = engine.Setup("industry", 3170 / 365.25)
_TWENTY = engine.Setup(years=20.0)
_OLD = engine.Setup(ratio=10.6, years=20.0)
_CENTURIES = engine.Setup(years=300.0)

CASES: tuple[Case, ...] = (
    Case(
        key="town",
        unit="µm",
        # 440.00 mg/dm² are 44 g/m².
        expected=lambda: 44.0 / _COPPER,
        measured=lambda: engine.figures(_TOWN).now.loss_um,
        # The source's own fit is 2.0 % under its last plate.
        tolerance=0.03,
        sources=(_BITOLA,),
        setting=_setting(_TOWN),
    ),
    Case(
        key="industry",
        unit="µm",
        expected=lambda: 47.777 / _COPPER,
        measured=lambda: engine.figures(_INDUSTRY).now.loss_um,
        # The source's own fit is 8.3 % over its last plate.
        tolerance=0.1,
        sources=(_VELES,),
        setting=_setting(_INDUSTRY),
    ),
    Case(
        key="layer",
        unit="µm",
        expected=lambda: 1.1 * (_bitola_um(20) - 20 * _RAIN_UM) / (1 / _BROWN_SWELL + 1.1 / _GREEN_SWELL),
        measured=lambda: engine.figures(_TWENTY).now.green_um,
        tolerance=1e-6,
        sources=(_BITOLA, _RAIN, _RATIO, _GREEN, _BROWN),
        setting=_setting(_TWENTY),
        derived=True,
    ),
    Case(
        key="green",
        unit="a",
        expected=lambda: _green_age(1.1),
        measured=lambda: engine.figures(_TWENTY).green_years or 0.0,
        tolerance=1e-6,
        sources=(_COLOUR, _RATIO, _BITOLA, _RAIN),
        setting=_setting(_TWENTY),
        derived=True,
    ),
    Case(
        key="old",
        unit="a",
        expected=lambda: _green_age(10.6),
        measured=lambda: engine.figures(_OLD).green_years or 0.0,
        tolerance=1e-6,
        sources=(_COLOUR, _OLD_RATIO, _BITOLA, _RAIN),
        setting=_setting(_OLD),
        derived=True,
    ),
    Case(
        key="steady",
        unit="a",
        expected=lambda: (0.673 * _bitola_um(1) / _RAIN_UM) ** (1 / 0.327),
        measured=lambda: engine.figures(_CENTURIES).steady_years or 0.0,
        tolerance=1e-6,
        sources=(_BITOLA, _RAIN),
        setting=_setting(_CENTURIES),
        derived=True,
    ),
)
