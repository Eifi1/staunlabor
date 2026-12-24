"""The particle that goes through the earth (the page ``neutrino``): how a tank of water catches a few of the sun's
neutrinos a day out of the 65 thousand million that go through every square centimetre each second.

**The crowd** (:func:`sun_flux`). Four protons become a helium nucleus, two neutrinos and 26.73 MeV, of which the
neutrinos of the commonest branch keep 0.59 (Wikipedia, "Proton–proton chain"). So the sunlight above the air, 1361 W/m²,
tells the number: ``Φ = 2S/(Q − Q_ν)``. Most of them carry little: the first step's (``pp``) at most 0.42 MeV. The tank
sees only the rare fast ones of boron-8, 5.25 million per cm² and second as SNO counted them, all kinds together.

**The strike** (:func:`electron_cm2`). A neutrino knocks an electron forward. The chance is the Particle Data Group's
formula (2023, eq. 10.24) with its couplings (table 10.3), integrated in closed form over the electron's energy from the
least the tank can see. For the other two kinds, muon and tau, it is six to seven times smaller. Averaged over boron's
spectrum (Bahcall and others 1996, table I, every half MeV, straight lines between) by the trapezoidal rule.

**The change** (:func:`figures`). On the way out of the sun most electron neutrinos become the other kinds; 0.340 of the
fast ones still are electron neutrinos (SNO 2005), taken as the same at every energy.

**The day.** ``flux × electrons × mean cross-section × time``. Hits come one by one and independently, so an hour's
number is Poisson's, drawn by inversion from Mulberry32.

**The wall** (:func:`wall`). In matter a neutrino bounces off a whole nucleus more often than off an electron:
``σ = G_F²·Q_W²·E²/4π`` with ``Q_W = N − Z(1 − 4 sin²θ_W)`` (Freedman's coherent scattering; Wikipedia's differential
formula integrated here). That leaves no light in a tank, but it counts for a wall of lead or for the earth, a ball of one
density and McDonough's eight commonest elements, crossed through its middle.

**What it leaves out.** The tank's blurred energies, its efficiency and the background, which hides the hits below
3.5 MeV; radiative corrections (two per cent); the change's dependence on energy and on day and night; the ellipse of the
earth's orbit; the sun's other neutrinos (hep in the tank, pep and the CNO cycle's in the wall); beryllium's second line;
the nuclear form factor; the earth's dense core.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.stroop_effect import draw

Change = Literal["measured", "none"]
CHANGES: tuple[Change, ...] = ("measured", "none")
Kind = Literal["electron", "other"]
Sort = Literal["common", "line", "fast"]
#: Elements: share of the mass, protons, mean neutrons, molar mass.
Matter = tuple[tuple[float, int, float, float], ...]

#: Fermi's constant (MeV⁻²), ħc (MeV·cm), the electron's rest energy (MeV), a MeV in joules.
FERMI_MEV2 = 1.1663787e-11
HBARC_MEV_CM = 1.973269804e-11
ELECTRON_MEV = 0.51099895
MEV_J = 1.602176634e-13
AVOGADRO = 6.02214076e23
#: The couplings of a muon or tau neutrino to the electron; an electron neutrino's are one more each (PDG 2023).
VECTOR = -0.0397
AXIAL = -0.5064
#: sin²θ_W, as the nucleus's weak charge has it (Wikipedia, "Weinberg angle").
WEINBERG = 0.2312

#: The sunlight above the air (W/m²), and what a helium nucleus gives, with the neutrinos' part (MeV).
SUNLIGHT_W_M2 = 1361.0
HELIUM_MEV = 26.732
NEUTRINO_MEV = 0.59
#: The fluxes, per cm² and second: the first step's and beryllium's (Wikipedia, "Solar neutrino"), boron's (SNO).
FLUX: dict[Sort, float] = {"common": 6.1e10, "line": 4.99e9, "fast": 5.25e6}
#: The most a pp neutrino carries, and beryllium's one energy (MeV).
PP_MOST_MEV = 0.420
LINE_MEV = 0.862
#: The share of boron's neutrinos that arrive as electron neutrinos (SNO 2005: 0.340 ± 0.023 and more).
SURVIVE = 0.340
#: Boron-8's spectrum, per MeV, at 0, 0.5, 1 … 16 MeV (Bahcall and others 1996, table I).
BORON = (0.0, 0.003775, 0.01302, 0.02584, 0.040733, 0.056509, 0.072206, 0.087038, 0.100374, 0.111742, 0.120793)
BORON += (0.127287, 0.131085, 0.132155, 0.130555, 0.126423, 0.119968, 0.111468, 0.101261, 0.089731, 0.077308)
BORON += (
    0.06446,
    0.05167,
    0.039435,
    0.02824,
    0.018544,
    0.010741,
    0.005138,
    0.001843,
    0.000478,
    9.6e-05,
    1.4e-05,
    1e-06,
)
BORON_STEP_MEV = 0.5
#: Trapezia in each half MeV, and across the pp spectrum.
_PARTS = 5
_PP_PARTS = 200

#: Water: electrons in a molecule and its molar mass.
WATER_ELECTRONS = 10
WATER_G_MOL = 18.015
#: Lead: protons, mean neutrons, molar mass, density (g/cm³).
LEAD: Matter = ((1.0, 82, 125.2, 207.2),)
LEAD_G_CM3 = 11.34
#: The earth's commonest elements: share of the mass, protons, neutrons, molar mass (McDonough, after Wikipedia).
EARTH: Matter = (
    (0.321, 26, 30, 55.845),
    (0.301, 8, 8, 15.999),
    (0.151, 14, 14, 28.085),
    (0.139, 12, 12, 24.305),
    (0.029, 16, 16, 32.06),
    (0.018, 28, 30, 58.693),
    (0.015, 20, 20, 40.078),
    (0.014, 13, 14, 26.982),
)
EARTH_G = 5.97e27
EARTH_CM = 6.371e8
LIGHT_YEAR_CM = 9.4607304725808e17

#: The bounds: tonnes of water, the least energy of an electron that is seen (MeV), a seed, the hours of a run.
WATER_T = (100.0, 200_000.0)
LEAST_MEV = (0.0, 14.0)
MOST_HOURS = 720
_MOST_SEED = 2**32 - 1
EXHIBIT_SEED = 1987
_DAY_S = 86_400


@dataclass(frozen=True)
class Setup:
    #: The water that counts, tonnes: Super-Kamiokande's innermost 22,500.
    water_t: float = 22_500.0
    #: The least energy a struck electron must have to be seen, MeV.
    least_mev: float = 3.5
    #: Whether the neutrinos change their kind on the way, as measured, or none does.
    change: Change = "measured"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.water_t) and WATER_T[0] <= self.water_t <= WATER_T[1]):
            raise ValueError("the tank holds 100 to 200,000 tonnes of water")
        if not (math.isfinite(self.least_mev) and LEAST_MEV[0] <= self.least_mev <= LEAST_MEV[1]):
            raise ValueError("the least energy seen is naught to 14 MeV")
        if self.change not in CHANGES:
            raise ValueError("the neutrinos change as measured, or none does")


def sun_flux() -> float:
    """``Φ = 2S/(Q − Q_ν)``: all the sun's neutrinos through a square centimetre each second."""
    return 2 * SUNLIGHT_W_M2 / ((HELIUM_MEV - NEUTRINO_MEV) * MEV_J) / 1e4


