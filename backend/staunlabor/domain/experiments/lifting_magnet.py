"""How strong an electromagnet can be (the page ``electromagnet``): the round magnet of a scrap-yard crane, a coil in a pot of iron.

**The device.** A short, wide iron core with the winding round it and an iron wall round that: the core's end is one pole, the
wall's rim the other (Wikipedia, "Electromagnet", Closed magnetic circuit). A car's roof bridges the two; between iron and iron there
is a gap, twice on the way round: paint, rust, the roof's curve.

**The model.** One magnetic loop, the same field ``B`` all along it (the same article, eq. 3): ``N·I = H·L + B·2g/μ₀``. The iron
is carbon steel 1010 by the Fröhlich-Kennelly curve ``B = H/(α + β·|H|)`` with the constants A. Skarlatos and T. Theodoulidis
fitted to published data (arXiv:1709.08380); they give no units, and A/m and T are the ones their curve is drawn in. Each pole pulls
with ``B²·A/(2μ₀)`` (eq. 2). The two laws together are a quadratic for ``B``, solved in closed form.

**The winding** fills its window whatever the number of turns: more turns, thinner wire. So its heat, ``I²·R``, comes out as
``ρ·l·(N·I)²/A_Cu`` and asks only for ampere-turns.

**Derived here:** the field in closed form, the least current that holds a load, the heat by ampere-turns.

**Assumed here:** every measure of the magnet, the share of the window that is copper, the height the car is lifted to.

**Left out:** that a roof is a thin sheet, which saturates long before the magnet and carries far less than the thick plate reckoned
with here; the field that bulges out of the gaps or takes a short cut from pole to pole; the little magnetism that stays in the iron
without current; the time the current takes to come and go; the winding getting warm and its resistance rising; steel's slow
further rise beyond the fitted curve's 1.69 T.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The magnetic constant, N/A², and standard gravity, m/s².
MU0 = 4e-7 * math.pi
G0 = 9.80665
#: The fitted curve of carbon steel 1010: A/m per T, and 1/T.
ALPHA = 206.42
BETA = 0.59148
#: The magnet, m: the core's radius, the winding's outer radius and its height, the way through the iron once round.
CORE_M = 0.2
COIL_M = 0.4
COIL_HIGH_M = 0.2
IRON_M = 1.2
#: How much of the winding's window is copper, and copper's resistivity, Ω·m (annealed, Wikipedia's table).
FILL = 0.6
RHO = 1.72e-8
#: How high the crane lifts the car, m.
LIFT_M = 3.0

CURRENT_A = (0.0, 60.0)
TURNS = (100.0, 1000.0)
GAP_MM = (0.0, 40.0)
CAR_KG = (500.0, 3000.0)


@dataclass(frozen=True)
class Setup:
    """The current, A; the winding's turns; the gap at each pole, mm; the car's mass, kg."""

    current_a: float = 30.0
    turns: float = 500.0
    gap_mm: float = 20.0
    car_kg: float = 1200.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the current, A,", self.current_a, CURRENT_A),
            ("the turns", self.turns, TURNS),
            ("the gap, mm,", self.gap_mm, GAP_MM),
            ("the car, kg,", self.car_kg, CAR_KG),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class ElectromagnetFigures:
    #: Current times turns, A; how much of it the iron takes and how much the two gaps.
    mmf_a: float
    iron_a: float
    gap_a: float
    #: The field all round the loop, T; the pull on a square metre of pole, kPa.
    field_t: float
    pressure_kpa: float
    #: The pull on the car, N, and the mass whose weight it is; the same with the iron at the end of its curve, kg.
    pull_n: float
    pull_kg: float
    limit_kg: float
    holds: bool
    #: The least current that holds the car with these turns and this gap, A.
    least_a: float
    heat_w: float
    #: How long the car falls from the lifted height, s.
    fall_s: float


def figures(s: Setup) -> ElectromagnetFigures:
    mmf = s.current_a * s.turns
    face = math.pi * CORE_M**2
    # Ampere-turns a tesla costs across the two gaps, and in the iron while it is far from saturated.
    gaps = 2 * s.gap_mm / 1000 / MU0
    iron = ALPHA * IRON_M

    # β·gaps·B² − (iron + gaps + β·mmf)·B + mmf = 0; the smaller root, written so that it stands without a gap too.
    middle = iron + gaps + BETA * mmf
    field = 2 * mmf / (middle + math.sqrt(middle**2 - 4 * BETA * gaps * mmf))
    # Two poles, each B²·A/(2·μ₀).
    pull = field**2 * face / MU0

    needed = math.sqrt(s.car_kg * G0 * MU0 / face)
    copper = FILL * (COIL_M - CORE_M) * COIL_HIGH_M
    return ElectromagnetFigures(
        mmf_a=mmf,
        iron_a=iron * field / (1 - BETA * field),
        gap_a=gaps * field,
        field_t=field,
        pressure_kpa=field**2 / (2 * MU0) / 1000,
        pull_n=pull,
        pull_kg=pull / G0,
        limit_kg=face / (BETA**2 * MU0 * G0),
        holds=pull >= s.car_kg * G0,
        least_a=(iron * needed / (1 - BETA * needed) + gaps * needed) / s.turns,
        heat_w=RHO * math.pi * (CORE_M + COIL_M) * mmf**2 / copper,
        fall_s=math.sqrt(2 * LIFT_M / G0),
    )
