"""Light that pushes, checked: the push on a mirror at the Earth's and at Mars's
distance, against Wikipedia's table; how fast a sail of JPL's design speeds up, against
Wikipedia's "Solar sail"; the tilt that drives a sail most, against Macdonald and McInnes;
the furthest point of a sail that faces the Sun, and the slow spiral of a heavy one
(both derived).

The task's "less than a grain of sand's weight" holds for one square metre, not for a whole
sail: IKAROS's 1.12 mN is the weight of 0.114 g, as JAXA says itself. A perfect mirror of its
size would get 1.78 mN; the share it got, 63 %, is a setting of the page and not a check, since
it is taken from the same measurement.

The two flights are the engine's time loop; the page flies the browser port
(``simulate/lightsail.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import light_pressure as engine

_PRESSURE = "https://en.wikipedia.org/wiki/Radiation_pressure"
_SAIL = "https://en.wikipedia.org/wiki/Solar_sail"

_MIRROR = Source(
    cite="Wikipedia, “Solar sail”, §Solar radiation pressure",
    url=_SAIL,
    quote="perfect reflectance: F = 9.08 μN per square metre (9.08 μPa) in the direction normal to surface",
)
_FORMULA = Source(
    cite="Wikipedia, “Radiation pressure”, §Pressures of absorption and reflection",
    url=_PRESSURE,
    quote="Finally, considering not an absorbing but a perfectly reflecting surface, the pressure is doubled due to the "
    "reflected wave, resulting in: P = 2 G_SC/(c R²) cos² α.",
)
_TABLE = Source(
    cite="Wikipedia, “Radiation pressure”, table “Calculated solar radiation pressure on perfect reflector at normal "
    "incidence (α = 0)”",
    url=_PRESSURE,
    quote="1.00 au (Earth) | 9.08 … 1.52 au (Mars) | 3.93",
)
_DESIGN = Source(
    cite="Wikipedia, “Solar sail”, §Sail parameters",
    url=_SAIL,
    quote="Assuming 90% efficiency, ac = 8.17 / σ mm/s² … Square sail | 5.27 | 1.56 | 0.26 | 0.820",
)
_TILT = Source(
    cite="M. Macdonald, C. R. McInnes, “Realistic Earth Escape Strategies for Solar Sailing”, University of Glasgow, eq. 10",
    url="https://strathprints.strath.ac.uk/6252/6/strathprints006252.pdf",
    quote="This angle is often quoted in literature as the optimal fixed-sail pitch angle: "
    "αopt = arctan(±1/√2) ≅ 35.264 deg",
)
_VIS_VIVA = Source(
    cite="Wikipedia, “Vis-viva equation”",
    url="https://en.wikipedia.org/wiki/Vis-viva_equation",
    quote="v² = GM (2/r − 1/a)",
)
_LIGHTNESS = Source(
    cite="Wikipedia, “Solar sail”, §Sail parameters",
    url=_SAIL,
    quote="The lightness number is also independent of distance from the Sun because both gravity and light pressure fall "
    "off as the inverse square of the distance from the Sun.",
)

_SMALL = engine.Sail(edge_m=10.0, mass_kg=50.0, share=1.0, tilt_deg=0.0)
_JPL = engine.Sail(edge_m=100.0, mass_kg=52.7, share=0.9, tilt_deg=0.0)
_START = engine.Sail()
_FACING = engine.Sail(tilt_deg=0.0)
_HEAVY = engine.Sail(mass_kg=500.0)

#: Worked by hand from the sources' numbers: 8.17 µN/m² over σ, over the Sun's 5.93 mm/s².
_BETA = 8.17 / 10 / 5.93


def _setting(s: engine.Sail) -> dict[str, float | str]:
    return {"edge_m": s.edge_m, "mass_kg": s.mass_kg, "share": s.share, "tilt_deg": s.tilt_deg}


def _spiral_au() -> float:
    """``(1 + 3·β·2π·cos²α·sin α·t)^(2/3)`` after three years, β = 8.17/50/5.93."""
    a = math.radians(35)
    return (1 + 3 * _BETA / 5 * 2 * math.pi * math.cos(a) ** 2 * math.sin(a) * 3) ** (2 / 3)


def _last(s: engine.Sail) -> tuple[float, float]:
    place = engine.fly(s).places[-1]
    return place.x_au, place.y_au


CASES: tuple[Case, ...] = (
    Case(
        key="mirror",
        unit="mN",
        # 9.08 µN on each of 100 square metres.
        expected=lambda: 9.08 * 100 / 1000,
        measured=lambda: 1000 * engine.figures(_SMALL).push_n,
        # The source gives three digits.
        tolerance=1e-3,
        sources=(_MIRROR, _FORMULA),
        setting=_setting(_SMALL),
    ),
    Case(
        key="mars",
        unit="µPa",
        expected=lambda: 3.93,
        measured=lambda: 1e6 * engine.pressure_pa(_SMALL.share, engine.MARS_AU),
        tolerance=2e-3,
        sources=(_TABLE, _FORMULA),
        setting=_setting(_SMALL),
    ),
    Case(
        key="design",
        unit="mm/s²",
        expected=lambda: 1.56,
        measured=lambda: engine.figures(_JPL).gain_mm_s2,
        # The table's own 5.27 g/m² by its formula gives 1.55.
        tolerance=0.01,
        sources=(_DESIGN,),
        setting=_setting(_JPL),
    ),
    Case(
        key="tilt",
        unit="°",
        expected=lambda: 35.264,
        # The best of 9000 tilts, a hundredth of a degree apart, by the engine's own push.
        measured=lambda: max((i / 100 for i in range(9001)), key=engine.along_share),
        tolerance=2e-4,
        sources=(_TILT,),
        setting=_setting(_START),
    ),
    Case(
        key="facing",
        unit="au",
        # Gravity (1 − β) times as strong and the Earth's speed: the far end of the ellipse is 1/(1 − 2β).
        expected=lambda: 1 / (1 - 2 * _BETA),
        measured=lambda: engine.fly(_FACING).furthest_au,
        tolerance=1e-3,
        sources=(_VIS_VIVA, _LIGHTNESS),
        derived=True,
        setting=_setting(_FACING),
    ),
    Case(
        key="spiral",
        unit="au",
        expected=_spiral_au,
        measured=lambda: math.hypot(*_last(_HEAVY)),
        # The formula takes the push for so weak that the way stays round and the push outwards does nothing.
        tolerance=0.01,
        sources=(_VIS_VIVA, _FORMULA),
        derived=True,
        setting=_setting(_HEAVY),
    ),
)
