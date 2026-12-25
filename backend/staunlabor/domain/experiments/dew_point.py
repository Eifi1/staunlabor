"""When the mirror fogs (the page ``fogmirror``): the same air is dry in the room and wet on a cold glass.

**The dew point** (:func:`dew_point_c`, the mountain's, :mod:`lapse_rate`). Air holds the more water vapour the warmer
it is; the Magnus formula with the constants English Wikipedia's "Dew point" gives, 17.625 and 243.04 °C. Cooled, the
room's air keeps its water and its relative humidity rises; at the dew point it is 100 %. On a surface colder than that
some of the water has to settle. That is why spectacles fog as one comes in from the cold (German Wikipedia,
"Luftfeuchtigkeit": "Betritt man aus der kühleren Umgebung kommend einen geheizten Raum, so stellt man oft fest, dass
Brillengläser beschlagen").

**The glass** (:func:`_rates`) has one temperature all through, and the room's air takes no notice of it. Its two flows,
by the square metre of wetted face: the room's heat, ``(h + h_s)·(T_L − T)``, by the air that sinks along it and by
radiation from the walls, taken as warm as the air; and the water, ``j = (h/c_p)·(w − w_s(T))``, the vapour the air holds
beyond what it could hold at the glass's temperature. That the same ``h`` carries both is the psychrometric ratio of air
and water, "approximately unity" (English Wikipedia, "Psychrometrics"). The settling water gives off its latent heat and
warms the glass: ``C·dT/dt = (h + h_s)·(T_L − T) + L·j``. Once the glass is warmer than the dew point ``j`` turns round
and the film dries; when it is gone the glass warms as any body does, by an exponential.

**The numbers.** ``h`` is Churchill and Chu's correlation for an upright plate in still air (English Wikipedia, "Heat
transfer coefficient") at a difference of 10 K, with air's properties at 20 °C from
table A-9 on J. M. Cimbala's course pages (Penn State): a
small lens has 5.3 W/(m²·K), a mirror 2.7. It is held there, though it falls as the difference does. ``h_s = 4·ε·σ·T³``
at 20 °C with glass's 0.95 (English Wikipedia, "Emissivity"). Glass takes 2.1 J/(cm³·K) (English Wikipedia, "Table of
specific heat capacities"). **Assumed**: a lens of glass 5 cm high and 2 mm thick, wet on both sides; a mirror 60 cm
high and 4 mm thick that loses no heat to the wall behind it.

**Airing** (``aired_pct``): the outside air keeps its water as it warms to the room's temperature; its relative humidity
is then ``φ_a·e_s(T_a)/e_s(T_L)``, over 100 % where it holds more than the room's air can. The room is taken to be aired
through and warm again, with no one breathing into it.

**What it leaves out.** Breath and a warm face; a draught, which would speed both the fogging and the drying; that the
water sits in droplets, not as an even film, and may run down; frost: below 0 °C the water is reckoned as liquid all the
same; the room's air growing drier or damper. T. H. Margrain and C. Owen measured real lenses (*Ophthalmic Physiol. Opt.*
16 (1996) 108): polycarbonate cleared sooner than CR39, and that sooner than glass; the page names no time of theirs,
only the abstract was read.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.lapse_rate import (
    C_PD,
    G0,
    KELVIN,
    L_V,
    SEA_PA,
    dew_point_c,
    mixing_ratio,
    saturation_pa,
)

#: Air at 20 °C (table A-9, Penn State): what it conducts, W/(m·K), its kinematic viscosity, m²/s, its Prandtl
#: number; and the difference to the glass, K, at which the convection is taken.
AIR_C = 20.0
AIR_W_MK = 0.02514
AIR_M2_S = 1.516e-5
AIR_PRANDTL = 0.7309
CONVECTION_K = 10.0
#: The Stefan–Boltzmann constant, W/(m²·K⁴), and glass's emissivity.
SIGMA = 5.670374419e-8
EMISSIVITY = 0.95
#: What glass takes up, J/(m³·K).
GLASS_J_M3K = 2.1e6

#: Each thing's height and thickness, m, and how many of its faces the air wets.
THINGS: dict[str, tuple[float, float, int]] = {"glasses": (0.05, 0.002, 2), "mirror": (0.6, 0.004, 1)}
#: The steps of the time loop and the longest it is followed, s.
STEP_S = {"glasses": 1.0, "mirror": 10.0}
LONGEST_S = {"glasses": 3600.0, "mirror": 14400.0}
#: How long a run is shown: this many of the dry glass's time constants, or this many times the fog's life if longer.
SHOWN_TAUS = 3.0
SHOWN_LIVES = 1.25
#: The points of the drawn course.
COURSE_POINTS = 120

ROOM_C = (10.0, 30.0)
HUMIDITY_PCT = (1.0, 100.0)
SURFACE_C = (-15.0, 30.0)
OUTSIDE_C = (-15.0, 30.0)
OUTSIDE_PCT = (30.0, 100.0)
SECONDS = (0.0, 14400.0)
#: Airing changes nothing worth a word below this difference of the relative humidity, points.
SAME_PCT = 0.5


@dataclass(frozen=True)
class Setup:
    """Glasses or a mirror; the room's air, °C and %; the glass's temperature at the start, °C; the air outside, °C and
    %; and the time since the start, s."""

    thing: str = "glasses"
    room_c: float = 21.0
    humidity_pct: float = 50.0
    surface_c: float = 0.0
    outside_c: float = 0.0
    outside_pct: float = 80.0
    seconds: float = 60.0

    def __post_init__(self) -> None:
        if self.thing not in THINGS:
            raise ValueError("the glass is glasses or mirror")
        for name, value, (least, most) in (
            ("the room, °C,", self.room_c, ROOM_C),
            ("the room's humidity, %,", self.humidity_pct, HUMIDITY_PCT),
            ("the glass, °C,", self.surface_c, SURFACE_C),
            ("the air outside, °C,", self.outside_c, OUTSIDE_C),
            ("the humidity outside, %,", self.outside_pct, OUTSIDE_PCT),
            ("the time, s,", self.seconds, SECONDS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


def convection_w_m2k(height_m: float) -> float:
    """Churchill and Chu's laminar correlation for an upright plate in still air, ``CONVECTION_K`` apart."""
    rayleigh = G0 / (AIR_C + KELVIN) * CONVECTION_K * height_m**3 / AIR_M2_S**2 * AIR_PRANDTL
    nusselt = 0.68 + 0.67 * rayleigh**0.25 / (1 + (0.492 / AIR_PRANDTL) ** (9 / 16)) ** (4 / 9)
    return AIR_W_MK / height_m * nusselt


