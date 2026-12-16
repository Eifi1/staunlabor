"""The coin sorter, checked: the lift on the copper coin against Reitz's lift on
a dipole over a thin plate, as Kraftmakher quotes it; the copper coin's speed
against the drag summed along the run step by step; the cupronickel coin at a
slow sweep against the drag's slow limit; and the slow sweep's speeds of
aluminium and cupronickel against copper's, from the tables' resistivities and
densities.

The magnet's moment, its depth under the coin, the coins' masses and every
metal's numbers are worked out here again from the module's sizes and the
tables' values, written out; only the assumed build (the magnet's size and
remanence, the track, the disc) is the page's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eddy_sorter as engine

_KRAFTMAKHER_CITE = "Y. Kraftmakher, “Maglev for students”, European Journal of Physics 29, 663–669 (2008)"
_KRAFTMAKHER_URL = "https://doi.org/10.1088/0143-0807/29/4/001"
_REITZ_LIFT = Source(
    cite=f"{_KRAFTMAKHER_CITE}, §2, eqs. (1)–(3), quoting Reitz (1970)",
    url=_KRAFTMAKHER_URL,
    quote="Reitz [6] considered a magnetic dipole (a magnet or a current-carrying coil) moving with velocity v at "
    "fixed height h above a plate of conductivity σ and thickness d. … The penetration of the magnetic field into "
    "the plate is characterized by the parameter w = 2/µ0σd, which has the dimensions of a velocity. … A magnetic "
    "dipole of moment m oriented vertically was considered constructed of two monopoles. For the dipole, the lift "
    "force is F_L = (3µ0m²/32πh⁴)[1 − w/(v² + w²)^1/2]. (2) In both cases, the lift-to-drag ratio equals "
    "F_L/F_D = (v/w). (3)",
)
_REITZ = Source(
    cite="J. R. Reitz, “Forces on Moving Magnets due to Eddy Currents”, Journal of Applied Physics 41, "
    "2067–2071 (1970), the abstract",
    url="https://doi.org/10.1063/1.1659166",
    quote="A magnet or a current-carrying coil, moving with constant velocity above a conducting plate, will "
    "experience magnetic lift and drag forces from the eddy currents induced in the plate. The lift and drag forces "
    "are calculated for various coil geometries on the assumption that the conducting plate is thin. For this model, "
    "the lift at high speeds approaches the force between the coil and its ``image'' located directly below it, and "
    "the drag force falls off as (velocity)−1. The ratio of lift to drag is found to be independent of coil geometry",
)
_MAGNET = Source(
    cite=f"{_KRAFTMAKHER_CITE}, §3",
    url=_KRAFTMAKHER_URL,
    quote="We use a cylindrical NdFeB permanent magnet, 18 mm in diameter and 18 mm in height, magnetized along "
    "the axis of the cylinder up to about 1.3 T.",
)
_EDDY = Source(
    cite="Wikipedia, “Eddy current”, §Repulsive effects and levitation",
    url="https://en.wikipedia.org/wiki/Eddy_current",
    quote="Ferrous metals cling to the magnet, and aluminum (and other non-ferrous conductors) are forced away from "
    "the magnet; this can separate a waste stream into ferrous and non-ferrous scrap metal. With a very strong "
    "handheld magnet, such as those made from neodymium, one can easily observe a very similar effect by rapidly "
    "sweeping the magnet over a coin with only a small separation.",
)
_DENSITY_TABLE = Source(
    cite="Wikipedia, “Electrical resistivity and conductivity”, §Resistivity-density product, the table",
    url="https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity",
    quote="a material with a low resistivity–density product (or equivalently a high conductivity/density ratio) is "
    "desirable. … Material | Resistivity (nΩ·m) | … | Density (g/cm³) | … Aluminium | 26.50 | … | 2.70 | … Copper | "
    "16.78 | … | 8.96 | … Silver | 15.87 | … | 10.49",
)
_CUPRONICKEL = Source(
    cite="Wikipedia, “Cupronickel”, table “Properties of some Cu–Ni alloys”, the 70–30 alloy (C71500)",
    url="https://en.wikipedia.org/wiki/Cupronickel",
    quote="Alloy UNS No. | Common name | … | Density g/cm³ | … | Electrical resistivity μOhm·cm … C71500 | 70–30 | "
    "Cu70Ni30 | 29–33 | 0.4–1.0 | 1 | Balance | 8.95 | 1170–1240 | 377 | 29 | 16 | 34",
)
_SWISSMINT = Source(
    cite="Swissmint, Prägeprogramm der Umlaufmünzen 2024",
    url="https://www.swissmint.ch/dam/fr/sd-web/S1E5wjBIGr0H/2024-praegeprogramm-umlaufmuenzen-dfie.pdf",
    quote="Nominalwert … Legierung … 5.00 Cu 75 - Ni 25 … 2.00 Cu 75 - Ni 25 … 1.00 Cu 75 - Ni 25 … 0.50 Cu 75 - "
    "Ni 25 … 0.20 Cu 75 - Ni 25 … 0.10 Cu 75 - Ni 25 … 0.05 Cu 92 - Al 6 - Ni 2",
)
_SNB = Source(
    cite="Schweizerische Nationalbank, Münzen, die 20-Rappen-Münze",
    url="https://www.snb.ch/de/the-snb/mandates-goals/cash/coins",
    quote="Die 20-Rappen-Münze … Legierung: Kupfer 75% / Nickel 25% Durchmesser: 21,05 mm Gewicht: 4,00 g "
    "Dicke: 1,65 mm Randprägung: glatt",
)

#: The magnetic constant, N/A² (CODATA 2022), written out again.
MU0 = 1.25663706127e-6
#: The tables' resistivities, Ω·m, and densities, kg/m³.
COPPER = (16.78e-9, 8960.0)
ALUMINIUM = (26.50e-9, 2700.0)
CUPRONICKEL = (34e-8, 8950.0)

#: The slowest sweep the page has, m/s.
_SLOW = engine.SWEEP_MIN_M_S

#: Runge–Kutta steps along the run: the drag changes smoothly with the
#: relative speed, and 2000 steps leave the sum some 10⁻¹⁴ off.
_STEPS = 2000


def _moment() -> float:
    """``m = B_r·V/μ₀``, the cylinder's volume from its size."""
    return engine.REMANENCE_T * math.pi * engine.MAGNET_DIAMETER_M**2 / 4 * engine.MAGNET_HEIGHT_M / MU0


