"""The thin shield (the page ``ozone``): the ozone above us, made and unmade by the sun's
ultraviolet, how much of that ultraviolet it lets through, and what chlorine takes from it.

A column of air from the ground to 60 km, in layers of one kilometre, sunlit half of the day
by a sun overhead, as over the tropics.

**Chapman's four reactions** (1930; D. J. Jacob, *Introduction to Atmospheric Chemistry*,
chapter 10, R1 to R4): light splits oxygen (``O₂ → O + O``, below 242 nm), an atom joins a
molecule (``O + O₂ + M → O₃ + M``), light splits ozone (``O₃ → O₂ + O``), and now and then an
atom meets an ozone molecule (``O + O₃ → 2 O₂``). The second and third are fast and only pass
the atom to and fro, so ``[O] = J₃[O₃]/(k₂[O₂][M])`` (Jacob's 10.4); what counts is the slow
balance of the first and the fourth, ``2 J₁[O₂] = 2 k₄[O][O₃]`` (10.7).

**What Chapman left out**, as in the "Chapman+2" model of Match, Gerber and Fueglistaler
(Atmos. Chem. Phys. 24, 10305, 2024): two further sinks. Catalysts Z take oxygen atoms,
``ZO + O → Z + O₂`` followed by ``Z + O₃ → ZO + O₂``, two odd oxygens a round, here nitrogen
dioxide and chlorine monoxide; and the slow rise of the air carries ozone off, a damping of one
in three months, their value for the tropics. Together, for the ozone ``x`` of a layer::

    dx/dt = 2 J₁[O₂]·½ − (2 k_N[NO₂] + 2 k_C[ClO])·(J₃/(k₂[O₂][M]))·x·½ − x/τ − 2 k₄·(J₃/(k₂[O₂][M]))·x²·½

the halves being the lit half of the day. The light rates ``J₁`` and ``J₃`` at a height are sums
over the sun's spectrum, dimmed by the oxygen and the ozone above (Lambert and Beer, 10.10), so
every layer stands in the shadow of those over it: :func:`balance` goes down layer by layer, as
Jacob describes it; :func:`step` moves the column on in time, each layer by its equation's exact
solution while the light is held.

**The numbers.** Rates and cross sections: JPL Publication 15-10 (2015), tables 1-1, 2-1, 4A-2
and 4A-4 (at 218 K where given). The sun: the Whole Heliosphere Interval's reference spectrum
(Woods and others 2009; LISIRD), summed here over JPL's bands. The air: the U.S. Standard
Atmosphere 1976. Nitrogen dioxide: the mean sunrise profile of four balloon flights (Kerr and
others 1982: 0.2 ppb at 10 km to 5 ppb at 35), held at 5 ppb above. The share of the chlorine
that is chlorine monoxide: read off figure Q7-2 of the UNEP/WMO *Twenty Questions* (2022).

**The shield** (:func:`passed`, :func:`burn`): the light of one wavelength that comes through
``N`` molecules on a square centimetre with the sun ``h`` above the horizon is
``exp(−σN/sin h)``; weighted by the skin's reddening (the CIE's erythemal curve) and summed over
the spectrum it gives the ultraviolet that burns.

What this leaves out: hydrogen's and bromine's cycles, the oxygen split between 175 and 204 nm,
all scattered light (the ground's ultraviolet is the direct beam's alone, so only its ratios are
shown), the seasons, the winds that carry the tropics' ozone to the poles, where the shield is
thickest, the ozone of smog near the ground, and the cold clouds of the polar winter that turn
nearly all chlorine loose and make the ozone hole. Nothing here says how thick it is anywhere today.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise
from typing import Literal

Air = Literal["oxygen", "real"]

K_B = 1.380649e-23
PLANCK = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
#: Molecules on a square centimetre in one Dobson unit, a hundredth of a millimetre of gas at 0 °C.
DOBSON = 2.68678e16
#: An ozone molecule's mass, in grams.
OZONE_G = 47.9982 / 6.02214076e23

LAYERS = 60
LAYER_CM = 1e5
#: The layer the page's figures at 40 km are read from, counted from the top: 39.5 km.
MARK_LAYER = 20
#: The bottom of the stratosphere in the standard atmosphere, km.
TROPOPAUSE_KM = 11.0
OXYGEN_SHARE = 0.20948
DAY_S = 86_400.0
#: The lit part of the day.
LIT = 0.5
#: Match and others' "κw = (3 months)⁻¹", in days.
LIFT_DAYS = 91.3125

#: JPL 15-10: A cm³/s and E/R in K of the reactions an oxygen atom is lost in.
RATE_OZONE = (8.0e-12, 2060.0)
RATE_CLO = (2.8e-11, -85.0)
RATE_NO2 = (5.1e-12, -210.0)
#: The three-body reaction: 6.0e-34·(T/300)^−2.4 cm⁶/s.
RATE_JOIN = (6.0e-34, 2.4)

#: Standard atmosphere: foot of a layer in km, its temperature in K, the change in K/km.
STANDARD = ((0, 288.15, -6.5), (11, 216.65, 0), (20, 216.65, 1), (32, 228.65, 2.8), (47, 270.65, 0), (51, 270.65, -2.8))
SEA_PA = 101_325.0
G0 = 9.80665
AIR_KG_MOL = 0.0289644
GAS_R = 8.31432
AVOGADRO = 6.02214076e23

#: Nitrogen dioxide by volume: 0.2 ppb at 10 km, 5 ppb at 35 km and above.
NO2_LOW = (10.0, 0.2)
NO2_HIGH = (35.0, 5.0)
#: The share of all chlorine that is chlorine monoxide, by height in km, read off the figure.
CLO_SHARE = ((20, 0), (25, 0.02), (30, 0.05), (35, 0.1), (40, 0.19), (45, 0.15), (50, 0.075), (55, 0.04), (60, 0.03))
#: Total chlorine entering the stratosphere, ppb: 2020, and its peak of 1993 (WMO 2022).
CHLORINE_2020 = 3.24
CHLORINE_1993 = 3.66

#: JPL's bands: the lower edge in nm, ozone's cross section in 1e-20 cm² (218 K), the sun's
#: irradiance in the band above the atmosphere in mW/m².
BANDS = (
    *((204.082, 36.2, 20.84), (206.186, 43.2, 23.8), (208.333, 54.2, 41.46), (210.526, 69.6, 69.12)),
    *((212.766, 90.6, 78.11), (215.054, 119, 72.05), (217.391, 155, 94.11), (219.78, 201, 97.96)),
    *((222.222, 256, 132.7), (224.719, 323, 108.6), (227.273, 403, 113), (229.885, 492, 127.9)),
    *((232.558, 589, 101.7), (235.294, 692, 125.8), (238.095, 799, 105.4), (240.964, 905, 162.5)),
    *((243.902, 995, 147.8), (246.914, 1074, 150.6), (250, 1116, 143.4), (253.165, 1136, 198.8)),
    *((256.41, 1105, 373.1), (259.74, 1047, 294.1), (263.158, 952, 772.5), (266.667, 823, 835.4)),
    *((270.27, 681, 781.6), (273.973, 531, 727), (277.778, 391, 482.5), (281.69, 271, 972.9)),
    *((285.714, 175, 1439), (289.855, 105, 2295), (294.118, 59.4, 2228), (298.507, 40.7, 484.4)),
    *((299.5, 35.1, 395), (300.5, 30.5, 482.7), (301.5, 26.9, 422.5), (302.5, 22.9, 625.6)),
    *((303.5, 20.6, 597.6), (304.5, 17.3, 677.5), (305.5, 15.6, 553.2), (306.5, 13.3, 610.1)),
    *((307.5, 11.5, 612.1), (308.5, 10.4, 579.6), (309.5, 8.5, 548.7), (310.5, 7.76, 665.4)),
    *((311.5, 6.53, 659.5), (312.5, 5.62, 648.5), (313.5, 5.05, 659.1), (314.5, 4.08, 626.5)),
    *((315.5, 3.82, 597.3), (316.5, 3.11, 676.2), (317.5, 2.94, 681.4), (318.5, 2.11, 659.8)),
    *((319.5, 2.41, 722.7), (320.5, 1.43, 718.1), (321.5, 1.57, 1321), (323.5, 1.02, 1481)),
    *((325.5, 0.658, 1839), (327.5, 0.483, 4777), (332.5, 0.204, 4453), (337.5, 0.0797, 4704)),
)
BANDS_END_NM = 342.5
#: Beyond the bands the column is clear: ozone split a second by 342.5 to 827.5 nm, and the
#: reddening power of 342.5 to 400 nm in W/m².
FAR_SPLIT = 3.519e-4
FAR_BURN = 0.02308
#: Oxygen's cross section in 1e-24 cm² from 205 to 245 nm, one a nanometre.
OXYGEN_FROM_NM = 205
OXYGEN_CROSS = (
    *(7.35, 7.13, 7.05, 6.86, 6.68, 6.51, 6.24, 6.05, 5.89, 5.72, 5.59, 5.35, 5.13, 4.88, 4.64, 4.46, 4.26, 4.09),
    *(3.89, 3.67, 3.45, 3.21, 2.98, 2.77, 2.63, 2.43, 2.25, 2.10, 1.94, 1.78, 1.63, 1.48, 1.34, 1.22, 1.10, 1.01),
    *(0.88, 0.81, 0.39, 0.13, 0.05),
)
#: The rays the page draws, nm: UV-C, UV-B, UV-A.
RAYS_NM = (255.0, 300.0, 340.0)
#: The erythemal curve is defined from here on, nm.
BURN_FROM_NM = 250.0

CHLORINE_PPB = (0.0, 20.0)
SUN_DEG = (10.0, 90.0)
MOST_DU = 2000.0
#: The balance is found once two rounds agree to this share.
SETTLED = 1e-12
ROUNDS = 400


@dataclass(frozen=True)
class Sky:
    """What the page sets: the air (oxygen alone, as Chapman had it, or with nitrogen oxides and
    the rising air), all the chlorine in parts per billion, the sun's height for the light below."""

    air: Air = "real"
    chlorine_ppb: float = CHLORINE_2020
    sun_deg: float = 60.0


