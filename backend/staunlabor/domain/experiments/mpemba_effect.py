"""Does hot water freeze before cold? (the page ``mpemba``): two beakers in a freezer and three stopwatches, stopped at 0 °C, at
the first ice and when all is ice.

**The beakers.** H. C. Burridge and P. F. Linden ("Questioning the Mpemba effect", *Sci. Rep.* 6 (2016) 37665,
doi:10.1038/srep37665) set a beaker 9 cm across, filled 6.3 cm deep, on expanded polystyrene in a freezer set to −18 °C and
timed the cooling to 0 °C from 21.8, 57.3 and 84.7 °C: 6397, 9504 and 10,812 s. The page has their beaker, twice.

**Cooling.** Each water has one temperature throughout (a lumped mass, as in the models of Kell 1969 and of Vynnycky and Mitchell
2010, "Evaporative cooling and the Mpemba effect", whose papers were not open to us; both are known here from reviews). It
loses heat through its surface to the air and by radiation and through the beaker's wall, each in proportion to
``T − T_air``, and by what evaporates: :func:`_loss`. The vapour leaves by Chilton and Colburn's analogy, as in
:mod:`evaporative_cooler`, over air saturated at the freezer's temperature. The water that is gone need not be cooled nor frozen.
With ``y = ln(T − T_air)`` time and the logarithm of the mass are sums over even steps of ``y`` (:func:`_path`); under a lid
that is Newton's law of cooling, exactly.

**Fitted.** 10 W/(m²·K) from the surface to the air and 4.5 through the glass wall were chosen so that the three measured times come
out within 5 %: two numbers for three times. Radiation is ``4σT³``, 4.6 W/(m²·K) at 0 °C, times water's
some 0.96: taken as 4.5.

**The first ice.** Water supercools, and where ice begins differs from beaker to beaker and from day to day. Each water draws its
own freezing temperature, every one between 0 °C and the lowest the reader allows equally likely: **assumed**, and the same for
both, so the hot water has no advantage. D. Auerbach (1995) saw −6 to −18 °C, J. D. Brownridge (arXiv 1003.3185) a sealed vial that
froze at −11.8 °C time after time. The same :func:`random_walk.uniforms` as the site's other draws.

**All ice.** The moment ice begins the water warms to 0 °C and ``c·ΔT/L`` of it is ice; the rest freezes as the heat goes off
at 0 °C, while a little goes on evaporating.

**What comes out.** To 0 °C the hot water is always later, since it has to pass the cold one's temperature and what has evaporated by
then does not make up for that. First ice: chance. All ice: if both begin to freeze at 0 °C, water from 90 °C in an open beaker with
insulated walls is done before water from 35 °C, by one and a half percent, because it is less water; with a lid, or with glass walls,
it is not. Nor is it against ordinary cold water: from 20 °C the cold one is done 22 minutes before the hot. Supercooling shifts that
from one experiment to the next.

**Left out**, and together larger than that percent and a half: that ice insulates what is under it (it conducts some 2.2 W/(m·K)), layers of
warmer and colder water (at 4 °C water is densest), the freezer warming up, frost under the beaker that melts, dissolved gas,
that evaporation at 0 °C goes on from ice, that a hot surface stirs the air above it more. So the model shows how such a result can
come about; it does not show that hot water freezes first.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.drinking_bird import KELVIN, saturation_kpa
from staunlabor.domain.experiments.random_walk import uniforms
from staunlabor.domain.experiments.wet_bulb import latent_j_kg

#: The beaker, m: across and the water's depth (Burridge and Linden).
ACROSS_M = 0.09
DEEP_M = 0.063
#: Water: kg/m³, J/(kg·K), and what freezing a kilogram sets free, J (Wikipedia, "Water", "Properties of water").
WATER_KG_M3 = 1000.0
WATER_J_KG_K = 4184.0
FUSION_J_KG = 333_550.0
#: From the surface to the air and by radiation, W/(m²·K): fitted, and 4σT³ near 0 °C.
SURFACE_W_M2K = 10.0
RADIATION_W_M2K = 4.5
#: The air: kg/m³, J/(kg·K), conductivity, W/(m·K), and how fast vapour spreads in it, m²/s, as :mod:`evaporative_cooler` has them.
AIR_KG_M3 = 1.2
AIR_J_KG_K = 1007.0
AIR_W_MK = 0.0257
VAPOUR_M2_S = 2.6e-5
#: The gas constant, J/(mol·K), and a mole of water, kg.
GAS_J_MOL_K = 8.314462618
WATER_KG_MOL = 0.018015

#: The bounds: the two waters, °C, the freezer, °C, the wall, W/(m²·K), and the supercooling, K, at least so far above the air.
HOT_C = (40.0, 99.0)
COLD_C = (1.0, 39.0)
AIR_C = (-30.0, -5.0)
WALL_W_M2K = (0.0, 10.0)
MOST_BELOW_K = 15.0
ABOVE_AIR_K = 0.5
MOST_SEED = 9999
#: The experiments of one series.
RUNS = 20

#: The steps of a cooling, the freezing temperatures the chance is counted over, and the points of a drawn curve.
STEPS = 240
DRAWS = 200
POINTS = 60

_SURFACE_M2 = math.pi * ACROSS_M**2 / 4
_WALL_M2 = math.pi * ACROSS_M * DEEP_M
_FULL_KG = WATER_KG_M3 * _SURFACE_M2 * DEEP_M
#: Lewis's number: how much faster heat spreads in air than vapour; and the wind of vapour from the surface, m³/s.
_LEWIS = AIR_W_MK / (AIR_KG_M3 * AIR_J_KG_K) / VAPOUR_M2_S
_VAPOUR_M3_S = _SURFACE_M2 * SURFACE_W_M2K / (AIR_KG_M3 * AIR_J_KG_K * _LEWIS ** (2 / 3))


@dataclass(frozen=True)
class Setup:
    """The page's start: 90 °C against 35 °C, open, at −18 °C, the walls insulated."""

    hot_c: float = 90.0
    cold_c: float = 35.0
    air_c: float = -18.0
    #: What the wall lets through, W/(m²·K): naught insulated, 4.5 the glass of the measured beaker.
    wall_w_m2k: float = 0.0
    lid: bool = False
    #: How far below zero the water can stay liquid at most, K.
    below_k: float = 12.0
    seed: int = 1

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the hot water, °C,", self.hot_c, HOT_C),
            ("the cold water, °C,", self.cold_c, COLD_C),
            ("the freezer, °C,", self.air_c, AIR_C),
            ("the wall, W/(m²·K),", self.wall_w_m2k, WALL_W_M2K),
            ("the supercooling, K,", self.below_k, (0.0, min(MOST_BELOW_K, -self.air_c - ABOVE_AIR_K))),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.seed != int(self.seed) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the draw is a whole number from 0 to 9999")