def radiation_w_m2k() -> float:
    """``h_s = 4·ε·σ·T³`` at 20 °C."""
    return 4 * EMISSIVITY * SIGMA * (AIR_C + KELVIN) ** 3


def water_g_kg(t_c: float, humidity_pct: float) -> float:
    """The water in air at sea level, grams per kilogram of dry air."""
    return 1000 * mixing_ratio(humidity_pct / 100 * saturation_pa(t_c), SEA_PA)


@dataclass(frozen=True)
class _Glass:
    """The room's air as the glass meets it: °C, water, g/kg; the coefficients, W/(m²·K); the glass, J/(m²·K)."""

    room_c: float
    air_g_kg: float
    convection: float
    radiation: float
    capacity: float

    @property
    def tau_s(self) -> float:
        """How fast the dry glass nears the room's temperature, s."""
        return self.capacity / (self.convection + self.radiation)


def _glass(s: Setup) -> _Glass:
    height, thickness, faces = THINGS[s.thing]
    return _Glass(
        room_c=s.room_c,
        air_g_kg=water_g_kg(s.room_c, s.humidity_pct),
        convection=convection_w_m2k(height),
        radiation=radiation_w_m2k(),
        capacity=GLASS_J_M3K * thickness / faces,
    )


def _rates(g: _Glass, t_c: float) -> tuple[float, float]:
    """The wet glass at ``t_c``: its warming, K/s, and the water that settles on it, g/(m²·s)."""
    settles = g.convection / C_PD * (g.air_g_kg - water_g_kg(t_c, 100.0))
    heat = (g.convection + g.radiation) * (g.room_c - t_c) + L_V * settles / 1000
    return heat / g.capacity, settles


def _step(g: _Glass, t_c: float, film: float, h: float) -> tuple[float, float]:
    """The wet glass's temperature and film ``h`` seconds on: a classical Runge–Kutta step."""
    k1, j1 = _rates(g, t_c)
    k2, j2 = _rates(g, t_c + h / 2 * k1)
    k3, j3 = _rates(g, t_c + h / 2 * k2)
    k4, j4 = _rates(g, t_c + h * k3)
    return t_c + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), film + h / 6 * (j1 + 2 * j2 + 2 * j3 + j4)


@dataclass(frozen=True)
class _Run:
    glass: _Glass
    step_s: float
    #: The wet glass at every step: its temperature, °C, and the film, g/m²; empty where it never fogs.
    wet: tuple[tuple[float, float], ...]
    peak_s: float | None
    peak_g_m2: float
    clear_s: float | None
    #: From where the glass is dry, s and °C.
    dry_from: tuple[float, float]
    end_s: float


def _dew_c(room_c: float, humidity_pct: float) -> float:
    """The room's dew point, °C; in saturated air the room's own temperature, whatever the rounding makes of it."""
    return min(room_c, dew_point_c(humidity_pct / 100 * saturation_pa(room_c)))