@dataclass(frozen=True)
class ShieldFigures:
    #: Dobson units, the thickness pressed together in mm, grams on a square metre.
    du: float
    mm: float
    grams_m2: float
    #: The height of the densest layer in km, and its ozone in molecules per cm³.
    peak_km: float
    peak_cm3: float
    #: How many times over the molecules' cross sections at 255 nm would cover the ground.
    cover: float
    #: The shares of the rays of 255, 300 and 340 nm that reach the ground.
    rays: tuple[float, float, float]
    #: The burning ultraviolet with no ozone at all, over that under this shield.
    bare_times: float
    #: By how many percent the burning ultraviolet grows if one percent of this ozone goes.
    per_percent: float
    #: Percent of the ozone at 40 km the chlorine takes, in balance.
    taken_40: float
    #: Percent of the whole column the chlorine takes, in balance.
    taken: float
    #: How long an ozone molecule at 40 km lasts in full sun until light splits it, and how long
    #: its atom then stays free until it has joined an oxygen molecule again, in seconds.
    split_s: float
    rejoin_s: float
    #: What the sun makes new in a day, in Dobson units.
    made_du: float
    #: Ozone molecules one ClO at 40 km costs in a day.
    clo_day: float
    #: Ozone molecules an atom of all the stratosphere's chlorine costs in a year, on average.
    atom_year: float


