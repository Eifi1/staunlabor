"""Where X-rays come from: electrons run through a high voltage into a piece of metal, and what comes out.

The exhibit (the page ``xraytube``) is a tube without air: a glowing wire gives electrons, a voltage pulls them into the
anode, and the rays go down through an aluminium plate and a limb on to a film. The page's question: how does one make
X-rays? By braking electrons hard: each braking gives a ray of any energy up to all the electron had, and electrons fast
enough also knock inner electrons out of the metal's atoms, whose places are filled again with rays of fixed energies.
Nearly all the rest is heat.

**The end** (:func:`shortest_pm`). ``E ≤ e·U``: at ``U`` kilovolts no ray has more than ``U`` keV, so none is shorter
than ``h·c/(e·U)`` (Duane and Hunt 1915; Wikipedia's "Duane–Hunt law").

**The braking rays** (:func:`brake_kev`). Their energy falls in a straight line to naught at the end, ``w(E) = 2kZ(U − E)``
a keV and electron (Wikipedia's "Kramers' law": "a linear function that is zero at the maximum energy"), whose sum is
``k·Z·U²``. Of the electron's energy ``U`` that is the share ``k·Z·U`` with ``k = 10⁻⁶`` a kilovolt (Sprawls, "Efficiency =
KV x Z x 10-6", "approximate"). The constant is known roughly: Compton and Allison had 1.1, Evans 0.7, and Storm, Israel
and Lier (Los Alamos LA-4624) 0.22 to 0.74, each times 10⁻⁶.

**The lines** (:func:`lines_made`). Only electrons with more than the K edge's energy knock out an innermost electron.
``N = 4π·C·(U/U_K − 1)^1.67`` rays an electron, ``C = 5.1·10¹¹`` rays a second, milliampere and steradian (Storm 1972, for
tungsten and up to three times ``U_K``). **Assumed**: the same number for molybdenum and copper, and beyond three times
``U_K`` (:attr:`Figures.rough`). They are shared out by the X-Ray Data Booklet's relative intensities. Moseley's law,
``E = ¾·13.606 eV·(Z − 1)²``, gives the strongest line's energy (:func:`moseley_kev`): right to 0.6 % for copper, 8 % too
low for tungsten; the page draws with the measured energies.

**What gets through** (:func:`through`). ``exp(−μx)`` for each energy, NIST's coefficients read between two energies on
logarithmic scales, in aluminium, soft tissue and cortical bone. A centimetre of the limb's thickness is bone
(**assumed**).

**The sum** (:func:`channels`). As a counter with channels 1 keV wide sees it, from 5 keV up; softer rays are taken as
stuck in the tube's own wall. The film counts energy.

**What it leaves out.** The rays the anode swallows itself (one reason why less is measured than the rule says) and the
soft ones among them that are lines of the L shell; the voltage's ripple; the direction of the rays; rays thrown aside in
the limb that still reach the film and grey the picture, which make a real picture's contrast smaller; how a film or a
detector answers to different energies. It reckons no dose.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: h·c, keV·pm, and the Rydberg energy, keV (CODATA).
HC_KEV_PM = 1239.84198
RYDBERG_KEV = 0.013605693
#: Sprawls' share of the electrons' energy that becomes rays, for a kilovolt and an atomic number of one.
YIELD_PER_KV = 1e-6
#: Storm's constant, rays a second, milliampere and steradian, and power; the electrons a milliampere brings a second.
LINE_RATE = 5.1e11
LINE_POWER = 1.67
ELECTRONS_PER_MA_S = 1e-3 / 1.602176634e-19
#: Up to so many times the K edge Storm's formula agrees with his calculation.
FITTED_TO = 3.0
#: The softest ray followed, keV, and a channel's width.
LEAST_KEV = 5.0
CHANNEL_KEV = 1.0
#: The bone in the limb, cm.
BONE_CM = 1.0
#: The bounds: the voltage, kV; the aluminium, mm; the limb with its bone, cm.
VOLTAGES_KV = (20.0, 150.0)
FILTERS_MM = (0.0, 10.0)
LIMBS_CM = (2.0, 25.0)


@dataclass(frozen=True)
class Metal:
    """An anode's metal: its atomic number, the K edge, keV (NIST), and its K lines as (keV, relative number), the
    strongest first (X-Ray Data Booklet, table 1-3)."""

    z: int
    edge_kev: float
    lines: tuple[tuple[float, float], ...]


METALS: dict[str, Metal] = {
    "tungsten": Metal(74, 69.525, ((59.3182, 100.0), (57.9817, 58.0), (67.2443, 22.0), (66.9514, 11.0), (69.067, 8.0))),
    "molybdenum": Metal(
        42, 19.9995, ((17.4793, 100.0), (17.3743, 52.0), (19.6083, 15.0), (19.5903, 8.0), (19.9652, 3.0))
    ),
    "copper": Metal(29, 8.9789, ((8.0478, 100.0), (8.0278, 51.0), (8.9053, 17.0))),
}

#: NIST's table 3 and 4 (Hubbell and Seltzer): the energies, keV, and μ/ρ, cm²/g; the densities, g/cm³.
ROWS_KEV = (5.0, 6.0, 8.0, 10.0, 15.0, 20.0, 30.0, 40.0, 50.0, 60.0, 80.0, 100.0, 150.0)
DENSITY = {"aluminium": 2.699, "flesh": 1.06, "bone": 1.92}
PER_G = {
    "aluminium": (193.4, 115.3, 50.33, 26.23, 7.955, 3.441, 1.128, 0.5685, 0.3681, 0.2778, 0.2018, 0.1704, 0.1378),
    "flesh": (42.24, 24.56, 10.42, 5.379, 1.699, 0.823, 0.379, 0.2688, 0.2264, 0.2048, 0.1823, 0.1693, 0.1492),
    "bone": (191.7, 117.1, 53.23, 28.51, 9.032, 4.001, 1.331, 0.6655, 0.4242, 0.3148, 0.2229, 0.1855, 0.148),
}


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the anode's metal, the voltage, the aluminium in the beam and the limb's thickness. The
    page starts with tungsten at 100 kV behind 2.5 mm of aluminium and a limb of 5 cm (all assumed)."""

    metal: str = "tungsten"
    voltage_kv: float = 100.0
    filter_mm: float = 2.5
    limb_cm: float = 5.0

    def __post_init__(self) -> None:
        if self.metal not in METALS:
            raise ValueError("the anode is of tungsten, molybdenum or copper")
        if not VOLTAGES_KV[0] <= self.voltage_kv <= VOLTAGES_KV[1]:
            raise ValueError(f"the tube runs at {VOLTAGES_KV[0]:g} to {VOLTAGES_KV[1]:g} kV")
        if not FILTERS_MM[0] <= self.filter_mm <= FILTERS_MM[1]:
            raise ValueError(f"the filter is {FILTERS_MM[0]:g} to {FILTERS_MM[1]:g} mm thick")
        if not LIMBS_CM[0] <= self.limb_cm <= LIMBS_CM[1]:
            raise ValueError(f"the limb is {LIMBS_CM[0]:g} to {LIMBS_CM[1]:g} cm thick")


