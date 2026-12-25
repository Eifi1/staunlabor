"""Together they melt sooner (the page ``solder``): lead melts at 327 °C, tin at 232 °C, and a melt of
both stays liquid down to 182 °C. A crucible with 100 g of the alloy cools, and the page follows it
through its phase diagram.

**Where melt and crystals last side by side** (:func:`side_by_side`). Not a table: the diagram is worked
out from the Gibbs energies of the melt, of lead's crystals (which take some tin in) and of tin's (which
take a little lead in), as the thermodynamic database for solder alloys of the US National Institute of
Standards and Technology has them (``NIST-solder.tdb``, compiled by U. R. Kattner, 4 August 2017; the
pure metals' terms are marked there "91Din", the mixtures' "89Fec": H. J. Fecht, M.-X. Zhang, Y. A. Chang
and J. H. Perepezko, *Metall. Trans. A* 20, 795, 1989). Two phases last side by side where each metal has
the same chemical potential in both; Newton's method finds the two mixtures. Where the two lines on which
the melt begins to freeze cross, all three last: the *eutectic* point (:func:`eutectic`). NIST's own page
prints 182.2 °C, 62.13 % of tin in the melt, 18.91 % in the lead's crystals and 96.59 % in the tin's, and
this module finds the same four. Tables of solders write 183 °C.

**How much is melt** (:func:`_melt_share`): the lever rule, from the tin in the alloy, the melt and the crystals.

**The cooling** (:func:`curve`). The heat in the crucible, from the same Gibbs energies, leaves in
proportion to how much warmer it is than the room: ``dH/dt = −K·(T − T_room)``. ``K`` is an assumption,
0.1 W/K, and with it every time on the page. While melt of the eutectic mixture freezes, the temperature
stands still: the *halt*.

**The simplest estimate** (:func:`ideal_line_c`, :func:`ideal_meeting`): a melt whose atoms mix without
any preference and metals that freeze out pure, ``ln x = −(ΔH/R)·(1/T − 1/T_m)``. It needs only the two
pure metals' melting points and heats of melting, and its two lines cross at 80 °C.

**What it leaves out.** Every state is one at rest: the crystals keep in step with the melt, which takes
diffusion in the solid that a real casting has no time for. A real melt first cools below its freezing
point before crystals appear. Once all is solid nothing changes any more here; in the real alloy lead's
crystals give up tin as they cool. The crucible's own warmth, oxide and flux are left out too.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

Phase = Literal["melt", "lead", "tin"]
Terms = tuple[float, float, float, tuple[tuple[float, int], ...]]

#: The gas constant the database was made with, J/(mol·K); the molar masses there, g/mol; 0 °C in kelvin.
GAS = 8.31451
LEAD_G, TIN_G = 207.20, 118.69
ZERO_K = 273.15
#: Where the pure metals melt, K.
LEAD_K, TIN_K = 600.61, 505.08

#: Each metal's own crystals and what its melt has more, J/mol, below and above its melting point:
#: ``a + b·T + c·T·ln T`` and further powers of ``T``.
LEAD_SOLID: tuple[Terms, Terms] = (
    (-7650.085, 101.700244, -24.5242231, ((-0.00365895, 2), (-2.4395e-7, 3))),
    (-10531.095, 154.243182, -32.4913959, ((0.00154613, 2), (8.054e25, -9))),
)
TIN_SOLID: tuple[Terms, Terms] = (
    (-5855.135, 65.443315, -15.961, ((-0.0188702, 2), (3.121167e-6, 3), (-61960.0, -1))),
    (2524.724, 4.005269, -8.2590486, ((-0.016814429, 2), (2.623131e-6, 3), (-1081244.0, -1), (-1.2307e25, -9))),
)
LEAD_MELT: tuple[Terms, Terms] = (
    (4672.123, -7.750683, 0.0, ((-6.019e-19, 7),)),
    (4853.138, -8.067136, 0.0, ((-8.054e25, -9),)),
)
TIN_MELT: tuple[Terms, Terms] = (
    (7103.092, -14.087767, 0.0, ((1.47031e-18, 7),)),
    (6971.587, -13.814382, 0.0, ((1.2307e25, -9),)),
)
#: What an atom costs in the other metal's crystals: tin in lead's, lead in tin's, ``a + b·T``.
TIN_IN_LEAD = (5510.0, -8.46)
LEAD_IN_TIN = (489.0, 3.52)
#: What mixing adds, J/mol: ``x·(1 − x)·(L0 + L1·(1 − 2x))``, each ``a + b·T``, ``x`` tin's share of the atoms.
MIXING: dict[Phase, tuple[tuple[float, float], tuple[float, float]]] = {
    "melt": ((5368.0, 0.93414), (97.8, 0.09354)),
    "lead": ((4758.8, 2.4719), (2293.4, -4.9197)),
    "tin": ((19693.75, -15.89485), (0.0, 0.0)),
}

#: The crucible: the alloy, g; the room, the pouring and the end of the watching, °C; the heat it loses, W/K (assumed).
ALLOY_G = 100.0
ROOM_C, START_C, END_C = 25.0, 350.0, 100.0
LOSS_W_K = 0.1
#: The solder without lead, tin with silver and copper: its eutectic measured by K.-W. Moon, W. J. Boettinger, U. R.
#: Kattner, F. S. Biancaniello and C. A. Handwerker (*J. Electron. Mater.* 29, 1122, 2000), °C.
LEAD_FREE_C = 217.2

_NEWTON = 60
_HALVINGS = 60


def _terms(rows: tuple[Terms, Terms], change_k: float, kelvin: float) -> Terms:
    return rows[0] if kelvin <= change_k else rows[1]


def _gibbs(terms: Terms, kelvin: float) -> float:
    a, b, c, powers = terms
    return a + b * kelvin + c * kelvin * math.log(kelvin) + sum(k * kelvin**n for k, n in powers)


def _enthalpy(terms: Terms, kelvin: float) -> float:
    """``G − T·dG/dT`` of the same terms, J/mol."""
    a, _, c, powers = terms
    return a - c * kelvin + sum((1 - n) * k * kelvin**n for k, n in powers)


def _over_solid(phase: Phase, kelvin: float) -> tuple[float, float]:
    """The pure metals' Gibbs energy in a phase over their own crystals', lead and tin, J/mol."""
    if phase == "melt":
        return (
            _gibbs(_terms(LEAD_MELT, LEAD_K, kelvin), kelvin),
            _gibbs(_terms(TIN_MELT, TIN_K, kelvin), kelvin),
        )
    if phase == "lead":
        return 0.0, TIN_IN_LEAD[0] + TIN_IN_LEAD[1] * kelvin
    return LEAD_IN_TIN[0] + LEAD_IN_TIN[1] * kelvin, 0.0


def _potentials(phase: Phase, x: float, kelvin: float) -> tuple[float, float, float]:
    """The chemical potentials of lead and tin in a phase, over their own crystals', and the curvature of
    the Gibbs energy, J/mol, at tin's share ``x`` of the atoms."""
    (a0, b0), (a1, b1) = MIXING[phase]
    l0, l1 = a0 + b0 * kelvin, a1 + b1 * kelvin
    lead, tin = _over_solid(phase, kelvin)
    excess = x * (1 - x) * (l0 + l1 * (1 - 2 * x))
    slope = l0 * (1 - 2 * x) + l1 * (1 - 6 * x + 6 * x * x)
    bend = GAS * kelvin / (x * (1 - x)) - 2 * l0 + l1 * (12 * x - 6)
    return (
        lead + GAS * kelvin * math.log(1 - x) + excess - x * slope,
        tin + GAS * kelvin * math.log(x) + excess + (1 - x) * slope,
        bend,
    )


