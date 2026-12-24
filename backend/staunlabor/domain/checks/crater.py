"""A crater far bigger than its stone, checked: the three impacts that the authors
of the rules reckon through in their Table 6 (a 40 m iron, a stone of 1.75 km, one of 18 km): the
widths, one energy and one mean time; and the real Meteor Crater, with the iron's size and speed as
Wikipedia has them.

The 40 m iron starts at 20 km/s, and the table has it lose 50 % of that in the air; the page's
speed is the one at the ground, so 10 km/s. All expected values are the sources' printed
ones, so the tolerances cover their rounding, except where a case says more.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crater_size as engine

_URL = "https://impact.ese.ic.ac.uk/static/effects.pdf"
_PAPER = (
    "G. S. Collins, H. J. Melosh, R. A. Marcus, “Earth Impact Effects Program”, Meteoritics & Planetary Science 40, "
    "817–840 (2005)"
)
_FIRST_HOLE = Source(
    cite=f"{_PAPER}, p. 823, eq. 21",
    url=_URL,
    quote="This equation applies for impacts into solid rock targets where gravity is the predominant arresting "
    "influence in crater growth, which is the case for all terrestrial impacts larger than a couple of hundred meters "
    "in diameter. … In reality, these constants are not known to three decimal places; the values quoted serve as a "
    "best estimate within a range of 0.8 to 1.5.",
)
_SCENES = Source(
    cite=f"{_PAPER}, p. 833",
    url=_URL,
    quote="The three impacts we will consider are a 40-m diameter iron asteroid (density 8000 kg m−3) impacting at 20 "
    "km s−1 into a sedimentary target (density 2500 kg m−3), which is the approximate scenario of the event that formed "
    "Barringer Crater in northern Arizona; a 1.75-km diameter stony asteroid (density 2700 kg m−3) impacting at 20 km "
    "s−1 into a crystalline target (density 2750 kg m−3), which corresponds approximately to the magnitude of the "
    "impact event that formed the Ries crater in Germany; and an 18-km diameter stony asteroid also impacting at 20 km "
    "s−1 into a crystalline target, which represents a reasonable estimate of the scale of the Chicxulub impact event "
    "in the Gulf of Mexico. For each impact we assume identical impact angles (θ = 45°).",
)


def _table(row: str, quote: str) -> Source:
    return Source(cite=f"{_PAPER}, Table 6, “{row}”", url=_URL, quote=quote)


_WIDTHS = _table("Final crater diameter (km)", "1.2 (Simple) … 23.7 (Complex) … 186 (Complex)")
_SLOWED = _table("Percentage reduction in velocity during atmospheric entry", "50 … – … –")
_ENERGIES = _table("Impact energy (J)", "1.3 × 10¹⁶ … 1.5 × 10²¹ … 1.65 × 10²⁴")
_TIMES = _table("Recurrence interval (years; whole Earth)", "1000 … 2.1 × 10⁶ … 4.6 × 10⁸")
_COUNT = Source(
    cite=f"{_PAPER}, p. 819, eq. 2",
    url=_URL,
    quote="the number of near-Earth asteroids with a diameter greater than Lkm (in km) may be expressed approximately "
    "by the power law (Near-Earth Object Science Definition Team 2003): N(>L) ≈ 1148Lkm^−2.354 … assuming a "
    "probability of a single-object collision with Earth (~1.6 × 10^−9 yr^−1",
)
_SIZE = Source(
    cite="Wikipedia, “Meteor Crater”",
    url="https://en.wikipedia.org/wiki/Meteor_Crater",
    quote="It is about 3,900 ft (1,200 m) in diameter, some 560 ft (170 m) deep, and is surrounded by a rim that rises "
    "148 ft (45 m) above the surrounding plains.",
)
_IRON = Source(
    cite="Wikipedia, “Meteor Crater”, §Formation",
    url="https://en.wikipedia.org/wiki/Meteor_Crater",
    quote="The object that excavated the crater was a nickel-iron meteorite about 160 ft (50 m) across. The speed of "
    "the impact has been a subject of some debate. Modeling initially suggested that the meteorite struck at up to "
    "45,000 mph (20 km/s), but more recent research suggests the impact was substantially slower, at 29,000 mph "
    "(12.8 km/s).",
)

_ARIZONA = engine.Impact()
_RIES = engine.Impact("stone", 1750.0, 20.0, 45.0, "crystalline")
_CHICXULUB = engine.Impact("stone", 18_000.0, 20.0, 45.0, "crystalline")
_REAL = engine.Impact("iron", 50.0, 12.8, 45.0, "sediment")


def _setting(i: engine.Impact) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole impact."""
    return {
        "stuff": i.stuff,
        "diameter_m": i.diameter_m,
        "speed_km_s": i.speed_km_s,
        "angle_deg": i.angle_deg,
        "ground": i.ground,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="arizona",
        unit="km",
        expected=lambda: 1.2,
        measured=lambda: engine.figures(_ARIZONA).crater_m / 1000,
        # The table prints two figures: 1.15 to 1.25 all read 1.2.
        tolerance=0.04,
        sources=(_SCENES, _WIDTHS, _SLOWED, _FIRST_HOLE),
        setting=_setting(_ARIZONA),
    ),
    Case(
        key="ries",
        unit="km",
        expected=lambda: 23.7,
        measured=lambda: engine.figures(_RIES).crater_m / 1000,
        # 23.79 here: the last figure depends on how the program rounds its constants.
        tolerance=0.01,
        sources=(_SCENES, _WIDTHS, _FIRST_HOLE),
        setting=_setting(_RIES),
    ),
    Case(
        key="chicxulub",
        unit="km",
        expected=lambda: 186.0,
        measured=lambda: engine.figures(_CHICXULUB).crater_m / 1000,
        tolerance=0.01,
        sources=(_SCENES, _WIDTHS, _FIRST_HOLE),
        setting=_setting(_CHICXULUB),
    ),
    Case(
        key="energy",
        unit="J",
        expected=lambda: 1.65e24,
        measured=lambda: engine.figures(_CHICXULUB).energy_j,
        # Printed to three figures.
        tolerance=0.004,
        sources=(_SCENES, _ENERGIES),
        setting=_setting(_CHICXULUB),
    ),
    Case(
        key="rare",
        unit="a",
        expected=lambda: 2.1e6,
        measured=lambda: engine.figures(_RIES).years,
        # The program goes by the energy (its eq. 3), the page by the size (eq. 2): 3 % apart.
        tolerance=0.05,
        sources=(_SCENES, _TIMES, _COUNT),
        setting=_setting(_RIES),
    ),
    Case(
        key="real",
        unit="km",
        expected=lambda: 1.2,
        measured=lambda: engine.figures(_REAL).crater_m / 1000,
        # The factor's own range, 0.8 to 1.5 about 1.161, is −31 % to +29 %; the iron's size is no better known.
        tolerance=0.35,
        sources=(_SIZE, _IRON, _FIRST_HOLE),
        setting=_setting(_REAL),
    ),
)
