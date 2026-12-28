"""White is not a pure light, checked against the glass maker's own two numbers and against what Newton measured: how far a prism turned the
middle of his spectrum, and how far apart its ends left it. Derived, by hand from Snell's law: the fan on this page's board and
the light of the slit on its wall.

Read on 2026-12-28: Newton's letter of 1672 up to its proposition 13 and its appended experiment; of the Opticks (Project Gutenberg's text of
the fourth edition) Book I, part I, experiments 3, 5, 6 and 12 and proposition VII, and part II, experiment 10; the data file of N-BK7;
Wikipedia's articles in part.

The derived ones use the turn in one formula, without the angles inside the glass, which the engine goes through.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import prism_dispersion as engine

_OPTICKS = "https://www.gutenberg.org/ebooks/33504"

_SCHOTT = Source(
    cite="refractiveindex.info database, “N-BK7”, after Schott's Zemax catalogue of 2017-01-20 (formula 2, Sellmeier's)",
    url="https://raw.githubusercontent.com/polyanskiy/refractiveindex.info-database/main/database/data/specs/schott/optical/N-BK7.yml",
    quote="coefficients: 0 1.03961212 0.00600069867 0.231792344 0.0200179144 1.01046945 103.560653 … nd: 1.5168 … Vd: 64.17",
)
_ABBE = Source(
    cite="Wikipedia, “Abbe number”",
    url="https://en.wikipedia.org/wiki/Abbe_number",
    quote="are the refractive indices of the material at the wavelengths of the Fraunhofer's C, d, and F spectral lines (656.3 nm, "
    "587.56 nm, and 486.1 nm, respectively)",
)
_NEWTON = Source(
    cite="I. Newton, “Opticks”, 4th edition (1730), Book I, part I, proposition VII",
    url=_OPTICKS,
    quote="Its refracting Angle 63-1/2 Degrees. The Angle which the emergent Rays contained, with the incident 45 deg. 50 min. … And their "
    "Proportion in round Numbers 20 to 31, as before.",
)
_SPREAD = Source(
    cite="I. Newton, “Opticks”, 4th edition (1730), Book I, part I, proposition VII",
    url=_OPTICKS,
    quote="Whence this Angle is 2 deg. 0´. 7´´. … whose Sines are 8099 and 7995, the common Angle of Incidence being 31 deg. 15´, and its "
    "Sine 5188; and these Sines in the least round Numbers are in proportion to one another, as 78 and 77 to 50.",
)
_LEAST = Source(
    cite="Wikipedia, “Minimum deviation”, §Formula",
    url="https://en.wikipedia.org/wiki/Minimum_deviation",
    quote="where n is the refractive index, A is the Angle of Prism and Dm is the Minimum Angle of Deviation.",
)
_TRACE = Source(
    cite="Wikipedia, “Dispersive prism”, §Deviation angle and dispersion",
    url="https://en.wikipedia.org/wiki/Dispersive_prism",
    quote="Ray angle deviation and dispersion through a prism can be determined by tracing a sample ray through the element and using "
    "Snell's law at each interface.",
)
_ONE = Source(
    cite="I. Newton, “Opticks”, 4th edition (1730), Book I, part I, experiment 12",
    url=_OPTICKS,
    quote="I found that the Spectrum formed on the Paper by this Light was not oblong, … but was (so far as I could judge by my Eye) "
    "perfectly circular, the Length being no greater than the Breadth.",
)


def _index(nm: float) -> float:
    """The data file's formula 2, λ in µm."""
    x = (nm / 1000) ** 2
    return math.sqrt(
        1
        + 1.03961212 * x / (x - 0.00600069867)
        + 0.231792344 * x / (x - 0.0200179144)
        + 1.01046945 * x / (x - 103.560653)
    )


def _turn(nm: float, incidence: float) -> float:
    """Through 60°, radians: ``i + asin(sin A·√(n² − sin² i) − cos A·sin i) − A``."""
    a, s = math.pi / 3, math.sin(incidence)
    return incidence + math.asin(math.sin(a) * math.sqrt(_index(nm) ** 2 - s * s) - math.cos(a) * s) - a


#: The green of 550 nm runs through evenly: ``sin i = n·sin 30°``.
_INCIDENCE = math.asin(_index(550) / 2)
_GREEN = _turn(550, _INCIDENCE)


def _board(nm: float) -> float:
    return 2000 * math.tan(_turn(nm, _INCIDENCE) - _GREEN)


def _further(nm: float) -> float:
    """From the board to the wall: turned on by both prisms, the second met more steeply by what the first one turned."""
    first = _turn(nm, _INCIDENCE) - _GREEN
    return 2000 * math.tan(first + _turn(nm, _INCIDENCE - first) - _GREEN)


def _where(mm: float) -> float:
    """The colour that has its middle ``mm`` from the green's on the board."""
    low, high = 400.0, 700.0
    while high - low > 1e-11:
        middle = (low + high) / 2
        low, high = (middle, high) if _board(middle) > mm else (low, middle)
    return low


def _abbe() -> float:
    return (engine.index(587.56) - 1) / (engine.index(486.13) - engine.index(656.27))


def _apart() -> float:
    """Newton's red and violet, on one line into the prism that turns their middle by 44° 40'."""
    incidence = (44 + 40 / 60 + 62.5) / 2
    return engine.turn_deg(78 / 50, 62.5, incidence) - engine.turn_deg(77 / 50, 62.5, incidence)


def _setting(arrangement: str = "fan", nm: float = 550.0, width_mm: float = 2.0) -> dict[str, float | str]:
    return {"arrangement": arrangement, "nm": nm, "width_mm": width_mm}


CASES: tuple[Case, ...] = (
    Case(
        key="glass",
        unit="",
        expected=lambda: 1.5168,
        measured=lambda: engine.index(587.56),
        # Four decimals given.
        tolerance=1e-4,
        sources=(_SCHOTT, _ABBE),
        setting=_setting("again", nm=587.56),
    ),
    Case(
        key="abbe",
        unit="",
        expected=lambda: 64.17,
        measured=_abbe,
        tolerance=1e-3,
        sources=(_SCHOTT, _ABBE),
        setting=_setting(),
    ),
    Case(
        key="newton",
        unit="°",
        expected=lambda: 45 + 50 / 60,
        measured=lambda: engine.least_deg(31 / 20, 63.5),
        # His 20 to 31 is rounded: the third decimal of the index is worth a tenth of a degree.
        tolerance=0.002,
        sources=(_NEWTON, _LEAST),
        setting=_setting(),
    ),
    Case(
        key="spread",
        unit="°",
        expected=lambda: 2 + 7 / 3600,
        measured=_apart,
        # His sines are in the least round numbers.
        tolerance=0.005,
        sources=(_SPREAD, _TRACE),
        setting=_setting(),
    ),
    Case(
        key="fan",
        unit="mm",
        expected=lambda: _board(400) - _board(700) + 2,
        measured=lambda: engine.figures(engine.Setup()).shown_mm,
        tolerance=1e-9,
        sources=(_TRACE, _SCHOTT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="again",
        unit="mm",
        # Up to the slit's edges, 1 mm off its middle, come the beams whose middles lie 1 mm beyond them.
        expected=lambda: (1 + _further(_where(2))) - (-1 + _further(_where(-2))),
        measured=lambda: engine.figures(engine.Setup("again")).shown_mm,
        tolerance=1e-9,
        sources=(_TRACE, _ONE),
        derived=True,
        setting=_setting("again"),
    ),
)