def _by_weight(x: float) -> float:
    """Tin's share by weight, %, from its share of the atoms."""
    return 100 * x * TIN_G / (x * TIN_G + (1 - x) * LEAD_G)


def _by_atoms(tin: float) -> float:
    """Tin's share of the atoms, from its share by weight, %."""
    return tin / TIN_G / (tin / TIN_G + (100 - tin) / LEAD_G)


def side_by_side(crystals: Phase, kelvin: float) -> tuple[float, float]:
    """The tin in the melt and in the crystals that last beside it, % by weight: Newton's method on the
    two metals' chemical potentials, started on straight lines from the pure metal's melting point."""
    if crystals == "lead":
        x, z = (LEAD_K - kelvin) / 200, (LEAD_K - kelvin) / 560
    else:
        x, z = 1 - (TIN_K - kelvin) / 200, 1 - (TIN_K - kelvin) / 5000
    for _ in range(_NEWTON):
        lead_m, tin_m, bend_m = _potentials("melt", x, kelvin)
        lead_c, tin_c, bend_c = _potentials(crystals, z, kelvin)
        off_lead, off_tin = lead_m - lead_c, tin_m - tin_c
        # The potentials move by −x·G″ and (1 − x)·G″ as tin's share grows.
        dx = ((1 - z) * off_lead + z * off_tin) / (bend_m * (x - z))
        dz = ((1 - x) * off_lead + x * off_tin) / (bend_c * (x - z))
        # No further than half way to a pure metal at a time.
        nx, nz = _kept(x, x + dx), _kept(z, z + dz)
        moved = abs(nx - x) + abs(nz - z)
        x, z = nx, nz
        if moved < 1e-14:
            break
    return _by_weight(x), _by_weight(z)


