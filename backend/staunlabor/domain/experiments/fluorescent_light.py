"""The shirt that shines brighter than white (the page ``fluorescence``): dyes that swallow light
of one colour and give light of another back.

**What is measured.** For each of four dyes how strongly it swallows light at every wavelength
and which light it sends out (:data:`DYES`): PhotochemCAD's spectra (Du and others 1998, Dixon,
Taniguchi and Lindsey 2005), as S. Prahl keeps them at omlc.org, averaged here over 5 nm with
the greatest value as 1, a reading below naught taken as naught. *Shirt*: Coumarin 1 in ethanol,
one of the brighteners put into textiles and detergents (PubChem, CID 7050). *Tonic water*:
quinine sulphate in dilute sulphuric acid. *Yellow marker*: fluorescein in basic ethanol. *Pink
marker*: rhodamine B in ethanol. With them stands the quantum yield, how many quanta come back
for one swallowed.

**What is swallowed** (:func:`swallowed`). The Beer-Lambert law, ``1 - 10**(-A)``, the absorbance
``A`` following the measured spectrum. How much dye there is, is the page's own choice
(:data:`STRENGTH`): so much that a thousandth of the best-swallowed colour gets through.

**What comes back** (:func:`figures`). Kasha's and Vavilov's rules: the light sent out and the
yield do not depend on the colour that came in. So one quantum in gives at most one quantum out,
from the same spectrum each time, on average with less energy; the rest warms the dye. A few
quanta may still be bluer than the lamp (:func:`bluer`): what they have more was the dye's warmth.

**The shirt by day** (:func:`by_day`). White cloth throws back :data:`CLOTH` of every colour. The
brightener takes the ultraviolet and violet of the CIE's standard daylight D65 out and adds its
own blue; for each wavelength the quanta that leave the cloth over those that fall on it.

**What it leaves out.** Light sent out and swallowed again by the same dye; that dyes in cloth, in
ink or in a drink behave a little otherwise than in these solutions; brightener light lost in the
cloth, so that the shirt here is at the upper end; bleaching; the lamp's own reflection, which the
page draws as if a filter held it back. How long the glow lasts, some nanoseconds, the page only
tells.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, get_args

Thing = Literal["shirt", "tonic", "yellow", "pink"]
THINGS: tuple[Thing, ...] = get_args(Thing)

#: The SI's exact values: Planck's constant, the speed of light, the elementary charge.
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
CHARGE_C = 1.602176634e-19

#: The lamps the engine takes, nm, and the step of the tables, nm.
LAMP_FROM_NM, LAMP_TO_NM = 300.0, 650.0
STEP_NM = 5.0

#: The page's amount of dye: the absorbance at the colour a dye swallows best.
STRENGTH = 3.0
#: From which share of the lamp's light swallowed on the page calls a thing glowing.
GLOWS_FROM = 0.05


def _table(text: str) -> tuple[float, ...]:
    return tuple(float(word) for word in text.split())


@dataclass(frozen=True)
class Dye:
    #: Quanta sent out for one swallowed.
    yield_share: float
    #: How strongly it swallows light, every 5 nm from 300 nm, the greatest as 1; past the end nothing.
    absorbs: tuple[float, ...]
    #: The quanta it sends out, every 5 nm from there on, the most as 1.
    emits_from_nm: float
    emits: tuple[float, ...]


DYES: dict[Thing, Dye] = {
    "shirt": Dye(
        yield_share=0.73,
        absorbs=_table(
            """
            0.087 0.103 0.116 0.131 0.129 0.158 0.218 0.297 0.398 0.512 0.633 0.756 0.865 0.942 0.987 1 0.968
            0.869 0.699 0.494 0.311 0.179 0.091 0.041 0.013 0.001
            """
        ),
        emits_from_nm=390.0,
        emits=_table(
            """
            0.008 0.02 0.045 0.097 0.192 0.327 0.483 0.645 0.796 0.911 0.974 1 0.992 0.951 0.885 0.813 0.737
            0.656 0.57 0.488 0.419 0.357 0.303 0.252 0.209 0.175 0.146 0.122 0.1 0.082 0.069 0.057 0.048 0.039
            0.033 0.027 0.023 0.019 0.016 0.014 0.012 0.01 0.009
            """
        ),
    ),
    "tonic": Dye(
        yield_share=0.546,
        absorbs=_table(
            """
            0.54 0.654 0.743 0.801 0.804 0.783 0.813 0.883 0.957 1 0.994 0.926 0.808 0.653 0.484 0.338 0.215
            0.128 0.072 0.038 0.019 0.01 0.005 0.002 0.001
            """
        ),
        emits_from_nm=380.0,
        emits=_table(
            """
            0.019 0.042 0.083 0.14 0.215 0.31 0.426 0.539 0.646 0.747 0.838 0.909 0.956 0.987 1 0.993 0.969
            0.937 0.898 0.851 0.791 0.731 0.675 0.619 0.563 0.505 0.453 0.407 0.364 0.323 0.285 0.251 0.222
            0.196 0.172 0.15 0.132 0.116 0.102 0.089 0.078 0.069 0.06 0.053 0.048
            """
        ),
    ),
    "yellow": Dye(
        yield_share=0.97,
        absorbs=_table(
            """
            0.115 0.092 0.077 0.076 0.089 0.096 0.08 0.058 0.041 0.03 0.025 0.023 0.022 0.021 0.021 0.022
            0.021 0.019 0.017 0.016 0.016 0.015 0.016 0.018 0.023 0.03 0.041 0.056 0.071 0.09 0.119 0.163
            0.225 0.288 0.333 0.37 0.435 0.555 0.732 0.912 1 0.895 0.631 0.354 0.166 0.074 0.032 0.014 0.008
            0.005 0.004 0.004 0.003 0.003 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002
            0.002 0.002 0.002 0.002 0.001 0.001
            """
        ),
        emits_from_nm=490.0,
        emits=_table(
            """
            0.001 0.002 0.004 0.011 0.03 0.082 0.197 0.408 0.686 0.911 1 0.955 0.829 0.677 0.547 0.447 0.378
            0.334 0.303 0.278 0.247 0.214 0.179 0.146 0.118 0.096 0.079 0.065 0.055 0.048 0.041 0.036 0.031
            0.026 0.022 0.018 0.015 0.012 0.01 0.008 0.007 0.005 0.005
            """
        ),
    ),
    "pink": Dye(
        yield_share=0.7,
        absorbs=_table(
            """
            0.135 0.143 0.119 0.069 0.035 0.022 0.017 0.024 0.038 0.049 0.066 0.08 0.073 0.053 0.034 0.022
            0.018 0.019 0.021 0.022 0.021 0.02 0.019 0.017 0.014 0.009 0.004 0.001 0 0.001 0.004 0.01 0.018
            0.03 0.042 0.058 0.078 0.105 0.145 0.195 0.252 0.304 0.346 0.393 0.466 0.578 0.73 0.886 1 0.999
            0.862 0.632 0.401 0.224 0.107 0.046 0.014 0.001
            """
        ),
        emits_from_nm=520.0,
        emits=_table(
            """
            0.023 0.035 0.065 0.12 0.218 0.372 0.581 0.803 0.956 1 0.945 0.823 0.679 0.553 0.449 0.376 0.327
            0.295 0.272 0.248 0.223 0.193 0.162 0.135 0.11 0.09 0.074 0.061 0.052 0.045 0.039 0.035 0.03 0.027
            0.023 0.02 0.017 0.015 0.012 0.01 0.009
            """
        ),
    ),
}

#: White cloth: the share of light it throws back at every wavelength, the white field of the
#: ColorChecker from 465 to 500 nm (Ohta 1997, as :mod:`sodium_lamp` has it).
CLOTH = 0.888
#: The CIE's standard daylight D65, its power every 5 nm from 300 to 700 nm.
DAYLIGHT = _table(
    """
    0.0341 1.6643 3.2945 11.7652 20.236 28.6447 37.0535 38.5011 39.9488 42.4302 44.9117 45.775 46.6383 49.3637
    52.0891 51.0323 49.9755 52.3118 54.6482 68.7015 82.7549 87.1204 91.486 92.4589 93.4318 90.057 86.6823
    95.7736 104.865 110.936 117.008 117.41 117.812 116.336 114.861 115.392 115.923 112.367 108.811 109.082
    109.354 108.578 107.802 106.296 104.79 106.239 107.689 106.047 104.405 104.225 104.046 102.023 100.0
    98.1671 96.3342 96.0611 95.788 92.2368 88.6856 89.3459 90.0062 89.8026 89.5991 88.6489 87.6987 85.4936
    83.2886 83.4939 83.6992 81.863 80.0268 80.1207 80.2146 81.2462 82.2778 80.281 78.2842 74.0027 69.7213
    70.6652 71.6091
    """
)
#: The amounts of brightener the page draws the shirt with, as absorbances, and the wavelengths
#: it draws, nm.
BRIGHTENERS = (0.0, 0.3, 1.0)
SHIRT_FROM_NM, SHIRT_TO_NM = 380, 700


@dataclass(frozen=True)
class Setup:
    thing: Thing = "tonic"
    #: The lamp's one wavelength, nm: a black light's at first.
    lamp_nm: float = 365.0

    def __post_init__(self) -> None:
        if self.thing not in THINGS:
            raise ValueError(f"the thing is one of {', '.join(THINGS)}")
        if not LAMP_FROM_NM <= self.lamp_nm <= LAMP_TO_NM:
            raise ValueError(f"the lamp shines at {LAMP_FROM_NM:g} to {LAMP_TO_NM:g} nm")


def quantum_ev(nm: float) -> float:
    """``E = h·c/λ``: the energy of one quantum of light, eV."""
    return PLANCK_J_S * LIGHT_M_S / (nm * 1e-9) / CHARGE_C


def absorbs(thing: Thing, nm: float) -> float:
    """How strongly a dye swallows light of ``nm``, 1 at its best: straight between the table's steps."""
    table = DYES[thing].absorbs
    place = (nm - LAMP_FROM_NM) / STEP_NM
    k = math.floor(place)
    at = [table[i] if i < len(table) else 0.0 for i in (k, k + 1)]
    return at[0] + (place - k) * (at[1] - at[0])


