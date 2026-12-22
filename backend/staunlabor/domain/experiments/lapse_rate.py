"""Why it is colder on the mountain (the page ``mountain``): a parcel of air
driven over a mountain cools as it rises and expands, faster while it is
clear than once a cloud forms, rains out on the way up, and comes down the
other side warmer and drier than it started: the Föhn.

**Rising air cools** (:func:`dry_lapse_k_m`). Air that rises comes into lower
pressure, expands and does work on the air around it; nothing heats it, so it
cools: ``Γ_d = g/c_pd``, 9.77 K a kilometre with standard gravity and dry
air's 1003.5 J/(kg·K) (English Wikipedia, "Lapse rate": "9.8 °C/km"; German
Wikipedia, "Föhn": "1,0 °C pro 100 m"). Air coming down is compressed and
warms as fast.

**The pressure** (:func:`pressure_pa`). The standard atmosphere's lowest layer
as English Wikipedia's "Barometric formula" gives it, 101 325 Pa and
288.15 K at the sea, 6.5 K/km, ``g·M/(R*·L)`` = 5.25588: 11.3 % less a
kilometre up, 746.7 hPa at the Säntis's 2501 m.

**The cloud base** (:func:`cloud_base_m`). The valley's air holds the vapour
``e = RH·e_s(T)``, ``e_s`` the August–Roche–Magnus formula of Alduchov and
Eskridge (1996, as English Wikipedia's "Clausius–Clapeyron relation" and "Dew
point" give it: 6.1094 hPa, 17.625, 243.04 °C), so ``r = ε·e/(p − e)``
kilograms of it a kilogram of dry air. Rising, the air keeps ``r`` while its
temperature falls at ``Γ_d``; where ``r`` is all the cold air can hold, it is
saturated: the cloud base, found by halving. Espy's rule puts it 125 m above
the ground for each kelvin between the temperature and the dew point (English
Wikipedia, "Lifting condensation level": "accurate to within about 1%").

**In the cloud** (:func:`moist_lapse_k_m`). Above the base the vapour the cold
air cannot hold condenses and gives its heat to the air, so it cools more
slowly, ``Γ_w = g·(1 + L·r/(R_sd·T))/(c_pd + L²·r/(R_sw·T²))`` with
English Wikipedia's ("Lapse rate") ``L`` = 2 501 000 J/kg, ``R_sd`` = 287
and ``R_sw`` = 461.5 J/(kg·K), ``ε`` = 0.622: 4.2 K/km in saturated air at
20 °C at the sea, 6.5 K/km at 0 °C and 1000 hPa, 9.3 K/km at −40 °C and
500 hPa ("typical value is around 5 °C/km"; German Wikipedia's "Föhn":
"etwa 0,6 °C/100 m"). The parcel's temperature over height is the first-order
equation ``dT/dz = −Γ_w(T, p(z))``, stepped by classical Runge–Kutta in steps
of at most 10 m.

**The Föhn** (:func:`profile`). Every drop that condenses rains out at once;
at the crest the air holds what its temperature there allows, and coming down
the lee it warms at ``Γ_d`` all the way. So it arrives warmer by the heat of
the water it lost, ``c_pd·ΔT ≈ L·Δr``, and drier: "Es fehlt ihr die beim
Aufsteigen abgeregnete Wassermenge, behält aber die Kondensationsenthalpie"
(German Wikipedia, "Föhn").

**The page's climb** (:class:`Climb`). From Zürich-Fluntern, 556 m, with its
yearly mean air of 9.8 °C and 76 % (the WMO's normals 1991–2020), over the
Säntis, 2502 m: the cloud base at 1058 m, 502 m up (Espy 504 m); at the summit
−3.8 °C, 7.0 K/km on the way up; back in the valley 15.3 °C, 5.5 K warmer,
2.21 g of rain a kilogram of air gone and 34 % humidity. The standard
atmosphere's 6.5 K/km would give −2.8 °C at the summit; the station there
measures −0.7 °C on the year's mean, 5.4 K/km below Zürich's 9.8 °C.

**What it leaves out.** The pressure is the standard atmosphere's, whatever
the air's temperature, while the rates assume the parcel as warm as the air
around it; the further the two are apart, the less the parcel keeps its
energy (at the page's air within 1 %). The parcel mixes with nothing around
it; the water condenses as liquid at any temperature (freezing would give
more heat); all of it rains out at once, none stays as cloud; the
lee valley is as high as the windward one. The Föhn as most of its warmth
comes in the Alps, air from higher up drawn down the lee without any rain
(Steinacker, *promet* 32, 2006), is not the page's: only the rain's share.
The air standing around the mountain is the standard atmosphere's, a mean;
the real one changes with the weather, the day and the season.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: 0 °C in kelvins.
KELVIN = 273.15
#: g: standard gravity, m/s² (English Wikipedia's "Lapse rate" rounds it to 9.8067).
G0 = 9.80665
#: Dry air's heat capacity at constant pressure, J/(kg·K); water's heat of
#: vaporization, J/kg; the gas constants of dry air and of water vapour,
#: J/(kg·K); their ratio as the source rounds it (English Wikipedia, "Lapse rate").
C_PD = 1003.5
L_V = 2_501_000.0
R_SD = 287.0
R_SW = 461.5
EPSILON = 0.622
#: The August–Roche–Magnus formula over water, ``e_s = a·exp(b·T/(T + c))``:
#: ``a`` in Pa, ``c`` in °C (Alduchov & Eskridge 1996, as English Wikipedia's
#: "Clausius–Clapeyron relation" and "Dew point" give them).
MAGNUS_PA = 610.94
MAGNUS_B = 17.625
MAGNUS_C = 243.04
#: The standard atmosphere's lowest layer (U.S. Standard Atmosphere 1976, as
#: English Wikipedia's "Barometric formula" gives it): the sea's pressure, Pa,
#: and temperature, K; its lapse, K/m; air's molar mass, kg/kmol; the gas
#: constant, J/(kmol·K); the layer's top, m.
SEA_PA = 101_325.0
SEA_K = 288.15
STANDARD_LAPSE_K_M = 0.0065
MOLAR_KG_KMOL = 28.9644
GAS_J_KMOL_K = 8314.32
TOP_M = 11_000.0
#: Espy's rule: the cloud base 125 m above the ground for each kelvin between
#: the temperature and the dew point (English Wikipedia, "Lifting condensation level").
ESPY_M_K = 125.0

#: Runge–Kutta's longest step in height, m; the halvings that find the cloud base.
STEP_M = 10.0
HALVINGS = 60

#: The page's climb: from Zürich-Fluntern (556 m, MeteoSwiss's station) over
#: the Säntis (2502 m), with Zürich's yearly mean air, 9.8 °C and 76 % (the
#: WMO's normals 1991–2020).
VALLEY_M = 556.0
CREST_M = 2502.0
TEMP_C = 9.8
HUMIDITY_PCT = 76.0

#: The engine's bounds: the valley, m; the crest, m, at least this far above
#: the valley; the valley's temperature, °C, and humidity, %.
VALLEY_RANGE = (0.0, 2000.0)
CREST_RANGE = (100.0, 5000.0)
LEAST_RISE_M = 100.0
TEMP_RANGE = (-20.0, 40.0)
HUMIDITY_RANGE = (5.0, 100.0)


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (isinstance(value, (int, float)) and math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Climb:
    """The air at the mountain's foot and the mountain it is driven over."""

    #: The valley on both sides, m above the sea.
    valley_m: float = VALLEY_M
    #: The crest, m above the sea.
    crest_m: float = CREST_M
    #: The valley's air: its temperature, °C, and relative humidity, %.
    temp_c: float = TEMP_C
    humidity_pct: float = HUMIDITY_PCT

    def __post_init__(self) -> None:
        _within(self.valley_m, VALLEY_RANGE, "the valley lies from the sea to 2000 m up")
        _within(self.crest_m, CREST_RANGE, "the crest is 100 to 5000 m up")
        if not self.crest_m >= self.valley_m + LEAST_RISE_M:
            raise ValueError("the crest stands at least 100 m above the valley")
        _within(self.temp_c, TEMP_RANGE, "the valley's air is −20 to 40 °C")
        _within(self.humidity_pct, HUMIDITY_RANGE, "the humidity is 5 to 100 %")