def per_cm(stuff: str, energy_kev: float) -> float:
    """``μ``: how fast a stuff takes rays of one energy out of the beam, per cm."""
    if not ROWS_KEV[0] <= energy_kev <= ROWS_KEV[-1]:
        raise ValueError(f"the table runs from {ROWS_KEV[0]:g} to {ROWS_KEV[-1]:g} keV")
    i = next(i for i in range(1, len(ROWS_KEV)) if energy_kev <= ROWS_KEV[i])
    low, high = PER_G[stuff][i - 1], PER_G[stuff][i]
    share = math.log(energy_kev / ROWS_KEV[i - 1]) / math.log(ROWS_KEV[i] / ROWS_KEV[i - 1])
    return DENSITY[stuff] * low * math.exp(share * math.log(high / low))


def through(s: Setup, energy_kev: float) -> tuple[float, float, float]:
    """The shares of rays of one energy left behind the filter, behind the limb's flesh alone, and behind the limb where
    the bone is, the last two of what the filter let through."""
    flesh = per_cm("flesh", energy_kev)
    return (
        math.exp(-per_cm("aluminium", energy_kev) * s.filter_mm / 10),
        math.exp(-flesh * s.limb_cm),
        math.exp(-flesh * (s.limb_cm - BONE_CM) - per_cm("bone", energy_kev) * BONE_CM),
    )


def shortest_pm(voltage_kv: float) -> float:
    """``λ = h·c/(e·U)``: the shortest wave, pm."""
    return HC_KEV_PM / voltage_kv


def moseley_kev(z: int) -> float:
    """``¾·Ry·(Z − 1)²``: Moseley's strongest line."""
    return 0.75 * RYDBERG_KEV * (z - 1) ** 2


