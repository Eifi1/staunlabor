"""Glass from sand: what soda and lime do to the network of sand, how tough the melt is at a furnace's heat, and
how a lump of it sinks under its own weight.

Sand is silica, and silica melts at 1723 °C (U.S. Geological Survey, Bulletin 1144-D, scale of 1948). Even
then it hardly flows. The page puts soda to it, then lime, and warms a lump 10 cm high.

**The network** (:func:`figures`, ``broken_share``). In silica every silicon atom is joined to four others, each time
over one oxygen atom: two bridges for each silicon. An Na₂O or CaO brings an oxygen atom of its own and turns one
bridge into two loose ends. So of ``2·s`` bridges ``n + c`` are open, with ``s``, ``n``, ``c`` the shares of SiO₂,
Na₂O and CaO in mol%. Counted here; it holds while each silicon keeps most of its bridges.

**How tough the melt is** (:func:`log_viscosity`). *Silica*: an Arrhenius line, measured from 1000 to 2300 °C (Mauro,
Kurkjian, Gupta and Kob, arXiv:2108.09487, table II, sample LA, drawn fibres). *With soda and lime*: A. Fluegel's
statistical model of 2200 published measurements (Glass Technol. 48, 2007, 13, tables 4 to 6): the three temperatures
at which the viscosity is 10^1.5, 10^6.6 and 10^12 Pa·s, each a polynomial in the shares, and through these three
points the Vogel-Fulcher-Tammann equation ``log₁₀ η = A + B/(T − T₀)``. The model needs at least 12.9 mol% of soda
and lime together; between it and pure silica the page has nothing to show.

**The lump** (:func:`figures`). A round lump of ``H`` = 10 cm that slides freely on its base: a slice with the
height ``y`` of glass above it carries ``ρgy``, answers with three times its viscosity (Trouton's ratio), and grows in
area by the share ``ρgyt/(3η)``. With ``K = ρgHt/(3η)`` the height is ``H·ln(1 + K)/K``. Derived here, as the old pane's
(``glass_transition``). At a foot three times as wide it meets the wall of its tray and is a pool.

**Left out:** the warming: the lump is as hot as the furnace all through from the first instant, where a real one of this size takes
of the order of an hour; how long the grains take to dissolve, bubbles and their removal, inertia (no lump falls faster than
freely), surface tension, friction on the tray, that a glass may crystallise when held warm, how fast water attacks
which glass, and the magnesia and alumina of real window glass.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

RECIPES = ("sand", "soda", "glass")
#: How long the lump stays in the furnace, s.
SPANS_S = {"second": 1.0, "minute": 60.0, "hour": 3600.0, "day": 86400.0}
#: The sliders' ends: soda and lime in mol% of the glass, the furnace in °C.
SODA = (13.0, 30.0)
LIME = (5.0, 15.0)
TEMPERATURE = (400.0, 1800.0)

#: Silica's crystals melt here, °C.
SAND_MELTS_C = 1723.0
#: Silica's viscosity: the power of ten at boundless heat, Pa·s, and the barrier, J/mol.
SILICA_LOG = -8.60
SILICA_J_MOL = 587_400.0
GAS_J_MOL_K = 8.314462618
ZERO_C = 273.15

#: The fixed points of a glass, powers of ten of Pa·s: thin enough to melt and clear, to be worked, soft, and stiff.
MELTING_LOG = 1.0
WORKING_LOG = 3.0
SOFTENING_LOG = 6.6
STIFF_LOG = 12.0
#: Fluegel's three powers of ten, and for each the coefficients of 1, n, n², n³, c, c², n·c (n soda, c lime, mol%), °C.
ISOKOM_LOGS = (1.5, 6.6, 12.0)
ISOKOMS = (
    (1824.497, -30.610, 0.27887, 0.0, -17.453, 0.12038, 0.19254),
    (939.479, -19.051, 0.32209, -0.002080, -1.791, 0.0, 0.09392),
    (624.829, -12.854, 0.35785, -0.004179, 6.840, -0.08269, -0.10283),
)

#: The lump: its height and radius, m; the density of quartz glass and of a glass with soda, kg/m³.
HEIGHT_M = 0.1
RADIUS_M = 0.05
SILICA_KG_M3 = 2200.0
GLASS_KG_M3 = 2500.0
G_M_S2 = 9.81
#: The tray's radius over the lump's, and the slices of the lump's outline.
TRAY = 3.0
SLICES = 20

#: Molar masses, g/mol.
SIO2_G = 60.084
NA2O_G = 61.979
CAO_G = 56.077
CO2_G = 44.009


@dataclass(frozen=True)
class Setup:
    recipe: str = "sand"
    soda: float = 13.0
    lime: float = 10.0
    temperature_c: float = 1400.0
    span: str = "minute"

    def __post_init__(self) -> None:
        if self.recipe not in RECIPES:
            raise ValueError(f"the recipe is one of {', '.join(RECIPES)}")
        if self.span not in SPANS_S:
            raise ValueError(f"the time is one of {', '.join(SPANS_S)}")
        for name, value, (low, high) in (
            ("the soda, mol%,", self.soda, SODA),
            ("the lime, mol%,", self.lime, LIME),
            ("the temperature, °C,", self.temperature_c, TEMPERATURE),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class GlassFigures:
    #: "grains" (sand that has not melted), "stiff" (above 10^12 Pa·s), "lump" (it sinks) or "pool" (it met the tray's wall).
    state: str
    log_viscosity: float
    #: Where the glass gets soft, can be worked, and is thin enough to melt and clear, °C.
    softens_c: float
    works_c: float
    melts_c: float
    #: The share of silica's bridges that are open, and the carbon dioxide that soda and lime gave off, g per kg of glass.
    broken_share: float
    co2_g_per_kg: float
    #: How high the lump is after the time, m, and how long until it is half as high, s; None while nothing flows.
    height_m: float
    half_s: float | None
    #: The lump's side from its top to its foot: the height above the tray and the radius, m. Empty for a pool.
    outline: list[tuple[float, float]]


def shares(setup: Setup) -> tuple[float, float]:
    """The soda and the lime that are in, mol%."""
    if setup.recipe == "sand":
        return 0.0, 0.0
    return setup.soda, setup.lime if setup.recipe == "glass" else 0.0


def _curve(soda: float, lime: float) -> tuple[float, float, float]:
    """The equation's A, B in °C and T₀ in °C through the model's three points."""
    powers = (1.0, soda, soda**2, soda**3, lime, lime**2, soda * lime)
    thin, soft, stiff = (sum(b * x for b, x in zip(row, powers, strict=True)) for row in ISOKOMS)
    low, mid, high = ISOKOM_LOGS
    ratio = (mid - low) / (high - low) * (thin - stiff) / (thin - soft)
    t0 = (stiff - ratio * soft) / (1 - ratio)
    b = (mid - low) * (soft - t0) * (thin - t0) / (thin - soft)
    return low - b / (thin - t0), b, t0


def log_viscosity(soda: float, lime: float, temperature_c: float) -> float:
    """The power of ten of the viscosity, Pa·s; without soda, of silica alone."""
    if soda == 0:
        return SILICA_LOG + SILICA_J_MOL / (math.log(10) * GAS_J_MOL_K * (temperature_c + ZERO_C))
    a, b, t0 = _curve(soda, lime)
    return a + b / (temperature_c - t0)


def temperature_at(soda: float, lime: float, log_eta: float) -> float:
    """Where the viscosity has this power of ten, °C."""
    if soda == 0:
        return SILICA_J_MOL / (math.log(10) * GAS_J_MOL_K * (log_eta - SILICA_LOG)) - ZERO_C
    a, b, t0 = _curve(soda, lime)
    return t0 + b / (log_eta - a)


def _sunk(k: float) -> float:
    """What is left of the lump's height, as a share."""
    return math.log1p(k) / k if k > 1e-9 else 1.0


