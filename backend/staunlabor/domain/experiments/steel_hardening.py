"""Hard by quenching: a flat blade of plain steel with 0.76 % carbon, taken red-hot at 875 °C and cooled in a furnace, in
air, in oil or in water; what it is made of afterwards, layer by layer, and how hard that is.

**The cooling** (:func:`temp_c`). A plate so wide that heat leaves through its two faces only: the heat equation with a
constant heat transfer ``h`` at the faces, solved by its series, ``T = T_b + (T_0 − T_b)·Σ C_n·cos(μ_n·x)·e^(−μ_n²·a·t/l²)``,
``μ_n·tan μ_n = h·l/k``, ``l`` half the thickness, ``x`` from naught in the middle to one at the face. Steel's conductivity
and heat capacity are the Eurocode's for hot steel (EN 1993-1-2, as Dlubal's knowledge base gives them). ``h`` for still
water is the ASM Handbook's 5000 W/(m²·K) (as QForm's manual quotes it); for still oil and still air it is chosen here so
that the middle cools as the bars of French and Klopsch did (Bureau of Standards, Technologic Paper 295, 1925). In the
furnace the blade follows the furnace down, one kelvin a minute (assumed).

**The race** (:func:`rate_s`, :func:`pearlite_share`). Hot steel is austenite, its carbon dissolved. Below 727 °C it
wants to become pearlite, iron and carbide in fine layers, for which the carbon must move. How long that takes at one
temperature is the Kirkaldy formula with the numbers of Li and others (1998), as Wijnen and others give it
(arXiv:2412.08217, eqs. 3, 6 and 8): ``τ(X, T) = F·S(X)/(2^(0.32·G)·(A₁ − T)³·e^(−13840/T))``. Along a cooling curve the
steps add up (Scheil's rule, their eqs. 9 to 11), which comes to one sum: ``S(X) = ∫ dt/τ₁``, ``τ₁ = τ/S``, and naught
while the sum is under ``S(1 %)``.

**What is left** (:func:`martensite_share`). Below ``M_s = 539 − 423·C − 30.4·Mn`` (Andrews 1965) the austenite that is
left snaps over into martensite, by Koistinen and Marburger ``1 − e^(−0.011·(M_s − T))`` of it, whatever the time.

**The hardness** (:func:`hardness_hrc`). R. N. Ghosh's lecture notes (NPTEL, IIT Kharagpur, module 34) give eutectoid
steel 10 to 20 HRC cooled in the furnace, 30 to 35 in air, 64 quenched in water. The middles of the first two are set
to the furnace's and a 10 mm blade's rate in air, a line over the rate's logarithm between and beyond, stopped at 400
(the most a pearlitic steel reaches, Wikipedia's "Martensite", in Brinell). Mixtures by share, in Vickers; into Rockwell
by COMSOL's formula. The martensite's 64 HRC counts the austenite left in it, as the measurement did.

**What it leaves out.** The heat the change itself gives off, the steam film round a blade in water and the boiling after
it, that ``h``, ``k`` and ``c`` change with temperature, the edges, stresses, warping and cracks, bainite (what
forms lower down is counted as pearlite), the grain's growth, and tempering, without which few blades are used. The
manganese (0.6 %), silicon and grain size are assumed, ordinary values; the critical rate hangs on them strongly.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass
from functools import cache

#: The steel, % by weight, and its austenite's grain (ASTM number).
CARBON, MANGANESE, SILICON = 0.76, 0.6, 0.2
GRAIN = 6
#: Below this austenite can become pearlite, °C.
EUTECTOID_C = 727.0
#: Below this it becomes martensite, °C (Andrews), and how fast per kelvin (Koistinen and Marburger).
MARTENSITE_C = 539.0 - 423.0 * CARBON - 30.4 * MANGANESE
MARBURGER = 0.011
#: The compositions' factor in the pearlite's time (Li and others), and its activation temperature, K.
FACTOR = math.exp(-4.25 + 4.12 * CARBON + 4.36 * MANGANESE + 0.44 * SILICON)
ACTIVATION_K = 13_840.0

#: Where the blade starts and what it is put into, °C; the series is followed until the middle is one kelvin from it.
START_C, BATH_C = 875.0, 20.0
#: Hot steel: conductivity W/(m·K), density times heat capacity J/(m³·K).
CONDUCTIVITY = 27.3
CAPACITY = 7850.0 * 650.0
#: Heat transfer at the faces, W/(m²·K).
TRANSFER = {"air": 70.0, "oil": 1100.0, "water": 5000.0}
#: The furnace's own cooling, K/s.
FURNACE_K_S = 1 / 60
MEDIA = ("furnace", *TRANSFER)
LEAST_MM, MOST_MM = 1.0, 40.0
#: Where the cooling rate is read, °C, as French and Klopsch did.
READ_C = 720.0

#: Vickers hardness of martensite (64 HRC), and of pearlite cooled in the furnace (15 HRC), in air at AIR_K_S (32.5 HRC),
#: and at most.
HARD_HV, FURNACE_HV, AIR_HV, MOST_HV = 799.0, 212.0, 322.0, 400.0
AIR_K_S = 1.9

MODES, LAYERS, STEPS, DECADES = 30, 12, 280, 3.5
#: The first pearlite the sum counts.
FIRST = 0.01
TABLE = 720


@dataclass(frozen=True)
class Blade:
    medium: str = "water"
    thickness_mm: float = 4.0

    def __post_init__(self) -> None:
        if self.medium not in MEDIA:
            raise ValueError("a blade cools in the furnace, in air, in oil or in water")
        if not (math.isfinite(self.thickness_mm) and LEAST_MM <= self.thickness_mm <= MOST_MM):
            raise ValueError("a blade is 1 to 40 mm thick")


# ── the cooling ──────────────────────────────────────────────────────────────


@cache
def _modes(blade: Blade) -> tuple[tuple[float, float], ...]:
    """The series' ``μ_n`` and ``C_n``."""
    biot = TRANSFER[blade.medium] * blade.thickness_mm / 2000 / CONDUCTIVITY
    found = []
    for n in range(MODES):
        low, high = n * math.pi, (n + 0.5) * math.pi
        for _ in range(60):
            mu = (low + high) / 2
            if mu * math.tan(mu) < biot:
                low = mu
            else:
                high = mu
        found.append((mu, 4 * math.sin(mu) / (2 * mu + math.sin(2 * mu))))
    return tuple(found)