@dataclass(frozen=True)
class _Layer:
    km: float
    air: float
    oxygen: float
    #: Oxygen molecules on a square centimetre above the layer's middle.
    above: float
    #: 1/(k₂[O₂][M]) in s: how long an oxygen atom stays free.
    atom_s: float
    k_ozone: float
    k_clo: float
    #: 2 k[NO₂] in 1/s, and the chlorine monoxide a ppb of chlorine brings, per cm³.
    nitrogen: float
    clo: float


def check_sky(sky: Sky) -> None:
    if sky.air not in ("oxygen", "real"):
        raise ValueError("the air is oxygen alone or the real mixture")
    low, high = CHLORINE_PPB
    if not low <= sky.chlorine_ppb <= high:
        raise ValueError("the chlorine is naught to 20 parts per billion")
    low, high = SUN_DEG
    if not low <= sky.sun_deg <= high:
        raise ValueError("the sun stands 10 to 90 degrees above the horizon")


def check_ozone(ozone: list[float]) -> None:
    if len(ozone) != LAYERS or not all(0 <= x < math.inf for x in ozone):
        raise ValueError("the ozone is one number of naught or more for each of the 60 layers")


def standard_air(km: float) -> tuple[float, float]:
    """The standard atmosphere's temperature in K and pressure in Pa, up to 60 km."""
    if not 0 <= km <= LAYERS:
        raise ValueError("the column reaches from the ground to 60 km")
    pressure = SEA_PA
    pull = G0 * AIR_KG_MOL / GAS_R * 1000
    for k, (foot, kelvin, lapse) in enumerate(STANDARD):
        end = STANDARD[k + 1][0] if k + 1 < len(STANDARD) else LAYERS
        rise = min(km, end) - foot
        there = kelvin + lapse * rise
        pressure *= math.exp(-pull * rise / kelvin) if lapse == 0 else (kelvin / there) ** (pull / lapse)
        if km <= end:
            return there, pressure
    raise AssertionError("unreachable")  # pragma: no cover


