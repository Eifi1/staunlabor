"""The mirror that takes the trembling out of a star, checked: how much wider a calm patch of air is in the infrared,
against Wikipedia's power of the wavelength; what the pushers leave for being too few and what the wind changes while the
mirror is late, against Claire Max's lecture on error budgets (UC Santa Cruz, after Hardy's book); the sharpness of the
page's telescope, against Maréchal's formula; its finest star, against the wave's own limit; and the star as it is drawn,
against the waves the mirror does not follow (derived).

The late mirror is worked out by another road than the engine's: Max's ``28.4·(τ/τ₀)^(5/3)`` with ``τ₀`` one over Greenwood's
frequency, for a single layer of air, where the engine takes the structure function over the way the wind goes.
There is no time loop: the page draws the browser port (``simulate/adaptivemirror.ts``), held to this engine by
``simulate/cases``. The expected values are worked by hand from the sources' numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import adaptive_optics as engine

_MAX = "https://www.ucolick.org/~max/289/Lectures%202020/Lecture%207%20-%20Error%20Budgets/Lecture7_2020_v1.pdf"
_CITE_MAX = "C. Max, Error Budgets, and Introduction to Class Projects, ASTR 289 Lecture 7, UC Santa Cruz (2020)"
_URL_FRIED = "https://en.wikipedia.org/wiki/Fried_parameter"
_URL_AO = "https://en.wikipedia.org/wiki/Adaptive_optics"

_CALM = Source(
    cite="Wikipedia, “Fried parameter”, §Mathematical definition",
    url=_URL_FRIED,
    quote="Because r0 varies with wavelength as λ6/5, its value is only meaningful when the observation wavelength is "
    "specified. If not stated, it is typically assumed to be λ=0.5μm (in the visible spectrum).",
)
_SITES = Source(
    cite="Wikipedia, “Fried parameter”",
    url=_URL_FRIED,
    quote="The angular resolution of a large telescope without adaptive optics is limited to approximately λ/r0, where λ "
    "is the wavelength of the light observed. At good observatory sites, r0 is typically 10–20 cm at visible "
    "wavelengths.",
)
_FITTING = Source(
    cite=f"{_CITE_MAX}, p. 15",
    url=_MAX,
    quote="Accuracy with which a deformable mirror with subaperture diameter d can remove wavefront aberrations … σ² "
    "Fitting = µ (d / r0)^5/3 … For deformable mirror with continuous face-sheet, μ = 0.28",
)
_LAG = Source(
    cite=f"{_CITE_MAX}, p. 13",
    url=_MAX,
    quote="If an AO system corrects turbulence “perfectly” but with a phase lag characterized by a time τ, then σ² = 28.4 "
    "(τ/τ0)^5/3 (Hardy Eqn 9.57)",
)
_GREENWOOD = Source(
    cite="Wikipedia, “Greenwood frequency”",
    url="https://en.wikipedia.org/wiki/Greenwood_frequency",
    quote="The reciprocal of the Greenwood frequency is sometimes known as the Greenwood or atmospheric time constant "
    "(τ0). … One expression for the Greenwood frequency is given by "
    "fG=2.31λ−6/5[sec⁡ζ∫PathCn2(z)vWind(z)5/3dz]3/5",
)
_LAYER = Source(
    cite="Wikipedia, “Fried parameter”, §Mathematical definition",
    url=_URL_FRIED,
    quote="r0=[0.423k2∫PathCn2(z′)dz′]−3/5where k=2π/λ is the wavenumber.",
)
_MARECHAL = Source(
    cite=f"{_CITE_MAX}, p. 21",
    url=_MAX,
    quote="“Maréchal Approximation” Strehl ≅ exp(−σφ²) where σϕ2 is the total wavefront variance – Valid when Strehl > "
    "10% or so",
)
_SPECTRUM = Source(
    cite="A. Berdeu, M. Tallon, É. Thiébaut, M. Langlois, Analytical modelling of adaptive optics systems: Role of the "
    "influence function (2023), eq. 39, arXiv:2306.10803",
    url="https://arxiv.org/abs/2306.10803",
    quote="Φφ (ν) ≜ 0.023r0−5/3 ∥k∥−11/3 ⇔ Dφ (x) ≜ 6.88(∥x∥/r0 )5/3 .",
)
_RESOLUTION = Source(
    cite="Wikipedia, “Adaptive optics”, §Wavefront sensing and correction",
    url=_URL_AO,
    quote="For example, an 8–10-metre (800–1,000 cm; 310–390 in) telescope (like the VLT or Keck) can produce AO-corrected "
    "images with an angular resolution of 30–60 milliarcsecond (mas) resolution at infrared wavelengths, while the "
    "resolution without correction is of the order of 1 arcsecond.",
)
_WAVE = Source(
    cite="Wikipedia, “Angular resolution”",
    url="https://en.wikipedia.org/wiki/Angular_resolution",
    quote="R=λD where λ is the wavelength of the observed radiation, and D is the diameter of the telescope's objective. "
    "The resulting R is in radians.",
)
_CUTOFF = Source(
    cite="F. Rigaut, B. Neichel, Multiconjugate Adaptive Optics for Astronomy, Annu. Rev. Astron. Astrophys. 56, 277 "
    "(2018), §2.5.1, arXiv:2003.03097",
    url="https://arxiv.org/abs/2003.03097",
    quote="to the DM cutoff frequency 1/(2d ), where d is the actuator pitch.",
)
_STREHL = Source(
    cite="Wikipedia, “Strehl ratio”",
    url="https://en.wikipedia.org/wiki/Strehl_ratio",
    quote="The Strehl ratio S is frequently defined as the ratio of the peak aberrated image intensity from a point "
    "source compared to the maximum attainable intensity using an ideal optical system limited only by diffraction over "
    "the system's aperture.",
)

_PAGE = engine.Setup()
_CALM_AIR = engine.Setup(fried_m=0.2)
_FEW = engine.Setup(across=20)
_SLOW = engine.Setup(rate_hz=200.0)
_COARSE = engine.Setup(across=10, rate_hz=2000.0)

#: By hand, from the sources: the calm patch of 12 cm at 2.2 µm.
_PATCH_M = 0.12 * (2.2 / 0.5) ** 1.2
#: Moments of the drawn star whose mean is taken, and the seconds between them.
_MOMENTS, _APART_S = 6, 0.31


def _late() -> float:
    """The late mirror after Hardy: one layer at 10 m/s, whose strength follows from its calm patch."""
    layer = (0.423 * (2 * math.pi / 0.5e-6) ** 2) ** -1 * 0.12 ** (-5 / 3)
    greenwood = 2.31 * 2.2e-6 ** (-6 / 5) * (layer * 10 ** (5 / 3)) ** (3 / 5)
    return 28.4 * (2 / 200 * greenwood) ** (5 / 3)


def _sharp() -> float:
    too_fine = 0.28 * (8.2 / 38 / _PATCH_M) ** (5 / 3)
    late = 6.88 * (10 * 2 / 1000 / _PATCH_M) ** (5 / 3)
    return math.exp(-too_fine - late)


def _not_followed() -> float:
    """``exp(−σ²)``, ``σ²`` summed over the drawn waves ``(m, n)/(2D)`` shorter than two gaps, both halves of the plane."""
    step = 1 / (2 * 8.2)
    every = range(-48, 49)
    short = [m * m + n * n for m in every for n in every if m * m + n * n > 9 * 9]
    return math.exp(-sum(0.023 * _PATCH_M ** (-5 / 3) * (step * math.sqrt(q)) ** (-11 / 3) for q in short) * step**2)


def _drawn() -> float:
    """The mean over some moments of the drawn star's brightest spot."""
    air = engine.waves(_COARSE)
    peaks = []
    for k in range(_MOMENTS):
        left = engine.fronts(_COARSE, air, k * _APART_S)[1]
        peaks.append(max(max(row) for row in engine.star(_COARSE, left)))
    return sum(peaks) / _MOMENTS


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {
        "diameter_m": s.diameter_m,
        "fried_m": s.fried_m,
        "wind_m_s": s.wind_m_s,
        "across": s.across,
        "rate_hz": s.rate_hz,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="calm",
        unit="m",
        # 0.2 m · 4.4^1.2 = 1.1835 m.
        expected=lambda: 0.2 * (2.2 / 0.5) ** 1.2,
        measured=lambda: engine.figures(_CALM_AIR).calm_m,
        tolerance=1e-9,
        sources=(_CALM, _SITES),
        setting=_setting(_CALM_AIR),
    ),
    Case(
        key="fine",
        unit="rad²",
        # 0.28 · (0.4316 / 0.7101)^(5/3) = 0.1221.
        expected=lambda: 0.28 * (8.2 / 19 / _PATCH_M) ** (5 / 3),
        measured=lambda: engine.figures(_FEW).fine,
        tolerance=1e-9,
        sources=(_FITTING,),
        setting=_setting(_FEW),
    ),
    Case(
        key="late",
        unit="rad²",
        # Greenwood's frequency 6.0 Hz: 28.4 · (0.01 · 6.0)^(5/3) = 0.262.
        expected=_late,
        measured=lambda: engine.figures(_SLOW).lag,
        # Three digits in the sources' constants.
        tolerance=5e-3,
        sources=(_LAG, _GREENWOOD, _LAYER),
        setting=_setting(_SLOW),
    ),
    Case(
        key="sharp",
        unit="",
        # exp(−0.0385 − 0.0179) = 0.945.
        expected=_sharp,
        measured=lambda: engine.figures(_PAGE).strehl or 0.0,
        tolerance=1e-9,
        sources=(_MARECHAL, _FITTING, _SPECTRUM),
        setting=_setting(_PAGE),
    ),
    Case(
        key="limit",
        unit="arcsec",
        # 2.2e-6 / 8.2 rad = 0.0553 arcseconds.
        expected=lambda: math.degrees(2.2e-6 / 8.2) * 3600,
        measured=lambda: engine.figures(_PAGE).sharp_arcsec,
        tolerance=1e-9,
        sources=(_WAVE, _RESOLUTION),
        setting=_setting(_PAGE),
    ),
    Case(
        key="drawn",
        unit="",
        expected=_not_followed,
        measured=_drawn,
        # Three hundredths: the mean of six moments, and exp(−σ²) is itself no more than close.
        tolerance=0.03,
        sources=(_SPECTRUM, _CUTOFF, _STREHL),
        derived=True,
        setting=_setting(_COARSE),
    ),
)