def _height() -> float:
    """The dipole at the magnet's middle, the plate at the coin's."""
    return engine.MAGNET_HEIGHT_M / 2 + engine.TRACK_M + engine.COIN_THICKNESS_M / 2


def _image() -> float:
    """Kraftmakher's eq. (2) without its bracket: ``3μ₀m²/(32πh⁴)``."""
    return 3 * MU0 * _moment() ** 2 / (32 * math.pi * _height() ** 4)


def _w(resistivity: float) -> float:
    """``w = 2/(μ₀σd)``, the conductivity the resistivity's inverse."""
    return 2 / (MU0 * (1 / resistivity) * engine.COIN_THICKNESS_M)


def _mass(density: float) -> float:
    a = engine.COIN_DIAMETER_M / 2
    return density * math.pi * a * a * engine.COIN_THICKNESS_M


def _lift(resistivity: float, v: float) -> float:
    """Eq. (2) as printed."""
    w = _w(resistivity)
    return _image() * (1 - w / (v * v + w * w) ** 0.5)


def _drag(resistivity: float, v: float) -> float:
    """Eq. (3): ``F_D = F_L·w/v``."""
    return _lift(resistivity, v) * _w(resistivity) / v


def _run_speed(metal: tuple[float, float], v: float) -> float:
    """The coin's speed after the magnet's axis has run one diameter under it:
    ``m·du/ds = F_D(v − u)/(v − u)``, stepped along ``s`` by classical
    Runge–Kutta, the drag from eqs. (2)–(3) at the relative speed."""
    resistivity, density = metal
    m = _mass(density)
    h = engine.COIN_DIAMETER_M / _STEPS

    def rate(u: float) -> float:
        rel = v - u
        return _drag(resistivity, rel) / (m * rel)

    u = 0.0
    for _ in range(_STEPS):
        k1 = rate(u)
        k2 = rate(u + h / 2 * k1)
        k3 = rate(u + h / 2 * k2)
        k4 = rate(u + h * k3)
        u += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return u