def arrhenius(rate: tuple[float, float], kelvin: float) -> float:
    return rate[0] * math.exp(-rate[1] / kelvin)


def between(points: tuple[tuple[float, float], ...], at: float) -> float:
    """The straight line through ``points``, level beyond both ends."""
    if at <= points[0][0]:
        return points[0][1]
    for (x0, y0), (x1, y1) in pairwise(points):
        if at <= x1:
            return y0 + (y1 - y0) * (at - x0) / (x1 - x0)
    return points[-1][1]


@lru_cache(maxsize=1)
def layers() -> tuple[_Layer, ...]:
    """Every layer at its middle, from the top down, with all that no setting changes."""
    out = []
    for k in range(LAYERS):
        km = LAYERS - k - 0.5
        kelvin, pascal = standard_air(km)
        air = pascal / (K_B * kelvin) / 1e6
        stratosphere = km > TROPOPAUSE_KM
        no2 = between((NO2_LOW, NO2_HIGH), km) * 1e-9 * air if stratosphere else 0.0
        out.append(
            _Layer(
                km=km,
                air=air,
                oxygen=OXYGEN_SHARE * air,
                above=OXYGEN_SHARE * pascal / (G0 * AIR_KG_MOL / AVOGADRO) / 1e4,
                atom_s=atom_free_s(km),
                k_ozone=arrhenius(RATE_OZONE, kelvin),
                k_clo=arrhenius(RATE_CLO, kelvin),
                nitrogen=2 * arrhenius(RATE_NO2, kelvin) * no2,
                clo=between(CLO_SHARE, km) * 1e-9 * air,
            )
        )
    return tuple(out)


def atom_free_s(km: float) -> float:
    """How long an oxygen atom stays free at ``km``: ``1/(k₂[O₂][M])``, Jacob's 10.1."""
    kelvin, pascal = standard_air(km)
    air = pascal / (K_B * kelvin) / 1e6
    return 1 / (RATE_JOIN[0] * (kelvin / 300) ** -RATE_JOIN[1] * OXYGEN_SHARE * air * air)


def _oxygen_cross(nm: float) -> float:
    """Oxygen's cross section in cm²; below 205 nm the table's first."""
    at = max(nm - OXYGEN_FROM_NM, 0.0)
    k = int(at)
    if k >= len(OXYGEN_CROSS) - 1:
        return 0.0
    return (OXYGEN_CROSS[k] + (OXYGEN_CROSS[k + 1] - OXYGEN_CROSS[k]) * (at - k)) * 1e-24


