"""When all atoms do the same, checked: the onset's temperature for the gas of one of the first experiments; the
lowest state's share for a million atoms against the law for many, and for a thousand against the first correction
for few; ordinary atoms by Boltzmann's sum over the trap's states (derived); and the wavelength at the temperature
at which the first condensate of rubidium showed.

The task's sources were two Wikipedia articles; the trap's formulas were read in Dalfovo and others' review
instead, since Wikipedia's critical temperature is that of a uniform gas. There is no time loop: the page draws the
browser port (``simulate/condensate.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bose_einstein_gas as engine

_REVIEW_CITE = (
    "F. Dalfovo, S. Giorgini, L. P. Pitaevskii, S. Stringari, “Theory of Bose-Einstein condensation in trapped "
    "gases”, Reviews of Modern Physics 71, 463 (1999)"
)
_REVIEW_URL = "https://arxiv.org/abs/cond-mat/9806038"
_ONSET = Source(
    cite=f"{_REVIEW_CITE}, equation 14",
    url=_REVIEW_URL,
    quote="k_B T_c^0 = ħω_ho (N/ζ(3))^{1/3} = 0.94 ħω_ho N^{1/3} … In one of the first experiments at JILA (Ensher "
    "et al., 1996) for example, the average level spacing was about 9 nK, corresponding to a critical temperature "
    "[see Eq. (14)] of about 300 nK with 40000 atoms in the trap.",
)
_SHARE = Source(
    cite=f"{_REVIEW_CITE}, equation 15",
    url=_REVIEW_URL,
    quote="one gets the T-dependence of the condensate fraction for T < T_c^0: N_0/N = 1 − (T/T_c^0)^3.",
)
_FEW = Source(
    cite=f"{_REVIEW_CITE}, equation 19",
    url=_REVIEW_URL,
    quote="N_0/N = 1 − (T/T_c^0)^3 − 3ω̄ζ(2)/(2ω_ho[ζ(3)]^{2/3}) (T/T_c^0)^2 N^{−1/3} … For N = 1000 prediction (19) "
    "is already indistinguishable from the exact result obtained by summing explicitly over the excited states of "
    "the harmonic oscillator Hamiltonian, apart from a narrow region near T_c^0",
)
_STATES = Source(
    cite=f"{_REVIEW_CITE}, equation 2",
    url=_REVIEW_URL,
    quote="ε_{nx ny nz} = (n_x + 1/2)ħω_x + (n_y + 1/2)ħω_y + (n_z + 1/2)ħω_z, where {n_x, n_y, n_z} are "
    "non-negative integers.",
)
_WAVE = Source(
    cite="Wikipedia, “Thermal de Broglie wavelength”, §Massive particles",
    url="https://en.wikipedia.org/wiki/Thermal_de_Broglie_wavelength",
    quote="λ_th = h/√(2π m k_B T), where h is the Planck constant, m is the mass of a gas particle, k_B is the "
    "Boltzmann constant, and T is the temperature of the gas.",
)
_FIRST = Source(
    cite="M. H. Anderson, J. R. Ensher, M. R. Matthews, C. E. Wieman, E. A. Cornell, “Observation of Bose-Einstein "
    "Condensation in a Dilute Atomic Vapor”, Science 269, 198 (1995), abstract",
    url="https://doi.org/10.1126/science.269.5221.198",
    quote="The condensate fraction first appeared near a temperature of 170 nanokelvin and a number density of "
    "2.5 x 10^12 per cubic centimeter",
)

#: Written out again by hand: h/k in nK a hertz, and the zeta function at 2 and at 3.
_NK_HZ = 0.0479924307
_ZETA_2 = math.pi**2 / 6
_ZETA_3 = 1.2020569
#: A trap whose steps are 9 nK high.
_JILA_HZ = 9 / _NK_HZ


def _half(atoms: float) -> float:
    """Half the onset's temperature for so many atoms at 187 swings a second, nK."""
    return 0.5 * _NK_HZ * 187 * (atoms / _ZETA_3) ** (1 / 3)


def _figures(atoms: float, trap_hz: float, temperature_nk: float) -> engine.GasFigures:
    return engine.figures(engine.Gas(atoms, trap_hz, temperature_nk))


def _boltzmann() -> float:
    """40 000 ordinary atoms at 150 nK, in steps of 187 swings a second: one direction's states summed, cubed."""
    ratio = _NK_HZ * 187 / 150
    return 40_000 / sum(math.exp(-n * ratio) for n in range(2000)) ** 3


CASES: tuple[Case, ...] = (
    Case(
        key="onset",
        unit="nK",
        expected=lambda: 0.94 * 9 * 40_000 ** (1 / 3),
        measured=lambda: _figures(40_000, _JILA_HZ, 250).onset_nk,
        # The source rounds 0.9405 to 0.94.
        tolerance=0.001,
        sources=(_ONSET,),
        setting={"atoms": 40_000, "trap_hz": _JILA_HZ, "temperature_nk": 250},
    ),
    Case(
        key="many",
        unit="%",
        expected=lambda: 100 * (1 - 0.5**3),
        measured=lambda: 100 * _figures(1_000_000, 187, _half(1_000_000)).share,
        # The law is for endlessly many; a million still lack half a point.
        tolerance=0.01,
        sources=(_SHARE,),
        setting={"atoms": 1_000_000, "trap_hz": 187, "temperature_nk": _half(1_000_000)},
    ),
    Case(
        key="few",
        unit="%",
        expected=lambda: 100 * (1 - 0.5**3 - 1.5 * _ZETA_2 / _ZETA_3 ** (2 / 3) * 0.5**2 / 10),
        measured=lambda: 100 * _figures(1000, 187, _half(1000)).share,
        # The next correction, which the source leaves out, is worth some half a point for a thousand atoms.
        tolerance=0.01,
        sources=(_FEW,),
        setting={"atoms": 1000, "trap_hz": 187, "temperature_nk": _half(1000)},
    ),
    Case(
        key="ordinary",
        unit="",
        expected=_boltzmann,
        measured=lambda: _figures(40_000, 187, 150).ordinary,
        tolerance=1e-6,
        sources=(_STATES,),
        setting={"atoms": 40_000, "trap_hz": 187, "temperature_nk": 150},
        derived=True,
    ),
    Case(
        key="wave",
        unit="µm",
        expected=lambda: (
            6.62607015e-34 / math.sqrt(2 * math.pi * 86.90918 * 1.660539e-27 * 1.380649e-23 * 170e-9) * 1e6
        ),
        measured=lambda: _figures(40_000, 187, 170).wave_um,
        tolerance=1e-6,
        sources=(_WAVE, _FIRST),
        setting={"atoms": 40_000, "trap_hz": 187, "temperature_nk": 170},
    ),
)
