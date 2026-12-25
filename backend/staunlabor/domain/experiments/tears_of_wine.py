"""Wine that climbs its glass and weeps back down (the page ``wineglass``).

A thin film of wine stands on the glass above the wine. Alcohol leaves it faster than it leaves the deep wine, water is
left, and water's surface pulls harder: the skin of the film is drawn upwards and takes the liquid along. At the upper
edge it gathers in a ridge, and the ridge falls apart into tears. James Thomson explained it in 1855 (Hosoi and Bush,
J. Fluid Mech. 442, 217, 2001, tell it). The model is the balance of Venerus and Nieto Simavilla (Sci. Rep. 5, 16162,
2015) for the stretch between wine and ridge, worked out again here because their formulas are pictures in the text read.

**The film** (:func:`figures`). On a wall ``α`` steep a film ``h`` thick, pulled at its skin with ``τ`` (N/m²) and
downwards by ``G = ρ·g·sin α``, runs on average at ``v = τ·h/(2μ) − G·h²/(3μ)`` (Dukler, Ji, Falcon and Bertozzi,
arXiv:1909.09898, eq. 3, for an even film), its skin at ``τ·h/μ − G·h²/(2μ)``. Climbing takes ``τ > ⅔·G·h``.

**The pull makes itself.** ``F`` kg of alcohol leave a square metre a second. On its way up the film gets weaker by
``w′ = −F·(1 − w)/(ρ·h·v)`` and, as evaporating takes heat, colder by ``T′ = −F·L/(c·ρ·h·v)`` per metre; both raise the
surface tension, ``τ = S/(h·v)`` with ``S = F/ρ·[−γ_w·(1 − w) + γ_T·L/c]``. A slow film gets a steep difference, a fast
one a slight one. Put together, ``v² + V·v = S/(2μ)``, where ``V = G·h²/(3μ)`` is how fast the film runs down by itself:
``v = √(V²/4 + S/(2μ)) − V/2``. With a lid on, ``F = 0`` and the film runs down with ``V``.

**What evaporates** (:func:`evaporation`). Through ``ℓ`` of still air: ``F = D·c/ℓ`` with the vapour ``c`` over the
liquid, van Laar's activity (:mod:`distillation`, there for the boiling mixture, used at 25 °C) times the share of the
molecules times ethanol's vapour pressure. ``ℓ`` = 10 mm follows the paper's estimate (a Sherwood number of about 1 on a
film some 10 mm high).

**The liquid.** Density, tension and viscosity of ethanol in water: table 1 of de Goede, Laan, de Bruin and Bonn, Langmuir
34, 5163 (2018), straight between its rows; the tension by a curve with two numbers fitted here, within 0.5 mN/m of every
row, because its slope is needed.

**Chosen.** The film's thickness, 30 μm, the paper's; it is set by hand here, in a glass the wine sets it itself. The
ridge's cross-section when it lets go: a circle's cap of radius 1.5 mm that meets the glass at 30° (the angle is the paper's
assumption, the radius is read off its photograph, tears some 14 mm apart on a picture 30 mm wide). The spacing of the tears is
Rayleigh's for a jet of that radius, 9.02 times it, as the paper has it. Water's own evaporation and the heat that glass
and air give back are left out: the cooling comes out more than three times the 100 K a metre the paper filmed. Left out
too: the curved foot of the film, how the ridge holds and how fast a tear slides, sugar and all else in wine.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.distillation import LIQUIDS, eagerness

#: Free fall, m/s²; the gas constant, J/(mol·K); the room, °C, K and Pa.
G0 = 9.80665
GAS = 8.314
ROOM_C = 25.0
ROOM_K = 298.15
AIR_PA = 101_325.0
#: Ethanol by weight, per cent, then density, kg/m³, surface tension, mN/m, and viscosity, mPa·s: Langmuir 34, 5163, table 1.
LIQUID: tuple[tuple[float, float, float, float], ...] = (
    (0.0, 997.0, 72.0, 0.89),
    (5.0, 989.0, 56.4, 1.23),
    (10.0, 981.9, 48.1, 1.50),
    (15.0, 975.3, 42.7, 1.82),
    (20.0, 968.7, 38.0, 2.14),
    (40.0, 935.3, 30.2, 2.85),
    (60.0, 891.1, 26.2, 2.55),
    (80.0, 843.6, 23.8, 1.88),
    (100.0, 789.3, 21.8, 1.20),
)
#: The tension curve's two numbers, fitted here to that table.
BEND = 0.956
DIP = 0.925
#: How much the tension rises per degree colder, N/(m·K): chosen, between water's 0.16 and ethanol's 0.09 mN/m.
PER_KELVIN = 1.0e-4
#: Ethanol's heat of evaporation, J/kg (42.3 kJ/mol), and the heat a kilogram of water and of ethanol takes, J/(kg·K).
LATENT = 918_000.0
WATER_CP = 4184.0
ETHANOL_CP = 2440.0
#: Ethanol's vapour spreading in air at 25 °C, m²/s (T. Shintake, arXiv:2003.12444, table 1).
SPREAD = 1.1e-5
#: The film's height, m; the ridge's radius, m, and its angle on the glass, degrees; Rayleigh's spacing in radii.
HEIGHT_M = 0.01
RIDGE_M = 0.0015
RIDGE_DEG = 30.0
RAYLEIGH = 9.02
#: The settings' ends: alcohol by volume, per cent, the wall's steepness, degrees, the film, μm, the still air, mm.
STRENGTH = (1.0, 70.0)
SLOPE = (10.0, 90.0)
FILM = (10.0, 80.0)
AIR = (2.0, 20.0)
#: The curve's step, per cent by volume, and the rounds that turn volume into weight.
CURVE_STEP = 0.5
ROUNDS = 30
#: Into how many steps the film's thickness is parted where its speed is drawn.
LAYERS = 8


@dataclass(frozen=True, slots=True)
class Glass:
    """What is in the glass, how steep its wall and how thick the film is, the still air over it, and whether it has a lid."""

    strength_pct: float = 13.0
    slope_deg: float = 45.0
    film_um: float = 30.0
    air_mm: float = 10.0
    covered: bool = False

    def __post_init__(self) -> None:
        if not STRENGTH[0] <= self.strength_pct <= STRENGTH[1]:
            raise ValueError("the wine has 1 to 70 per cent of alcohol by volume")
        if not SLOPE[0] <= self.slope_deg <= SLOPE[1]:
            raise ValueError("the wall is 10 to 90 degrees steep")
        if not FILM[0] <= self.film_um <= FILM[1]:
            raise ValueError("the film is 10 to 80 micrometres thick")
        if not AIR[0] <= self.air_mm <= AIR[1]:
            raise ValueError("the still air is 2 to 20 mm deep")


@dataclass(frozen=True, slots=True)
class WineFigures:
    #: Alcohol by weight, per cent; the surface tension, mN/m; the alcohol that leaves, g/(m²·s).
    mass_pct: float
    tension_mn_m: float
    evaporation_g_m2_s: float
    #: The pull at the skin and the pull it takes to climb, Pa, and to move the skin upwards at all.
    stress_pa: float
    need_pa: float
    skin_need_pa: float
    #: The part of the pull that comes of the cooling, 0 to 1.
    cooling_share: float
    #: How much weaker, percentage points by weight, and colder, K, the film gets on a centimetre.
    weaker_pct_cm: float
    colder_k_cm: float
    #: The film's mean speed and its skin's, mm/s, upwards positive; how much of it, from the glass, runs down, μm.
    mean_mm_s: float
    skin_mm_s: float
    back_um: float
    #: Until the film stands at its full height, and between one row of tears and the next, s: none with the lid on.
    rise_s: float | None
    every_s: float | None
    #: The tears' spacing, mm, and what one holds, mm³.
    spacing_mm: float
    tear_mm3: float


@dataclass(frozen=True, slots=True)
class Moment:
    #: How high the film stands, mm; how full the ridge is, 0 to 1; the rows of tears that have gone.
    height_mm: float
    gathered: float
    rows: int


def _row(mass_pct: float, column: int) -> float:
    """A column of the table straight between its rows."""
    at = next((i for i, row in enumerate(LIQUID[1:-1]) if mass_pct <= row[0]), len(LIQUID) - 2)
    low, high = LIQUID[at], LIQUID[at + 1]
    return low[column] + (high[column] - low[column]) * (mass_pct - low[0]) / (high[0] - low[0])


def _mass_pct(strength_pct: float) -> float:
    """Per cent by weight from per cent by volume: ``w = c·ρ_ethanol/ρ(w)``, put in again until it stands."""
    mass = strength_pct
    for _ in range(ROUNDS):
        mass = strength_pct * LIQUID[-1][1] / _row(mass, 1)
    return mass


def _molecules(mass_pct: float) -> float:
    """Ethanol's share of the molecules."""
    ours, others = mass_pct / LIQUIDS["ethanol"][4], (100 - mass_pct) / LIQUIDS["water"][4]
    return ours / (ours + others)


