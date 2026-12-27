"""The city that stays warm at night (the page ``warmcity``): a street between stone houses and a meadow under the same Sun, the same
sky and the same air above, and how warm the air is between the houses and over the grass at every quarter of an hour.

**The balance.** Each square metre of surface, street and walls alike, passes on what it takes up:
``ψ(1 − a)(1 − e)S − ψL − (k + ψr)(T − T₀) = B``. ``S`` is the Sun on open ground, ``a`` the share thrown back, ``e`` the share of the rest
that evaporates water, ``L`` what a surface as warm as the air loses to a clear sky, ``r = 4·0.95·σ·T³`` what it loses more for each degree,
``T₀`` the air above the roofs, ``B`` the heat that goes into the ground (below naught: comes back out).

**The street.** A street as wide as ``b`` between houses ``H`` high has ``A = 1 + 2H/b`` square metres of surface over each square metre of
ground. All of them together see the sky through an opening of one, so on the average each sees ``ψ = 1/A`` of it; the same opening lets in
the Sun. The meadow has ``A = ψ = 1``.

**The air** between the houses, or over the grass, takes heat from every surface and hands it on upwards:
``A·h(T − T_L) = m·h(T_L − T₀)``, hence ``k = h·m/(A + m)``. ``h = 8.3 + 2.5·v`` is D. Zhao and others' for an open plate of 0.58 m
(*Applied Physics Reviews* 6, 021306, 2019, eq. 12). How easily the air hands on, ``m``, is chosen: 2 in the night, rising with the Sun to 8 at
noon, for the Sun stirs the air. With these two the gap at midnight comes out near what is measured in Swiss towns; it is no forecast.

**The ground** is taken as deep: a swing of its surface with the angular frequency ``ω`` takes ``μ·√ω`` watts a square metre and degree, an eighth
of a turn ahead (K. A. Pareek and others, arXiv 2610.20938, eq. 2, after Carslaw and Jaeger), ``μ = √(λρc)`` its heat penetration. All swings of
the day together make a matrix over the day's 96 quarters of an hour, so the balance is one set of linear equations for a day that repeats itself.

**Chosen, not measured:** the meadow's 700 J/(m²·K·√s), which makes its ground take the tenth of the net radiation that the FAO gives for dense
grass by day; that 60 % of its sunlight evaporates water; the 15 % the town throws back; the air above, 20 ± 4 °C, warmest at 15 o'clock.

**What it leaves out**: clouds, heating, traffic and cooling machines, the roofs, the shade of one wall on the other (all share the light evenly), walls
too thin to count as deep, the town's own wind, dew, and the heat that drifts from the town over the meadow.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.cart_pole_matrix import solve

#: The day's moments: every quarter of an hour, from midnight on.
STEPS = 96
DAY_S = 86_400.0
SUNRISE_H = 6.0
SUNSET_H = 18.0
#: The air above the roofs: its mean and its swing, °C, and the hour at which it is warmest.
ABOVE_C = 20.0
SWING_K = 4.0
WARMEST_H = 15.0
#: The air's heat for each degree and square metre, W/(m²·K): in still air, and more for each m/s.
STILL = 8.3
BY_WIND = 2.5
#: How easily the air near the ground hands its heat on upwards, against taking it from one square metre: at night, and at noon.
MIXED_NIGHT = 2.0
MIXED_NOON = 8.0
#: What a surface radiates more for each degree, W/(m²·K): 4·ε·σ·T³ at the air's mean.
RADIATES = 4 * 0.95 * 5.670374419e-8 * (ABOVE_C + 273.15) ** 3
#: L: what a surface as warm as the air loses to a clear sky, W/m²: the cool roof's sky (:mod:`white_paint_cooling`) at a dew point of 12 °C.
CLEAR_W_M2 = 80.0
#: What the engine takes: the houses' height over the street's width; the stone's heat penetration, J/(m²·K·√s); the share of its sunlight
#: that evaporates water in the town; the wind, m/s; the Sun at noon, W/m².
WALLS = (0.0, 3.0)
STONE = (600.0, 3_000.0)
GREEN = (0.0, 0.6)
WIND_M_S = (0.0, 8.0)
SUN_W_M2 = (400.0, 1_000.0)


@dataclass(frozen=True)
class Setup:
    #: H/b: how high the houses are against the street's width.
    walls: float = 1.0
    #: μ of the town's stone: 2000, dense concrete.
    stone: float = 2000.0
    #: The share of the sunlight taken up that evaporates water in the town.
    green: float = 0.0
    wind_m_s: float = 1.0
    sun_w_m2: float = 850.0

    def __post_init__(self) -> None:
        if not WALLS[0] <= self.walls <= WALLS[1]:
            raise ValueError("the houses are 0 to 3 street widths high")
        if not STONE[0] <= self.stone <= STONE[1]:
            raise ValueError("the stone's heat penetration is 600 to 3000")
        if not GREEN[0] <= self.green <= GREEN[1]:
            raise ValueError("0 to 0.6 of the sunlight evaporates water in the town")
        if not WIND_M_S[0] <= self.wind_m_s <= WIND_M_S[1]:
            raise ValueError("the wind is 0 to 8 m/s")
        if not SUN_W_M2[0] <= self.sun_w_m2 <= SUN_W_M2[1]:
            raise ValueError("the noon sun gives 400 to 1000 W/m²")


@dataclass(frozen=True)
class _Place:
    """What a town and a meadow differ in: H/b, μ, the evaporated share, and the share of the sunlight thrown back."""

    walls: float
    stone: float
    green: float
    thrown_back: float


_MEADOW = _Place(walls=0.0, stone=700.0, green=0.6, thrown_back=0.23)
_TOWN_THROWS_BACK = 0.15


@dataclass(frozen=True)
class Day:
    """One place over the day, a value for each quarter of an hour."""

    #: The air between the houses or over the grass, and the surfaces' mean, °C.
    air_c: tuple[float, ...]
    surface_c: tuple[float, ...]
    #: The heat that goes into ground and walls, and the net radiation, W for each m² of ground; below naught it leaves.
    stored_w_m2: tuple[float, ...]
    net_w_m2: tuple[float, ...]


@dataclass(frozen=True)
class WarmcityFigures:
    town: Day
    meadow: Day
    #: The town's air less the meadow's: at midnight, and the widest of the day with its hour, °C.
    midnight_k: float
    widest_k: float
    widest_h: float
    #: What the town's stone takes up in a day and gives back, kWh for each m² of ground.
    stored_kwh_m2: float
    #: What of the net radiation goes into the ground while the Sun is up.
    town_share: float
    meadow_share: float
    #: ψ: how much of the sky the town's surfaces see on the average.
    sky: float


@dataclass(frozen=True)
class Causes:
    """The midnight's gap, °C, when a meadow is given just one of the town's four properties."""

    stone: float
    dry: float
    walls: float
    dark: float


def _sun(k: int) -> float:
    """The Sun's height as a share of noon's: half a sine from 6 to 18 o'clock."""
    hour = 24 * k / STEPS
    if not SUNRISE_H < hour < SUNSET_H:
        return 0.0
    return math.sin(math.pi * (hour - SUNRISE_H) / (SUNSET_H - SUNRISE_H))


