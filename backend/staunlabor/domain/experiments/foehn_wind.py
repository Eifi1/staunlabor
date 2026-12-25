"""Why the föhn is warm (the page ``foehn``): air that comes down the lee of a
mountain, wherever on the windward side it came from.

The page's one idea is the height the air sets out from. If all of it climbs
from the windward valley, it rains out on the way and comes down with the
rain's heat (the "Swiss" type, the page ``mountain`` follows that one parcel);
if the low air stays blocked before the mountain, only air from high up crosses
and is drawn down, with no rain at all (the "Austrian" type). In many cases
the two are mixed, the main warming the sinking's and the rain's share small
(Steinacker, *promet* 32, 2006, on MeteoSwiss's site); the page's slider goes
from the one to the other.

**The standing air** (:class:`Crossing`). The windward air cools with height by
``γ``, the reader's number, 6 K a kilometre to begin with: Steinacker's sketch has
15 °C at the ground and −3 °C at 3 km. Its relative humidity is taken the same
at every height, an assumption of the page.

**Drawn down** (:func:`figures`, ``drawdown_k``). Air that sinks is compressed and
warms by ``Γ_d = g/c_pd``, 9.77 K a kilometre (:func:`lapse_rate.dry_lapse_k_m`),
more than the standing air does towards the ground: from ``z_B`` it arrives
``(Γ_d − γ)·z_B`` warmer than the windward valley's air. Elvidge and Renfrew
(*BAMS* 97, 2016) call this share the isentropic drawdown.

**Rained out** (``rain_k``). Lifted from ``z_B`` to the crest the air keeps its
vapour, cools at ``Γ_d`` until it saturates and then only at ``Γ_w``
(:func:`lapse_rate.moist_lapse_k_m`), every drop raining out; down the lee it is
dry all the way. It keeps ``∫(Γ_d − Γ_w) dz`` over the cloud: their latent heating
and precipitation. The two shares are the whole warming here.

**What it leaves out.** Mixing with the air above, which Elvidge and Renfrew find
the largest share in 3 of 15 cases, the sun, snow and ice, rain that falls into the
lee and cools as it evaporates, and the wind itself: how much of the low air is
blocked depends on its speed and on the layering, and here the reader sets it.
Nor does it say why the warm air comes down to the valley's floor at all, the
question of the föhn research (MeteoSwiss). The pressure is the standard
atmosphere's and the rates take the air as warm as its surroundings: with
Poisson's formula, air drawn down from 3 km arrives 0.7 K warmer than here.
Both valleys lie at the sea's level.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.lapse_rate import (
    SEA_PA,
    dry_lapse_k_m,
    mixing_ratio,
    moist_lapse_k_m,
    pressure_pa,
    saturation_pa,
    vapour_pa,
)

#: The page's start: Steinacker's sketch (15 °C at the ground, −3 °C at 3 km),
#: all the air climbing from the valley, 80 % humidity (the page's choice).
SOURCE_M = 0.0
CREST_M = 3000.0
TEMP_C = 15.0
LAPSE_K_KM = 6.0
HUMIDITY_PCT = 80.0

#: The engine's bounds: the crest, m; the valley's temperature, °C; how fast the
#: standing air cools with height, K/km; its humidity, %.
CREST_RANGE = (500.0, 5000.0)
TEMP_RANGE = (-20.0, 35.0)
LAPSE_RANGE = (0.0, 9.0)
HUMIDITY_RANGE = (5.0, 100.0)

#: Runge–Kutta's longest step in height, m; the halvings that find the cloud base.
STEP_M = 25.0
HALVINGS = 50


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (isinstance(value, (int, float)) and math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Crossing:
    """The mountain, the air standing before it, and the height the föhn's air comes from."""

    #: The height on the windward side the air sets out from, m.
    source_m: float = SOURCE_M
    #: The crest, m.
    crest_m: float = CREST_M
    #: The windward valley's temperature, °C.
    temp_c: float = TEMP_C
    #: How fast the standing air cools with height, K/km.
    lapse_k_km: float = LAPSE_K_KM
    #: The standing air's relative humidity, at every height, %.
    humidity_pct: float = HUMIDITY_PCT

    def __post_init__(self) -> None:
        _within(self.crest_m, CREST_RANGE, "the crest is 500 to 5000 m up")
        _within(self.source_m, (0.0, self.crest_m), "the air comes from between the valley and the crest")
        _within(self.temp_c, TEMP_RANGE, "the valley's air is −20 to 35 °C")
        _within(self.lapse_k_km, LAPSE_RANGE, "the standing air cools by 0 to 9 K a kilometre")
        _within(self.humidity_pct, HUMIDITY_RANGE, "the humidity is 5 to 100 %")