def _outline(k: float) -> list[tuple[float, float]]:
    """The lump's side, slice by slice from its top to its foot."""
    side = []
    for i in range(SLICES + 1):
        above = i / SLICES
        up = math.log((1 + k) / (1 + k * above)) / k if k > 1e-9 else 1 - above
        side.append((HEIGHT_M * up, RADIUS_M * math.sqrt(1 + k * above)))
    return side


def _half_k() -> float:
    """The K at which the lump is half as high: ln(1 + K) = K/2, by repeating it."""
    k = 2.5
    for _ in range(60):
        k = 2 * math.log1p(k)
    return k


def figures(setup: Setup, share: float = 1.0) -> GlassFigures:
    """Everything the page shows, ``share`` of the time gone."""
    if not 0 <= share <= 1:
        raise ValueError("the share of the time is 0 to 1")
    soda, lime = shares(setup)
    silica = 100 - soda - lime
    log_eta = log_viscosity(soda, lime, setup.temperature_c)
    # What one second adds to K, 1/s.
    pace = (GLASS_KG_M3 if soda else SILICA_KG_M3) * G_M_S2 * HEIGHT_M / (3 * 10**log_eta)
    grains = soda == 0 and setup.temperature_c < SAND_MELTS_C
    stands = grains or log_eta > STIFF_LOG
    k = 0.0 if stands else pace * SPANS_S[setup.span] * share
    pool = k >= TRAY**2 - 1
    state = "grains" if grains else "stiff" if stands else "pool" if pool else "lump"
    return GlassFigures(
        state=state,
        log_viscosity=log_eta,
        softens_c=temperature_at(soda, lime, SOFTENING_LOG),
        works_c=temperature_at(soda, lime, WORKING_LOG),
        melts_c=temperature_at(soda, lime, MELTING_LOG),
        broken_share=(soda + lime) / (2 * silica),
        co2_g_per_kg=1000 * (soda + lime) * CO2_G / (silica * SIO2_G + soda * NA2O_G + lime * CAO_G),
        height_m=HEIGHT_M / TRAY**2 if pool else HEIGHT_M * _sunk(k),
        # Nothing sinks faster than it falls freely: half the lump's height in √(H/g).
        half_s=None if stands else max(_half_k() / pace, math.sqrt(HEIGHT_M / G_M_S2)),
        outline=[] if pool else _outline(k),
    )