def _tension(mass_pct: float) -> tuple[float, float]:
    """The surface tension, N/m, and how much it falls per unit of ethanol's share by weight, N/m:
    ``γ = γ_water − (1 + b·k/(1 − a·k))·x·(γ_water − γ_ethanol)``, ``k = 1 − x``."""
    x = _molecules(mass_pct)
    k = 1 - x
    span = (LIQUID[0][2] - LIQUID[-1][2]) / 1000
    bent = 1 - BEND * k
    fall_per_x = span * (1 + DIP * k / bent - x * DIP / bent**2)
    water, ethanol, share = LIQUIDS["water"][4], LIQUIDS["ethanol"][4], mass_pct / 100
    x_per_w = water * ethanol / (share * water + (1 - share) * ethanol) ** 2
    return LIQUID[0][2] / 1000 - span * (1 + DIP * k / bent) * x, fall_per_x * x_per_w


def evaporation(mass_pct: float, air_mm: float) -> float:
    """``F = D·c/ℓ``: the alcohol that leaves a liquid ``mass_pct`` strong through ``air_mm`` of still air, kg/(m²·s)."""
    a, b, c, atmosphere, molar = LIQUIDS["ethanol"]
    alone = 10 ** (a - b / (c + ROOM_C)) / atmosphere * AIR_PA
    pressure = _molecules(mass_pct) * eagerness("spirit", mass_pct)[0] * alone
    return SPREAD * pressure * molar / 1000 / (GAS * ROOM_K) / (air_mm / 1000)