def _slow_hand(metal: tuple[float, float]) -> float:
    """The drag's slow limit, eq. (2)'s bracket to first order, ``v²/(2w²)``,
    times eq. (3)'s ``w/v``: ``F_I·v/(2w)``, for the run's time ``2a/v``."""
    resistivity, density = metal
    a = engine.COIN_DIAMETER_M / 2
    return _image() * _SLOW / (2 * _w(resistivity)) * (2 * a / _SLOW) / _mass(density)


def _page(coin: str, sweep: float) -> engine.CoinFigures:
    shown = engine.figures(engine.Sorter(sweep_m_s=sweep))
    return next(c for c in shown.coins if c.name == coin)


def _per_density(metal: tuple[float, float]) -> float:
    resistivity, density = metal
    return 1 / (resistivity * density)


def _ratio_page(fast: str, slow: str) -> float:
    a, b = _page(fast, _SLOW).slow_m_s, _page(slow, _SLOW).slow_m_s
    assert a is not None and b is not None
    return a / b


def _measured(coin: str, sweep: float, field: str) -> float:
    value = getattr(_page(coin, sweep), field)
    assert value is not None
    return value


CASES: tuple[Case, ...] = (
    Case(
        key="lift",
        unit="N",
        expected=lambda: _lift(COPPER[0], engine.SWEEP_M_S),
        measured=lambda: _measured("copper", engine.SWEEP_M_S, "lift_n"),
        tolerance=1e-12,
        sources=(_REITZ_LIFT, _REITZ, _MAGNET, _DENSITY_TABLE),
        setting={"coin": "copper", "sweep_m_s": engine.SWEEP_M_S},
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: _run_speed(COPPER, engine.SWEEP_M_S),
        measured=lambda: _measured("copper", engine.SWEEP_M_S, "speed_m_s"),
        # The page's speed is the run's closed form, halved to the last bit;
        # the hand's steps leave some 10⁻¹⁴.
        tolerance=1e-9,
        sources=(_REITZ_LIFT, _REITZ, _EDDY),
        derived=True,
        setting={"coin": "copper", "sweep_m_s": engine.SWEEP_M_S},
    ),
    Case(
        key="slow",
        unit="m/s",
        expected=lambda: _slow_hand(CUPRONICKEL),
        measured=lambda: _measured("cupronickel", _SLOW, "speed_m_s"),
        # What the slow limit leaves out is (3/4)(v/w)² of it, 1.7·10⁻⁴ at
        # 5 m/s for cupronickel's w of 328 m/s.
        tolerance=1e-3,
        sources=(_REITZ_LIFT, _CUPRONICKEL, _SWISSMINT, _SNB),
        derived=True,
        setting={"coin": "cupronickel", "sweep_m_s": _SLOW},
    ),
    Case(
        key="aluminium",
        unit="",
        expected=lambda: _per_density(ALUMINIUM) / _per_density(COPPER),
        measured=lambda: _ratio_page("aluminium", "copper"),
        tolerance=1e-12,
        sources=(_DENSITY_TABLE, _REITZ_LIFT),
        setting={"coin": "aluminium", "sweep_m_s": _SLOW},
    ),
    Case(
        key="cupronickel",
        unit="",
        expected=lambda: _per_density(COPPER) / _per_density(CUPRONICKEL),
        measured=lambda: _ratio_page("copper", "cupronickel"),
        tolerance=1e-12,
        sources=(_CUPRONICKEL, _DENSITY_TABLE, _SWISSMINT, _SNB),
        setting={"coin": "cupronickel", "sweep_m_s": _SLOW},
    ),
)
