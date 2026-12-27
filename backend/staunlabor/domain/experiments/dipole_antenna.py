"""How long an aerial has to be (the page ``antenna``).

A metal rod, cut in the middle, stands in a radio wave; the receiver sits in the cut. The wave drives the rod's electrons to
and fro, and the push runs along the rod to its ends and back. Where it returns in step with the wave, the current swells:
that is so at a little under half a wavelength.

**The rod** (:func:`_at_the_peak`). The current along it is taken as ``sin(k·(ℓ/2 − |z|))``, naught at both ends. What the rod
then sets against the current in its middle, the resistance ``R`` by which it sends waves out itself and the reactance ``X``
by which it is out of step, are the closed forms of the *induced EMF method* (Wikipedia, "Dipole antenna", "Induced EMF
method"; the same with ``Cin`` in "Monopole antenna", "Input impedance", for half a dipole). "Better than about 10 %", it says there,
while the wavelength is more than about 60 rod diameters. This rod is a thousandth of the wavelength thick, 3 mm for
FM radio, so that its length in wavelengths alone decides: a phone's rod is the radio's, shrunk.

**What reaches the receiver** (:func:`share`). The wave comes from the side, its field along the rod. The open cut then has
the voltage ``U = E·(λ/π)·tan(kℓ/4)``, from the same current by reciprocity. The receiver is a resistance of 73.1 Ω, what a
half wave asks for. Everything is told as a share of what a lossless rod of exactly half a wave would hand to a receiver
fitted to it: ``4·R_½·R_L·tan²(kℓ/4)/|Z + R_L|²``.

**The coil** (:func:`coil_share`). A rod that is too short is out of step like a capacitor, ``X < 0``. A coil in its foot with as much
the other way puts it right, and the receiver is then taken as fitted to what is left. But the coil's wire has a resistance
of its own, ``R_c = |X|/Q``; ``Q = 100`` is this page's assumption. It heats up with ``R_c/(R + R_c)`` of the power.

**What it leaves out.** The resistance of the rod's own metal; ground, walls, hand and case; waves from other sides; the
narrower band of a rod with a coil. The true current is not quite a sine: at a full wavelength the model lets none through the
middle, a real rod a little. Phone aerials are bent strips beside a circuit board, no straight rods.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Speed of light, m/s, and the impedance of free space, Ω.
C_M_S = 299_792_458.0
ZETA_OHM = 376.730313668
#: The rod's thickness over the wavelength.
THICK = 0.001
#: The coil's quality: its reactance over its resistance. Assumed.
COIL_Q = 100.0
#: The radio's frequency, MHz, and the rod's length in wavelengths.
FREQUENCY_MHZ = (30.0, 3000.0)
WAVES = (0.04, 1.5)


@dataclass(frozen=True)
class Setup:
    frequency_mhz: float = 100.0
    #: The whole rod, tip to tip.
    length_m: float = 0.15
    #: Whether a coil sits in the middle; it counts only on a rod shorter than the resonant one.
    coil: bool = False

    def __post_init__(self) -> None:
        low, high = FREQUENCY_MHZ
        if not (math.isfinite(self.frequency_mhz) and low <= self.frequency_mhz <= high):
            raise ValueError(f"the frequency is {low:g} to {high:g} MHz")
        waves = self.length_m / wavelength_m(self.frequency_mhz)
        # A rod set to an end of the range may miss it by a rounding.
        if not (math.isfinite(waves) and WAVES[0] - 1e-9 <= waves <= WAVES[1] + 1e-9):
            raise ValueError(f"the rod is {WAVES[0]:g} to {WAVES[1]:g} wavelengths long")


def wavelength_m(frequency_mhz: float) -> float:
    """``λ = c/f``."""
    return C_M_S / (frequency_mhz * 1e6)


def _si(x: float) -> float:
    """``Si(x) = ∫₀ˣ sin t/t dt`` by its power series; x stays under 6π here."""
    term, total, n = x, x, 1
    while abs(term) > 1e-17 * abs(total):
        term *= -x * x / ((n + 1) * (n + 2))
        n += 2
        total += term / n
    return total


def _cin(x: float) -> float:
    """``Cin(x) = ∫₀ˣ (1 − cos t)/t dt`` by its power series."""
    term, total, n = x * x / 2, x * x / 4, 2
    while abs(term) > 1e-17 * abs(total):
        term *= -x * x / ((n + 1) * (n + 2))
        n += 2
        total += term / n
    return total


def _at_the_peak(waves: float) -> tuple[float, float]:
    """``R·sin²(kℓ/2)`` and ``X·sin²(kℓ/2)``, Ω: both as the current's peak meets them, finite at every length."""
    x = 2 * math.pi * waves
    thin = math.pi * THICK * THICK / waves
    si, si2, cin, cin2 = _si(x), _si(2 * x), _cin(x), _cin(2 * x)
    unit = ZETA_OHM / (2 * math.pi)
    real = cin + 0.5 * math.sin(x) * (si2 - 2 * si) + 0.5 * math.cos(x) * (2 * cin - cin2)
    slim = math.log(waves / THICK)
    other = si + math.cos(x) * (si - 0.5 * si2) - math.sin(x) * (slim - cin + 0.5 * cin2 + 0.5 * _cin(thin))
    return unit * real, unit * other


