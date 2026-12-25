"""How a smoke alarm notices smoke, checked: the current that smoke leaves an ion chamber, against Hosemann's formula as
Mulholland and Liu print it, and how it goes with the droplets' size, against what they measured; the light a ball scatters
to one angle, against the sample calculation of Bohren and Huffman's book; the light alarm that misses droplets of 0.1 µm,
against their detectors, and Rayleigh's sixth power behind it (derived); and the smoke the alarm is set to, 2 % a foot.

All sources were read on 2026-12-25; the paper's printed page 237 (eq. 10 and 11) as an image, since the scan's text garbles
the formulas. Bohren and Huffman's book is sold and was not read: its sample is taken from the documentation of miepython,
which compares itself with it.

There is no time loop: the page draws the browser port (``simulate/smokealarm.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`, and for the sample its :func:`mie`, and for the size its
:func:`current_left`, since so few fine droplets weigh less than the page sets.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import smoke_detector as engine

_PAPER = "https://nvlpubs.nist.gov/nistpubs/jres/85/jresv85n3p223_A1b.pdf"
_CITE = (
    "G. W. Mulholland and B. Y. H. Liu, “Response of Smoke Detectors to Monodisperse Aerosols”, Journal of Research of the "
    "National Bureau of Standards 85 (1980), 223–238"
)

_HOSEMANN = Source(
    cite=f"{_CITE}, §7.3, eq. 10",
    url=_PAPER,
    quote="(I₀ − I)/I₀ = ND̄/2η + 1 − √((ND̄/2η)² + 1) (10) where I₀ is the ionization current in the absence of smoke and "
    "η is the chamber constant",
)
_SIZE = Source(
    cite=f"{_CITE}, §7.3, eq. 8 and 9, and §8",
    url=_PAPER,
    quote="R(D) = 6.7 D_g^1.1 (R-2) (8) R(D) = 5.8 D_g^0.81 (R-3) (9) … The exponent characterizing the dependence of the "
    "ionization detector output on particle size was found to be within ± 20 percent of Hosemann's predicted value of 1 for "
    "two detectors for the particle size range 0.05 < D < 1.3 µm.",
)
_BLIND = Source(
    cite=f"{_CITE}, §6.1",
    url=_PAPER,
    quote="The light scattering type detectors did not respond to particle sizes of 0.10 µm and less at concentrations as "
    "high as 3 × 10⁶ particles/cm³.",
)
_RAYLEIGH = Source(
    cite=f"{_CITE}, §7.2, eq. 7",
    url=_PAPER,
    quote="I/I₀ = π⁴/(8r²) ((n² − 1)/(n² + 2))² D⁶/λ⁴ (1 + cos²θ) (7) where n is the index of refraction, θ the scattering "
    "angle (figure 1), D the particle diameter, λ the wavelength, and r the distance from the scatterer. It is known that "
    "this limit is realized for values of D/λ < 0.1.",
)
_FOOT = Source(
    cite=f"{_CITE}, §6.1",
    url=_PAPER,
    quote="The alarm voltages labeled in the figures correspond to the detector signal produced by a polydisperse smoke "
    "aerosol with an optical density of 0.029/m (2% attenuation/ft).",
)
_BOHREN = Source(
    cite="S. Prahl, miepython 2.5.4, “Mie Scattering Algorithms”, §Test to match Bohren's Sample Calculation",
    url="https://miepython.readthedocs.io/en/2.5.4/07_algorithm.html",
    quote="S1, S2 = miepython.mie_S1_S2(1.55, 5.213, mu, norm='bohren') … ANGLE S11 POL S33 S34 … 18 0.35688492 "
    "-0.04578478 0.98602789 0.16016480",
)

#: A droplet of 1 µm by hand: 990 kg/m³ · π/6 · 1e-18 m³, in mg.
_DROPLET_MG = 990 * math.pi / 6 * 1e-12


def _mass(per_cm3: float, size_um: float) -> float:
    """The mass of so many droplets, mg/m³, by hand: the page is set by the mass."""
    return per_cm3 * 1e6 * _DROPLET_MG * size_um**3


def _setting(size_um: float, mass_mg_m3: float) -> dict[str, float | str]:
    return {"size_um": size_um, "mass_mg_m3": mass_mg_m3, "drop_pct": 23.0}


def _figures(per_cm3: float, size_um: float) -> engine.SmokeFigures:
    return engine.figures(engine.Smoke(size_um, _mass(per_cm3, size_um)))


def _exponent() -> float:
    """From 0.05 to 1.3 µm, at 1e4 droplets a cubic centimetre: how fast the lost current grows with the size. So
    few, so that the current stays far from being used up."""
    small, large = (1 - engine.current_left(10_000.0, size) for size in engine.SIZE_UM)
    return math.log(large / small) / math.log(engine.SIZE_UM[1] / engine.SIZE_UM[0])


def _a_foot() -> float:
    """What the reference smoke takes from a beam on a foot, %."""
    mass = engine.light_alarm_mg(engine.ALARM_UM)
    lost = engine.figures(engine.Smoke(engine.ALARM_UM, mass)).lost_1m
    return 100 * (1 - (1 - lost) ** 0.3048)


CASES: tuple[Case, ...] = (
    Case(
        key="current",
        unit="%",
        # N·D = 2.5e6/cm³ · 0.2e-4 cm = 50/cm², as large as η: 1/2 + 1 − √(1/4 + 1) = 38.2 %.
        expected=lambda: 100 * (0.5 + 1 - math.sqrt(1.25)),
        measured=lambda: 100 * (1 - _figures(2.5e6, 0.2).current_left),
        tolerance=1e-9,
        sources=(_HOSEMANN,),
        setting=_setting(0.2, 10.37),
    ),
    Case(
        key="size",
        unit="",
        # The mean of the two detectors' 1.1 and 0.81.
        expected=lambda: (1.1 + 0.81) / 2,
        measured=_exponent,
        # The spread the paper gives.
        tolerance=0.2,
        sources=(_SIZE,),
        setting=_setting(1.3, 11.4),
    ),
    Case(
        key="sample",
        unit="",
        expected=lambda: 0.35688492,
        measured=lambda: engine.mie(5.213, 1.55, math.cos(math.pi / 10))[0] / engine.mie(5.213, 1.55, 1.0)[0],
        tolerance=1e-7,
        sources=(_BOHREN,),
        setting=_setting(1.3, 1.0),
    ),
    Case(
        key="blind",
        unit="",
        # No answer at all; the page's alarm gets 0.4 % of the light it sounds at.
        expected=lambda: 0.0,
        measured=lambda: _figures(3.0e6, 0.1).light_share,
        tolerance=0.01,
        sources=(_BLIND,),
        setting=_setting(0.1, 1.56),
    ),
    Case(
        key="sixth",
        unit="",
        # Half the size: 2⁶ = 64 times less light from each, 2³ = 8 times as many in the same mass: 8 times the mass.
        expected=lambda: 2**6 / 2**3,
        measured=lambda: engine.light_alarm_mg(0.05) / engine.light_alarm_mg(0.1),
        # Rayleigh's law holds below a tenth of the wavelength, 0.094 µm: 0.1 µm is just past it.
        tolerance=0.05,
        sources=(_RAYLEIGH,),
        derived=True,
        setting=_setting(0.1, 433.0),
    ),
    Case(
        key="foot",
        unit="%",
        expected=lambda: 2.0,
        measured=_a_foot,
        # The paper writes 2 %; 0.029 a metre makes 2.01 %.
        tolerance=0.01,
        sources=(_FOOT,),
        setting=_setting(0.3, 12.3),
    ),
)
