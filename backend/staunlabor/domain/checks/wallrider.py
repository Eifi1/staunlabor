"""Round the wall on a motorbike, checked: the least speed on a wall of 5 m radius for a point on it, against ScienceABC;
what weighs on the rider and how far he leans where the grip is 1 and he only just holds, against German Wikipedia; the
push at Guy Martin's record, against Hugh Hunt's estimate; and, derived, the least speed with the centre of mass off the
wall and the time a slide takes, both from the forces, found by halving and by small steps.

The task named Wikipedia's "Wall of death" and "Friction". The first has the walls' sizes and the record's speed but no
reckoning; the second Coulomb's model. No measurement of the least speed on such a wall, or of the grip on it, was found.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wall_of_death as engine

_ABC = Source(
    cite="ScienceABC, “Science behind the Wall of Death”, §What Is The Formula For The Wall Of Death?",
    url="https://www.scienceabc.com/pure-sciences/science-behind-the-wall-of-death",
    quote="For a drum of radius R = 5 m, with rubber-on-wood friction of μ ≈ 0.7 and g = 9.8 m/s², the minimum speed is "
    "√(9.8 × 5 ÷ 0.7) = √70 ≈ 8.4 m/s, or about 30 km/h (19 mph).",
)
_FORCES = Source(
    cite=_ABC.cite,
    url=_ABC.url,
    quote="Vertically, the bike does not slide down because static friction points straight up and supports the weight, so "
    "friction = mg, and that friction can never be larger than μN, where μ is the coefficient of friction.",
)
_URL_WIKI = "https://de.wikipedia.org/wiki/Steilwandfahren"
_CITE_WIKI = "German Wikipedia, “Steilwand”, §Physikalische Abschätzungen"
_EQUAL = Source(
    cite=_CITE_WIKI,
    url=_URL_WIKI,
    quote="Die resultierende Gesamtkraft auf das Fahrzeug ergibt sich als Diagonale des Kräftequadrats 1,41 mal so groß wie "
    "die Schwerkraft und bei 45° Schräglage des Motorrades.",
)
_CENTRE = Source(
    cite=_CITE_WIKI,
    url=_URL_WIKI,
    quote="Am Sattel stehendes Fahren reduziert bei fester Geschwindigkeit des Motorrads die Fliehkraftbelastung auf den "
    "Fahrer, erfordert jedoch zum Erhalt der Mindestfliehkraft zum Haftungserhalt eine gewisse Erhöhung der "
    "Fahrgeschwindigkeit.",
)
_URL_HUNT = "https://www.eng.cam.ac.uk/node/3475"
_CITE_HUNT = (
    "H. Hunt, “Science behind remarkable new Wall of Death motorcycle world record”, University of Cambridge, 2016"
)
_WALL = Source(cite=_CITE_HUNT, url=_URL_HUNT, quote="It was 37.5 metres in diameter and quite a dramatic sight.")
_RECORD = Source(
    cite=_CITE_HUNT,
    url=_URL_HUNT,
    quote="But during his second attempt (on his own home-made bike), he reached 78mph, smashing his own record. … His main "
    "complaint, as he said afterwards, was that the G-force (estimated at 6.4G) was pressing on his bladder …",
)

_G = 9.80665
_MPH = 1.609344
_PAGE: dict[str, float] = {"speed_kmh": 40.0, "diameter_m": 10.0, "grip": 0.7, "height_m": 0.6}

#: A grip of 1 and the speed that only just holds with it, a millionth more so that rounding does not let him slide.
_JUST = {"grip": 1.0, "speed_kmh": engine.figures(engine.Setup(grip=1.0)).least_kmh * (1 + 1e-6)}


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {key: float(value) for key, value in {**_PAGE, **values}.items()}


def _shown(**values: float) -> engine.WallFigures:
    return engine.figures(engine.Setup(**{**_PAGE, **values}))


def _root(rising: Callable[[float], float], low: float, high: float) -> float:
    """Where a rising function is naught, by halving."""
    for _ in range(100):
        middle = (low + high) / 2
        low, high = (low, middle) if rising(middle) > 0 else (middle, high)
    return (low + high) / 2


def _spare(speed_ms: float) -> float:
    """The friction to be had less the weight, both per kilogram, on the page's wall: the bike leaned so that its weight and
    the pull outwards turn it equally hard about the tyre."""

    def outwards(lean: float) -> float:
        return (speed_ms / 5) ** 2 * (5 - 0.6 * math.cos(lean))

    lean = _root(lambda a: outwards(a) * 0.6 * math.sin(a) - _G * 0.6 * math.cos(a), 0.0, math.pi / 2)
    return 0.7 * outwards(lean) - _G


def _slide_by_steps() -> float:
    """The time for 2.5 m down the page's wall at 25 km/h, in steps of a tenth of a millisecond."""
    lean = math.atan(0.7)
    push = (25 / 3.6 / 5) ** 2 * (5 - 0.6 * math.cos(lean))
    speed = way = seconds = 0.0
    step = 1e-4
    while True:
        after = speed + (_G - 0.7 * push) * step
        further = way + (speed + after) / 2 * step
        if further >= 2.5:
            return seconds + step * (2.5 - way) / (further - way)
        speed, way, seconds = after, further, seconds + step


CASES: tuple[Case, ...] = (
    Case(
        key="carnival",
        unit="km/h",
        # 8.4 m/s.
        expected=lambda: 8.4 * 3.6,
        measured=lambda: _shown(height_m=0).least_kmh,
        # Printed to a tenth of a metre a second: half of one in 8.4.
        tolerance=0.05 / 8.4,
        sources=(_ABC,),
        setting=_setting(height_m=0),
    ),
    Case(
        key="equal",
        unit="g",
        expected=lambda: 1.41,
        measured=lambda: _shown(**_JUST).felt_g,
        # Printed to a hundredth.
        tolerance=0.005 / 1.41,
        sources=(_EQUAL,),
        setting=_setting(**_JUST),
    ),
    Case(
        key="half_right",
        unit="°",
        expected=lambda: 45.0,
        measured=lambda: _shown(**_JUST).lean_deg,
        # The speed is a millionth above the least: the angle a few hundred-thousandths of a degree short.
        tolerance=1e-5,
        sources=(_EQUAL,),
        setting=_setting(**_JUST),
    ),
    Case(
        key="record",
        unit="g",
        expected=lambda: 6.4,
        measured=lambda: _shown(speed_kmh=78 * _MPH, diameter_m=37.5).load_g,
        # An estimate printed to a tenth, for a centre of mass whose place it does not name: from the wall itself to 0.9 m
        # off it the push goes from 6.6 to 6.3 weights.
        tolerance=0.035,
        sources=(_WALL, _RECORD),
        setting=_setting(speed_kmh=78 * _MPH, diameter_m=37.5),
    ),
    Case(
        key="least",
        unit="km/h",
        expected=lambda: 3.6 * _root(_spare, 1.0, 30.0),
        measured=lambda: _shown().least_kmh,
        # Halving against the closed form: rounding only.
        tolerance=1e-9,
        sources=(_FORCES, _CENTRE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="slide",
        unit="s",
        expected=_slide_by_steps,
        measured=lambda: _shown(speed_kmh=25).down_s,
        # The last step is cut off in proportion: a few billionths of a second.
        tolerance=1e-6,
        sources=(_FORCES,),
        derived=True,
        setting=_setting(speed_kmh=25),
    ),
)