def electron_cm2(energy_mev: float, kind: Kind, least_mev: float = 0.0) -> float:
    """The cross-section, cm², for a neutrino to give one electron at least ``least_mev``: the PDG's ``dσ/dy`` with
    ``y = T/E``, integrated from ``least/E`` to ``1/(1 + m/2E)``."""
    if energy_mev <= 0:
        return 0.0
    more = 1 if kind == "electron" else 0
    vector, axial = VECTOR + more, AXIAL + more
    low, high = least_mev / energy_mev, 1 / (1 + ELECTRON_MEV / (2 * energy_mev))
    if low >= high:
        return 0.0
    left, right, mixed = (vector + axial) ** 2, (vector - axial) ** 2, vector**2 - axial**2

    def whole(y: float) -> float:
        return left * y - right * (1 - y) ** 3 / 3 - mixed * ELECTRON_MEV / energy_mev * y * y / 2

    strength = FERMI_MEV2**2 * ELECTRON_MEV * energy_mev / (2 * math.pi) * HBARC_MEV_CM**2
    return strength * (whole(high) - whole(low))


def _boron() -> list[tuple[float, float]]:
    """Boron's spectrum as energies and weights that add up to one."""
    steps = _PARTS * (len(BORON) - 1)
    points = []
    for i in range(steps + 1):
        at = min(len(BORON) - 2, i // _PARTS)
        part = i / _PARTS - at
        weight = BORON[at] * (1 - part) + BORON[at + 1] * part
        points.append((i * BORON_STEP_MEV / _PARTS, weight / 2 if i == steps else weight))
    total = sum(w for _, w in points)
    return [(e, w / total) for e, w in points]


def _common() -> list[tuple[float, float]]:
    """The first step's spectrum, the allowed shape ``E²·W·p`` with the positron's energy ``W`` and momentum ``p``."""
    points = []
    for i in range(1, _PP_PARTS):
        energy = PP_MOST_MEV * i / _PP_PARTS
        positron = PP_MOST_MEV - energy + ELECTRON_MEV
        points.append((energy, energy**2 * positron * math.sqrt(positron**2 - ELECTRON_MEV**2)))
    total = sum(w for _, w in points)
    return [(e, w / total) for e, w in points]


def spectrum(sort: Sort) -> list[tuple[float, float]]:
    """The energies, MeV, and weights of one sort of the sun's neutrinos."""
    if sort == "line":
        return [(LINE_MEV, 1.0)]
    return _common() if sort == "common" else _boron()


def mean_electron_cm2(kind: Kind, least_mev: float) -> float:
    """:func:`electron_cm2` averaged over boron's spectrum."""
    return sum(w * electron_cm2(e, kind, least_mev) for e, w in _boron())


@dataclass(frozen=True)
class NeutrinoFigures:
    #: Hits due in a day as set, and if no neutrino changed its kind.
    per_day: float
    per_day_unchanged: float
    #: The share of the hits that is left because most change.
    kept: float
    #: The flux that would give as many hits if all were electron neutrinos, per cm² and second.
    alike_flux: float
    #: Hours from one hit to the next, on average.
    wait_h: float
    #: The neutrinos of every sort that cross the water while one hits.
    through_per_hit: float
    #: How far off the sun's direction a struck electron can fly, degrees.
    widest_deg: float


def widest_deg(least_mev: float) -> float:
    """``cos θ = (1 + m/E)·√(T/(T + 2m))`` for the least electron seen and the fastest neutrino."""
    most = BORON_STEP_MEV * (len(BORON) - 1)
    cosine = (1 + ELECTRON_MEV / most) * math.sqrt(least_mev / (least_mev + 2 * ELECTRON_MEV))
    return math.degrees(math.acos(min(1.0, cosine)))


def figures(setup: Setup) -> NeutrinoFigures:
    """The page's numbers for one tank."""
    electrons = setup.water_t * 1e6 / WATER_G_MOL * AVOGADRO * WATER_ELECTRONS
    own = mean_electron_cm2("electron", setup.least_mev)
    kept = SURVIVE + (1 - SURVIVE) * mean_electron_cm2("other", setup.least_mev) / own
    unchanged = FLUX["fast"] * electrons * own * _DAY_S
    per_day = unchanged * (kept if setup.change == "measured" else 1)
    # A tank as high as it is wide, a gram of water to the cm³: seen from the side it is a square.
    side_cm = (4 * setup.water_t * 1e6 / math.pi) ** (1 / 3)
    return NeutrinoFigures(
        per_day=per_day,
        per_day_unchanged=unchanged,
        kept=kept,
        alike_flux=FLUX["fast"] * kept,
        wait_h=24 / per_day,
        through_per_hit=sun_flux() * side_cm**2 * _DAY_S / per_day,
        widest_deg=widest_deg(setup.least_mev),
    )


def hits(per_hour: float, seed: int, hour: int) -> int:
    """How many hits come in hour ``hour`` (from 0) where ``per_hour`` are due: Poisson's law, by inversion."""
    if not (math.isfinite(per_hour) and 0 <= per_hour <= 100):
        raise ValueError("naught to 100 hits are due in an hour")
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MOST_SEED:
        raise ValueError("a seed is a whole number of 32 bits")
    if isinstance(hour, bool) or not isinstance(hour, int) or not 0 <= hour < MOST_HOURS:
        raise ValueError(f"a run has {MOST_HOURS} hours")
    chance = draw(seed, hour)
    count, term = 0, math.exp(-per_hour)
    below = term
    # Never more than 400: a sum that rounds to just under one must end.
    while chance >= below and count < 400:
        count += 1
        term *= per_hour / count
        below += term
    return count


def _strikes_per_g(sort: Sort, matter: Matter) -> float:
    """The cross-section of a gram of matter, cm²/g, nuclei and electrons, for unchanged neutrinos of one sort."""
    energies = spectrum(sort)
    square = sum(w * e * e for e, w in energies)
    electron = sum(w * electron_cm2(e, "electron") for e, w in energies)
    strength = FERMI_MEV2**2 / (4 * math.pi) * HBARC_MEV_CM**2 * square
    grams = sum(share for share, *_ in matter)
    total = 0.0
    for share, protons, neutrons, molar in matter:
        charge = neutrons - protons * (1 - 4 * WEINBERG)
        total += share / grams / molar * AVOGADRO * (strength * charge**2 + protons * electron)
    return total


def _half_ly(sort: Sort) -> float:
    """``ln 2/(nσ)``: the lead that half of one sort of neutrinos gets through untouched, light-years."""
    return math.log(2) / (_strikes_per_g(sort, LEAD) * LEAD_G_CM3) / LIGHT_YEAR_CM


@dataclass(frozen=True)
class Wall:
    #: The lead that half of the common and half of the fast neutrinos get through untouched, light-years.
    common_half_ly: float
    fast_half_ly: float
    #: Of the neutrinos through one cm² straight through the earth: how many strike something, each second.
    earth_strikes: float


def wall() -> Wall:
    """The lead it would take, and what the earth stops."""
    grams = EARTH_G / (4 / 3 * math.pi * EARTH_CM**3) * 2 * EARTH_CM
    return Wall(
        common_half_ly=_half_ly("common"),
        fast_half_ly=_half_ly("fast"),
        earth_strikes=sum(flux * _strikes_per_g(sort, EARTH) * grams for sort, flux in FLUX.items()),
    )
