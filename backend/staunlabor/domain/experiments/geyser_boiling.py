"""Why a geyser takes breaks (the page ``geyser``): a narrow shaft fills with hot
water and is heated from below; its own weight keeps the water down there from
boiling. Only the top gets there, splashes, and takes weight off the rest, which
is suddenly too hot and boils all at once.

**The shaft** is Old Faithful's as K. D. O'Hara and E. K. Esawi simplify it
("Model for the eruption of the Old Faithful geyser, Yellowstone National Park",
GSA Today 23(6), 2013): a column of 1.5 m² that fills from below at 5 l/s with
water of 80 °C up to an outlet, 15 m above its floor and 7 m under the ground,
in three parcels one above the other, each well stirred and so of one
temperature. Between two parcels ``K·ΔT`` flows upwards, ``K = h·A`` with their
``h = 12 000 W/(m² K)``. Two things differ from theirs: what a parcel gives to
the next it loses (they heat each from below and take nothing from the one
that heats), and the floor brings a steady power instead of a fixed temperature,
as the flow of heat from the deep reservoir is "nearly continuous" (S. Hurwitz
et al., J. Volcanol. Geotherm. Res. 474, 2026, 108624).

**Boiling** (:func:`boiling_c`): the Clausius–Clapeyron equation with the latent
heat of 100 °C, under the air at 2240 m and ``ρ·g·z`` of water. A parcel boils
first at its top, where the least water weighs on it. The surplus heat of one that has got there
rises as steam and condenses in the next above; at the water's surface it is
lost.

**The eruption** (:func:`cycle`): once the shaft is full and its top parcel
boils, a splash throws two metres of water out, the 0.2 bar by which the
pressure in Old Faithful fell just before an eruption. If the middle
parcel is then above its new boiling point, it throws out what lies on it, the
bottom one follows, and the shaft empties. If not, the splash runs back and the
heating goes on; a floor that heats too little never gets further, and the
top simply goes on boiling (:func:`threshold_w`).

**The steam and the jet**: ``c·ΔT/L`` of the water turns to steam; the work it
could do is that of water let expand without friction, ``c·(ΔT − T₀·ln(T/T₀))``,
averaged over the shaft (:func:`work_j_kg`). A real jet gets a part of it only;
here :data:`USED`, set so that the page's start throws 40 m high, Old
Faithful's average.

**Set, not foretold**: the floor's power (set so that the start waits Old
Faithful's 92 minutes), :data:`USED`, and the 110 l/s at which the shaft
empties (so that a long eruption lasts between 3 and 5 minutes and a short one
less than 2.5). That a short eruption leaves the bottom parcel in the shaft is
set by hand as well; why real ones stop early is not known, O'Hara and Esawi say.

**Left out**: the side chamber where steam gathers, seen around several
geysers; the shaft's narrow places; gas dissolved in the water; heat lost
to the rock and the air; the outlet's surplus water; every irregularity (the
model's geyser keeps time to the second, the real one does not).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: Gas constant, J/(mol K), and water: its molar mass, latent and specific heat, density near 100 °C.
GAS = 8.314462618
MOLAR_KG = 0.01801528
LATENT_J_KG = 2.257e6
HEAT_J_KG_K = 4190.0
WATER_KG_M3 = 960.0
ZERO_C = 273.15
#: The boiling point the curve is hung on: 100 °C at one atmosphere.
BOIL_C = 100.0
ATMOSPHERE_PA = 101_325.0
#: Old Faithful's height above the sea (7349 ft) and the standard atmosphere's lapse up to it.
ALTITUDE_M = 2240.0
SEA_K = 288.15
LAPSE_K_M = 0.0065
LAPSE_POWER = 5.2559
#: O'Hara and Esawi's shaft.
AREA_M2 = 1.5
INFLOW_C = 80.0
EXCHANGE_W_M2_K = 12_000.0
PARCELS = 3
#: The first splash, 0.2 bar of water, and how fast the shaft empties.
SPLASH_M = 2.0
EMPTY_M3_S = 0.11
#: The share of the steam's work that the jet gets.
USED = 0.32
#: What the page can ask.
SHALLOWEST_M = 6.0
DEEPEST_M = 20.0
LEAST_W = 100_000.0
MOST_W = 900_000.0
SLOWEST_M3_S = 0.002
FASTEST_M3_S = 0.015
STEP_S = 2.0
#: One state in five is kept, one every ten seconds.
KEEP = 5
#: No eruption within a day: a boiling spring.
LONGEST_S = 86_400.0


@dataclass(frozen=True)
class Shaft:
    """What the visitor sets: how deep the water stands once the shaft is full,
    the heat from below, the water flowing in, and whether the eruptions are
    ``"long"``, emptying the shaft, or ``"short"``, leaving its bottom third."""

    depth_m: float = 15.0
    power_w: float = 470_000.0
    inflow_m3_s: float = 0.005
    eruption: str = "long"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.depth_m) and SHALLOWEST_M <= self.depth_m <= DEEPEST_M):
            raise ValueError(f"the water stands {SHALLOWEST_M:g} to {DEEPEST_M:g} m deep")
        if not (math.isfinite(self.power_w) and LEAST_W <= self.power_w <= MOST_W):
            raise ValueError(f"the floor heats with {LEAST_W:g} to {MOST_W:g} W")
        if not (math.isfinite(self.inflow_m3_s) and SLOWEST_M3_S <= self.inflow_m3_s <= FASTEST_M3_S):
            raise ValueError(f"the inflow is {SLOWEST_M3_S:g} to {FASTEST_M3_S:g} m³/s")
        if self.eruption not in ("long", "short"):
            raise ValueError("an eruption is long or short")


@dataclass(frozen=True)
class State:
    """The shaft at one moment: how deep the water stands and how hot each
    parcel is, from the bottom up, °C."""

    level_m: float
    temps_c: tuple[float, ...]


@dataclass(frozen=True)
class Cycle:
    """From the end of one eruption to the start of the next: a state every ten
    seconds and the last; when the shaft is full, when its top boils (``None``
    if not within a day), and when it erupts (``None``: a boiling spring)."""

    states: tuple[State, ...]
    full_s: float
    boils_s: float | None
    erupts_s: float | None
    lasts_s: float


@dataclass(frozen=True)
class GeyserFigures:
    """What the page shows. The interval runs from the start of one eruption to
    the start of the next; it, the steam and the jet are ``None`` for a spring."""

    interval_s: float | None
    lasts_s: float
    thrown_m3: float
    bottom_c: float
    bottom_boils_c: float
    top_boils_c: float
    steam_share: float | None
    steam_l: float | None
    height_m: float | None
    speed_ms: float | None


def air_pa(altitude_m: float = ALTITUDE_M) -> float:
    """The standard atmosphere's pressure up to 11 km."""
    return ATMOSPHERE_PA * (1 - LAPSE_K_M * altitude_m / SEA_K) ** LAPSE_POWER


