"""The brown crust (the page ``crust``): dough in the oven dries from outside and gets hot enough there to brown; in boiling water it never does.

**The heat** (:func:`bake`). A flat loaf heated alike from both faces, so half of it is reckoned: :data:`DEPTH_MM` from the face to the
middle, in layers of a millimetre. Heat comes by air and by radiation, ``h·(T_oven − T) + ε·σ·(T_oven⁴ − T⁴)``, or from boiling water,
and is conducted inwards. A layer that reaches 100 °C stays there while its water boils away and only then gets hotter: crumb, evaporation front and
crust, the three zones of F. Mohammadi Golchin et al. (*Food Science & Nutrition* 9, 272, 2021), whose measured properties of toast dough
are used. The front's place within its layer is kept, so that the surface warms evenly and not in jumps.

**The browning** (:func:`pace`). A first-order reaction, ``dB/dt = k·(1 − B)`` with Arrhenius's ``k = k₀·exp(−E/(R·T))``, as B. Zanoni et
al. fitted it in 1995 to ground bread crust kept at 140 to 250 °C (after J. Lukinac et al., *Ukrainian Food Journal* 11, 217, 2022). ``B`` is the
share of the way from the dough's colour to the darkest one of that fit. Below 140 °C and in wet dough the law is carried on; nothing
was measured there. The review says the fit was tested on bread at ovens of 200 and 250 °C and was applicable at 250 °C.

**Ours**: the depth, the heat transfer in boiling water, the start at 24 °C (theirs), the drawn colours.

**What it leaves out**: steam that moves inwards and condenses there, which warms a real crumb faster; the rising and shrinking; the
water that dough takes up in the pot; water evaporating below 100 °C; how water and pH change the pace of browning; the tin; burning; that dry crust
conducts heat differently from wet dough (:data:`CONDUCTIVITY_W_MK` holds for every layer, at every share of water).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GAS_J_MOLK = 8.314
KELVIN = 273.15
SIGMA_W_M2K4 = 5.67e-8
#: The fit of the browning: its factor, 1/s, and activation energy, J/mol.
BROWNING_PER_S = 42_000.0
BROWNING_J_MOL = 64_151.0
#: Toast dough: density, kg/m³, water per dry matter (the flour's own moisture counted), heat capacity, J/(kg·K), conductivity, W/(m·K), the heat of evaporation, J/kg.
DOUGH_KG_M3 = 402.0
DOUGH_WATER = 0.58
DOUGH_J_KGK = 2489.0
CONDUCTIVITY_W_MK = 0.18
LATENT_J_KG = 2.33e6
START_C = 24.0
#: The oven: heat transfer by air, W/(m²·K), and emissivity. The pot: heat transfer by boiling water, taken as large.
AIR_W_M2K = 10.0
EMISSIVITY = 0.9
POT_W_M2K = 1000.0
WATER_J_KGK = 4184.0
BOIL_C = 100.0
DEPTH_MM = 30
STEP_S = 0.5
SAMPLE_S = 30.0

DRY_KG_M3 = DOUGH_KG_M3 / (1 + DOUGH_WATER)
#: The heat capacity of the dry matter in a cubic metre, J/(m³·K): the dough's less its water's.
DRY_J_M3K = DOUGH_KG_M3 * DOUGH_J_KGK - DRY_KG_M3 * DOUGH_WATER * WATER_J_KGK

WAYS = ("oven", "pot")
OVEN_C = (150.0, 250.0)
WATER = (0.1, 0.8)
MINUTES = (5.0, 60.0)
PACE_C = (0.0, 300.0)


@dataclass(frozen=True)
class Setup:
    """Oven or pot; the oven, °C; the water in the dough, kg per kg of dry matter; how long it is heated, minutes."""

    way: str = "oven"
    oven_c: float = 220.0
    water: float = DOUGH_WATER
    minutes: float = 40.0

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError(f"the way is one of {', '.join(WAYS)}")
        for name, value, (least, most) in (
            ("the oven, °C,", self.oven_c, OVEN_C),
            ("the water", self.water, WATER),
            ("the time, minutes,", self.minutes, MINUTES),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class Moment:
    """The loaf at a moment: its face, °C, and how brown that is, 0 to 1; how deep it is dry, mm; every layer's °C and brownness."""

    surface_c: float
    surface_brown: float
    dry_mm: float
    layers_c: tuple[float, ...]
    layers_brown: tuple[float, ...]


