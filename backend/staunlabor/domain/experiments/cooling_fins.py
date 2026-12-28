"""Fins cool the processor (the page ``coolingfins``): a comb of aluminium plates on a chip, a small fan that blows through it, and how warm the plate
under the comb gets.

**The cooler.** A base plate 50 mm by 50 mm and 2 mm thick, on it ``N`` upright fins as long as the plate, ``H`` high and ``t`` thick, evenly spread;
the gap between two is ``b = (W − N·t)/(N − 1)``. It is the cooler of J. R. Culham and Y. S. Muzychka, "Optimization of Plate Fin Heat Sinks Using
Entropy Generation Minimization", *IEEE Trans. Components and Packaging Technologies* 24 (2001) 159, whose equations 5 to 18 and 24 are used here as
they stand: a fin with a tip that gives off nothing, the plate between the fins, the heat's way through the base.

**The heat passed to the air** (:func:`nusselt`) is the formula of P. Teertstra, M. M. Yovanovich, J. R. Culham and T. Lemczyk (15th IEEE
SEMI-THERM Symposium, 1999, p. 34) for laminar air between two plates. It joins two limits: a thin layer that starts anew at the front edge, and a gap so narrow
that the air leaves as warm as the fins. It counts from the temperature of the air that comes in. They measured a cooler of their own and
found their formula, the fins' efficiency included, within 2.1 % (root mean square).

**The fan** (:func:`fan_pa`) is the paper's: a polynomial for the pressure of a 40 mm fan (ETRI 280DM) against the air it moves. It falls to 2.9 L/s, where
the page lets it end; beyond, the polynomial rises again and means nothing. Where the fan's pressure equals what the comb takes
(:func:`drop_pa`), there the air settles. Instead of the fan a steady wind of 2 m/s can be chosen, the paper's first case.

**Without fins** the bare plate lies in the same duct in all the air the fan can move; the formula is the thin layer's limit, ``0.664·√Re·Pr^(1/3)``.

**What is ours:** the air's values at 25 °C (Çengel and Cimbala's table A–9; the paper gives none).

**What it leaves out.** That the chip is smaller than the plate and the heat must spread; the paste between them: the chip is warmer than the plate.
Radiation, turbulence, air that goes past the comb, air that changes as it warms. A processor that slows down when it gets hot.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The base plate: how wide and long, and how thick, m; aluminium's conductivity, W/(m·K).
SIDE_M = 0.05
BASE_M = 0.002
METAL_W_MK = 200.0
#: Air at 25 °C: its conductivity, W/(m·K), kinematic viscosity, m²/s, density, kg/m³, and Prandtl number.
AIR_C = 25.0
AIR_W_MK = 0.02551
AIR_M2_S = 1.562e-5
AIR_KG_M3 = 1.184
AIR_PRANDTL = 0.7296

#: The fan's pressure, mm of water, as a polynomial in the air it moves, L/s; and where it ends.
FAN = (4.5, -2.13, -2.53, 2.9, -1.06, 0.133)
MM_WATER_PA = 9.80665
FAN_END_L_S = 2.9
#: The steady wind before the comb, m/s.
STEADY_M_S = 2.0
WINDS = ("fan", "steady")
#: Fully developed flow between two walls: f·Re as a polynomial in the gap over the height.
FRICTION = (24.0, -32.527, 46.721, -40.829, 22.954, -6.089)
HALVINGS = 60

FINS = (4, 40)
HEIGHT_MM = (10.0, 50.0)
THICK_MM = (0.2, 1.0)
POWER_W = (10.0, 150.0)


@dataclass(frozen=True)
class Setup:
    #: N: how many fins; H and t: how high and how thick, mm.
    fins: int = 8
    height_mm: float = 50.0
    thick_mm: float = 1.0
    #: The chip's heat, W.
    power_w: float = 65.0
    #: "fan" or "steady".
    wind: str = "fan"

    def __post_init__(self) -> None:
        if isinstance(self.fins, bool) or not isinstance(self.fins, int) or not FINS[0] <= self.fins <= FINS[1]:
            raise ValueError(f"the fins must be a whole number from {FINS[0]} to {FINS[1]}")
        for name, value, (least, most) in (
            ("the fins' height, mm,", self.height_mm, HEIGHT_MM),
            ("the fins' thickness, mm,", self.thick_mm, THICK_MM),
            ("the chip's heat, W,", self.power_w, POWER_W),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.wind not in WINDS:
            raise ValueError("the wind is the fan's or steady")


@dataclass(frozen=True)
class CoolingfinsFigures:
    #: The plate under the comb, K above the air and °C; the fins' tips, °C.
    warmer_k: float
    plate_c: float
    tip_c: float
    #: The gap between two fins, mm; the fins' faces, in plates.
    gap_mm: float
    plates: float
    #: The air: L/s through the comb, m/s between the fins, the pressure it takes, Pa.
    flow_l_s: float
    speed_m_s: float
    drop_pa: float
    #: m·H, how slender the fins are; their efficiency.
    slender: float
    efficiency: float
    #: What the plate without fins would give off as warm as this, W.
    bare_w: float


def _polynomial(factors: tuple[float, ...], x: float) -> float:
    total = 0.0
    for factor in reversed(factors):
        total = total * x + factor
    return total


def fan_pa(flow_l_s: float) -> float:
    """What the fan still pushes with while it moves ``flow_l_s``."""
    return MM_WATER_PA * _polynomial(FAN, flow_l_s)


def _layer(reynolds: float) -> float:
    """``0.664·√Re·Pr^(1/3)``: a thin layer that starts at the front edge."""
    return 0.664 * math.sqrt(reynolds) * AIR_PRANDTL ** (1 / 3)


def nusselt(reynolds: float) -> float:
    """Teertstra's formula, ``reynolds`` with the gap and the gap over the length: ``U·b²/(ν·L)``."""
    narrow = reynolds * AIR_PRANDTL / 2
    entering = _layer(reynolds) * math.sqrt(1 + 3.65 / math.sqrt(reynolds))
    return (narrow**-3 + entering**-3) ** (-1 / 3)