def _pace(blade: Blade) -> float:
    """``a/l²``, one over seconds."""
    return CONDUCTIVITY / CAPACITY / (blade.thickness_mm / 2000) ** 2


def temp_c(blade: Blade, depth: float, t_s: float) -> float:
    """The temperature ``t_s`` seconds after the start, ``depth`` from naught (the middle) to one (the face)."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the clock starts at naught")
    if blade.medium == "furnace":
        return max(BATH_C, START_C - FURNACE_K_S * t_s)
    if t_s == 0:
        return START_C
    pace = _pace(blade) * t_s
    left = sum(c * math.cos(mu * depth) * math.exp(-mu * mu * pace) for mu, c in _modes(blade))
    return BATH_C + (START_C - BATH_C) * left


def middle_at_s(blade: Blade, to_c: float) -> float:
    """When the middle has cooled to ``to_c``."""
    if blade.medium == "furnace":
        return (START_C - to_c) / FURNACE_K_S
    low, high = 0.0, 1.0
    while temp_c(blade, 0.0, high) > to_c:
        high *= 2
    for _ in range(60):
        t = (low + high) / 2
        if temp_c(blade, 0.0, t) > to_c:
            low = t
        else:
            high = t
    return t


def middle_rate(blade: Blade) -> float:
    """How fast the middle cools as it passes 720 °C, K/s."""
    if blade.medium == "furnace":
        return FURNACE_K_S
    pace = _pace(blade)
    t = middle_at_s(blade, READ_C)
    return (START_C - BATH_C) * sum(c * mu * mu * pace * math.exp(-mu * mu * pace * t) for mu, c in _modes(blade))


# ── the race ─────────────────────────────────────────────────────────────────


def rate_s(at_c: float) -> float:
    """``1/τ₁``: how fast austenite turns to pearlite at ``at_c``, one over seconds; naught from 727 °C up."""
    if at_c >= EUTECTOID_C:
        return 0.0
    return 2 ** (0.32 * GRAIN) * (EUTECTOID_C - at_c) ** 3 * math.exp(-ACTIVATION_K / (at_c + 273.15)) / FACTOR


@cache
def _sigmoid() -> tuple[float, ...]:
    """``S(X) = ∫₀^X dX/(X^(0.4(1−X))·(1−X)^(0.4X))`` at ``X = (1 − cos θ)/2``, θ in TABLE equal steps to π: so spaced,
    the integrand has no peak at the ends."""
    step = math.pi / TABLE
    total, table = 0.0, [0.0]
    for k in range(TABLE):
        angle = (k + 0.5) * step
        x = (1 - math.cos(angle)) / 2
        total += math.sin(angle) / 2 * step / (x ** (0.4 * (1 - x)) * (1 - x) ** (0.4 * x))
        table.append(total)
    return tuple(table)


def sigmoid(share: float) -> float:
    """``S(X)``, between the table's points along θ."""
    at = math.acos(1 - 2 * share) / math.pi * TABLE
    k = min(TABLE - 1, math.floor(at))
    table = _sigmoid()
    return table[k] + (table[k + 1] - table[k]) * (at - k)


def pearlite_share(total: float) -> float:
    """The share that is pearlite once the sum ``∫ dt/τ₁`` has come to ``total``; naught before the first per cent."""
    table = _sigmoid()
    if total < sigmoid(FIRST):
        return 0.0
    if total >= table[-1]:
        return 1.0
    k = bisect_right(table, total) - 1
    angle = (k + (total - table[k]) / (table[k + 1] - table[k])) * math.pi / TABLE
    return (1 - math.cos(angle)) / 2


