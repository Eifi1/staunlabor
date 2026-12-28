"""One step, thirty-two times as much, checked: a magnitude 8.7 against a 5.8, on the seismogram and in energy, against the USGS's own worked
example; the energy of a 9 against Wikipedia's table; the fault's area against Utsu and Seki's measured rule; the slip of the Tohoku quake of 2011,
from its moment and its area (derived); and how often a 6 or more comes, from the USGS's counts of 22 years (derived).

Checked is what the page shows: the engine's :func:`figures`. The expected values are the sources' figures and formulas worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import earthquake_magnitude as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/Moment_magnitude_scale"
_TOHOKU = "https://en.wikipedia.org/wiki/2011_T%C5%8Dhoku_earthquake_and_tsunami"
_BIGGER = "https://earthquake.usgs.gov/education/how_much_bigger.php"
_KANAMORI = "https://mantleplumes.awh.durham.ac.uk/WebDocuments/Kanamori1975.pdf"

_SWING = Source(
    cite="USGS, “How much bigger is a magnitude 8.7 earthquake than a magnitude 5.8 earthquake?”",
    url=_BIGGER,
    quote="A magnitude 8.7 earthquake is 794 times BIGGER on a seismogram than a magnitude 5.8 earthquake.",
)
_STRONGER = Source(
    cite="USGS, “How much bigger is a magnitude 8.7 earthquake than a magnitude 5.8 earthquake?”",
    url=_BIGGER,
    quote="((10**1.5)**8.7)/((10**1.5)**5.8) = 10**(1.5*(8.7-5.8)) = 10**(1.5*2.9) = 22,387",
)
_TABLE = Source(
    cite="Wikipedia, “Moment magnitude scale”, §Comparison with TNT equivalents, table",
    url=_WIKIPEDIA,
    quote="9 | 2.0 · 10¹⁸",
)
_AREA = Source(
    cite="H. Kanamori & D. L. Anderson, “Theoretical basis of some empirical relations in seismology”, Bull. Seism. Soc. Am. 65 (1975), p. 1089",
    url=_KANAMORI,
    quote="In fact Utsu and Seki (1954) found a linear relation log S = 1.02 M - 4.01 (S in square kilometers) between the aftershock area "
    "and the magnitude (Figure 5). The aftershock area may be considered approximately equal to the fault area.",
)
_RIGIDITY = Source(
    cite="H. Kanamori & D. L. Anderson (1975), caption of Figure 4",
    url=_KANAMORI,
    quote="A rigidity of 3 x 10¹¹ dyne/cm² is used.",
)
_MOMENT = Source(
    cite="Wikipedia, “2011 Tōhoku earthquake and tsunami”, §Energy",
    url=_TOHOKU,
    quote="The seismic moment (M0), which represents a physical size for the event, was calculated by the USGS at 3.9×10²² joules",
)
_ZONE = Source(
    cite="Wikipedia, “2011 Tōhoku earthquake and tsunami”, §Earthquake",
    url=_TOHOKU,
    quote="the earthquake may have ruptured the fault zone from Iwate to Ibaraki with a length of 500 km (310 mi) and a width of 200 km (120 mi).",
)
_COUNTS = Source(
    cite="USGS, “Lists, Maps, and Statistics”, table “Worldwide Earthquakes 2000–2021”, columns 8.0+, 7 to 7.9 and 6 to 6.9",
    url="https://www.usgs.gov/programs/earthquake-hazards/lists-maps-and-statistics",
    quote="2000 1 14 146 … 2021 3 16 140",
)


def _setting(first: float, second: float) -> dict[str, float | str]:
    return {"first": first, "second": second}


CASES: tuple[Case, ...] = (
    Case(
        key="seismogram",
        unit="",
        expected=lambda: 10**2.9,
        measured=lambda: engine.figures(engine.Setup(8.7, 5.8)).swing_ratio,
        tolerance=1e-9,
        sources=(_SWING,),
        setting=_setting(8.7, 5.8),
    ),
    Case(
        key="stronger",
        unit="",
        expected=lambda: 22_387.0,
        measured=lambda: engine.figures(engine.Setup(8.7, 5.8)).energy_ratio,
        # The source gives whole numbers.
        tolerance=5e-5,
        sources=(_STRONGER,),
        setting=_setting(8.7, 5.8),
    ),
    Case(
        key="energy",
        unit="TWh",
        # 2.0·10¹⁸ J at 3.6·10¹⁵ J a terawatt-hour.
        expected=lambda: 2.0e18 / 3.6e15,
        measured=lambda: engine.figures(engine.Setup(9.0, 7.0)).first.energy_j / 3.6e15,
        # The table has two digits.
        tolerance=5e-3,
        sources=(_TABLE,),
        setting=_setting(9.0, 7.0),
    ),
    Case(
        key="area",
        unit="km²",
        expected=lambda: 10 ** (1.02 * 8 - 4.01),
        measured=lambda: engine.figures(engine.Setup()).first.area_m2 / 1e6,
        # A measured rule: the authors name a relatively large scatter of its points, partly because an aftershock area is hard to bound.
        tolerance=0.3,
        sources=(_AREA,),
        setting=_setting(8.0, 7.0),
    ),
    Case(
        key="tohoku",
        unit="m",
        # D = M₀/(μ·A): 3.9·10²² N·m over 3·10¹⁰ Pa and 500 km by 200 km.
        expected=lambda: 3.9e22 / (3e10 * 500e3 * 200e3),
        measured=lambda: engine.figures(engine.Setup(9.0, 7.0)).first.slip_m,
        # The quake's moment is that of 8.99, its area a first estimate in round numbers.
        tolerance=0.02,
        sources=(_MOMENT, _ZONE, _RIGIDITY),
        derived=True,
        setting=_setting(9.0, 7.0),
    ),
    Case(
        key="often",
        unit="",
        # 27 of 8 and more, 303 of the sevens and 3021 of the sixes, in 22 years.
        expected=lambda: (27 + 303 + 3021) / 22,
        measured=lambda: engine.figures(engine.Setup(7.0, 6.0)).second.per_year,
        # The page's line stands on the USGS's 16 a year of 7 and more since about 1900, this table on 22 years.
        tolerance=0.06,
        sources=(_COUNTS,),
        derived=True,
        setting=_setting(7.0, 6.0),
    ),
)
