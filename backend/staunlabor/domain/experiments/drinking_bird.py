"""The drinking bird: a glass bird dips its beak into a glass of water, rises,
and dips again, for hours, with no battery.

The bird is two glass bulbs joined by a tube that reaches nearly to the bottom
of the lower one, the body; the upper one, the head, wears felt and a beak.
Inside there is no air, only dichloromethane, a liquid that boils at about
40 °C, and its vapour. The felt is wet: water evaporates from it and cools the
head; the vapour in the head condenses, its pressure falls below the warmer
body's, and the difference pushes the liquid up the neck until the bird is
top-heavy and tips. Tipped, the tube's end leaves the liquid in the body, the
two pressures equalise, the liquid runs back, and the bird stands up again,
its beak wet once more. It is a heat engine between the air and the wet head.

**The model.** The coldest the wet head can get is the air's wet-bulb
temperature ``T_w``, from the psychrometric equation as Stull's *Practical
Meteorology* writes it (ch. 4, eqs. 4.4, 4.14a, 4.17, 4.18): the mixing ratio
``r = ε·e/(P − e)`` of the air, ``e = φ·e_s(T)``, and ``r = r_w − β·(T − T_w)``
with ``r_w`` the saturated air's at ``T_w``, ``e_s(T) = exp(c·T/(T + α))/b``;
solved for ``T_w`` by halving, at sea level. In saturated air ``T_w = T``. The
vapour inside follows Antoine's equation with NIST's constants for
dichloromethane, ``log₁₀(p/bar) = A − B/(T/K + C)``. A column ``z`` of the
liquid in the neck is held by ``p(T) − p(T_h) = ρ·g·z`` (Güémez, Valiente,
Fiolhais & Fiolhais, *Am. J. Phys.* 71, 2003, eq. 4), the body at the air's
temperature ``T`` and the head at ``T_h``.

The bird is theirs, the one they measured and broke (their Table 2): a neck of
6.68 cm, a head of 1.41 cm inside. They saw the liquid start each rise with the
neck half full, ``z₀ = L/2``, and tip when it had filled about half the head,
``z_k = L + d/2``: so the head must cool from ``T_0`` to ``T_k`` each dip, both
from Antoine's equation inverted, which takes the heat ``Q = C·(T_0 − T_k)``
with their effective heat capacity ``C = 4.75 J/K``. If even the coldest head,
at ``T_w``, cannot hold ``z_k``, the bird stands still.

The water carries that heat off. With the head close to the air's temperature
(a working bird's is within half a degree), the felt evaporates as Fick's law
says (their eq. 8), in proportion to the air's missing vapour, ``ṁ ∝ (1 − φ)·
ρ_s(T)``, ``ρ_s ∝ e_s/T`` the saturated vapour's density; the constant is
their measured 0.644·10⁻⁴ g/s at 50 % (their Table 1), taken at the 22.5 °C of
their room. That cooling is all the head's while it is as warm as the air, and
none of it at ``T_w``, where the air warms the felt as fast as the water cools
it: between, it is taken to fall in a straight line. So the head cools as a
first-order system, ``C·dT_h/dt = −L·ṁ·(T_h − T_w)/(T − T_w)``, towards ``T_w``
with the time constant ``τ = C·(T − T_w)/(L·ṁ)``, ``L`` the heat of
vaporisation as Güémez et al. take it, 2257.104 J/g (water's at its boiling
point: theirs ``C`` was fitted with it). It reaches ``T_k`` after
``τ·ln((T_0 − T_w)/(T_k − T_w))``, plus the second the bird lies tipped (their
note 5): the interval between dips. Far from saturation that is their eq. 6,
``Q/(L·ṁ)``. The Carnot limit between the air and the wet bulb is
``(T − T_w)/T``. Every number is a closed form but ``T_w``'s halving: no steps.

**What it leaves out.** The bird's own motion, which fans its head: Güémez et
al. found the period growing as ``(100 − H)^1.82`` below 75 % and as
``(100 − H)^1.24`` above, steeper than Fick's ``(100 − H)^1``, which they put
down to the forced convection of the rocking bird; so the model dips too often
in humid air (at 65 %, every 13.9 s against their measured 19.5 s). Their fits
are kept (:func:`measured_interval_s`) for the page to show beside the model.
Also left out: a fan or a draught; the rocking and the friction of the pivot
(their section 4 steps them; here the tip is a moment); the warm vapour that
reaches the head as the bird tips; the body's own cooling as its liquid
evaporates into the growing space above it (the body is the air's
temperature); the heat of vaporisation's rise to 2450 J/g at room
temperature, which their fitted ``C`` absorbs; the air pressure, sea level's;
and the glass of water running dry.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Kelvin at 0 °C.
KELVIN = 273.15

#: The air, as Stull's *Practical Meteorology* (ch. 4) writes it: sea level's
#: pressure, kPa; ``ε``, g/kg; ``b``, 1/kPa, ``c`` and ``α``, °C, of the
#: saturation vapour pressure ``e_s = exp(c·T/(T + α))/b``; the psychrometric
#: ``β = c_p/L_v``, (g/kg)/K.
PRESSURE_KPA = 101.325
EPSILON_G_KG = 622.0
B_PER_KPA = 1.631
C_MAGNUS = 17.67
ALPHA_C = 243.5
BETA_G_KG_K = 0.40224

#: The wet-bulb temperature is sought this far below the air's, K, and the
#: bracket halved this often: 40 K over 2⁶⁰ is far below a float's last digit.
BRACKET_K = 40.0
HALVINGS = 60

#: Dichloromethane's vapour, Antoine's ``log₁₀(p/bar) = A − B/(T/K + C)``
#: (NIST WebBook, from Ganeff and Jungers 1948, 233 to 313 K).
ANTOINE_A = 4.53691
ANTOINE_B = 1327.016
ANTOINE_C = -20.474

#: The bird Güémez et al. measured (their Table 2 and section 2): the
#: dichloromethane's density, kg/m³; the neck's length and the head's inner
#: diameter, m; the head's effective heat capacity, J/K; water's heat of
#: vaporisation as they take it, J/kg.
LIQUID_KG_M3 = 1336.0
NECK_M = 0.0668
HEAD_M = 0.0141
HEAT_J_K = 4.75
LATENT_J_KG = 2_257_104.0

#: The liquid starts each rise with the neck half full and tips the bird when
#: it has filled half the head (their section 2), m.
START_M = NECK_M / 2
TIP_M = NECK_M + HEAD_M / 2

#: The water the felt lost a second, kg/s, at their room's 22.5 °C and 50 %
#: (their Table 1, at the start): Fick's law's constant.
RATE_KG_S = 0.644e-7
RATE_C = 22.5
RATE_PCT = 50.0

#: How long the tipped bird lies drinking before it rises, s (their note 5).
DIP_S = 1.0

#: The page's air: their room's 22.5 °C at 50 %; and the air it takes, °C
#: (within Antoine's 233 to 313 K, and the wet bulb above freezing).
AIR_C = 22.5
HUMIDITY_PCT = 50.0
COOLEST_C = 10.0
WARMEST_C = 35.0

#: Their measured periods (Fig. 4): ``ln(τ/s) = a − b·ln(100 − H)``, the first
#: pair for the dry side of ``ln(100 − H) = 3.2`` (about 75 %), the second for
#: the humid; drawn where they measured, from about 52 to 96 % (read off the
#: figure), at their room's temperature.
DRY_FIT = (9.44, 1.82)
HUMID_FIT = (7.69, 1.24)
FIT_TURN = 3.2
MEASURED_FROM_PCT = 52.0
MEASURED_TO_PCT = 96.0


@dataclass(frozen=True)
class Air:
    """The room the bird drinks in: its temperature, °C, and its relative
    humidity, %."""

    air_c: float = AIR_C
    humidity_pct: float = HUMIDITY_PCT

    def __post_init__(self) -> None:
        if not COOLEST_C <= self.air_c <= WARMEST_C:
            raise ValueError(f"the air from {COOLEST_C:g} to {WARMEST_C:g} °C")
        if not 0 <= self.humidity_pct <= 100:
            raise ValueError("a relative humidity from 0 to 100 %")


def saturation_kpa(t_c: float) -> float:
    """Water's saturation vapour pressure over a flat surface, kPa:
    ``e_s = exp(c·T/(T + α))/b`` (Stull's eq. 4.18b)."""
    return math.exp(C_MAGNUS * t_c / (t_c + ALPHA_C)) / B_PER_KPA


def mixing_ratio_g_kg(e_kpa: float) -> float:
    """The grams of vapour a kilogram of dry air carries at the vapour pressure
    ``e``: ``r = ε·e/(P − e)`` (Stull's eq. 4.4)."""
    return EPSILON_G_KG * e_kpa / (PRESSURE_KPA - e_kpa)


def wet_bulb_c(air: Air) -> float:
    """The air's wet-bulb temperature, °C: where ``r_w − β·(T − T_w)`` is the
    air's mixing ratio (Stull's eqs. 4.17–4.18), the bracket below the air
    halved. The left side grows with ``T_w``, so one root; at saturation it is
    the air's temperature."""
    target = mixing_ratio_g_kg(air.humidity_pct / 100 * saturation_kpa(air.air_c))
    lo, hi = air.air_c - BRACKET_K, air.air_c
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if mixing_ratio_g_kg(saturation_kpa(mid)) - BETA_G_KG_K * (air.air_c - mid) < target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def vapour_pa(t_c: float) -> float:
    """Dichloromethane's vapour pressure, Pa: Antoine's equation, NIST's constants."""
    return 1e5 * 10 ** (ANTOINE_A - ANTOINE_B / (t_c + KELVIN + ANTOINE_C))


def vapour_c(p_pa: float) -> float:
    """Where dichloromethane's vapour pressure is ``p_pa``, °C: Antoine's
    equation turned round, ``T = B/(A − log₁₀ p) − C``."""
    if p_pa <= 0:
        raise ValueError("a vapour pressure above nothing")
    return ANTOINE_B / (ANTOINE_A - math.log10(p_pa / 1e5)) - ANTOINE_C - KELVIN


def column_m(pressure_pa: float) -> float:
    """The column of dichloromethane a pressure difference holds, m: ``Δp/(ρ·g)``."""
    return pressure_pa / (LIQUID_KG_M3 * G)


def head_c(air_c: float, height_m: float) -> float:
    """How cold the head must be to hold a column ``height_m`` over the body at
    ``air_c``, °C: where its vapour pressure is the body's less ``ρ·g·z``."""
    return vapour_c(vapour_pa(air_c) - LIQUID_KG_M3 * G * height_m)


def _drive(t_c: float, humidity_pct: float) -> float:
    """What Fick's law's evaporation goes as: ``(1 − φ)·e_s(T)/T``, the
    saturated vapour's density less the air's, but for constants."""
    return (1 - humidity_pct / 100) * saturation_kpa(t_c) / (t_c + KELVIN)


def evaporation_kg_s(air: Air) -> float:
    """The water the wet felt loses a second near the air's temperature, kg/s:
    Güémez et al.'s measured rate, scaled by Fick's drive."""
    return RATE_KG_S * _drive(air.air_c, air.humidity_pct) / _drive(RATE_C, RATE_PCT)


def cooling_s(air: Air) -> float | None:
    """The head's time constant, s: ``τ = C·(T − T_w)/(L·ṁ)``; ``None`` in
    saturated air, where nothing evaporates."""
    rate = evaporation_kg_s(air)
    if rate <= 0:
        return None
    return HEAT_J_K * (air.air_c - wet_bulb_c(air)) / (LATENT_J_KG * rate)


def measured_interval_s(humidity_pct: float) -> float | None:
    """Güémez et al.'s fits to their measured periods, s, at their room's
    temperature; ``None`` outside the humidities they measured."""
    if not MEASURED_FROM_PCT <= humidity_pct <= MEASURED_TO_PCT:
        return None
    x = math.log(100 - humidity_pct)
    a, b = DRY_FIT if x > FIT_TURN else HUMID_FIT
    return math.exp(a - b * x)


@dataclass(frozen=True)
class BirdFigures:
    #: The coldest the wet head can get, the air's wet-bulb temperature, °C.
    wet_c: float
    #: The vapour's pressure in the body, at the air's temperature, Pa.
    body_pa: float
    #: The pressure difference and the column the coldest head holds, Pa, m.
    most_pa: float
    most_m: float
    #: The head at the start of a rise and when the bird tips, °C.
    start_c: float
    tip_c: float
    #: Whether the coldest head holds the tipping column.
    works: bool
    #: The heat the head gives off a dip, J: ``C·(T_0 − T_k)``.
    heat_j: float
    #: The felt's evaporation, kg/s.
    evaporation_kg_s: float
    #: The head's time constant, s; ``None`` in saturated air.
    cooling_s: float | None
    #: The rise, the interval between dips, s, and the dips a minute (naught
    #: where it stands still); ``None`` where it stands still.
    rise_s: float | None
    interval_s: float | None
    dips_per_min: float
    #: The Carnot limit between the air and the wet bulb, and between the air
    #: and the head as the bird tips.
    carnot: float
    working_carnot: float


def _rise_s(air: Air, wet: float, start: float, tip: float) -> float | None:
    tau = cooling_s(air)
    if tau is None or wet >= tip:
        return None
    return tau * math.log((start - wet) / (tip - wet))


def figures(air: Air) -> BirdFigures:
    wet = wet_bulb_c(air)
    body = vapour_pa(air.air_c)
    most = body - vapour_pa(wet)
    start, tip = head_c(air.air_c, START_M), head_c(air.air_c, TIP_M)
    rise = _rise_s(air, wet, start, tip)
    interval = None if rise is None else rise + DIP_S
    kelvin = air.air_c + KELVIN
    return BirdFigures(
        wet_c=wet,
        body_pa=body,
        most_pa=most,
        most_m=column_m(most),
        start_c=start,
        tip_c=tip,
        works=rise is not None,
        heat_j=HEAT_J_K * (start - tip),
        evaporation_kg_s=evaporation_kg_s(air),
        cooling_s=cooling_s(air),
        rise_s=rise,
        interval_s=interval,
        dips_per_min=0.0 if interval is None else 60 / interval,
        carnot=(air.air_c - wet) / kelvin,
        working_carnot=(air.air_c - tip) / kelvin,
    )


@dataclass(frozen=True)
class Moment:
    #: The head's temperature, °C; the pressure difference it holds, Pa; the
    #: column, m; and whether the bird lies tipped, drinking.
    head_c: float
    pressure_pa: float
    column_m: float
    dipping: bool


def moment(air: Air, t_s: float) -> Moment:
    """The bird ``t_s`` after it last stood up (taken round its interval):
    rising, the head ``T_w + (T_0 − T_w)·e^(−t/τ)`` and the column it holds;
    tipped for the last :data:`DIP_S`, the tipping column. Standing still, the
    head as cold as the wet bulb and the column that holds."""
    return moment_of(figures(air), t_s)


def moment_of(f: BirdFigures, t_s: float) -> Moment:
    """:func:`moment` from the air's figures, worked out once: what a page
    asks sixty times a second."""
    if t_s < 0:
        raise ValueError("a time from the rise on")
    if f.rise_s is None or f.interval_s is None or f.cooling_s is None:
        return Moment(head_c=f.wet_c, pressure_pa=f.most_pa, column_m=f.most_m, dipping=False)
    t = t_s % f.interval_s
    if t >= f.rise_s:
        return Moment(head_c=f.tip_c, pressure_pa=LIQUID_KG_M3 * G * TIP_M, column_m=TIP_M, dipping=True)
    head = f.wet_c + (f.start_c - f.wet_c) * math.exp(-t / f.cooling_s)
    pressure = f.body_pa - vapour_pa(head)
    return Moment(head_c=head, pressure_pa=pressure, column_m=column_m(pressure), dipping=False)
