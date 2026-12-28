"""Water that boils while it freezes: a dish of water under a bell jar whose air is pumped out (the page ``triplepoint``).

**The three curves.** The pressure of water vapour that stands in balance with the liquid (:func:`over_liquid_pa`, IAPWS SR1-86(1992),
eq. 1, after Wagner and Pruss) and with the ice (:func:`over_ice_pa`, IAPWS R14-08(2011), eq. 6), and the pressure at which ice melts at
a temperature (:func:`melting_pa`, the same release, eq. 1). They meet at 273.16 K and 611.657 Pa, the triple point. The first two are
the water's *own pressure* (:func:`own_pa`); water boils where that reaches the pressure on it.

**The jar** (:func:`advance`). A pump takes the same volume from the jar every second. At first that is air, and the pressure falls by the
same share in every second. Once it is down to the water's own pressure, only vapour is left to pump: every litre taken away is replaced
from the water, ``dm = S·ρ·dt`` with ``ρ = p·M/(R·T)``, and takes its heat along. The state is the water's mass and its heat content
``H``, counted from the liquid at the triple point: ``dH = Q·dt − h_v·dm``. The temperature follows from ``h = H/m`` (:func:`_place`): above
naught liquid, below ``−L_f`` ice, and between the two both at once, at the triple point's temperature and no other. ``Q = k·(T_room − T)`` is
what the room lets in. Midpoint steps of :data:`STEP_S`.

**What it leaves out.** That some water already evaporates while there is air in the jar. That the pressure rises with the depth, by 1 mbar a
centimetre: the model's water is all at the surface's pressure. That still water may cool below naught before the first ice forms. The air
dissolved in the water. The vapour in the jar, some hundredths of a gram at the triple point, which is not booked. That a real pump draws less at low
pressure and through a thin hose: the pump, the jar and the heat let in are chosen values, not measured ones. The heat capacities and the
heat of melting are held constant.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Stage = Literal["air", "liquid", "three", "ice"]

#: The triple point (IAPWS R14-08) and the critical point (IAPWS SR1-86).
TRIPLE_K = 273.16
TRIPLE_PA = 611.657
CRITICAL_K = 647.096
CRITICAL_PA = 22_064_000.0
#: The releases' coefficients, each factor with its power.
LIQUID = (
    (-7.85951783, 1.0),
    (1.84408259, 1.5),
    (-11.7866497, 3.0),
    (22.6807411, 3.5),
    (-15.9618719, 4.0),
    (1.80122502, 7.5),
)
ICE = ((-21.2144006, 0.00333333333), (27.3203819, 1.20666667), (-6.1059813, 1.70333333))
MELTING = ((1_195_393.37, 3.0), (80_818.3159, 25.75), (3_338.2686, 103.75))

ZERO_K = 273.15
MBAR_PA = 100.0
ATMOSPHERE_PA = 101_325.0
#: The gas constant and water's molar mass.
GAS_J_MOL_K = 8.314462618
MOLAR_KG = 0.01801528

#: Heats at the triple point, J/g: to evaporate (Rogers and Yau's fit at 0 °C) and to melt.
EVAPORATES_J_G = 2500.8
MELTS_J_G = 333.55
#: Heat capacities, J/(g·K): the liquid's between 0 and 20 °C, the ice's at −10 °C, the vapour's.
LIQUID_J_G_K = 4.19
ICE_J_G_K = 2.05
VAPOUR_J_G_K = 1.87

#: The room, the pump and the jar: chosen.
ROOM_C = 20.0
PUMP_L_S = 1.0
JAR_L = 5.0

#: The sliders' ends: grams, °C, watts a degree.
WATERS_G = (5.0, 50.0)
STARTS_C = (5.0, 60.0)
LEAKS_W_K = (0.0, 1.0)

STEP_S = 0.25
#: Where the run ends: the ice this cold with the pump on, or no more than this share of the water left.
COLD_C = -30.0
GONE = 0.02
#: With the valve closed: so close to the room's temperature nothing more happens.
LEVEL_K = 0.05
#: The bisection's halvings.
HALVINGS = 50
#: :func:`halt`: a reading every so many steps, the valve closed at half ice, the end at this temperature.
READ_STEPS = 60
HALF = 0.5
THAWED_C = 8.0


@dataclass(frozen=True)
class Setup:
    water_g: float = 10.0
    #: The water's temperature at the start.
    celsius: float = 20.0
    #: How much heat comes in from the room for every degree of difference.
    leak_w_k: float = 0.2
    #: Whether the valve to the running pump is open.
    pump: bool = True

    def __post_init__(self) -> None:
        asked = (
            (self.water_g, WATERS_G, "the water is {:g} to {:g} g"),
            (self.celsius, STARTS_C, "the water starts at {:g} to {:g} °C"),
            (self.leak_w_k, LEAKS_W_K, "the room lets in {:g} to {:g} W/K"),
        )
        for value, (low, high), message in asked:
            # Written this way round, not-a-number is refused too.
            if not low <= value <= high:
                raise ValueError(message.format(low, high))


@dataclass(frozen=True)
class Run:
    seconds: float
    #: Water and ice together.
    mass_g: float
    #: Their heat content, from the liquid at the triple point on.
    heat_j: float
    #: The pressure in the jar while there is air in it; naught once only vapour is left.
    air_pa: float


@dataclass(frozen=True)
class Figures:
    stage: Stage
    pressure_mbar: float
    celsius: float
    #: The shares of the water poured in that are liquid, ice and pumped away as vapour.
    liquid: float
    ice: float
    gone: float
    #: Where water boils under this pressure; none at or below the triple point's.
    boils_c: float | None
    #: Vapour taken away, and the heat it takes along; the heat the room lets in.
    vapour_mg_s: float
    pump_w: float
    room_w: float
    #: Whether the pump takes more heat at the triple point than the room lets in there.
    freezes: bool


def over_liquid_pa(kelvin: float) -> float:
    """``ln(p/p_c) = (T_c/T)·Σ aᵢ·τ^nᵢ`` with ``τ = 1 − T/T_c``."""
    rest = 1 - kelvin / CRITICAL_K
    return CRITICAL_PA * math.exp(CRITICAL_K / kelvin * math.fsum(a * rest**n for a, n in LIQUID))


def over_ice_pa(kelvin: float) -> float:
    """``ln(p/p_t) = θ⁻¹·Σ aᵢ·θ^bᵢ`` with ``θ = T/T_t``."""
    theta = kelvin / TRIPLE_K
    return TRIPLE_PA * math.exp(math.fsum(a * theta**b for a, b in ICE) / theta)


def melting_pa(kelvin: float) -> float:
    """``p/p_t = 1 + Σ aᵢ·(1 − θ^bᵢ)``: where ice and water stand in balance."""
    theta = kelvin / TRIPLE_K
    return TRIPLE_PA * (1 + math.fsum(a * (1 - theta**b) for a, b in MELTING))


def own_pa(kelvin: float) -> float:
    return over_liquid_pa(kelvin) if kelvin >= TRIPLE_K else over_ice_pa(kelvin)


def _place(run: Run) -> tuple[float, float]:
    """The temperature, and how much of the water left is ice."""
    each = run.heat_j / run.mass_g
    if each >= 0:
        return TRIPLE_K + each / LIQUID_J_G_K, 0.0
    if each > -MELTS_J_G:
        return TRIPLE_K, -each / MELTS_J_G
    return TRIPLE_K + (each + MELTS_J_G) / ICE_J_G_K, 1.0


def _vapour_g_s(kelvin: float) -> float:
    """What the pump takes: its litres a second, filled with vapour at the water's own pressure (kg/m³ is g/L)."""
    return PUMP_L_S * own_pa(kelvin) * MOLAR_KG / (GAS_J_MOL_K * kelvin)


