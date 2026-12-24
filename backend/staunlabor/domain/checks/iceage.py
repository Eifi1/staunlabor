"""The beat of the ice ages, checked: the midsummer light at 60° north in 1950, in a
cool age and in a warm one, against Berger and Loutre's table of 1991; the light at the
nearest point of the most stretched path against the farthest, against NASA's 23 percent;
the beat of the tilt in the summers' light, against NASA's 41,000 years; and the strongest
beat of the mud, against the 100,000 years of a paper in Nature.

The task's references were written from memory. Hays, Imbrie and Shackleton (1976) and
Abe-Ouchi and others (2013) were read as abstracts (Europe PMC), not in full. Berger's paper
of 1978 stands behind a check for robots; its sums of sines were read as code (E3SM's
``shr_orb_mod.F90``), so the table of 1991, a later solution of his with other terms,
checks the page's cut sums as well as its formula. The table's sun gives 1360 W/m², the
page's 1361; the expected values are carried over by that ratio. What is measured is the
engine's; the page draws its port, held to it by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import milankovitch_cycles as engine

_NOAA = "https://www.ncei.noaa.gov/pub/data/paleo/climate_forcing/orbital_variations/insolation"
_CITE_TABLE = (
    "A. Berger, M. F. Loutre, “Insolation values for the climate of the last 10 million years”, Quaternary Science "
    "Reviews 10 (1991), 297–317: the data at NOAA, file insol91.jun"
)
_NASA = "https://science.nasa.gov/science-research/earth-science/milankovitch-orbital-cycles-and-their-role-in-earths-climate/"


def _row(quote: str) -> Source:
    return Source(cite=_CITE_TABLE, url=f"{_NOAA}/insol91.jun", quote=quote)


_COLUMNS = Source(
    cite="A. Berger, Orbital Variations and Insolation Database, the file contents.91",
    url=f"{_NOAA}/contents.91",
    quote="File INSOL91.JUN: 0-1 Myr B.P. . first column : time in kyr (negative for the past; origin (0) is 1950 "
    "A.D.) . second to eighth column: mid-month insolation 90N, 60N, 30N, 0, 30S, 60S, 90S for June in W/m**2",
)
_SUN = Source(
    cite="A. Berger, Orbital Variations and Insolation Database, the file readme_insolation.txt",
    url=f"{_NOAA}/readme_insolation.txt",
    quote="Solar constant taken as 1.95 cal/cm2/min for 1978 solution, and 1360 W/m2 for 1991.",
)
_FORMULA = Source(
    cite="Wikipedia, “Solar irradiance”, §At the top of Earth's atmosphere",
    url="https://en.wikipedia.org/wiki/Solar_irradiance",
    quote="Q̄day = (So/π)(Ro²/RE²)[ho sin(φ) sin(δ) + cos(φ) cos(δ) sin(ho)] … at the summer solstice, the "
    "declination δ is equal to the obliquity ε.",
)
_SHAPE = Source(
    cite="NASA, “Milankovitch (Orbital) Cycles and Their Role in Earth's Climate” (A. Buis, JPL)",
    url=_NASA,
    quote="When Earth’s orbit is at its most elliptic, about 23 percent more incoming solar radiation reaches Earth "
    "at our planet’s closest approach to the Sun each year than does at its farthest departure from the Sun.",
)
_TILT = Source(
    cite="NASA, “Milankovitch (Orbital) Cycles and Their Role in Earth's Climate” (A. Buis, JPL)",
    url=_NASA,
    quote="Earth’s axis is currently tilted 23.4 degrees, or about half way between its extremes, and this angle is "
    "very slowly decreasing in a cycle that spans about 41,000 years.",
)
_HUNDRED = Source(
    cite="A. Abe-Ouchi and others, “Insolation-driven 100,000-year glacial cycles and hysteresis of ice-sheet "
    "volume”, Nature 500 (2013), 190–193, abstract",
    url="https://doi.org/10.1038/nature12374",
    quote="The growth and reduction of Northern Hemisphere ice sheets over the past million years is dominated by an "
    "approximately 100,000-year periodicity and a sawtooth pattern (gradual growth and fast termination).",
)
_HAYS = Source(
    cite="J. D. Hays, J. Imbrie, N. J. Shackleton, “Variations in the Earth's Orbit: Pacemaker of the Ice Ages”, "
    "Science 194 (1976), 1121–1132, abstract",
    url="https://doi.org/10.1126/science.194.4270.1121",
    quote="climatic variance of these records is concentrated in three discrete spectral peaks at periods of 23,000, "
    "42,000, and approximately 100,000 years.",
)
_STACK = Source(
    cite="L. E. Lisiecki, M. E. Raymo, “Pliocene-Pleistocene stack of globally distributed benthic stable oxygen "
    "isotope records”, PANGAEA (2005), abstract",
    url="https://doi.org/10.1594/PANGAEA.704257",
    quote="We present a 5.3-Myr stack (the ''LR04'' stack) of benthic d18O records from 57 globally distributed "
    "sites aligned by an automated graphic correlation algorithm.",
)

#: The table's sun over the page's.
_CARRY = 1361 / 1360


def _setting(at_ka: float, lat_deg: float = 65.0, moves: str = "all") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the time, the latitude, and what changes."""
    return {"at_ka": at_ka, "lat_deg": lat_deg, "moves": moves}


