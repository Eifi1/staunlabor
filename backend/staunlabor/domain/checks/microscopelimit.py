"""What an ordinary light microscope does not see, checked: Abbe's limit for green light and an aperture of 1, against Wikipedia's 250 nm;
Rayleigh's distance under a good oil lens, against Nikon's ``0.61·λ/NA``; the dent between two points that far apart, against
Wikipedia's 26.3 %; Sparrow's distance, against Molecular Expressions' ``0.47·λ/NA``; the steepest ray in the cover glass, against
the rule that a flat face leaves ``n·sin θ`` as it is; and the lead of one point over the other, from Pythagoras.

The sources round their factors (0.61 for 0.6098, 0.47 for 0.4736), so those cases are allowed the rounding. For the dent
Wikipedia, citing Michalet (PNAS 2006), has 26.3 %; the engine's pattern gives 26.5 %, Wikipedia's "Optical resolution" "at least 26%".

There is no time loop: the page draws the browser port (``simulate/microscopelimit.ts``), held to this engine by
``simulate/cases``. The expected values are worked from the sources' formulas, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import abbe_limit as engine

_ABBE = Source(
    cite="Wikipedia, “Diffraction-limited system”, §The Abbe diffraction limit for a microscope",
    url="https://en.wikipedia.org/wiki/Diffraction-limited_system",
    quote="Considering a green light wavelength around 500 nm and a NA of 1, the Abbe limit is roughly d = λ/2 = 250 nm "
    "(0.25 μm), which is small compared to most biological cells (1 μm to 100 μm), but large compared to viruses (100 nm)",
)
_NIKON = Source(
    cite="Nikon’s MicroscopyU, “Resolution”, Formula 2",
    url="https://www.microscopyu.com/microscopy-basics/resolution",
    quote="Resolution (r) = 0.61λ/NA … Where r is resolution (the smallest resolvable distance between two objects), NA is a "
    "general term for the microscope numerical aperture, λ is the imaging wavelength",
)
_DENT = Source(
    cite="Wikipedia, “Angular resolution”, §The Rayleigh criterion",
    url="https://en.wikipedia.org/wiki/Angular_resolution",
    quote="A calculation using Airy discs as point spread function shows that at Dawes' limit there is a 5% dip between the "
    "two maxima, whereas at Rayleigh's criterion there is a 26.3% dip.",
)
_SPARROW = Source(
    cite="Molecular Expressions Microscopy Primer, “Airy Patterns and the Rayleigh Criterion”",
    url="https://micro.magnet.fsu.edu/primer/java/imageformation/rayleighdisks/index.html",
    quote="In cases where two adjacent Airy patterns become closer to each other than in the Rayleigh criterion, the "
    "separation is known as the Sparrow limit, which is given by the equation: D = 0.47λ/NA",
)
_SNELL = Source(
    cite="Wikipedia, “Numerical aperture”, first figure",
    url="https://en.wikipedia.org/wiki/Numerical_aperture",
    quote="As a pencil of light goes through a flat plane of glass, its half-angle changes to θ₂. Due to Snell's law, the "
    "numerical aperture remains the same: NA = n₁ sin θ₁ = n₂ sin θ₂.",
)
_OIL = Source(
    cite="Wikipedia, “Oil immersion”",
    url="https://en.wikipedia.org/wiki/Oil_immersion",
    quote="Typical oils used have an index of refraction of around 1.515.",
)

#: The oil's index, the page's lens in oil and its green light.
_N = 1.515
_LENS_DEG, _GREEN_NM = 67.5, 550.0
_NA = _N * math.sin(math.radians(_LENS_DEG))
#: The angle at which the oil lens has an aperture of 1, for Wikipedia's round case.
_ONE_DEG = math.degrees(math.asin(1 / _N))


def _figures(setting: dict[str, float | str]) -> engine.LimitFigures:
    return engine.figures(engine.Setup(**setting))  # type: ignore[arg-type]


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's lens and light and what the case changes."""
    return {"apart_nm": 240.0, "half_angle_deg": _LENS_DEG, "light_nm": _GREEN_NM, "medium": "oil", **values}


def _lead(apart_nm: float) -> float:
    """By how many waves the lead of one point changes from one edge of a lens 1 m away to the other: four ways by Pythagoras."""
    half, along = apart_nm * 1e-9 / 2, math.sin(math.radians(_LENS_DEG))
    up = math.cos(math.radians(_LENS_DEG))

    def way(point: float, edge: float) -> float:
        return math.hypot(edge - point, up)

    lead = (way(-half, along) - way(half, along)) - (way(-half, -along) - way(half, -along))
    return _N * lead / (_GREEN_NM * 1e-9)


_AT_ONE = _setting(half_angle_deg=_ONE_DEG, light_nm=500.0, apart_nm=250.0)
_AT_RAYLEIGH = _setting(apart_nm=0.61 * _GREEN_NM / _NA)
_IN_AIR = _setting(medium="air", half_angle_deg=60.0)

CASES: tuple[Case, ...] = (
    Case(
        key="abbe",
        unit="nm",
        # 500 nm / (2 · 1) = 250 nm.
        expected=lambda: 500.0 / 2,
        measured=lambda: _figures(_AT_ONE).abbe_nm,
        tolerance=1e-9,
        sources=(_ABBE, _OIL),
        setting=_AT_ONE,
    ),
    Case(
        key="rayleigh",
        unit="nm",
        # 0.61 · 550 / (1.515 · sin 67.5°) = 239.7 nm.
        expected=lambda: 0.61 * _GREEN_NM / _NA,
        measured=lambda: _figures(_setting()).rayleigh_nm,
        # The factor is 0.60983: the source rounds it to 0.61.
        tolerance=5e-4,
        sources=(_NIKON, _OIL),
        setting=_setting(),
    ),
    Case(
        key="dent",
        unit="",
        expected=lambda: 0.263,
        measured=lambda: _figures(_AT_RAYLEIGH).dent,
        # 0.265 here; the source's calculation, worked elsewhere, gives 0.263.
        tolerance=0.02,
        sources=(_DENT,),
        setting=_AT_RAYLEIGH,
    ),
    Case(
        key="sparrow",
        unit="nm",
        # 0.47 · 550 / (1.515 · sin 67.5°) = 184.7 nm.
        expected=lambda: 0.47 * _GREEN_NM / _NA,
        measured=lambda: _figures(_setting()).sparrow_nm,
        # The factor is 0.4736: the source has two digits.
        tolerance=0.01,
        sources=(_SPARROW,),
        setting=_setting(apart_nm=186.0),
    ),
    Case(
        key="glass",
        unit="°",
        # sin θ = sin 60° / 1.515: 34.86°.
        expected=lambda: math.degrees(math.asin(math.sin(math.pi / 3) / _N)),
        measured=lambda: _figures(_IN_AIR).glass_deg,
        tolerance=1e-9,
        sources=(_SNELL, _OIL),
        setting=_IN_AIR,
    ),
    Case(
        key="lead",
        unit="",
        # Four ways to the lens's edges, 1 m away: 2 · 1.3997 · 240 / 550 = 1.2216 waves.
        expected=lambda: _lead(240.0),
        measured=lambda: _figures(_setting()).waves,
        # The four ways are a metre long and their difference a ten-millionth: that leaves nine digits of sixteen.
        tolerance=1e-6,
        sources=(_ABBE,),
        derived=True,
        setting=_setting(),
    ),
)