def _kept(old: float, new: float) -> float:
    return min(max(new, old / 2), (1 + old) / 2)


@dataclass(frozen=True)
class Eutectic:
    """Where melt, lead's and tin's crystals last side by side: the temperature and the tin in each, %."""

    celsius: float
    melt_tin: float
    lead_tin: float
    tin_tin: float


@lru_cache(maxsize=1)
def eutectic() -> Eutectic:
    """Where the two lines cross on which the melt begins to freeze, by halving."""
    low, high = 450.0, 500.0
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if side_by_side("lead", middle)[0] > side_by_side("tin", middle)[0]:
            low = middle
        else:
            high = middle
    melt, lead = side_by_side("lead", high)
    return Eutectic(high - ZERO_K, melt, lead, side_by_side("tin", high)[1])


def _check_tin(tin: float) -> None:
    if not (math.isfinite(tin) and 0 <= tin <= 100):
        raise ValueError("the alloy holds 0 to 100 % of tin")


def _crystals_of(tin: float) -> Phase:
    """Which crystals come first out of the cooling melt."""
    return "lead" if tin < eutectic().melt_tin else "tin"


def _line_c(tin: float, of_melt: bool) -> float:
    """The temperature at which the melt (or the crystals beside it) holds ``tin``, °C, by halving."""
    crystals = _crystals_of(tin)
    low, high = eutectic().celsius + ZERO_K, LEAD_K if crystals == "lead" else TIN_K
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        melt, solid = side_by_side(crystals, middle)
        at = melt if of_melt else solid
        # The other metal dilutes the more, the colder it is.
        if (at > tin) == (crystals == "lead"):
            low = middle
        else:
            high = middle
    return high - ZERO_K


@lru_cache(maxsize=512)
def freezing(tin: float) -> tuple[float, float]:
    """Where the cooling melt begins to freeze and where the last of it does, °C."""
    _check_tin(tin)
    if tin in (0, 100):
        pure = (LEAD_K if tin == 0 else TIN_K) - ZERO_K
        return pure, pure
    e = eutectic()
    begins = _line_c(tin, True)
    return begins, e.celsius if e.lead_tin <= tin <= e.tin_tin else _line_c(tin, False)


def _melt_share(tin: float, melt_tin: float, crystal_tin: float) -> float:
    """The lever rule: the melt's share of the weight."""
    return min(1.0, max(0.0, (tin - crystal_tin) / (melt_tin - crystal_tin)))


def _heat_j_g(phase: Phase, tin: float, kelvin: float) -> float:
    """The heat a gram of a phase holds, J/g, counted from the pure metals at rest at 25 °C."""
    x = _by_atoms(tin)
    lead = _enthalpy(_terms(LEAD_SOLID, LEAD_K, kelvin), kelvin)
    own = _enthalpy(_terms(TIN_SOLID, TIN_K, kelvin), kelvin)
    if phase == "melt":
        lead += _enthalpy(_terms(LEAD_MELT, LEAD_K, kelvin), kelvin)
        own += _enthalpy(_terms(TIN_MELT, TIN_K, kelvin), kelvin)
    elif phase == "lead":
        own += TIN_IN_LEAD[0]
    else:
        lead += LEAD_IN_TIN[0]
    (a0, _), (a1, _) = MIXING[phase]
    molar = (1 - x) * lead + x * own + x * (1 - x) * (a0 + a1 * (1 - 2 * x))
    return molar / (x * TIN_G + (1 - x) * LEAD_G)