def _room_w(setup: Setup, kelvin: float) -> float:
    return setup.leak_w_k * (ROOM_C + ZERO_K - kelvin)


def _rates(run: Run, setup: Setup) -> tuple[float, float]:
    """How fast the water's mass and its heat content change, g/s and W."""
    kelvin, _ = _place(run)
    taken = _vapour_g_s(kelvin) if setup.pump and run.air_pa == 0 else 0.0
    each = EVAPORATES_J_G + VAPOUR_J_G_K * (kelvin - TRIPLE_K)
    return -taken, _room_w(setup, kelvin) - taken * each


def begin(setup: Setup) -> Run:
    """The water in its dish, the jar full of air."""
    warm = setup.celsius + ZERO_K - TRIPLE_K
    return Run(0.0, setup.water_g, setup.water_g * LIQUID_J_G_K * warm, ATMOSPHERE_PA)


def settled(run: Run, setup: Setup) -> bool:
    """Whether nothing more is to be seen: the ice cold, the water gone, or the jar closed and as warm as the room."""
    kelvin, _ = _place(run)
    if run.mass_g <= GONE * setup.water_g:
        return True
    if setup.pump:
        return kelvin <= COLD_C + ZERO_K
    return setup.leak_w_k == 0 or abs(kelvin - ROOM_C - ZERO_K) < LEVEL_K