def reddening(nm: float) -> float:
    """The CIE's erythemal weight of a wavelength: 1 up to 298 nm, then falling."""
    if nm <= 298:
        return 1.0
    return 10 ** (0.094 * (298 - nm)) if nm <= 328 else 10 ** (0.015 * (140 - nm))


@lru_cache(maxsize=1)
def bands() -> tuple[tuple[float, float, float, float], ...]:
    """Each band's photons per cm² and second, the cross sections of oxygen and of ozone in cm²,
    and its reddening power in W/m² (naught below 250 nm), taken at its middle."""
    out = []
    edges = [band[0] for band in BANDS[1:]] + [BANDS_END_NM]
    for (low, cross, milliwatt), high in zip(BANDS, edges, strict=True):
        nm = (low + high) / 2
        photons = milliwatt / 1000 * nm * 1e-9 / (PLANCK * LIGHT_M_S) / 1e4
        burning = milliwatt / 1000 * reddening(nm) if low >= BURN_FROM_NM else 0.0
        out.append((photons, _oxygen_cross(nm), cross * 1e-20, burning))
    return tuple(out)


def splitting(oxygen_above: float, ozone_above: float) -> tuple[float, float]:
    """``J₁`` and ``J₃``: the oxygen and the ozone molecules split a second, of one, under these
    molecules on a square centimetre with the sun overhead."""
    j_oxygen, j_ozone = 0.0, FAR_SPLIT
    for photons, oxygen, ozone, _ in bands():
        light = photons * math.exp(-oxygen * oxygen_above - ozone * ozone_above)
        j_oxygen += light * oxygen
        j_ozone += light * ozone
    return j_oxygen, j_ozone


def _terms(layer: _Layer, sky: Sky, ozone_above: float) -> tuple[float, float, float]:
    """A layer's ``dx/dt = made − loss·x − meet·x²`` under this much ozone, per second."""
    j_oxygen, j_ozone = splitting(layer.above, ozone_above)
    atoms = j_ozone * layer.atom_s * LIT
    real = sky.air == "real"
    catalysts = 2 * layer.k_clo * layer.clo * sky.chlorine_ppb + (layer.nitrogen if real else 0.0)
    lifted = 1 / (LIFT_DAYS * DAY_S) if real else 0.0
    return 2 * j_oxygen * layer.oxygen * LIT, catalysts * atoms + lifted, 2 * layer.k_ozone * atoms


def balance(sky: Sky) -> list[float]:
    """The ozone of every layer, molecules per cm³ from the top down, once made and lost agree."""
    check_sky(sky)
    out: list[float] = []
    above, x = 0.0, 1e9
    for layer in layers():
        for _ in range(ROUNDS):
            made, loss, meet = _terms(layer, sky, above + x * LAYER_CM / 2)
            found = 2 * made / (loss + math.sqrt(loss * loss + 4 * made * meet))
            settled = abs(found - x) <= SETTLED * x
            x = math.sqrt(x * found)
            if settled:
                break
        out.append(x)
        above += x * LAYER_CM
    return out


def step(sky: Sky, ozone: list[float], days: float) -> list[float]:
    """The column ``days`` later: from the top down, each layer by the exact solution of
    ``dx/dt = made − loss·x − meet·x²`` under the light its shadow leaves it now."""
    check_sky(sky)
    check_ozone(ozone)
    if not 0 < days <= 100:
        raise ValueError("a step is more than naught and at most 100 days")
    out = []
    above = 0.0
    for layer, x in zip(layers(), ozone, strict=True):
        made, loss, meet = _terms(layer, sky, above + x * LAYER_CM / 2)
        root = math.sqrt(loss * loss + 4 * made * meet)
        grown = math.tanh(root * days * DAY_S / 2)
        after = (x * root + (2 * made - loss * x) * grown) / (root + (2 * meet * x + loss) * grown)
        out.append(after)
        above += after * LAYER_CM
    return out