@dataclass(frozen=True)
class _Mix:
    """Melt and crystals side by side: the melt's share, the tin in both, %, and the heat, J/g."""

    melt: float
    melt_tin: float
    crystal_tin: float
    heat: float


def _freezing_mix(tin: float, celsius: float) -> _Mix:
    """The alloy at a temperature at or above the one where the last melt freezes."""
    kelvin = celsius + ZERO_K
    if celsius >= freezing(tin)[0]:
        return _Mix(1.0, tin, tin, _heat_j_g("melt", tin, kelvin))
    crystals = _crystals_of(tin)
    melt_tin, crystal_tin = side_by_side(crystals, kelvin)
    melt = _melt_share(tin, melt_tin, crystal_tin)
    heat = melt * _heat_j_g("melt", melt_tin, kelvin) + (1 - melt) * _heat_j_g(crystals, crystal_tin, kelvin)
    return _Mix(melt, melt_tin, crystal_tin, heat)


def _solid_heat(tin: float, celsius: float) -> float:
    """The heat of the alloy with nothing molten left, J/g: the crystals as the last melt left them."""
    kelvin = celsius + ZERO_K
    e = eutectic()
    if not e.lead_tin < tin < e.tin_tin:
        return _heat_j_g(_crystals_of(tin), tin, kelvin)
    lead = (e.tin_tin - tin) / (e.tin_tin - e.lead_tin)
    return lead * _heat_j_g("lead", e.lead_tin, kelvin) + (1 - lead) * _heat_j_g("tin", e.tin_tin, kelvin)


@dataclass(frozen=True)
class Curve:
    """The cooling: seconds and °C, a row a degree, and the halt between two of them."""

    seconds: tuple[float, ...]
    celsius: tuple[float, ...]
    #: When the halt begins and ends; the same moment for an alloy without one.
    halt_from_s: float
    halt_to_s: float
    #: How much of the alloy is still melt as the halt begins.
    halt_melt: float


def _steps(high: float, low: float) -> list[float]:
    """From one temperature down to another, a degree at a time."""
    return [high - i for i in range(math.ceil(high - low))] + [low]


def _seconds_for(warm: tuple[float, float], cold: tuple[float, float]) -> float:
    """How long the crucible takes from one (°C, J/g) to the next, its heat capacity between them even."""
    (t1, h1), (t2, h2) = warm, cold
    if t1 == t2:
        return ALLOY_G * (h1 - h2) / (LOSS_W_K * (t1 - ROOM_C))
    capacity = ALLOY_G * (h1 - h2) / (t1 - t2)
    return capacity / LOSS_W_K * math.log((t1 - ROOM_C) / (t2 - ROOM_C))


@lru_cache(maxsize=512)
def curve(tin: float) -> Curve:
    """The crucible from 350 to 100 °C, by its heat and what it loses to the room."""
    begins, ends = freezing(tin)
    path = [(t, _freezing_mix(tin, t).heat) for t in _steps(START_C, begins)]
    if begins > ends:
        path += [(t, _freezing_mix(tin, t).heat) for t in _steps(begins, ends)[1:]]
    halt_row = len(path) - 1
    path += [(t, _solid_heat(tin, t)) for t in _steps(ends, END_C)]
    seconds = [0.0]
    for warm, cold in itertools.pairwise(path):
        seconds.append(seconds[-1] + _seconds_for(warm, cold))
    e = eutectic()
    if tin in (0, 100):
        melt = 1.0
    elif e.lead_tin < tin < e.tin_tin:
        melt = _freezing_mix(tin, ends).melt
    else:
        melt = 0.0
    halt_to = seconds[halt_row + 1] if melt > 0 else seconds[halt_row]
    return Curve(tuple(seconds), tuple(t for t, _ in path), seconds[halt_row], halt_to, melt)


@dataclass(frozen=True)
class Alloy:
    """What the visitor sets: the tin in the alloy, % by weight, and the time since the pouring, s."""

    tin: float = 40.0
    seconds: float = 0.0

    def __post_init__(self) -> None:
        _check_tin(self.tin)
        if not (math.isfinite(self.seconds) and 0 <= self.seconds <= 3600):
            raise ValueError("the time is 0 to 3600 s")


