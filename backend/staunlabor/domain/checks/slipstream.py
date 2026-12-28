"""In the slipstream, checked: the mean drag of two lines as the paper's text rounds it (Blocken and others); the oxygen that riding
behind another spared riders on the road (McCole and others); the power of the second in a team, and of the whole team, on the track
(Broker, Kyle and Burke); and, derived, the speed of four who take turns."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import drafting as engine

_LINES = "https://doi.org/10.1016/j.jweia.2018.09.015"
_CITE = (
    "B. Blocken, Y. Toparlar, T. van Druenen and T. Andrianne, “Aerodynamic drag in cycling team time trials”, "
    "J. Wind Eng. Ind. Aerodyn. 182 (2018) 128-145"
)
_NINE = Source(
    cite=f"{_CITE}, section 4.3, on Fig. 10",
    url=_LINES,
    quote="the average drag for the whole paceline decreases rapidly as the number of riders in the line increases, down to about 51% "
    "for a paceline with 9 riders.",
)
_WIDE = Source(
    cite=f"{_CITE}, section 4.3, on Fig. 13",
    url=_LINES,
    quote="the average drag is only 71% for a paceline of 5 riders and only 66% for a paceline of 9 riders.",
)
_ALONE = Source(
    cite=f"{_CITE}, section 3.5",
    url=_LINES,
    quote="The drag on the isolated cyclist as measured in the wind tunnel was 33.43 N.",
)
_ROAD = Source(
    cite="S. D. McCole and others, “Energy expenditure during bicycling”, J. Appl. Physiol. 68 (1990) 748-753, abstract",
    url="https://doi.org/10.1152/jappl.1990.68.2.748",
    quote="Drafting one, two, or four riders in a line at 40 km/h resulted in the same reduction in VO2 (27 +/- 7%).",
)
_TRACK_CITE = (
    "J. P. Broker, C. R. Kyle and E. R. Burke, “Racing cyclist power requirements in the 4000-m individual and team pursuits”, "
    "Med. Sci. Sports Exerc. 31 (1999) 1677-1685, abstract"
)
_TRACK = "https://doi.org/10.1097/00005768-199911000-00026"
_PLACES = Source(
    cite=_TRACK_CITE,
    url=_TRACK,
    quote="The field data indicate the power within a pace line at 60 kph averages 607 W in lead position (100%), 430 W in second "
    "position (70.8%), 389 W in third position (64.1%), and 389 W in fourth position (64.0%).",
)
_TEAM = Source(
    cite=_TRACK_CITE,
    url=_TRACK,
    quote="A team member requires about 75% of the energy necessary for cyclists riding alone at the same speed.",
)

_PAGE = engine.Setup()
_LINE_OF_NINE = engine.Setup(riders=9)
_FIVE_WIDE = engine.Setup(gap_m=5.0, riders=5)
_PAIR = engine.Setup(riders=2)
_PURSUIT = engine.Setup(speed_km_h=60.0)


def _second_to_first() -> float:
    first, second, *_ = engine.figures(_PURSUIT).power_w
    return 100 * second / first


def _team_to_alone() -> float:
    f = engine.figures(_PURSUIT)
    return 100 * f.mean_w / f.alone_w


def _speed_of_four() -> float:
    """The cubic ``a·v³ + r·v = P`` by Cardano's formula, with the shares as Fig. 10 prints them, km/h."""
    lone = engine.DRAG_AREA_M2 * engine.AIR_KG_M3 / 2
    tyres = engine.ROLLING * engine.MASS_KG * engine.G
    v = 40 / 3.6
    a = lone * (0.976 + 0.618 + 0.502 + 0.466) / 4
    p, q = tyres / a, (lone * v**3 + tyres * v) / a
    root = math.sqrt(q * q / 4 + p**3 / 27)
    return 3.6 * (math.cbrt(q / 2 + root) + math.cbrt(q / 2 - root))


CASES: tuple[Case, ...] = (
    Case(
        key="nine",
        unit="%",
        expected=lambda: 51,
        measured=lambda: engine.figures(_LINE_OF_NINE).mean_pct,
        # "About 51 %", a whole number.
        tolerance=0.01,
        sources=(_NINE,),
        setting=dict(asdict(_LINE_OF_NINE)),
    ),
    Case(
        key="wide",
        unit="%",
        expected=lambda: 71,
        measured=lambda: engine.figures(_FIVE_WIDE).mean_pct,
        tolerance=0.01,
        sources=(_WIDE,),
        setting=dict(asdict(_FIVE_WIDE)),
    ),
    Case(
        key="oxygen",
        unit="%",
        expected=lambda: 27,
        measured=lambda: engine.figures(_PAIR).second_saves_pct,
        # The riders differ by ± 7 %, a quarter of it.
        tolerance=0.26,
        sources=(_ROAD,),
        setting=dict(asdict(_PAIR)),
    ),
    Case(
        key="track",
        unit="%",
        expected=lambda: 70.8,
        measured=_second_to_first,
        # Other riders, and 15 cm are not held all the way round a track.
        tolerance=0.08,
        sources=(_PLACES,),
        setting=dict(asdict(_PURSUIT)),
    ),
    Case(
        key="team",
        unit="%",
        expected=lambda: 75,
        measured=_team_to_alone,
        # "About 75 %"; the third and the fourth saved less on the track than in the computed flow.
        tolerance=0.12,
        sources=(_TEAM,),
        setting=dict(asdict(_PURSUIT)),
    ),
    Case(
        key="speed",
        unit="km/h",
        expected=_speed_of_four,
        measured=lambda: engine.figures(_PAGE).group_km_h,
        tolerance=1e-9,
        sources=(_ALONE, _NINE),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
