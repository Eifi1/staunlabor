"""Two flashes, one place, checked: the energy of a flash against NIST's electron
rest energy; how far the slightly bent pairs blur a ring of 800 mm, against
Zhu et al.; the place a clock good to 26 ps gives, against the 4 mm of the first
machine that did without a reconstruction; the spread of the page's own clock
errors, against c·Δt/2; the hill that smeared lines leave, half as high twice as
far out (derived); and the sharpened picture of a ring, against how thickly the
pairs lie in it (derived from the inversion formula).

There is no time loop: the page draws the browser port
(``simulate/positron.ts``), held to this engine by ``engine-cases.json``. The
expected values are the sources' numbers worked by hand, never the engine's
functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import positron_tomography as engine

_ANNIHILATION = Source(
    cite="Wikipedia, “Electron–positron annihilation”, §Low-energy case",
    url="https://en.wikipedia.org/wiki/Electron%E2%80%93positron_annihilation",
    quote="In the most common case, two gamma photons are created, each with energy equal to the rest energy of the "
    "electron or positron (0.511 MeV). … after collision, the gamma photons are emitted in opposite directions.",
)
_NIST = Source(
    cite="NIST, CODATA value: electron mass energy equivalent in MeV",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?mec2mev",
    quote="Numerical value 0.510 998 950 69 MeV",
)
_ZHU = Source(
    cite="Z. Zhu et al., “High-resolution PET detectors with dual-ended readout …”, EJNMMI Physics 13, 88 (2026)",
    url="https://doi.org/10.1186/s40658-026-00908-x",
    quote="The contribution of the photon acollinearity effect to the spatial resolution of a PET scanner with a "
    "detector diameter of D is 0.0022D mm [14]. In the widely used whole-body PET scanners with an approximately "
    "800 mm detector ring diameter, the impact of photon acollinearity on spatial resolution is about 1.7 mm.",
)
_TOUSSAINT = Source(
    cite="M. Toussaint et al., “On the implementation of acollinearity in PET Monte Carlo simulations”, "
    "Physics in Medicine & Biology 69 (2024), §1",
    url="https://doi.org/10.1088/1361-6560/ad70f1",
    quote="They have shown that APA follows a Gaussian distribution with a FWHM of ≈0.50° in water at 20 °C–30 °C.",
)
_CITE_TOF = (
    "G. Konstantinou, P. Lecoq, “Time-of-flight: The last frontier in positron emission tomography "
    "instrumentation”, Zeitschrift für Medizinische Physik (2026)"
)
_URL_TOF = "https://doi.org/10.1016/j.zemedi.2026.03.003"
_DIRECT = Source(
    cite=_CITE_TOF,
    url=_URL_TOF,
    quote="The resulting CTR of 26 ps leads to a 4 mm reconstruction-less ToF spatial resolution (Fig. 12).",
)
_CLOCK = Source(
    cite=f"{_CITE_TOF}, eq. (1)",
    url=_URL_TOF,
    quote="… were Δx is the event location, Δt is the corresponding ToF difference due to gammas traveling with the "
    "speed of light (c) …: (1) Δx = cΔt/2 … the Siemens Biograph Vision X has a demonstrated time resolution of 179 ps",
)
_RADON = "https://en.wikipedia.org/wiki/Radon_transform"
_SMEAR = Source(
    cite="Wikipedia, “Radon transform”, §Dual transform",
    url=_RADON,
    quote="In the context of image processing, the dual transform is commonly called back-projection as it takes a "
    "function defined on each line in the plane and 'smears' or projects it back over the line to produce an image.",
)
_INVERSION = Source(
    cite="Wikipedia, “Radon transform”, §Radon inversion formula",
    url=_RADON,
    quote="f(x) = ∫₀^π (ℛf(·,θ) ∗ h)(⟨x, n_θ⟩) dθ where h is such that ĥ(k) = |k| and n_θ = (cos θ, sin θ). The "
    "convolution kernel h is referred to as Ramp filter in some literature.",
)
_KERNEL = Source(
    cite="A. C. Kak, M. Slaney, “Principles of Computerized Tomographic Imaging”, IEEE Press (1988), eq. (61)",
    url="https://engineering.purdue.edu/~malcolm/pct/CTI_Ch03.pdf",
    quote="The samples, h(nτ), of h(t) are given by h(nτ) = 1/4τ², n = 0; 0, n even; −1/(n²π²τ²), n odd.",
)

_C = 299792458.0
_SPOT: dict[str, float | str] = {"scene": "spot", "seed": 1, "way": "lines", "clock_ps": 179.0}


def _spread_mm() -> float:
    """How widely the clock's errors scatter the 20,000 pieces of the page's run, at half height."""
    pairs = engine.pairs_of("spot", 1, engine.MOST_PAIRS)
    scatter = math.sqrt(sum(p.error**2 for p in pairs) / len(pairs))
    return scatter * engine.piece_mm(179.0)


def _hill() -> float:
    """The smeared picture 64 mm from a small source, over 128 mm: pixels 16 and 32 beside the middle."""
    values = engine.picture(engine.ideal_shadows(0.0, engine.SPOT_MM, engine.DIRECTIONS), sharp=False).values
    middle = engine.SIDE * (engine.SIDE // 2) + engine.SIDE // 2
    return values[middle + 16] / values[middle + 32]


def _ring() -> float:
    """The sharpened picture in the ring's body, 44 to 52 mm out, times a million: per mm² and million pairs."""
    shadows = engine.ideal_shadows(engine.INNER_MM, engine.OUTER_MM, engine.DIRECTIONS)
    values = engine.picture(shadows, sharp=True).values
    middle = engine.SIDE * (engine.SIDE // 2) + engine.SIDE // 2
    return sum(values[middle + k] for k in (11, 12, 13)) / 3 * 1e6


CASES: tuple[Case, ...] = (
    Case(
        key="energy",
        unit="keV",
        expected=lambda: 510.99895069,
        measured=engine.flash_kev,
        # The electron's mass is given to eleven digits.
        tolerance=1e-8,
        sources=(_ANNIHILATION, _NIST),
        setting={**_SPOT, "pairs": 1},
    ),
    Case(
        key="bent",
        unit="mm",
        expected=lambda: 1.7,
        measured=lambda: engine.acollinear_mm(800.0),
        # 1.745 by the angle, 1.76 by the source's 0.0022·D: it says "about".
        tolerance=0.04,
        sources=(_ZHU, _TOUSSAINT),
        setting={**_SPOT, "pairs": 1},
    ),
    Case(
        key="direct",
        unit="mm",
        expected=lambda: 4.0,
        measured=lambda: engine.piece_mm(26.0),
        # 3.90: the source rounds.
        tolerance=0.03,
        sources=(_DIRECT, _CLOCK),
        setting={**_SPOT, "way": "timed", "clock_ps": 26.0, "pairs": engine.MOST_PAIRS},
    ),
    Case(
        key="spread",
        unit="mm",
        # 299,792,458 m/s · 179 ps / 2 = 26.83 mm.
        expected=lambda: _C * 179e-12 / 2 * 1000,
        measured=_spread_mm,
        # A run of 20,000 draws scatters by 1/√40,000 = 0.5 %.
        tolerance=0.015,
        sources=(_CLOCK,),
        setting={**_SPOT, "way": "timed", "pairs": engine.MOST_PAIRS},
    ),
    Case(
        key="hill",
        unit="",
        # The lines through a place in the middle thin out as the circles round it grow: N/(πr), half at twice r.
        expected=lambda: 2.0,
        measured=_hill,
        # 2.03: shadows in 90 directions and strips of 4 mm grain the hill by a hundredth or two.
        tolerance=0.02,
        sources=(_SMEAR,),
        derived=True,
        setting={**_SPOT, "pairs": engine.MOST_PAIRS},
    ),
    Case(
        key="ring",
        unit="1/mm²",
        # A million pairs over π·(64² − 32²) mm² = 9651 mm²: 103.6 on every mm².
        expected=lambda: 1e6 / (math.pi * (64.0**2 - 32.0**2)),
        measured=_ring,
        tolerance=0.01,
        sources=(_INVERSION, _KERNEL),
        derived=True,
        setting={"scene": "ring", "seed": 1, "way": "sharp", "clock_ps": 179.0, "pairs": engine.MOST_PAIRS},
    ),
)