def dobson(ozone: list[float]) -> float:
    return sum(ozone) * LAYER_CM / DOBSON


def cross_section(nm: float) -> float:
    """Ozone's cross section in cm² in the band ``nm`` lies in."""
    if not BANDS[0][0] <= nm < BANDS_END_NM:
        raise ValueError("the bands reach from 204 to 342.5 nm")
    return next(band[1] for band in reversed(BANDS) if band[0] <= nm) * 1e-20


def passed(nm: float, du: float, sun_deg: float) -> float:
    """The share of a ray of ``nm`` that comes through ``du`` with the sun at ``sun_deg``."""
    return math.exp(-cross_section(nm) * du * DOBSON / math.sin(math.radians(sun_deg)))


def burn(du: float, sun_deg: float) -> float:
    """The reddening power of the direct sunlight under ``du``, in W per m² of level ground."""
    if not 0 <= du <= MOST_DU:
        raise ValueError("a shield is naught to 2000 Dobson units")
    sine = math.sin(math.radians(sun_deg))
    slant = du * DOBSON / sine
    return sine * (FAR_BURN + sum(power * math.exp(-ozone * slant) for _, _, ozone, power in bands()))


def _course(ozone: list[float]) -> tuple[float, list[float], list[float]]:
    """What the sun makes of the column in a day, in Dobson units, and for each layer the ozone
    molecules split a second, of one, and those one ClO costs in a day (two a round)."""
    made = above = 0.0
    split, cost = [], []
    for layer, x in zip(layers(), ozone, strict=True):
        j_oxygen, j_ozone = splitting(layer.above, above + x * LAYER_CM / 2)
        made += 2 * j_oxygen * layer.oxygen * LIT * DAY_S
        split.append(j_ozone)
        cost.append(2 * layer.k_clo * j_ozone * layer.atom_s * x * LIT * DAY_S)
        above += x * LAYER_CM
    return made * LAYER_CM / DOBSON, split, cost


def _atom_year(cost: list[float]) -> float:
    """What an atom of the stratosphere's chlorine costs in a year, whatever it is bound in."""
    high = [(layer, c) for layer, c in zip(layers(), cost, strict=True) if layer.km > TROPOPAUSE_KM]
    return 365.25 * sum(c * layer.clo for layer, c in high) / sum(layer.air * 1e-9 for layer, _ in high)


def figures(sky: Sky, ozone: list[float] | None = None) -> ShieldFigures:
    """The page's figures for the column ``ozone``, or for the setting's balance."""
    settled = balance(sky)
    now = settled if ozone is None else ozone
    check_ozone(now)
    clean = balance(Sky(air=sky.air, chlorine_ppb=0.0, sun_deg=sky.sun_deg))
    du = dobson(now)
    peak = max(range(LAYERS), key=now.__getitem__)
    burning = burn(du, sky.sun_deg)
    made, split, cost = _course(now)
    return ShieldFigures(
        du=du,
        mm=du / 100,
        grams_m2=du * DOBSON * 1e4 * OZONE_G,
        peak_km=layers()[peak].km,
        peak_cm3=now[peak],
        cover=cross_section(RAYS_NM[0]) * du * DOBSON,
        rays=(
            passed(RAYS_NM[0], du, sky.sun_deg),
            passed(RAYS_NM[1], du, sky.sun_deg),
            passed(RAYS_NM[2], du, sky.sun_deg),
        ),
        bare_times=burn(0.0, sky.sun_deg) / burning,
        per_percent=100 * (burn(0.99 * du, sky.sun_deg) / burning - 1),
        taken_40=100 * (1 - settled[MARK_LAYER] / clean[MARK_LAYER]),
        taken=100 * (1 - dobson(settled) / dobson(clean)),
        split_s=1 / split[MARK_LAYER],
        rejoin_s=layers()[MARK_LAYER].atom_s,
        made_du=made,
        clo_day=cost[MARK_LAYER],
        atom_year=_atom_year(cost),
    )