def figures(glass: Glass) -> WineFigures:
    """The page's numbers for a glass: the balance of the pull at the skin, the weight and the viscosity."""
    mass = _mass_pct(glass.strength_pct)
    share, h = mass / 100, glass.film_um * 1e-6
    density, viscosity = _row(mass, 1), _row(mass, 3) / 1000
    weight = density * G0 * math.sin(math.radians(glass.slope_deg))
    tension, fall = _tension(mass)
    leaves = 0.0 if glass.covered else evaporation(mass, glass.air_mm)
    per_kelvin = LATENT / (WATER_CP * (1 - share) + ETHANOL_CP * share)
    of_strength, of_cold = fall * (1 - share), PER_KELVIN * per_kelvin
    pull = leaves / density * (of_strength + of_cold)
    down = weight * h * h / (3 * viscosity)
    mean = -down if glass.covered else math.sqrt(down * down / 4 + pull / (2 * viscosity)) - down / 2
    stress = 0.0 if glass.covered else pull / (h * mean)
    # What leaves over what comes up: the share of the film lost on a metre of its way.
    lost = 0.0 if glass.covered else leaves / (density * h * mean)
    angle = math.radians(RIDGE_DEG)
    ridge = RIDGE_M**2 * (angle - math.sin(angle) * math.cos(angle))
    spacing = RAYLEIGH * RIDGE_M
    return WineFigures(
        mass_pct=mass,
        tension_mn_m=1000 * tension,
        evaporation_g_m2_s=1000 * leaves,
        stress_pa=stress,
        need_pa=2 * weight * h / 3,
        skin_need_pa=weight * h / 2,
        cooling_share=of_cold / (of_strength + of_cold),
        weaker_pct_cm=lost * (1 - share),
        colder_k_cm=lost * per_kelvin / 100,
        mean_mm_s=1000 * mean,
        skin_mm_s=1000 * (stress * h - weight * h * h / 2) / viscosity,
        back_um=1e6 * min(h, max(0.0, 2 * (h - stress / weight))),
        rise_s=None if glass.covered else HEIGHT_M / mean,
        every_s=None if glass.covered else ridge / (h * mean),
        spacing_mm=1000 * spacing,
        tear_mm3=1e9 * ridge * spacing,
    )


def profile(glass: Glass) -> tuple[tuple[float, float], ...]:
    """The speed through the film: how far from the glass, μm, and how fast there, mm/s, upwards positive,
    ``u(y) = y·(τ − G·h + G·y/2)/μ``."""
    f = figures(glass)
    whole = 1.5 * f.need_pa
    viscosity = _row(f.mass_pct, 3)
    shares = [i / LAYERS for i in range(LAYERS + 1)]
    return tuple(
        (glass.film_um * s, glass.film_um * s * (f.stress_pa - whole + whole * s / 2) / viscosity) for s in shares
    )


def curve(glass: Glass) -> tuple[tuple[float, float], ...]:
    """The mean speed, mm/s, over the strength, per cent by volume, without a lid, all else as in ``glass``."""
    steps = round((STRENGTH[1] - STRENGTH[0]) / CURVE_STEP)
    strengths = [STRENGTH[0] + i * CURVE_STEP for i in range(steps + 1)]
    return tuple((s, figures(replace(glass, strength_pct=s, covered=False)).mean_mm_s) for s in strengths)


def course(glass: Glass, seconds: float) -> Moment:
    """The film ``seconds`` after it began: climbing to its full height, then filling the ridge, which lets a row of tears
    go each time it is full; under a lid, the film that stood there running down."""
    if not 0 <= seconds < math.inf:
        raise ValueError("a time is naught or more")
    f = figures(glass)
    way = 1000 * HEIGHT_M
    if f.rise_s is None or f.every_s is None:
        return Moment(max(0.0, way + f.mean_mm_s * seconds), 0.0, 0)
    if seconds < f.rise_s:
        return Moment(f.mean_mm_s * seconds, 0.0, 0)
    full = (seconds - f.rise_s) / f.every_s
    return Moment(way, full % 1.0, math.floor(full))