def boiling_c(depth_m: float) -> float:
    """Where water boils with ``depth_m`` of water and the geyser's air on it, °C."""
    if not (math.isfinite(depth_m) and depth_m >= 0):
        raise ValueError("the depth is counted from the water's surface down")
    p = air_pa() + WATER_KG_M3 * G * depth_m
    turned = 1 / (BOIL_C + ZERO_C) - GAS / (MOLAR_KG * LATENT_J_KG) * math.log(p / ATMOSPHERE_PA)
    return 1 / turned - ZERO_C


def threshold_w(depth_m: float) -> float:
    """The least heat from below that lets the shaft erupt at all: with the top
    boiling for good the middle parcel ends ``P/K`` above it, and that must reach
    its boiling point once the splash is out."""
    after = max(0.0, depth_m / PARCELS - SPLASH_M)
    return EXCHANGE_W_M2_K * AREA_M2 * (boiling_c(after) - boiling_c(0.0))


def _exchange(masses: list[float], temps: list[float], power_w: float) -> list[float]:
    """The parcels' temperatures after a step of heat from below, passed upwards;
    never past the point at which two neighbours are equal."""
    gained = [0.0] * PARCELS
    gained[0] = power_w * STEP_S
    for j in range(PARCELS - 1):
        lower, upper = masses[j], masses[j + 1]
        if upper <= 0:
            break
        warmer = temps[j] - temps[j + 1]
        passed = warmer * min(EXCHANGE_W_M2_K * AREA_M2 * STEP_S, HEAT_J_KG_K * lower * upper / (lower + upper))
        gained[j] -= passed
        gained[j + 1] += passed
    return [t + q / (HEAT_J_KG_K * m) if m > 0 else t for t, q, m in zip(temps, gained, masses, strict=True)]


def _boil(masses: list[float], temps: list[float], parcel_m: float) -> list[float]:
    """No parcel above the boiling point at its top: the surplus rises into the
    next one up, from the topmost it is lost."""
    level = sum(masses) / (WATER_KG_M3 * AREA_M2)
    for j in range(PARCELS):
        if masses[j] <= 0:
            break
        most = boiling_c(max(0.0, level - (j + 1) * parcel_m))
        if temps[j] <= most:
            continue
        if j + 1 < PARCELS and masses[j + 1] > 0:
            temps[j + 1] += (temps[j] - most) * masses[j] / masses[j + 1]
        temps[j] = most
    return temps


def thrown_m3(shaft: Shaft) -> float:
    """The water an eruption throws out: the whole shaft's, or its upper two thirds."""
    parcels = PARCELS - 1 if shaft.eruption == "short" else PARCELS
    return parcels * AREA_M2 * shaft.depth_m / PARCELS