@lru_cache(maxsize=8)
def _run(thing: str, room_c: float, humidity_pct: float, surface_c: float) -> _Run:
    """The glass from the start until the fog is gone, or as long as it is followed."""
    g = _glass(Setup(thing, room_c, humidity_pct, surface_c))
    dew = _dew_c(room_c, humidity_pct)
    h, longest = STEP_S[thing], LONGEST_S[thing]
    shown = SHOWN_TAUS * g.tau_s
    if surface_c >= dew:
        return _Run(g, h, (), None, 0.0, None, (0.0, surface_c), shown)
    wet = [(surface_c, 0.0)]
    peak_s, peak = None, 0.0
    while (len(wet) - 1) * h < longest:
        t_c, film = wet[-1]
        after = _step(g, t_c, film, h)
        at = (len(wet) - 1) * h
        # In saturated air the glass nears the dew point for ever: rounding alone would carry it past.
        if peak_s is None and humidity_pct < 100 and after[0] >= dew:
            part = h * (dew - t_c) / (after[0] - t_c)
            peak_s, peak = at + part, _step(g, t_c, film, part)[1]
        if after[1] <= 0:
            part = h * film / (film - after[1])
            clear = at + part
            dry_c = _step(g, t_c, film, part)[0]
            end = min(longest, max(shown, SHOWN_LIVES * clear))
            return _Run(g, h, tuple(wet), peak_s, peak, clear, (clear, dry_c), end)
        wet.append(after)
    # Not dry within the time followed: the film at its end may be the thickest there is.
    return _Run(g, h, tuple(wet), peak_s, max(peak, wet[-1][1]), None, (longest, wet[-1][0]), longest)


def _at(r: _Run, seconds: float) -> tuple[float, float]:
    """The glass's temperature, °C, and its film, g/m², at this moment."""
    since, dry_c = r.dry_from
    if seconds >= since:
        t_c = r.glass.room_c + (dry_c - r.glass.room_c) * math.exp(-(seconds - since) / r.glass.tau_s)
        return t_c, r.wet[-1][1] if r.wet and r.clear_s is None else 0.0
    i = min(int(seconds // r.step_s), len(r.wet) - 1)
    t_c, film = r.wet[i]
    return _step(r.glass, t_c, film, seconds - i * r.step_s)


@dataclass(frozen=True)
class FogmirrorFigures:
    #: The room's dew point, °C, and the water in its air, g/kg.
    dew_c: float
    water_g_kg: float
    #: The glass now, °C; the relative humidity of the room's air if it were that cold, %.
    glass_c: float
    at_glass_pct: float
    #: The water on the glass now, g/m², which is as many thousandths of a millimetre of an even film.
    film_g_m2: float
    #: ``clear``: never below the dew point; ``fogging``; ``drying``; ``dry`` again.
    stage: str
    #: When the film is thickest, s, and how thick, g/m²; when it is gone, s. ``None``: not, or not in the time followed.
    peak_s: float | None
    peak_g_m2: float
    clear_s: float | None
    #: How long the run is shown, s, and its course: s, °C, g/m².
    end_s: float
    course: tuple[tuple[float, float, float], ...]
    #: The outside air: its water, g/kg, and its relative humidity warmed or cooled to the room's temperature, %.
    outside_g_kg: float
    aired_pct: float
    #: What airing does to the room: ``dries``, ``same``, ``wets``, or ``drips``: more than the room's air can hold.
    airing: str


def _stage(r: _Run, seconds: float) -> str:
    if not r.wet:
        return "clear"
    if r.clear_s is not None and seconds >= r.clear_s:
        return "dry"
    return "fogging" if r.peak_s is None or seconds < r.peak_s else "drying"


def _airing(aired: float, humidity: float) -> str:
    if aired > 100:
        return "drips"
    if abs(aired - humidity) < SAME_PCT:
        return "same"
    return "dries" if aired < humidity else "wets"


def figures(s: Setup) -> FogmirrorFigures:
    """The dew point, the glass at this moment of its run (its end at most), and what airing would do."""
    vapour = s.humidity_pct / 100 * saturation_pa(s.room_c)
    r = _run(s.thing, s.room_c, s.humidity_pct, s.surface_c)
    now = min(s.seconds, r.end_s)
    glass_c, film = _at(r, now)
    times = [r.end_s * i / COURSE_POINTS for i in range(COURSE_POINTS + 1)]
    aired = s.outside_pct * saturation_pa(s.outside_c) / saturation_pa(s.room_c)
    return FogmirrorFigures(
        dew_c=_dew_c(s.room_c, s.humidity_pct),
        water_g_kg=water_g_kg(s.room_c, s.humidity_pct),
        glass_c=glass_c,
        at_glass_pct=100 * vapour / saturation_pa(glass_c),
        film_g_m2=film,
        stage=_stage(r, now),
        peak_s=r.peak_s,
        peak_g_m2=r.peak_g_m2,
        clear_s=r.clear_s,
        end_s=r.end_s,
        course=tuple((t, *_at(r, t)) for t in times),
        outside_g_kg=water_g_kg(s.outside_c, s.outside_pct),
        aired_pct=aired,
        airing=_airing(aired, s.humidity_pct),
    )