def pressure_pa(z: float) -> float:
    """``p = p₀·(1 − L·z/T₀)^(g·M/(R*·L))``: the standard atmosphere's pressure ``z`` up."""
    _within(z, (0.0, TOP_M), "a height is from the sea to 11000 m")
    power = G0 * MOLAR_KG_KMOL / (GAS_J_KMOL_K * STANDARD_LAPSE_K_M)
    return SEA_PA * (1 - STANDARD_LAPSE_K_M * z / SEA_K) ** power


def saturation_pa(t_c: float) -> float:
    """``e_s = a·exp(b·T/(T + c))``: the vapour's pressure in air at ``t_c`` it saturates, Pa."""
    return MAGNUS_PA * math.exp(MAGNUS_B * t_c / (t_c + MAGNUS_C))


def mixing_ratio(e_pa: float, p_pa: float) -> float:
    """``r = ε·e/(p − e)``: kilograms of water vapour per kilogram of dry air."""
    return EPSILON * e_pa / (p_pa - e_pa)


def vapour_pa(r: float, p_pa: float) -> float:
    """The vapour's pressure in air of mixing ratio ``r`` at ``p_pa``: ``r`` turned round."""
    return r * p_pa / (EPSILON + r)


def dew_point_c(e_pa: float) -> float:
    """``T_d = c·γ/(b − γ)``, ``γ = ln(e/a)``: where vapour at ``e_pa`` saturates the air, °C."""
    gamma = math.log(e_pa / MAGNUS_PA)
    return MAGNUS_C * gamma / (MAGNUS_B - gamma)