@dataclass(frozen=True)
class Cup:
    #: Where its ice begins, °C.
    freezes_c: float
    #: The three stopwatches, min: 0 °C, the first ice, all ice.
    zero_min: float
    first_min: float
    solid_min: float
    #: The share of the water that has evaporated by 0 °C and by the end.
    lost_zero: float
    lost_end: float
    #: The share that is ice as soon as ice begins.
    ice_share: float
    #: The temperature against time, (min, °C): to the first ice, back to 0 °C, to the end.
    curve: tuple[tuple[float, float], ...]


@dataclass(frozen=True)
class MpembaFigures:
    hot: Cup
    cold: Cup
    #: The chance that the hot water has the first ice, and that it is all ice first, over every pair of draws.
    chance_first: float
    chance_solid: float
    #: The series: in each experiment, whether the hot water had the first ice, and whether it was all ice first.
    series: tuple[tuple[bool, bool], ...]


@dataclass(frozen=True)
class _Path:
    """A cooling in even steps of ``ln(T − T_air)``: seconds and the logarithm of the share of the water left."""

    start_c: float
    end_c: float
    seconds: tuple[float, ...]
    log_left: tuple[float, ...]


def _vapour_kg_m3(t_c: float) -> float:
    """The vapour in a cubic metre of saturated air, kg."""
    return 1000 * saturation_kpa(t_c) * WATER_KG_MOL / (GAS_J_MOL_K * (t_c + KELVIN))


def _loss(t_c: float, s: Setup) -> tuple[float, float]:
    """The heat a beaker at ``t_c`` loses, W, and the water, kg/s."""
    gone = 0.0 if s.lid else max(0.0, _VAPOUR_M3_S * (_vapour_kg_m3(t_c) - _vapour_kg_m3(s.air_c)))
    per_kelvin = (SURFACE_W_M2K + RADIATION_W_M2K) * _SURFACE_M2 + s.wall_w_m2k * _WALL_M2
    return per_kelvin * (t_c - s.air_c) + gone * latent_j_kg(t_c), gone


def _path(start_c: float, s: Setup) -> _Path:
    """From ``start_c`` to the lowest freezing temperature: ``dt = m·c·(T − T_air)/Q·dy`` and ``d ln m = −c·(dm/dt)/Q·dT``,
    each step with the loss at its middle."""
    end = -s.below_k
    over = start_c - s.air_c
    step = math.log(over / (end - s.air_c)) / STEPS
    seconds, log_left = [0.0], [0.0]
    for k in range(STEPS):
        above = over * math.exp(-(k + 0.5) * step)
        heat, gone = _loss(s.air_c + above, s)
        less = WATER_J_KG_K * gone / heat * above * step
        half = _FULL_KG * math.exp(log_left[k] - less / 2)
        seconds.append(seconds[k] + half * WATER_J_KG_K * above / heat * step)
        log_left.append(log_left[k] - less)
    return _Path(start_c, end, tuple(seconds), tuple(log_left))