def cycle(shaft: Shaft) -> Cycle:
    """The shaft from the end of an eruption to the next, in steps of
    :data:`STEP_S`: the inflow mixed in, the heat passed up, the surplus boiled
    off; and the splash tried as soon as it is full and its top boils."""
    parcel_m = shaft.depth_m / PARCELS
    whole = WATER_KG_M3 * AREA_M2 * parcel_m
    surface = boiling_c(0.0)
    ready = boiling_c(max(0.0, parcel_m - SPLASH_M))
    short = shaft.eruption == "short"
    masses = [whole if short else 0.0, 0.0, 0.0]
    temps = [surface if short else INFLOW_C, INFLOW_C, INFLOW_C]
    states = [_state(masses, temps)]
    thrown = thrown_m3(shaft)
    full_s, lasts_s = thrown / shaft.inflow_m3_s, thrown / EMPTY_M3_S
    boils_s = erupts_s = None
    step = 0
    while step * STEP_S < LONGEST_S:
        step += 1
        _fill(masses, temps, WATER_KG_M3 * shaft.inflow_m3_s * STEP_S, whole)
        temps = _boil(masses, _exchange(masses, temps, shaft.power_w), parcel_m)
        t = step * STEP_S
        if t >= full_s and temps[-1] >= surface:
            boils_s = boils_s or t
            if temps[1] >= ready:
                erupts_s = t
                break
        if step % KEEP == 0:
            states.append(_state(masses, temps))
    states.append(_state(masses, temps))
    return Cycle(states=tuple(states), full_s=full_s, boils_s=boils_s, erupts_s=erupts_s, lasts_s=lasts_s)


def _fill(masses: list[float], temps: list[float], arriving: float, whole: float) -> None:
    """The inflow stirred into the parcel that is not yet full, the rest into the next."""
    for j in range(PARCELS):
        taken = min(arriving, whole - masses[j])
        if taken > 0:
            temps[j] = (temps[j] * masses[j] + INFLOW_C * taken) / (masses[j] + taken)
            masses[j] += taken
            arriving -= taken
        if arriving <= 0:
            return


def _state(masses: list[float], temps: list[float]) -> State:
    return State(level_m=sum(masses) / (WATER_KG_M3 * AREA_M2), temps_c=tuple(temps))


def state_at(way: Cycle, t: float) -> State:
    """The shaft ``t`` seconds after the last eruption's end, straight between two kept states."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the clock starts at naught")
    every = KEEP * STEP_S
    ends = LONGEST_S if way.erupts_s is None else way.erupts_s
    i = min(math.floor(t / every), len(way.states) - 2)
    a, b = way.states[i], way.states[i + 1]
    begins = i * every
    # The last stretch is shorter than ten seconds, where the eruption cuts it off.
    long = min(every, ends - begins)
    f = min(1.0, (t - begins) / long) if long > 0 else 1.0
    return State(
        level_m=a.level_m + f * (b.level_m - a.level_m),
        temps_c=tuple(x + f * (y - x) for x, y in zip(a.temps_c, b.temps_c, strict=True)),
    )


def erupting(shaft: Shaft, way: Cycle, share: float) -> State:
    """The shaft once ``share`` of what the eruption throws is out: what is left
    boils, and so is no hotter than the boiling point at its top."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("an eruption throws between nothing and all of its water")
    level = max(0.0, shaft.depth_m - share * thrown_m3(shaft) / AREA_M2)
    tops = [boiling_c(max(0.0, level - (j + 1) * shaft.depth_m / PARCELS)) for j in range(PARCELS)]
    return State(
        level_m=level,
        temps_c=tuple(min(t, top) for t, top in zip(way.states[-1].temps_c, tops, strict=True)),
    )


def steam_share(hot_c: float) -> float:
    """How much of water at ``hot_c`` turns to steam when only the air still presses on it."""
    return HEAT_J_KG_K * max(0.0, hot_c - boiling_c(0.0)) / LATENT_J_KG


def steam_kg_m3() -> float:
    """The steam's density at the geyser's mouth, as an ideal gas."""
    return air_pa() * MOLAR_KG / (GAS * (boiling_c(0.0) + ZERO_C))


def work_j_kg(hot_c: float) -> float:
    """What a kilogram of water at ``hot_c`` could do on its way out, without friction."""
    cold = boiling_c(0.0) + ZERO_C
    hot = max(cold, hot_c + ZERO_C)
    return HEAT_J_KG_K * (hot - cold - cold * math.log(hot / cold))


def height_m(temps_c: tuple[float, ...]) -> float:
    """How high the jet reaches: the used share of the work, averaged over the shaft."""
    return USED * sum(work_j_kg(t) for t in temps_c) / len(temps_c) / G


def figures(shaft: Shaft) -> GeyserFigures:
    way = cycle(shaft)
    last = way.states[-1]
    erupts = way.erupts_s is not None
    share = sum(steam_share(t) for t in last.temps_c) / PARCELS
    high = height_m(last.temps_c)
    return GeyserFigures(
        interval_s=way.erupts_s + way.lasts_s if way.erupts_s is not None else None,
        lasts_s=way.lasts_s,
        thrown_m3=thrown_m3(shaft),
        bottom_c=last.temps_c[0],
        bottom_boils_c=boiling_c(shaft.depth_m),
        top_boils_c=boiling_c(0.0),
        steam_share=share if erupts else None,
        steam_l=1000 * share / steam_kg_m3() if erupts else None,
        height_m=high if erupts else None,
        speed_ms=math.sqrt(2 * G * high) if erupts else None,
    )