def dry_lapse_k_m() -> float:
    """``Γ_d = g/c_pd``: how fast clear air cools as it rises, K/m."""
    return G0 / C_PD


def moist_lapse_k_m(t_c: float, p_pa: float) -> float:
    """``Γ_w = g·(1 + L·r/(R_sd·T))/(c_pd + L²·r/(R_sw·T²))``: how fast saturated
    air cools as it rises, K/m, ``r`` its saturation mixing ratio."""
    t = t_c + KELVIN
    r = mixing_ratio(saturation_pa(t_c), p_pa)
    return G0 * (1 + L_V * r / (R_SD * t)) / (C_PD + L_V**2 * r / (R_SW * t**2))


def start_ratio(c: Climb) -> float:
    """The valley air's mixing ratio, kg/kg."""
    return mixing_ratio(c.humidity_pct / 100 * saturation_pa(c.temp_c), pressure_pa(c.valley_m))


def standard_c(c: Climb, z: float) -> float:
    """The standard atmosphere's 6.5 K/km from the valley's temperature: the air around, °C."""
    return c.temp_c - STANDARD_LAPSE_K_M * (z - c.valley_m)


def _dry_c(c: Climb, z: float) -> float:
    return c.temp_c - dry_lapse_k_m() * (z - c.valley_m)


def cloud_base_m(c: Climb) -> float:
    """Where the lifted air first saturates, m: its mixing ratio kept, its
    temperature falling at ``Γ_d``; found by halving between the valley and the
    layer's top, the saturated end of the last bracket. Within the bounds it
    lies below 8 km."""
    r = start_ratio(c)

    def saturated(z: float) -> bool:
        return mixing_ratio(saturation_pa(_dry_c(c, z)), pressure_pa(z)) <= r

    if saturated(c.valley_m):
        return c.valley_m
    low, high = c.valley_m, TOP_M
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if saturated(mid):
            high = mid
        else:
            low = mid
    return high


def _slope(z: float, t_c: float) -> float:
    return -moist_lapse_k_m(t_c, pressure_pa(z))