def _above_k(k: int) -> float:
    """The air above the roofs against its mean, K."""
    return SWING_K * math.cos(2 * math.pi * (24 * k / STEPS - WARMEST_H) / 24)


def _response() -> list[float]:
    """W/m² into a ground of ``μ = 1`` for a surface one degree warmer in one quarter of an hour alone, by the quarters since."""
    found = []
    for d in range(STEPS):
        total = 0.0
        for n in range(1, STEPS // 2 + 1):
            turn = 2 * math.pi * n * d / STEPS
            # √(iω) is √(ω/2)·(1 + i): an eighth of a turn ahead. The fastest swing of all is counted once.
            part = math.sqrt(math.pi * n / DAY_S) * (math.cos(turn) - math.sin(turn))
            total += part if n == STEPS // 2 else 2 * part
        found.append(total / STEPS)
    return found


_RESPONSE = _response()


def _day(place: _Place, s: Setup) -> Day:
    """The day that repeats itself: one linear equation for each quarter of an hour."""
    area = 1 + 2 * place.walls
    h = STILL + BY_WIND * s.wind_m_s
    sun, above = [_sun(k) for k in range(STEPS)], [_above_k(k) for k in range(STEPS)]
    mixed = [MIXED_NIGHT + (MIXED_NOON - MIXED_NIGHT) * x for x in sun]
    loses = [h * m / (area + m) + RADIATES / area for m in mixed]
    kept = [(1 - place.thrown_back) * s.sun_w_m2 * x / area for x in sun]
    gains = [(1 - place.green) * kept[k] - CLEAR_W_M2 / area + loses[k] * above[k] for k in range(STEPS)]
    ground = [[place.stone * _RESPONSE[(i - j) % STEPS] for j in range(STEPS)] for i in range(STEPS)]
    matrix = [[x + (loses[i] if i == j else 0.0) for j, x in enumerate(row)] for i, row in enumerate(ground)]
    surface = solve(matrix, gains)
    return Day(
        air_c=tuple(ABOVE_C + (area * surface[k] + mixed[k] * above[k]) / (area + mixed[k]) for k in range(STEPS)),
        surface_c=tuple(ABOVE_C + t for t in surface),
        stored_w_m2=tuple(area * (gains[k] - loses[k] * surface[k]) for k in range(STEPS)),
        net_w_m2=tuple(area * kept[k] - CLEAR_W_M2 - RADIATES * (surface[k] - above[k]) for k in range(STEPS)),
    )


def _town(s: Setup) -> _Place:
    return _Place(walls=s.walls, stone=s.stone, green=s.green, thrown_back=_TOWN_THROWS_BACK)


def _share(day: Day) -> float:
    up = [k for k in range(STEPS) if _sun(k) > 0]
    return sum(day.stored_w_m2[k] for k in up) / sum(day.net_w_m2[k] for k in up)


def figures(s: Setup) -> WarmcityFigures:
    """The page's numbers: both places through the day, and the gap between them."""
    town, meadow = _day(_town(s), s), _day(_MEADOW, s)
    gaps = [a - b for a, b in zip(town.air_c, meadow.air_c, strict=True)]
    widest = max(range(STEPS), key=lambda k: gaps[k])
    return WarmcityFigures(
        town=town,
        meadow=meadow,
        midnight_k=gaps[0],
        widest_k=gaps[widest],
        widest_h=24 * widest / STEPS,
        stored_kwh_m2=sum(max(0.0, w) for w in town.stored_w_m2) * 24 / STEPS / 1000,
        town_share=_share(town),
        meadow_share=_share(meadow),
        sky=1 / (1 + 2 * s.walls),
    )


def causes(s: Setup) -> Causes:
    """The meadow with one of the town's properties at a time, at midnight."""
    town, plain = _town(s), _day(_MEADOW, s).air_c[0]

    def gap(changed: _Place) -> float:
        return _day(changed, s).air_c[0] - plain

    return Causes(
        stone=gap(replace(_MEADOW, stone=town.stone)),
        dry=gap(replace(_MEADOW, green=town.green)),
        walls=gap(replace(_MEADOW, walls=town.walls)),
        dark=gap(replace(_MEADOW, thrown_back=town.thrown_back)),
    )