def source_c(c: Crossing) -> float:
    """``T_B = T_0 − γ·z_B``: the standing air's temperature where the föhn's air sets out, °C."""
    return c.temp_c - c.lapse_k_km / 1000 * c.source_m


def source_ratio(c: Crossing) -> float:
    """The vapour the air sets out with, kg per kg of dry air."""
    return mixing_ratio(c.humidity_pct / 100 * saturation_pa(source_c(c)), pressure_pa(c.source_m))


def _dry_c(c: Crossing, z: float) -> float:
    return source_c(c) - dry_lapse_k_m() * (z - c.source_m)


def cloud_base_m(c: Crossing) -> float | None:
    """Where the lifted air saturates, m, by halving between its source and the
    crest; None if it crosses the crest clear, or is not lifted at all."""
    r = source_ratio(c)

    def saturated(z: float) -> bool:
        return mixing_ratio(saturation_pa(_dry_c(c, z)), pressure_pa(z)) <= r

    if c.source_m >= c.crest_m or not saturated(c.crest_m):
        return None
    if saturated(c.source_m):
        return c.source_m
    low, high = c.source_m, c.crest_m
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if saturated(mid):
            high = mid
        else:
            low = mid
    return high


def _rk4(z: float, t_c: float, h: float) -> float:
    def slope(at: float, temp: float) -> float:
        return -moist_lapse_k_m(temp, pressure_pa(at))

    k1 = slope(z, t_c)
    k2 = slope(z + h / 2, t_c + h / 2 * k1)
    k3 = slope(z + h / 2, t_c + h / 2 * k2)
    k4 = slope(z + h, t_c + h * k3)
    return t_c + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def lifted_c(c: Crossing, z: float) -> float:
    """The lifted air's temperature ``z`` up: dry to the cloud base, above it by
    Runge–Kutta in equal steps of at most :data:`STEP_M`, °C."""
    base = cloud_base_m(c)
    if base is None or z <= base:
        return _dry_c(c, z)
    n = max(1, math.ceil((z - base) / STEP_M))
    h = (z - base) / n
    t = _dry_c(c, base)
    for i in range(n):
        t = _rk4(base + i * h, t, h)
    return t


@dataclass(frozen=True)
class Air:
    """The föhn's air at one point of its way."""

    height_m: float
    temp_c: float
    #: In the cloud: saturated on the way up.
    cloudy: bool


def air_at(c: Crossing, way: float) -> Air:
    """The air ``way`` along: naught at its source, one at the crest, two in the lee valley."""
    _within(way, (0.0, 2.0), "the way runs from naught at the source to two in the lee valley")
    if way <= 1:
        z = c.source_m + way * (c.crest_m - c.source_m)
        base = cloud_base_m(c)
        return Air(height_m=z, temp_c=lifted_c(c, z), cloudy=base is not None and z >= base)
    z = (2 - way) * c.crest_m
    return Air(height_m=z, temp_c=lifted_c(c, c.crest_m) + dry_lapse_k_m() * (c.crest_m - z), cloudy=False)


@dataclass(frozen=True)
class FoehnFigures:
    #: The air where it sets out, °C.
    source_c: float
    #: The cloud base, m; None if no cloud forms.
    cloud_base_m: float | None
    #: At the crest, and in the lee valley, °C.
    crest_c: float
    lee_c: float
    #: How much warmer than the windward valley's air, and the two shares of it, K.
    warmer_k: float
    drawdown_k: float
    rain_k: float
    #: Rained out, g per kg of dry air.
    rain_g_kg: float
    #: The relative humidity in the lee valley, %.
    lee_humidity_pct: float


def figures(c: Crossing) -> FoehnFigures:
    """The page's numbers for ``c``."""
    base = cloud_base_m(c)
    crest = lifted_c(c, c.crest_m)
    lee = crest + dry_lapse_k_m() * c.crest_m
    r = source_ratio(c)
    left = r if base is None else mixing_ratio(saturation_pa(crest), pressure_pa(c.crest_m))
    drawdown = (dry_lapse_k_m() - c.lapse_k_km / 1000) * c.source_m
    warmer = lee - c.temp_c
    return FoehnFigures(
        source_c=source_c(c),
        cloud_base_m=base,
        crest_c=crest,
        lee_c=lee,
        warmer_k=warmer,
        drawdown_k=drawdown,
        rain_k=0.0 if base is None else warmer - drawdown,
        rain_g_kg=1000 * (r - left),
        lee_humidity_pct=100 * vapour_pa(left, SEA_PA) / saturation_pa(lee),
    )