def _rk4(z: float, t_c: float, h: float) -> float:
    k1 = _slope(z, t_c)
    k2 = _slope(z + h / 2, t_c + h / 2 * k1)
    k3 = _slope(z + h / 2, t_c + h / 2 * k2)
    k4 = _slope(z + h, t_c + h * k3)
    return t_c + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def _steps(low: float, high: float) -> int:
    """Equal steps of at most :data:`STEP_M` from ``low`` to ``high``."""
    return max(1, math.ceil((high - low) / STEP_M))


def _cloud(c: Climb, base: float, to: float) -> float:
    """The saturated parcel's temperature at ``to``, from the cloud base up:
    whole steps of the crest's grid, then the part of one left, °C."""
    m = _steps(base, c.crest_m)
    h = (c.crest_m - base) / m
    whole = min(m, math.floor((to - base) / h))
    t = _dry_c(c, base)
    for i in range(whole):
        t = _rk4(base + i * h, t, h)
    rest = to - (base + whole * h)
    return _rk4(base + whole * h, t, rest) if rest > 0 else t


def crest_c(c: Climb) -> float:
    """The parcel's temperature at the crest, °C."""
    base = cloud_base_m(c)
    return _cloud(c, base, c.crest_m) if base < c.crest_m else _dry_c(c, c.crest_m)


def lee_ratio(c: Climb) -> float:
    """What the parcel holds coming down: all the crest's cold air can hold,
    or the valley's, if no cloud formed; kg/kg."""
    if cloud_base_m(c) < c.crest_m:
        return mixing_ratio(saturation_pa(crest_c(c)), pressure_pa(c.crest_m))
    return start_ratio(c)


@dataclass(frozen=True)
class Profile:
    """The parcel's way over the mountain, at the same heights up and down."""

    #: From the valley to the crest, m.
    height_m: list[float]
    #: Up the windward side: its temperature and dew point, °C.
    up_c: list[float]
    dew_up_c: list[float]
    #: Down the lee side, the rain gone: its temperature and dew point, °C.
    down_c: list[float]
    dew_down_c: list[float]


def profile(c: Climb) -> Profile:
    """The parcel over the mountain: dry and closed up to the cloud base, then
    Runge–Kutta in steps of at most :data:`STEP_M` to the crest, every drop
    raining out; down the lee dry, with what the crest left it."""
    base = min(cloud_base_m(c), c.crest_m)
    r0 = start_ratio(c)
    heights = [c.valley_m]
    if base > c.valley_m:
        n = _steps(c.valley_m, base)
        heights += [c.valley_m + (base - c.valley_m) * i / n for i in range(1, n + 1)]
    up = [_dry_c(c, z) for z in heights]
    dew = [dew_point_c(vapour_pa(r0, pressure_pa(z))) for z in heights]
    if base < c.crest_m:
        m = _steps(base, c.crest_m)
        h = (c.crest_m - base) / m
        t = up[-1]
        for i in range(m):
            t = _rk4(base + i * h, t, h)
            heights.append(base + (i + 1) * h)
            up.append(t)
            dew.append(t)
    top, r_lee = up[-1], lee_ratio(c)
    down = [top + dry_lapse_k_m() * (c.crest_m - z) for z in heights]
    dew_down = [dew_point_c(vapour_pa(r_lee, pressure_pa(z))) for z in heights]
    return Profile(height_m=heights, up_c=up, dew_up_c=dew, down_c=down, dew_down_c=dew_down)


@dataclass(frozen=True)
class Parcel:
    """The parcel at one point of its way."""

    height_m: float
    temp_c: float
    dew_c: float
    humidity_pct: float
    pressure_pa: float
    #: In the cloud: saturated on the way up.
    cloudy: bool
    #: How fast it cools rising, or warms sinking, here, K/km.
    lapse_k_km: float
    #: The standard atmosphere's temperature here, °C.
    standard_c: float