def advance(run: Run, setup: Setup, steps: int) -> Run:
    """``steps`` steps of :data:`STEP_S` on, or up to where the run has settled."""
    if steps < 0:
        raise ValueError("steps are naught or more")
    for _ in range(steps):
        if settled(run, setup):
            break
        mass_1, heat_1 = _rates(run, setup)
        middle = Run(run.seconds, run.mass_g + mass_1 * STEP_S / 2, run.heat_j + heat_1 * STEP_S / 2, run.air_pa)
        mass_2, heat_2 = _rates(middle, setup)
        mass, heat = run.mass_g + mass_2 * STEP_S, run.heat_j + heat_2 * STEP_S
        air = run.air_pa * math.exp(-PUMP_L_S / JAR_L * STEP_S) if setup.pump else run.air_pa
        after = Run(run.seconds + STEP_S, mass, heat, air)
        # Down to the water's own pressure the air is gone: from here on the jar holds vapour alone.
        run = Run(after.seconds, mass, heat, 0.0) if air <= own_pa(_place(after)[0]) else after
    return run


def _boils_c(pascal: float) -> float | None:
    """Where the liquid's own pressure is ``pascal``, by halving; none at or below the triple point's."""
    if pascal <= TRIPLE_PA * (1 + 1e-6):
        return None
    low, high = TRIPLE_K, 100 + ZERO_K
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if over_liquid_pa(middle) < pascal:
            low = middle
        else:
            high = middle
    return high - ZERO_K


def _stage(run: Run, ice: float) -> Stage:
    if run.air_pa > 0:
        return "air"
    return "liquid" if ice == 0 else "ice" if ice == 1 else "three"


def figures(run: Run, setup: Setup) -> Figures:
    """The page's numbers at this moment."""
    kelvin, ice = _place(run)
    left = run.mass_g / setup.water_g
    pascal = run.air_pa or own_pa(kelvin)
    taken = _vapour_g_s(kelvin) if setup.pump and run.air_pa == 0 else 0.0
    # The heat each gram takes from what stays: the vapour's content less that of what it came from.
    latent = EVAPORATES_J_G + (VAPOUR_J_G_K - LIQUID_J_G_K) * (kelvin - TRIPLE_K)
    if ice == 1:
        latent = EVAPORATES_J_G + MELTS_J_G + (VAPOUR_J_G_K - ICE_J_G_K) * (kelvin - TRIPLE_K)
    return Figures(
        stage=_stage(run, ice),
        pressure_mbar=pascal / MBAR_PA,
        celsius=kelvin - ZERO_K,
        liquid=left * (1 - ice),
        ice=left * ice,
        gone=1 - left,
        boils_c=_boils_c(pascal),
        vapour_mg_s=1000 * taken,
        pump_w=taken * latent,
        room_w=_room_w(setup, kelvin),
        freezes=_vapour_g_s(TRIPLE_K) * EVAPORATES_J_G > _room_w(setup, TRIPLE_K),
    )


def halt(leak_w_k: float) -> list[tuple[float, float]]:
    """A run to look at whole, seconds and °C: the page's start with another ``leak_w_k``, the valve closed at half ice, on to 8 °C."""
    setup = Setup(leak_w_k=leak_w_k)
    if not 0 < leak_w_k <= HALF:
        raise ValueError("the record is made for more than naught up to half a watt a degree")
    run = begin(setup)
    read = [(0.0, setup.celsius)]
    while True:
        run = advance(run, setup, READ_STEPS)
        shown = figures(run, setup)
        read.append((run.seconds, shown.celsius))
        if setup.pump and shown.ice >= HALF * (1 - shown.gone):
            setup = Setup(leak_w_k=leak_w_k, pump=False)
        elif not setup.pump and shown.celsius >= THAWED_C:
            return read