def brake_kev(s: Setup) -> float:
    """``k·Z·U²``: the braking rays' energy an electron gives, keV."""
    return YIELD_PER_KV * METALS[s.metal].z * s.voltage_kv**2


def lines_made(s: Setup) -> float:
    """``4π·C·(U/U_K − 1)^1.67``: the rays of the K lines an electron gives, all together."""
    over = s.voltage_kv / METALS[s.metal].edge_kev - 1
    return 4 * math.pi * LINE_RATE / ELECTRONS_PER_MA_S * over**LINE_POWER if over > 0 else 0.0


@dataclass(frozen=True)
class Channel:
    """The rays of one channel, an electron: their energies' middle, keV, and what they carry, keV, as made (braking and
    lines), behind the filter, and on the film behind flesh and behind the bone."""

    kev: float
    made: float
    filtered: float
    flesh: float
    bone: float


def _rays(s: Setup) -> list[list[tuple[float, float]]]:
    """The rays by channel as (energy of one, energy of all), the braking ones first, then the lines."""
    slope = 2 * YIELD_PER_KV * METALS[s.metal].z
    count = math.ceil((s.voltage_kv - LEAST_KEV) / CHANNEL_KEV)
    found = []
    for k in range(count):
        low = LEAST_KEV + k * CHANNEL_KEV
        high = min(low + CHANNEL_KEV, s.voltage_kv)
        middle = (low + high) / 2
        found.append([(middle, slope * (s.voltage_kv - middle) * (high - low))])
    number = lines_made(s)
    if number > 0:
        lines = METALS[s.metal].lines
        whole = sum(part for _, part in lines)
        for energy, part in lines:
            found[int((energy - LEAST_KEV) / CHANNEL_KEV)].append((energy, number * part / whole * energy))
    return found


def channels(s: Setup) -> list[Channel]:
    """The spectrum as a counter with channels 1 keV wide sees it, from 5 keV to the end."""
    out = []
    for rays in _rays(s):
        sums = [0.0, 0.0, 0.0, 0.0]
        for energy, carried in rays:
            filtered, flesh, bone = through(s, energy)
            behind = carried * filtered
            for i, part in enumerate((carried, behind, behind * flesh, behind * bone)):
                sums[i] += part
        out.append(Channel(rays[0][0], *sums))
    return out


@dataclass(frozen=True)
class Figures:
    """What the page says of a tube and its picture."""

    #: The shortest wave, pm.
    shortest_pm: float
    #: Of a thousand joules the electrons bring: the braking rays', the lines' and the heat's.
    brake_j: float
    line_j: float
    heat_j: float
    #: The strongest line, keV, as measured and by Moseley's law; the voltage it takes, kV.
    line_kev: float
    moseley_kev: float
    edge_kev: float
    #: The K lines' rays a million electrons give; whether their number is a guess beyond Storm's formula.
    line_rays: float
    rough: bool
    #: Behind the filter: the share of the rays' energy left, and the energy an average ray has, keV.
    filter_share: float
    mean_kev: float
    #: Of what the filter lets through: the share that reaches the film behind the flesh, and behind the bone.
    flesh_share: float
    bone_share: float
    #: How much less reaches the film behind the bone than beside it.
    contrast: float


def figures(s: Setup) -> Figures:
    """What the page says of a tube and its picture."""
    metal = METALS[s.metal]
    number = lines_made(s)
    lines = number * sum(e * part for e, part in metal.lines) / sum(part for _, part in metal.lines)
    brake_j = 1000 * brake_kev(s) / s.voltage_kv
    line_j = 1000 * lines / s.voltage_kv
    seen = channels(s)
    filtered = sum(c.filtered for c in seen)
    flesh = sum(c.flesh for c in seen)
    bone = sum(c.bone for c in seen)
    return Figures(
        shortest_pm=shortest_pm(s.voltage_kv),
        brake_j=brake_j,
        line_j=line_j,
        heat_j=1000 - brake_j - line_j,
        line_kev=metal.lines[0][0],
        moseley_kev=moseley_kev(metal.z),
        edge_kev=metal.edge_kev,
        line_rays=1e6 * number,
        rough=s.voltage_kv > FITTED_TO * metal.edge_kev,
        filter_share=filtered / (brake_kev(s) + lines),
        mean_kev=filtered / sum(c.filtered / c.kev for c in seen),
        flesh_share=flesh / filtered,
        bone_share=bone / filtered,
        contrast=1 - bone / flesh,
    )
