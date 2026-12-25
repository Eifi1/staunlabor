"""Light bounces off an electron like a ball: how much longer its waves are
afterwards, and the kick the electron takes (the page ``compton``).

One quantum of light of the wavelength ``λ`` meets one electron at rest and goes
on at the angle ``θ``. A. H. Compton ("A Quantum Theory of the Scattering of X-Rays
by Light Elements", *Physical Review* 21, 483, 1923) reckoned it as the hit of two
balls: the quantum brings the energy ``h·c/λ`` and the momentum ``h/λ``, and both are
kept.

**The wave** (:func:`figures`). With the electron's energy and momentum as
relativity has them the two balances give ``λ' = λ + h/(m·c)·(1 − cos θ)``: longer by
an amount that hangs on the angle alone, 2.43 pm at a right angle and twice that
straight back (his equation 5; Wikipedia, "Compton scattering").

**The electron.** It takes the energy the quantum has lost, ``K = h·c/λ − h·c/λ'``,
and leaves on the other side at ``φ`` with ``cot φ = (1 + λ_C/λ)·tan(θ/2)`` (Wikipedia,
equation 4), as fast as ``v/c = √(K·(K + 2mc²))/(K + mc²)``.

**When nothing gives way.** "If the kinetic energy of recoil of an electron is less
than the energy required to remove the electron from the atom, there is no chance
for the electron to recoil in the manner we have supposed" (Compton, p. 502). The
least that frees an electron from a lone carbon atom, 11.26 eV, is the page's mark
for that (``held``): below it the figures are those of a free electron, which matter
does not offer. The atom as a whole then takes the push, and is so heavy that the
wave stays as good as unchanged.

**What it leaves out.** How often a quantum goes which way (the Klein–Nishina
formula): the angle is the reader's choice, in nature it is left to chance. The
electron's own motion in the atom, which blurs the shifted line; how firmly the
atom's inner electrons are bound; quanta that are swallowed (``photoeffect``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The SI's exact values, Planck's constant, the speed of light, the elementary charge; the electron's mass (CODATA 2022).
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
CHARGE_C = 1.602176634e-19
ELECTRON_KG = 9.1093837139e-31
#: ``h/(m·c)``, pm; ``h·c``, eV·pm; ``m·c²``, eV.
COMPTON_PM = PLANCK_J_S / (ELECTRON_KG * LIGHT_M_S) * 1e12
HC_EV_PM = PLANCK_J_S * LIGHT_M_S / CHARGE_C * 1e12
REST_EV = ELECTRON_KG * LIGHT_M_S**2 / CHARGE_C
#: What frees the most loosely bound electron of a lone carbon atom, eV (NIST, Atomic Spectra Database).
CARBON_EV = 11.260288
#: The sliders' ends: from a hard gamma ray to the red end of the light we see, pm; the angle, degrees.
WAVES_PM = (1.5, 750_000.0)
ANGLES_DEG = (0.0, 180.0)


@dataclass(frozen=True)
class Bounce:
    """The page's setting: the wavelength before, pm, and the angle the light is turned by. The start is Compton's
    own: molybdenum's X-rays, 0.708 Å, at a right angle."""

    wave_pm: float = 70.8
    angle_deg: float = 90.0

    def __post_init__(self) -> None:
        if not WAVES_PM[0] <= self.wave_pm <= WAVES_PM[1]:
            raise ValueError(f"the wavelength, pm, is {WAVES_PM[0]:g} to {WAVES_PM[1]:g}")
        if not ANGLES_DEG[0] <= self.angle_deg <= ANGLES_DEG[1]:
            raise ValueError(f"the angle, degrees, is {ANGLES_DEG[0]:g} to {ANGLES_DEG[1]:g}")


@dataclass(frozen=True)
class ComptonFigures:
    """What the page shows of a bounce."""

    #: ``straight`` where the light is not turned, ``held`` where the kick would not free an electron, ``kicked`` else.
    outcome: str
    shift_pm: float
    out_pm: float
    #: The shift over the wavelength before.
    longer: float
    in_ev: float
    out_ev: float
    kick_ev: float
    #: The electron's angle on the other side of the way in; ``None`` where it is not touched.
    electron_deg: float | None
    #: Its speed over that of light.
    electron_c: float


def shift_pm(angle_deg: float) -> float:
    """``h/(m·c)·(1 − cos θ)``, written with ``2·sin²(θ/2)``: a small angle loses no digits so."""
    return 2 * COMPTON_PM * math.sin(math.radians(angle_deg) / 2) ** 2


def figures(bounce: Bounce) -> ComptonFigures:
    shift = shift_pm(bounce.angle_deg)
    out = bounce.wave_pm + shift
    energy = HC_EV_PM / bounce.wave_pm
    # Not the difference of the two energies: for visible light only its last digits would be left.
    kick = energy * shift / out
    half = math.radians(bounce.angle_deg) / 2
    lean = (1 + COMPTON_PM / bounce.wave_pm) * math.sin(half)
    touched = bounce.angle_deg > 0
    return ComptonFigures(
        outcome="straight" if not touched else "held" if kick < CARBON_EV else "kicked",
        shift_pm=shift,
        out_pm=out,
        longer=shift / bounce.wave_pm,
        in_ev=energy,
        out_ev=HC_EV_PM / out,
        kick_ev=kick,
        electron_deg=math.degrees(math.atan2(math.cos(half), lean)) if touched else None,
        electron_c=math.sqrt(kick * (kick + 2 * REST_EV)) / (kick + REST_EV),
    )