def pace(celsius: float) -> float:
    """How fast crust browns, the share of what is left to brown, per second."""
    if not PACE_C[0] <= celsius <= PACE_C[1]:
        raise ValueError(f"the temperature, °C, is {PACE_C[0]:g} to {PACE_C[1]:g}")
    return BROWNING_PER_S * math.exp(-BROWNING_J_MOL / (GAS_J_MOLK * (celsius + KELVIN)))


def times_faster(celsius: float) -> float:
    """How many times as fast as at 100 °C crust browns."""
    return pace(celsius) / pace(BOIL_C)


def half_brown_min(celsius: float) -> float:
    """How long crust kept at a temperature takes to be half brown, minutes."""
    return math.log(2) / pace(celsius) / 60


class _Loaf:
    """Half a loaf in layers; it changes as the time passes."""

    def __init__(self, setup: Setup) -> None:
        self.setup = setup
        self.wet = DRY_KG_M3 * setup.water
        self.celsius = [START_C] * DEPTH_MM
        self.left = [self.wet] * DEPTH_MM
        self.browned = [0.0] * DEPTH_MM
        self.surface_c = START_C
        self.surface_browned = 0.0

    def _reach(self, i: int) -> tuple[float, float]:
        """How far a layer's temperature lies under its top and above its bottom, m: in the middle, or at the front while it boils."""
        if self.left[i] > 0 and self.celsius[i] >= BOIL_C:
            dried = 1 - self.left[i] / self.wet
            return dried * 1e-3, (1 - dried) * 1e-3
        return 0.5e-3, 0.5e-3

    def _heat_in(self, depth: float) -> float:
        """The heat through the face, W/m²; sets the face's temperature."""
        if self.setup.way == "pot":
            around, transfer = BOIL_C, POT_W_M2K
        else:
            around = self.setup.oven_c
            hot, cool = around + KELVIN, self.surface_c + KELVIN
            transfer = AIR_W_M2K + EMISSIVITY * SIGMA_W_M2K4 * (hot * hot + cool * cool) * (hot + cool)
        flow = (around - self.celsius[0]) / (1 / transfer + depth / CONDUCTIVITY_W_MK)
        self.surface_c = around - flow / transfer
        # The layer is reckoned from its middle; its face, still wet, boils before that and gets no hotter.
        if self.left[0] >= self.wet:
            self.surface_c = min(self.surface_c, BOIL_C)
        return flow

    def step(self) -> None:
        top, under = self._reach(0)
        flow = self._heat_in(top)
        for i in range(DEPTH_MM):
            onward = 0.0
            if i + 1 < DEPTH_MM:
                top, after = self._reach(i + 1)
                onward = CONDUCTIVITY_W_MK * (self.celsius[i] - self.celsius[i + 1]) / (under + top)
                under = after
            self._warm(i, (flow - onward) * STEP_S / 1e-3)
            flow = onward
        self.surface_browned += pace(self.surface_c) * STEP_S

    def _warm(self, i: int, joule_m3: float) -> None:
        """Gives a layer its heat, J/m³: it warms up to 100 °C, boils its water away, then warms on."""
        capacity = DRY_J_M3K + self.left[i] * WATER_J_KGK
        celsius = self.celsius[i] + joule_m3 / capacity
        if self.left[i] > 0 and celsius > BOIL_C:
            self.left[i] -= (celsius - BOIL_C) * capacity / LATENT_J_KG
            celsius = BOIL_C
            if self.left[i] <= 0:
                celsius -= self.left[i] * LATENT_J_KG / DRY_J_M3K
                self.left[i] = 0.0
        self.celsius[i] = celsius
        self.browned[i] += pace(celsius) * STEP_S

    def now(self) -> Moment:
        return Moment(
            surface_c=self.surface_c,
            surface_brown=1 - math.exp(-self.surface_browned),
            dry_mm=sum(1 - left / self.wet for left in self.left),
            layers_c=tuple(self.celsius),
            layers_brown=tuple(1 - math.exp(-b) for b in self.browned),
        )


def bake(setup: Setup) -> tuple[Moment, ...]:
    """The loaf every half minute, from the start to the end of its time."""
    loaf = _Loaf(setup)
    moments = [loaf.now()]
    each = round(SAMPLE_S / STEP_S)
    for _ in range(round(setup.minutes * 60 / SAMPLE_S)):
        for _ in range(each):
            loaf.step()
        moments.append(loaf.now())
    return tuple(moments)