def _gap_m(s: Setup) -> float:
    return (SIDE_M - s.fins * s.thick_mm / 1000) / (s.fins - 1)


def _between_m_s(s: Setup, flow_l_s: float) -> float:
    """The air between the fins, faster than before them: ``V·(1 + t/b)``."""
    return flow_l_s / 1000 / (SIDE_M * s.height_mm / 1000) * (1 + s.thick_mm / 1000 / _gap_m(s))


def drop_pa(s: Setup, flow_l_s: float) -> float:
    """What the comb takes to let ``flow_l_s`` through: rubbing along the walls, squeezing in and widening out."""
    gap, height, speed = _gap_m(s), s.height_mm / 1000, _between_m_s(s, flow_l_s)
    reynolds = speed * 2 * gap / AIR_M2_S
    length = SIDE_M / (2 * gap * reynolds)
    friction = math.hypot(3.44 / math.sqrt(length), _polynomial(FRICTION, gap / height)) / reynolds
    open_share = 1 - s.fins * s.thick_mm / 1000 / SIDE_M
    ends = 0.42 * (1 - open_share**2) + (1 - open_share**2) ** 2
    walls = s.fins * (2 * height * SIDE_M + gap * SIDE_M) / (height * SIDE_M)
    return AIR_KG_M3 * speed**2 / 2 * (friction * walls + ends)


def flow_l_s(s: Setup) -> float:
    """The air through the comb: the steady wind's, or where the fan's pressure and the comb's meet."""
    if s.wind == "steady":
        return 1000 * STEADY_M_S * SIDE_M * s.height_mm / 1000
    low, high = 0.0, FAN_END_L_S
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if fan_pa(middle) > drop_pa(s, middle):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def along(slender: float, share: float) -> float:
    """How warm the fin still is ``share`` of the way up, as a share of its root's warmth above the air."""
    return math.cosh(slender * (1 - share)) / math.cosh(slender)


def figures(s: Setup) -> CoolingfinsFigures:
    """The page's numbers, everything steady."""
    gap, height, thick = _gap_m(s), s.height_mm / 1000, s.thick_mm / 1000
    flow = flow_l_s(s)
    speed = _between_m_s(s, flow)
    passes = nusselt(speed * gap**2 / (AIR_M2_S * SIDE_M)) * AIR_W_MK / gap
    slender = height * math.sqrt(passes * 2 * (thick + SIDE_M) / (METAL_W_MK * thick * SIDE_M))
    efficiency = math.tanh(slender) / slender
    fins_m2 = s.fins * 2 * (thick + SIDE_M) * height
    root_k = s.power_w / (passes * (efficiency * fins_m2 + (s.fins - 1) * gap * SIDE_M))
    warmer = root_k + s.power_w * BASE_M / (METAL_W_MK * SIDE_M**2)
    most = FAN_END_L_S if s.wind == "fan" else flow
    bare = _layer(most / 1000 / (SIDE_M * height) * SIDE_M / AIR_M2_S) * AIR_W_MK / SIDE_M
    return CoolingfinsFigures(
        warmer_k=warmer,
        plate_c=AIR_C + warmer,
        tip_c=AIR_C + root_k * along(slender, 1.0),
        gap_mm=1000 * gap,
        plates=2 * s.fins * height / SIDE_M,
        flow_l_s=flow,
        speed_m_s=speed,
        drop_pa=drop_pa(s, flow),
        slender=slender,
        efficiency=efficiency,
        bare_w=root_k * bare * SIDE_M**2,
    )


def curve(s: Setup) -> list[float]:
    """How much warmer than the air the plate gets with 4, 5 … 40 fins, all else as in ``s``."""
    return [figures(replace(s, fins=fins)).warmer_k for fins in range(FINS[0], FINS[1] + 1)]


def best_fins(warmer_k: list[float]) -> int:
    """The number of fins that keeps the plate coolest, from a :func:`curve`."""
    return FINS[0] + warmer_k.index(min(warmer_k))