def held_s(share: float, at_c: float) -> float:
    """``τ(X, T)``: how long steel held at ``at_c`` takes to become pearlite to ``share``."""
    return sigmoid(share) / rate_s(at_c)


def critical_rate(share: float) -> float:
    """The even cooling, K/s, that leaves just ``share`` pearlite: ``∫ dT/τ₁`` from 200 to 727 °C over ``S(share)``."""
    low, steps = 200.0, 527
    whole = sum(rate_s(low + k) for k in range(1, steps)) + (rate_s(low) + rate_s(low + steps)) / 2
    return whole / sigmoid(share)


def martensite_share(pearlite: float, at_c: float) -> float:
    """What of the steel is martensite at ``at_c``: of the austenite the pearlite left."""
    if at_c >= MARTENSITE_C:
        return 0.0
    return (1 - pearlite) * (1 - math.exp(-MARBURGER * (MARTENSITE_C - at_c)))


# ── the hardness ─────────────────────────────────────────────────────────────


def hardness_hrc(pearlite: float, rate_k_s: float) -> float:
    """Rockwell C of a mixture whose pearlite formed while the middle passed 720 °C at ``rate_k_s``."""
    steep = math.log10(rate_k_s / FURNACE_K_S) / math.log10(AIR_K_S / FURNACE_K_S)
    soft = min(MOST_HV, FURNACE_HV + (AIR_HV - FURNACE_HV) * steep)
    hv = pearlite * soft + (1 - pearlite) * HARD_HV
    return 31.49 + 7.96683e-2 * hv - 3.55432e-5 * hv * hv - 6.72816e3 / hv


# ── a whole cooling ──────────────────────────────────────────────────────────


@dataclass(frozen=True)
class History:
    #: The moments, s, evenly spaced on a logarithmic clock, the last with the middle one kelvin from the bath.
    times: tuple[float, ...]
    #: Every layer's temperature, °C, and its sum ``∫ dt/τ₁``, at those moments; the middle first, the face last.
    temps: tuple[tuple[float, ...], ...]
    sums: tuple[tuple[float, ...], ...]


def history(blade: Blade, layers: int = LAYERS) -> History:
    """How the blade cools, ``layers`` steps from the middle to the face; with none, the middle alone."""
    end = middle_at_s(blade, BATH_C + 1)
    times = tuple(end * 10 ** (-DECADES * (1 - k / STEPS)) for k in range(STEPS + 1))
    temps, sums = [], []
    for j in range(layers + 1):
        depth = j / layers if layers else 0.0
        layer = tuple(temp_c(blade, depth, t) for t in times)
        total, added = 0.0, [0.0]
        for k in range(1, STEPS + 1):
            total += (rate_s(layer[k - 1]) + rate_s(layer[k])) / 2 * (times[k] - times[k - 1])
            added.append(total)
        temps.append(layer)
        sums.append(tuple(added))
    return History(times, tuple(temps), tuple(sums))


@dataclass(frozen=True)
class SteelFigures:
    #: How fast the middle cools at 720 °C, K/s; the even cooling that leaves 1 % and 50 % pearlite.
    middle_k_s: float
    critical_k_s: float
    half_k_s: float
    #: Each layer's pearlite and hardness, the middle first, the face last.
    pearlite: tuple[float, ...]
    hrc: tuple[float, ...]
    #: How deep from each face the steel is less than half pearlite, mm; half the thickness where it is so throughout.
    hard_mm: float
    #: The austenite left at the face, at 20 °C.
    left: float


def figures(blade: Blade) -> SteelFigures:
    """The page's numbers for the cold blade."""
    rate = middle_rate(blade)
    pearlite = tuple(pearlite_share(layer[-1]) for layer in history(blade).sums)
    return SteelFigures(
        middle_k_s=rate,
        critical_k_s=critical_rate(FIRST),
        half_k_s=critical_rate(0.5),
        pearlite=pearlite,
        hrc=tuple(hardness_hrc(p, rate) for p in pearlite),
        hard_mm=blade.thickness_mm / 2 * _hard_depth(pearlite),
        left=1 - pearlite[-1] - martensite_share(pearlite[-1], BATH_C),
    )


def _hard_depth(pearlite: tuple[float, ...]) -> float:
    """The share of the way from the face to the middle that is less than half pearlite."""
    if pearlite[-1] >= 0.5:
        return 0.0
    for j in range(LAYERS - 1, -1, -1):
        if pearlite[j] >= 0.5:
            part = (0.5 - pearlite[j + 1]) / (pearlite[j] - pearlite[j + 1])
            return (LAYERS - 1 - j + part) / LAYERS
    return 1.0


def middle_hrc(medium: str, thickness_mm: float) -> float:
    """The hardness in the middle of a blade so thick."""
    blade = Blade(medium, thickness_mm)
    return hardness_hrc(pearlite_share(history(blade, 0).sums[0][-1]), middle_rate(blade))
