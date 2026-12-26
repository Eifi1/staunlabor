"""The mountain and the plumb line, checked: Newton's half ball three miles high, by Maskelyne's own reckoning; the Earth's density Hutton
got from the lines at Schiehallion; the Great Pyramid as J. R. Smallwood reckoned it in 2018 (where the pull is greatest, how far the stars
would stand apart, and what of that is the pyramid's doing); and a half ball at its foot against half the pull of a ball (derived).

The page's cone was fitted to Hutton's survey (one part in 9933), so ``hutton`` checks the way from the lean to the density and not the
shape of the real mountain. The pyramid and the half ball are fitted to nothing.

There is no time loop: the page draws the browser port (``simulate/plumbline.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import plumb_line_mountain as engine

_WIKI = "https://en.wikipedia.org/wiki/Schiehallion_experiment"
_SMALLWOOD = "https://doi.org/10.5194/hgss-9-1-2018"
_CITE = "J. R. Smallwood, “Pyramid attraction: Hutton’s Earth density idea 1821”, Hist. Geo Space Sci. 9, 1 (2018)"

_NEWTON = Source(
    cite=f"{_CITE}, §2, quoting Maskelyne’s proposal of 1772",
    url=_SMALLWOOD,
    quote="Newton took as an example a hypothetical hemispherical mountain with a height of 3 miles and a basal diameter of 6 miles. "
    "… Maskelyne returned to Newton’s hemispherical mountain and “by a very easy calculation [stated] that such a mountain would "
    "attract the plumb-line 1′ 18″ from the perpendicular” (Maskelyne, 1775a).",
)
_HUTTON = Source(
    cite="Wikipedia, “Schiehallion experiment”, §Surveying",
    url=_WIKI,
    quote="it followed that if the density of the Earth and Schiehallion had been the same, the attraction of the plumb-bob to the Earth "
    "would be 9,933 times the sum of its attractions to the mountain at the north and south stations. Yet the measured deflection of 11.6″ "
    "meant that Earth's attraction was actually 17,804 times as great. … Hutton took a density of 2,500 kg·m⁻³ for Schiehallion, and "
    "announced that the density of the Earth was 1.8 times this, or 4,500 kg·m⁻³",
)
_POYNTING = Source(
    cite="J. H. Poynting, The Mean Density of the Earth (London 1894), p. 17",
    url="https://archive.org/details/meandensityofear00poynuoft",
    quote="Hutton took the specific gravity of the hill as 2.5, whence the mean density of the earth comes out 4.5 times that of water.",
)
_PLACE = Source(
    cite=f"{_CITE}, §4",
    url=_SMALLWOOD,
    quote="The maximum deflections of the vertical occur about 85 m from the pyramid crest, as predicted by Hutton",
)
_SIZE = Source(
    cite=f"{_CITE}, §3",
    url=_SMALLWOOD,
    quote="it is thought that the pyramid was originally 146.5 m tall … Each side of the square base was found to be 230.4 m long.",
)
_APART = Source(
    cite=f"{_CITE}, §4",
    url=_SMALLWOOD,
    quote="Stations 85 m north and south of the pyramid crest, as suggested from Hutton’s estimate of the position where maximum "
    "deflection would occur, would have 5.5 arcsec of geographic latitudinal separation, while the gravity model suggests that an "
    "apparent latitudinal separation of 7.3 arcsec would be expected",
)
_ALONE = Source(
    cite=f"{_CITE}, §4",
    url=_SMALLWOOD,
    quote="The total inward deflection of the vertical at the pyramid caused by its mass is 1.8 arcsec (0.0005°) in a north–south direction.",
)
_GROUND = Source(
    cite=f"{_CITE}, §3",
    url=_SMALLWOOD,
    quote="The model suggests that the total sum of inward deflections of the vertical caused by the topography around the pyramids would "
    "be about 10 % that from the pyramid alone",
)
_DENSITY = Source(
    cite=f"{_CITE}, §4",
    url=_SMALLWOOD,
    quote="The effective average density of the pyramid was concluded to lie close to 2000 kg m⁻³.",
)
_PULL = Source(
    cite="Wikipedia, “Schiehallion experiment”, §Mathematical procedure",
    url=_WIKI,
    quote="F = G m M_M / d², W = G m M_E / r_E² … tan θ = F/W = (M_M/M_E)·(r_E/d)² = (ρ_M/ρ_E)·(V_M/V_E)·(r_E/d)²",
)

#: The sources' numbers, written out by hand.
_ARCSEC = 648_000 / math.pi
_EARTH_M = 6_371_000.0
_EARTH_KG_M3 = 5515.0
_MILE_M = 1609.344
_HALF_BASE_M = 230.4 / 2


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "shape": setup.shape,
        "height_m": setup.height_m,
        "slope_deg": setup.slope_deg,
        "share": setup.share,
        "rock_kg_m3": setup.rock_kg_m3,
        "earth_kg_m3": setup.earth_kg_m3,
    }


_MOUNTAIN = engine.Setup(earth_kg_m3=4500.0)
_HALF_BALL = engine.Setup("dome", 3 * _MILE_M, share=0.0, rock_kg_m3=_EARTH_KG_M3, earth_kg_m3=_EARTH_KG_M3)
_SMALL_BALL = engine.Setup("dome", 1000.0, share=0.0, rock_kg_m3=2500.0, earth_kg_m3=_EARTH_KG_M3)
#: The pyramid with its stations 85 m from the line through the top.
_PYRAMID = engine.Setup(
    "pyramid",
    146.5,
    math.degrees(math.atan(146.5 / _HALF_BASE_M)),
    1 - 85 / _HALF_BASE_M,
    2000.0,
    _EARTH_KG_M3,
)


CASES: tuple[Case, ...] = (
    Case(
        key="newton",
        unit="″",
        expected=lambda: 78.0,
        measured=lambda: engine.figures(_HALF_BALL).lean_arcsec,
        # The source rounds to a second: 78.16 on the page.
        tolerance=0.007,
        sources=(_NEWTON,),
        setting=_setting(_HALF_BALL),
    ),
    Case(
        key="half_ball",
        unit="″",
        # At the foot of a half ball the pull sideways is half of the whole ball's: 4/3·π·ρ·a³/a² / 2, over the Earth's 4/3·π·ρ_E·R.
        expected=lambda: math.atan(2500.0 * 1000.0 / (2 * _EARTH_KG_M3 * _EARTH_M)) * _ARCSEC,
        measured=lambda: engine.figures(_SMALL_BALL).lean_arcsec,
        # The page adds up 160 rings by 90 directions in place of the integral.
        tolerance=1e-4,
        sources=(_PULL,),
        derived=True,
        setting=_setting(_SMALL_BALL),
    ),
    Case(
        key="hutton",
        unit="kg/m³",
        expected=lambda: 4500.0,
        measured=lambda: engine.matching_kg_m3(_MOUNTAIN),
        # Hutton rounded 17 804/9933 = 1.79 to 9/5.
        tolerance=0.01,
        sources=(_HUTTON, _POYNTING),
        setting=_setting(_MOUNTAIN),
    ),
    Case(
        key="best_place",
        unit="m",
        expected=lambda: 85.0,
        measured=lambda: _HALF_BASE_M * (1 - engine.best_place(_PYRAMID)),
        # "About 85 m"; the page's greatest lean is at 83.6 m.
        tolerance=0.03,
        sources=(_PLACE, _SIZE),
        setting=_setting(_PYRAMID),
    ),
    Case(
        key="stars",
        unit="″",
        expected=lambda: 7.3,
        measured=lambda: engine.figures(_PYRAMID).stars_arcsec,
        # The source counts the ground round the pyramid in, the page does not.
        tolerance=0.03,
        sources=(_APART, _SIZE, _DENSITY),
        setting=_setting(_PYRAMID),
    ),
    Case(
        key="pyramid",
        unit="″",
        expected=lambda: 1.8,
        measured=lambda: engine.figures(_PYRAMID).sum_arcsec,
        # The page has the pyramid alone; the ground round it adds about a tenth, by the source.
        tolerance=0.1,
        sources=(_ALONE, _GROUND, _DENSITY),
        setting=_setting(_PYRAMID),
    ),
)