def parcel_at(c: Climb, way: float) -> Parcel:
    """The parcel ``way`` along its way: naught in the valley, one at the
    crest, two in the lee valley, the height straight in between."""
    _within(way, (0.0, 2.0), "the way runs from naught in the valley to two in the lee")
    rise = c.crest_m - c.valley_m
    base = cloud_base_m(c)
    if way <= 1:
        z = c.valley_m + way * rise
        cloudy = base <= z
        t = _cloud(c, base, z) if cloudy and z > base else _dry_c(c, z)
        e = saturation_pa(t) if cloudy else vapour_pa(start_ratio(c), pressure_pa(z))
    else:
        z = c.crest_m - (way - 1) * rise
        cloudy = False
        t = crest_c(c) + dry_lapse_k_m() * (c.crest_m - z)
        e = vapour_pa(lee_ratio(c), pressure_pa(z))
    p = pressure_pa(z)
    lapse = moist_lapse_k_m(t, p) if cloudy else dry_lapse_k_m()
    return Parcel(
        height_m=z,
        temp_c=t,
        dew_c=dew_point_c(e),
        humidity_pct=min(100.0, 100 * e / saturation_pa(t)),
        pressure_pa=p,
        cloudy=cloudy,
        lapse_k_km=1000 * lapse,
        standard_c=standard_c(c, z),
    )


@dataclass(frozen=True)
class MountainFigures:
    #: The pressure in the valley and at the crest, Pa; the share lost between.
    valley_pa: float
    crest_pa: float
    pressure_drop: float
    #: The valley air's dew point, °C, and how far below its temperature, K.
    dew_c: float
    spread_k: float
    #: The cloud base, m above the sea and above the valley; Espy's 125 m a kelvin.
    cloud_base_m: float
    base_above_m: float
    espy_m: float
    #: Whether a cloud forms below the crest.
    cloudy: bool
    #: The parcel at the cloud base (were it reached) and at the crest, °C.
    base_c: float
    crest_c: float
    #: Back in the valley: its temperature, °C, and how much warmer, K.
    lee_c: float
    foehn_k: float
    #: The water rained out, g per kg of dry air.
    rain_g_kg: float
    #: The lee air's humidity, %, and dew point, °C.
    lee_humidity_pct: float
    lee_dew_c: float
    #: The standard atmosphere's temperature at the crest, °C.
    standard_crest_c: float
    #: How fast the parcel cooled on average up to the crest, K/km.
    climb_lapse_k_km: float
    #: The dry rate; the saturated one at the cloud base and at the crest, K/km.
    dry_lapse_k_km: float
    base_lapse_k_km: float
    crest_lapse_k_km: float


def figures(c: Climb) -> MountainFigures:
    """The page's numbers for ``c``."""
    valley, crest = pressure_pa(c.valley_m), pressure_pa(c.crest_m)
    e0 = c.humidity_pct / 100 * saturation_pa(c.temp_c)
    dew = dew_point_c(e0)
    base = cloud_base_m(c)
    top = crest_c(c)
    cloudy = base < c.crest_m
    lee = top + dry_lapse_k_m() * (c.crest_m - c.valley_m)
    r_lee = lee_ratio(c)
    e_lee = vapour_pa(r_lee, valley)
    base_c = _dry_c(c, base)
    return MountainFigures(
        valley_pa=valley,
        crest_pa=crest,
        pressure_drop=1 - crest / valley,
        dew_c=dew,
        spread_k=c.temp_c - dew,
        cloud_base_m=base,
        base_above_m=base - c.valley_m,
        espy_m=ESPY_M_K * (c.temp_c - dew),
        cloudy=cloudy,
        base_c=base_c,
        crest_c=top,
        lee_c=lee,
        foehn_k=lee - c.temp_c,
        rain_g_kg=1000 * (start_ratio(c) - r_lee),
        lee_humidity_pct=100 * e_lee / saturation_pa(lee),
        lee_dew_c=dew_point_c(e_lee),
        standard_crest_c=standard_c(c, c.crest_m),
        climb_lapse_k_km=1000 * (c.temp_c - top) / (c.crest_m - c.valley_m),
        dry_lapse_k_km=1000 * dry_lapse_k_m(),
        base_lapse_k_km=1000 * moist_lapse_k_m(base_c, pressure_pa(base)),
        crest_lapse_k_km=1000 * (moist_lapse_k_m(top, crest) if cloudy else dry_lapse_k_m()),
    )