def swallowed(thing: Thing, nm: float, strength: float = STRENGTH) -> float:
    """``1 - 10**(-A)``: the share of the light of ``nm`` that the dye swallows."""
    return 1 - 10 ** (-strength * absorbs(thing, nm))


def returned(thing: Thing, nm: float) -> float:
    """How many quanta the thing sends out for one the lamp throws on it."""
    return DYES[thing].yield_share * swallowed(thing, nm)


def light_ev(thing: Thing) -> float:
    """What a quantum has that the dye sends out, on average, eV."""
    dye = DYES[thing]
    carried = sum(part * quantum_ev(dye.emits_from_nm + STEP_NM * k) for k, part in enumerate(dye.emits))
    return carried / sum(dye.emits)


def bluer(thing: Thing, nm: float) -> float:
    """The share of the quanta sent out that are bluer than ``nm``, each step standing for the
    5 nm round it."""
    dye = DYES[thing]
    below = 0.0
    for k, part in enumerate(dye.emits):
        start = dye.emits_from_nm + STEP_NM * (k - 0.5)
        below += part * min(1.0, max(0.0, (nm - start) / STEP_NM))
    return below / sum(dye.emits)


@dataclass(frozen=True)
class FluorescenceFigures:
    #: The share of the lamp's light swallowed, and whether that is enough to call it a glow.
    swallowed: float
    glows: bool
    #: Quanta sent out for one the lamp throws on the thing.
    returned: float
    #: One quantum of the lamp and, on average, one of the thing's own light, eV; the difference.
    lamp_ev: float
    light_ev: float
    loss_ev: float
    #: The share of the swallowed energy that stays as warmth.
    heat: float
    #: The share of the quanta sent out that are bluer than the lamp.
    bluer: float
    #: Where the thing's own light is strongest, nm.
    peak_nm: float