def _at(path: _Path, t_c: float, s: Setup) -> tuple[float, float]:
    """When the water passes ``t_c``, s, and the share of it that is left, between the steps in a straight line."""
    over = path.start_c - s.air_c
    place = STEPS * math.log(over / (t_c - s.air_c)) / math.log(over / (path.end_c - s.air_c))
    k = min(STEPS - 1, max(0, math.floor(place)))
    part = place - k
    seconds = path.seconds[k] + part * (path.seconds[k + 1] - path.seconds[k])
    return seconds, math.exp(path.log_left[k] + part * (path.log_left[k + 1] - path.log_left[k]))


def _clocks(path: _Path, freezes_c: float, s: Setup) -> tuple[float, float, float]:
    """The first ice and all ice, s, and the share of the water left at the end."""
    first, left = _at(path, freezes_c, s)
    heat, gone = _loss(0.0, s)
    liquid = _FULL_KG * left * (1 + WATER_J_KG_K * freezes_c / FUSION_J_KG)
    lasts = liquid / (heat / FUSION_J_KG + gone)
    return first, first + lasts, left - gone * lasts / _FULL_KG


def _cup(path: _Path, freezes_c: float, s: Setup) -> Cup:
    zero, left = _at(path, 0.0, s)
    first, solid, left_end = _clocks(path, freezes_c, s)
    over, last = path.start_c - s.air_c, freezes_c - s.air_c
    falling = [s.air_c + over * (last / over) ** (k / POINTS) for k in range(POINTS + 1)]
    curve = [(_at(path, t, s)[0] / 60, t) for t in falling]
    return Cup(
        freezes_c=freezes_c,
        zero_min=zero / 60,
        first_min=first / 60,
        solid_min=solid / 60,
        lost_zero=1 - left,
        lost_end=1 - left_end,
        ice_share=-WATER_J_KG_K * freezes_c / FUSION_J_KG,
        curve=(*curve, (first / 60, 0.0), (solid / 60, 0.0)),
    )


def _chance(hot: _Path, cold: _Path, clock: int, s: Setup) -> float:
    """The share of all pairs of freezing temperatures at which the hot water's ``clock`` stops first: for each of
    :data:`DRAWS` of the hot one's, how many of the cold one's are later, between them in a straight line."""
    if s.below_k == 0:
        return float(_clocks(hot, 0.0, s)[clock] < _clocks(cold, 0.0, s)[clock])
    later = [_clocks(cold, -s.below_k * k / DRAWS, s)[clock] for k in range(DRAWS + 1)]
    total = 0.0
    k = 0
    for i in range(DRAWS):
        mine = _clocks(hot, -s.below_k * (i + 0.5) / DRAWS, s)[clock]
        while k < DRAWS and later[k + 1] <= mine:
            k += 1
        if k == DRAWS:
            break
        width = later[k + 1] - later[k]
        total += 1 - (k + max(0.0, mine - later[k]) / width) / DRAWS
    return total / DRAWS


def figures(s: Setup, run: int) -> MpembaFigures:
    """The page's numbers for ``s``, experiment ``run`` of the series, counted from naught."""
    if run != int(run) or not 0 <= run < RUNS:
        raise ValueError(f"a series has {RUNS} experiments")
    hot, cold = _path(s.hot_c, s), _path(s.cold_c, s)
    luck = uniforms(s.seed, 2 * RUNS)
    series = []
    for k in range(RUNS):
        mine = _clocks(hot, -s.below_k * luck[2 * k], s)
        other = _clocks(cold, -s.below_k * luck[2 * k + 1], s)
        series.append((mine[0] < other[0], mine[1] < other[1]))
    return MpembaFigures(
        hot=_cup(hot, -s.below_k * luck[2 * run], s),
        cold=_cup(cold, -s.below_k * luck[2 * run + 1], s),
        chance_first=_chance(hot, cold, 0, s),
        chance_solid=_chance(hot, cold, 1, s),
        series=tuple(series),
    )


def sweep(s: Setup) -> tuple[tuple[float, float, float], ...]:
    """(start, °C, minutes to 0 °C, minutes to all ice) for water from 5 to 95 °C that freezes at 0 °C without supercooling."""
    rows = []
    for start in range(5, 100, 5):
        path = _path(float(start), s)
        _, solid, _ = _clocks(path, 0.0, s)
        rows.append((float(start), _at(path, 0.0, s)[0] / 60, solid / 60))
    return tuple(rows)