@dataclass(frozen=True)
class SolderFigures:
    """The page's numbers for one moment."""

    #: ``melt`` all liquid, ``paste`` crystals in the melt as it cools, ``halt`` the temperature stands, ``solid``.
    stage: str
    celsius: float
    #: Of the 100 g: melt, the crystals that came before the halt, and what froze in the halt.
    melt_g: float
    crystals_g: float
    halted_g: float
    #: Which crystals come first; none for an alloy that has none before the halt.
    first: str | None
    #: The tin in the melt and in the crystals beside it, %; none where there is no such thing.
    melt_tin: float | None
    crystal_tin: float | None
    begins_c: float
    ends_c: float
    halt_s: float
    end_s: float


def _celsius_at(c: Curve, seconds: float) -> float:
    for i in range(1, len(c.seconds)):
        if seconds <= c.seconds[i]:
            t0, t1 = c.seconds[i - 1], c.seconds[i]
            if t1 == t0:
                return c.celsius[i]
            return c.celsius[i - 1] + (c.celsius[i] - c.celsius[i - 1]) * (seconds - t0) / (t1 - t0)
    return c.celsius[-1]


def _moment(tin: float, c: Curve, seconds: float) -> tuple[str, float, _Mix | None, float]:
    """The stage, the temperature, melt and crystals beside each other, and how much is still melt."""
    begins, ends = freezing(tin)
    if seconds < c.halt_from_s:
        celsius = _celsius_at(c, seconds)
        mix = _freezing_mix(tin, celsius)
        return ("melt" if celsius >= begins else "paste"), celsius, mix, mix.melt
    if seconds < c.halt_to_s:
        left = c.halt_melt * (c.halt_to_s - seconds) / (c.halt_to_s - c.halt_from_s)
        return "halt", ends, _freezing_mix(tin, ends), left
    return "solid", _celsius_at(c, seconds), None, 0.0


def figures(alloy: Alloy) -> SolderFigures:
    """The crucible at one moment of its cooling; after its end it stays at 100 °C."""
    tin = alloy.tin
    c = curve(tin)
    begins, ends = freezing(tin)
    seconds = min(alloy.seconds, c.seconds[-1])
    stage, celsius, mix, melt = _moment(tin, c, seconds)
    pure = tin in (0, 100)
    cooling = stage in ("melt", "paste")
    crystals = 1 - melt if cooling else 1 - c.halt_melt
    beside = mix is not None and stage != "melt" and not pure
    return SolderFigures(
        stage=stage,
        celsius=celsius,
        melt_g=ALLOY_G * melt,
        crystals_g=ALLOY_G * crystals,
        halted_g=0.0 if cooling else ALLOY_G * (c.halt_melt - melt),
        first=None if pure else _crystals_of(tin),
        melt_tin=mix.melt_tin if mix is not None else None,
        crystal_tin=mix.crystal_tin if mix is not None and beside else None,
        begins_c=begins,
        ends_c=ends,
        halt_s=c.halt_to_s - c.halt_from_s,
        end_s=c.seconds[-1],
    )


def _melting_j_mol(metal: Literal["lead", "tin"]) -> float:
    """What a mole of the pure metal takes to melt at its melting point, from the database."""
    if metal == "lead":
        return _enthalpy(LEAD_MELT[0], LEAD_K)
    return _enthalpy(TIN_MELT[0], TIN_K)


def ideal_line_c(metal: Literal["lead", "tin"], tin: float) -> float:
    """Where the metal would begin to freeze, pure, out of a melt whose atoms mix without preference, °C."""
    _check_tin(tin)
    x = _by_atoms(tin)
    share, melts = (1 - x, LEAD_K) if metal == "lead" else (x, TIN_K)
    if share <= 0:
        raise ValueError("a metal that is not in the melt does not freeze out of it")
    return 1 / (1 / melts - GAS * math.log(share) / _melting_j_mol(metal)) - ZERO_K


def ideal_meeting() -> tuple[float, float]:
    """Where the two lines of the simplest estimate cross: the tin, %, and the temperature, °C."""
    low, high = 1.0, 99.0
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if ideal_line_c("lead", middle) > ideal_line_c("tin", middle):
            low = middle
        else:
            high = middle
    return high, ideal_line_c("lead", high)