def figures(setup: Setup) -> FluorescenceFigures:
    """The page's numbers for ``setup``."""
    dye = DYES[setup.thing]
    taken = swallowed(setup.thing, setup.lamp_nm)
    lamp, light = quantum_ev(setup.lamp_nm), light_ev(setup.thing)
    return FluorescenceFigures(
        swallowed=taken,
        glows=taken >= GLOWS_FROM,
        returned=returned(setup.thing, setup.lamp_nm),
        lamp_ev=lamp,
        light_ev=light,
        loss_ev=lamp - light,
        heat=1 - dye.yield_share * light / lamp,
        bluer=bluer(setup.thing, setup.lamp_nm),
        peak_nm=dye.emits_from_nm + STEP_NM * dye.emits.index(max(dye.emits)),
    )


@dataclass(frozen=True)
class ShirtByDay:
    #: The quanta that leave the cloth over those that fall on it, every 5 nm from 380 to 700 nm.
    factors: tuple[float, ...]
    #: The greatest of them and where it lies, nm.
    peak: float
    peak_nm: float


def by_day(strength: float) -> ShirtByDay:
    """A white shirt with so much brightener, in daylight."""
    if not 0 <= strength <= STRENGTH:
        raise ValueError(f"the brightener's absorbance is 0 to {STRENGTH:g}")
    dye = DYES["shirt"]
    falls = [power * (LAMP_FROM_NM + STEP_NM * k) for k, power in enumerate(DAYLIGHT)]
    taken = sum(fall * swallowed("shirt", LAMP_FROM_NM + STEP_NM * k, strength) for k, fall in enumerate(falls))
    factors = []
    for nm in range(SHIRT_FROM_NM, SHIRT_TO_NM + 1, int(STEP_NM)):
        k = round((nm - dye.emits_from_nm) / STEP_NM)
        own = dye.emits[k] / sum(dye.emits) if 0 <= k < len(dye.emits) else 0.0
        fall = falls[round((nm - LAMP_FROM_NM) / STEP_NM)]
        factors.append(CLOTH * (1 - swallowed("shirt", nm, strength)) + dye.yield_share * taken * own / fall)
    peak = max(factors)
    return ShirtByDay(tuple(factors), peak, SHIRT_FROM_NM + STEP_NM * factors.index(peak))