#: What a rod of exactly half a wavelength sends out by, Ω, and with it the receiver's resistance.
HALF_OHM = ZETA_OHM / (4 * math.pi) * _cin(2 * math.pi)


def _resonant_waves() -> float:
    """The shortest rod without a reactance, in wavelengths: between 0.4, where ``X < 0``, and 0.5, where it is 42.5 Ω."""
    low, high = 0.4, 0.5
    for _ in range(50):
        middle = (low + high) / 2
        if _at_the_peak(middle)[1] < 0:
            low = middle
        else:
            high = middle
    return high


#: The length that resonates, in wavelengths.
RESONANT_WAVES = _resonant_waves()


def share(waves: float) -> float:
    """What the bare rod hands to the receiver, over what a fitted half wave would."""
    real, other = _at_the_peak(waves)
    half = math.pi * waves
    s, reach = math.sin(half), 1 - math.cos(half)
    met = (real + HALF_OHM * s * s) ** 2 + other**2
    return (2 * HALF_OHM * reach * s) ** 2 / met


def coil_share(waves: float) -> tuple[float, float]:
    """The same for a rod shorter than the resonant one with its coil and a receiver fitted to both, and the share of the
    power that heats the coil."""
    real, other = _at_the_peak(waves)
    wire = max(0.0, -other) / COIL_Q
    reach = 1 - math.cos(math.pi * waves)
    return HALF_OHM * reach * reach / (real + wire), wire / (real + wire)


@dataclass(frozen=True)
class AntennaFigures:
    wavelength_m: float
    #: The rod in wavelengths, half a wavelength, and the length that resonates, m.
    waves: float
    half_m: float
    resonant_m: float
    #: R and X in the rod's middle, Ω; None within a twentieth of a full wavelength, where the middle has next to no current.
    radiation_ohm: float | None
    reactance_ohm: float | None
    #: Whether a coil is at work: asked for, and the rod shorter than the resonant one.
    loaded: bool
    #: What reaches the receiver, over what a fitted half wave would bring, and what of the power heats the coil.
    share: float
    heat: float
    #: The current's peak on the rod, over that on the bare resonant rod.
    current: float


def _peak_current(waves: float, loaded: bool) -> float:
    """The current's peak per ``E·λ/π``, 1/Ω."""
    real, other = _at_the_peak(waves)
    half = math.pi * waves
    s, reach = math.sin(half), 1 - math.cos(half)
    if loaded:
        return reach / (2 * (real + max(0.0, -other) / COIL_Q))
    return reach / math.hypot(real + HALF_OHM * s * s, other)


def figures(setup: Setup) -> AntennaFigures:
    """The page's numbers for ``setup``."""
    wave = wavelength_m(setup.frequency_mhz)
    waves = setup.length_m / wave
    loaded = setup.coil and waves < RESONANT_WAVES - 1e-9
    real, other = _at_the_peak(waves)
    middle = math.sin(math.pi * waves) ** 2
    dead = abs(waves - 1) < 0.05
    got, heat = coil_share(waves) if loaded else (share(waves), 0.0)
    return AntennaFigures(
        wavelength_m=wave,
        waves=waves,
        half_m=wave / 2,
        resonant_m=RESONANT_WAVES * wave,
        radiation_ohm=None if dead else real / middle,
        reactance_ohm=None if dead else other / middle,
        loaded=loaded,
        share=got,
        heat=heat,
        current=_peak_current(waves, loaded) / _peak_current(RESONANT_WAVES, False),
    )