def _june(at_ka: float) -> float:
    return engine.figures(engine.Setup(at_ka, 60.0)).light_w_m2


def _strongest(moves: str) -> float:
    """The period, thousands of years, that swings most: in the mud, or in the light with one change alone."""
    if moves == "mud":
        found = engine.beats()
        return found.periods_ka[found.mud.index(1.0)]
    record = engine.light_record(engine.START_LAT_DEG, moves)[:801]
    return max(engine.beats().periods_ka, key=lambda period: engine.beat(record, 1.0, period))


def _near_over_far() -> float:
    """The light at the nearest point over that at the farthest, on the most stretched path of 800,000 years."""
    e = max(engine.path_at(engine.FIRST_KA + k).eccentricity for k in range(801))
    return ((1 + e) / (1 - e)) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="june_1950",
        unit="W/m²",
        expected=lambda: 475.95 * _CARRY,
        measured=lambda: _june(0.0),
        # Ten terms of the tilt instead of all, and another solution: 0.05 %.
        tolerance=0.005,
        sources=(_row("0 523.30 475.95 473.93 384.08 212.28 22.76 0.00"), _COLUMNS, _SUN, _FORMULA),
        setting=_setting(0.0, 60.0),
    ),
    Case(
        key="cool",
        unit="W/m²",
        expected=lambda: 440.20 * _CARRY,
        measured=lambda: _june(-116.0),
        # The two solutions differ more the farther back: 0.4 % here.
        tolerance=0.01,
        sources=(_row("-116 477.97 440.20 446.42 366.94 207.44 26.26 0.00"), _COLUMNS, _SUN),
        setting=_setting(-116.0, 60.0),
    ),
    Case(
        key="warm",
        unit="W/m²",
        expected=lambda: 541.25 * _CARRY,
        measured=lambda: _june(-126.0),
        # 0.6 % here.
        tolerance=0.01,
        sources=(_row("-126 598.77 541.25 533.67 429.19 234.28 22.71 0.00"), _COLUMNS, _SUN),
        setting=_setting(-126.0, 60.0),
    ),
    Case(
        key="stretched",
        unit="",
        expected=lambda: 1.23,
        measured=_near_over_far,
        # "about 23 percent": 23.6 here.
        tolerance=0.01,
        sources=(_SHAPE,),
        setting=_setting(-595.0, 65.0, "shape"),
    ),
    Case(
        key="tilt_beat",
        unit="ka",
        expected=lambda: 41.0,
        measured=lambda: _strongest("tilt"),
        # "about 41,000 years", and the page's periods stand 0.4 apart here.
        tolerance=0.02,
        sources=(_TILT, _HAYS),
        setting=_setting(-240.0, 65.0, "tilt"),
    ),
    Case(
        key="ice_beat",
        unit="ka",
        expected=lambda: 100.0,
        measured=lambda: _strongest("mud"),
        # "approximately 100,000"; eight rounds in the record, so the period is not sharp: 95 here.
        tolerance=0.1,
        sources=(_HUNDRED, _HAYS, _STACK),
        setting=_setting(-22.0),
    ),
)
