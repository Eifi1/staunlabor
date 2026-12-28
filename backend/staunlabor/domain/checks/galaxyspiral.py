"""The arm that stays while its stars go, checked: how far an arm of always the same stars winds up, and how far ovals left to themselves,
both by the lecture notes' own examples; the ring where stars and wave turn alike, for the Milky Way; the way from arm to arm; the time
between two passages; and how close the ovals come, from neighbouring ovals by hand (derived).

The task named Wikipedia's "Density wave theory" and "Spiral galaxy"; they have the ideas and no example in numbers. The notes to Caltech's
Ay 124 (2009, class 10) do.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spiral_density_wave as engine

_NOTES = (
    "Caltech, Ay 124 “Structure and Dynamics of Galaxies” (2009), class 10, “Dynamics of Disks and Spiral Structure”"
)
_NOTES_URL = "https://sites.astro.caltech.edu/~george/ay124/2009/Ay124_Lec13.pdf"
_WAVE = "https://en.wikipedia.org/wiki/Density_wave_theory"

_WINDING = Source(
    cite=f"{_NOTES}, §1.2.2",
    url=_NOTES_URL,
    quote="For a galaxy with a flat rotation curve, Ω(R)R = 200km/s (for example) at R = 5kpc and after 10 Gyr the pitch angle would be "
    "α = 0.14◦.",
)
_DRIFT = Source(
    cite=f"{_NOTES}, §2.1",
    url=_NOTES_URL,
    quote="For our Galaxy, R d(Ω − ½κ)/dR is about 7 km/s/kpc so after 10 Gyr the pitch angle would be about α = 0.8◦ —still much less than "
    "observed values but larger than for material arms.",
)
_ARMS_APART = Source(
    cite=f"{_NOTES}, §2.2.1, equation 9",
    url=_NOTES_URL,
    quote="∆R = 2π/|k| = (2πR/m) tan α",
)
_COROTATION = Source(
    cite="W. S. Dias, H. Monteiro, J. R. D. Lépine, D. A. Barros, “The spiral pattern rotation speed of the Galaxy and the corotation radius "
    "with GAIA DR2”, MNRAS (2019), abstract",
    url="https://arxiv.org/abs/1905.08133",
    quote="adopting the Galactic parameters R0 = 8.3 kpc and V0 = 240 km s−1, we determine a pattern speed of 28.2 ± 2.1 km s−1 kpc−1, with no "
    "difference between the arms. This implies that the corotation radius is Rc = 8.51 ± 0.64 kpc",
)
_PASSING = Source(
    cite="Wikipedia, “Density wave theory”, §Galactic spiral arms",
    url=_WAVE,
    quote="For an m-armed spiral, a star at radius R from the center will move through the structure with a frequency m(Ωgp−Ω(R)).",
)
_OVALS = Source(
    cite="Wikipedia, “Spiral galaxy”, §Density wave model",
    url="https://en.wikipedia.org/wiki/Spiral_galaxy",
    quote="the ellipses vary in their orientation (one to another) in a smooth way with increasing distance from the galactic center. … It is "
    "clear that the elliptical orbits come close together in certain areas to give the effect of arms.",
)

_PAGE = engine.Disc()
#: A kiloparsec in km over a million Julian years in s.
_KM_S_KPC_MYR = 3.0856775814913673e16 / (1e6 * 365.25 * 86400)


def _closest_percent() -> float:
    """The page's ovals two by two: each turned against the next as an arm of 15° asks, the narrowest gap over all directions, as a share of
    the rings' distance. The gap at a direction is taken between two ovals a hundred-thousandth of a kiloparsec apart; the narrowest is
    found by thirds."""
    ring, step = 5.0, 1e-5

    def gap(direction: float) -> float:
        out, near = (
            guide * (1 - 0.07 * math.cos(2 * (direction + math.log(guide) / math.tan(math.radians(15)))))
            for guide in (ring + step, ring - step)
        )
        return (out - near) / (2 * step)

    coarse = min(range(360), key=lambda k: gap(math.radians(k / 2)))
    low, high = math.radians((coarse - 1) / 2), math.radians((coarse + 1) / 2)
    for _ in range(60):
        third = (high - low) / 3
        if gap(low + third) < gap(high - third):
            high -= third
        else:
            low += third
    return 100 * gap((low + high) / 2)


def _setting(**changed: float | str) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "mode": "wave",
        "speed_km_s": 240.0,
        "pitch_deg": 15.0,
        "oval_percent": 7.0,
        "pattern_km_s_kpc": 28.2,
        "radius_kpc": 5.0,
        "myr": 0.0,
    }
    return {**page, **changed}


def _passing_myr() -> float:
    """The engine's time from arm to arm on the page's ring, which the wave has."""
    found = engine.figures(replace(_PAGE, mode="wave")).passing_myr
    assert found is not None
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="material",
        unit="°",
        expected=lambda: 0.14,
        measured=lambda: engine.figures(engine.Disc("material", 200, 40, myr=10000)).pitch_deg,
        # The source gives two digits.
        tolerance=0.02,
        sources=(_WINDING,),
        setting=_setting(mode="material", speed_km_s=200.0, pitch_deg=40.0, myr=10000.0),
    ),
    Case(
        key="ovals",
        unit="°",
        expected=lambda: 0.8,
        measured=lambda: engine.figures(engine.Disc("ovals", 200, 40, radius_kpc=8.4, myr=10000)).pitch_deg,
        # "About 7 km/s/kpc", "about 0.8°": one digit.
        tolerance=0.05,
        sources=(_DRIFT,),
        setting=_setting(mode="ovals", speed_km_s=200.0, pitch_deg=40.0, radius_kpc=8.4, myr=10000.0),
    ),
    Case(
        key="corotation",
        unit="kpc",
        expected=lambda: 8.51,
        measured=lambda: engine.figures(_PAGE).corotation_kpc,
        # The source rounds to a hundredth.
        tolerance=0.001,
        sources=(_COROTATION,),
        setting=_setting(),
    ),
    Case(
        key="apart",
        unit="kpc",
        expected=lambda: math.pi * 5 * math.tan(math.radians(15)),
        measured=lambda: engine.figures(replace(_PAGE, mode="wave")).gap_kpc,
        tolerance=1e-9,
        sources=(_ARMS_APART,),
        setting=_setting(),
    ),
    Case(
        key="passing",
        unit="Myr",
        expected=lambda: 2 * math.pi / (2 * (240 / 5 - 28.2)) * _KM_S_KPC_MYR,
        measured=_passing_myr,
        tolerance=1e-9,
        sources=(_PASSING,),
        setting=_setting(),
    ),
    Case(
        key="closest",
        unit="%",
        expected=_closest_percent,
        measured=lambda: engine.figures(replace(_PAGE, mode="wave")).closest_percent,
        # Two ways to the same gap: rounding and the step's size only.
        tolerance=1e-6,
        sources=(_OVALS,),
        setting=_setting(),
        derived=True,
    ),
)
