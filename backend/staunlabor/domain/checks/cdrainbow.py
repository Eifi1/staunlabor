"""The rainbow on the disc, checked: the track's length by the ring's area as Wikipedia has it and by the playing time; and four derived
ones: the colour at a place of a CD, a DVD and a Blu-ray disc by measuring the light's ways over neighbouring places, and the angle
at which a green laser's light leaves, taken through the plastic over the track.

The derived ones do not use the page's sum of two sines: the ways are measured to the lamp and to the eye, and the plastic, which the
engine leaves out as it cancels, is put in. What is measured is the engine's :func:`figures`, which the browser port
(``simulate/cdrainbow.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cd_grating as engine

_CD_URL = "https://en.wikipedia.org/wiki/Compact_disc"
_LENGTH = Source(
    cite="Wikipedia, “Compact disc”, §Physical details",
    url=_CD_URL,
    quote="The program area is 86.05 cm² and the length of the recordable spiral is 86.05 cm² / 1.6 μm = 5.38 km.",
)
_PLAYING = Source(
    cite="Wikipedia, “Compact disc”, §Physical details",
    url=_CD_URL,
    quote="With a scanning speed of 1.2 m/s, the playing time is 74 minutes or 650 MiB of data on a CD-ROM.",
)
_GRATING = Source(
    cite="Wikipedia, “Diffraction grating”, §Theory of operation",
    url="https://en.wikipedia.org/wiki/Diffraction_grating",
    quote="when the path difference is a multiple of λ, the waves are in phase and the (locally) maximum intensity occurs.",
)
_ECMA_CD = "Standard ECMA-130, “Data interchange on read-only 120 mm optical data disks (CD-ROM)”, 2nd edition (1996)"
_ECMA_CD_URL = "https://ecma-international.org/wp-content/uploads/ECMA-130_2nd_edition_june_1996.pdf"
_CD_PITCH = Source(
    cite=f"{_ECMA_CD}, §11.3",
    url=_ECMA_CD_URL,
    quote="The spiral shall have a pitch of 1,6 µm ± 0,1 µm.",
)
_CD_PLASTIC = Source(
    cite=f"{_ECMA_CD}, §8.6",
    url=_ECMA_CD_URL,
    quote="The index of refraction of the transparent substrate shall be 1,55 ± 0,10",
)
_DVD_PITCH = Source(
    cite="Standard ECMA-267, “120 mm DVD – Read-only disk”, 3rd edition (2001), §10.6.2",
    url="https://ecma-international.org/wp-content/uploads/ECMA-267_3rd_edition_april_2001.pdf",
    quote="The track pitch averaged over the Data Zone shall be 0,74 µm ± 0,01 µm.",
)
_BLURAY_PITCH = Source(
    cite="Wikipedia, “Optical disc”, §Design and technology",
    url="https://en.wikipedia.org/wiki/Optical_disc",
    quote="the track pitch (distance from the center of one track to the center of the next) ranges from 1.6 μm (for CDs) to 320 nm "
    "(for Blu-ray discs).",
)

_PAGE = engine.Setup()
_DVD = replace(_PAGE, disc="dvd", lamp_deg=60.0)
_BLURAY = replace(_PAGE, disc="bluray", lamp_deg=60.0, eye_deg=50.0)


def _way_mm(setup: engine.Setup, place_mm: float) -> float:
    """From the lamp, 1 m from the disc's middle, to the place and on to the eye, 40 cm from it."""
    way = 0.0
    for deg, distance in ((setup.lamp_deg, 1000.0), (setup.eye_deg, 400.0)):
        turn = math.radians(deg)
        way += math.dist((distance * math.sin(turn), distance * math.cos(turn)), (place_mm, 0.0))
    return way


def _first_nm(setup: engine.Setup, pitch_nm: float) -> float:
    """By how much the way grows from one turn to the next, from two places 0.02 mm apart."""
    step = 0.01
    return pitch_nm * abs(_way_mm(setup, setup.place_mm + step) - _way_mm(setup, setup.place_mm - step)) / (2 * step)


def _green_deg() -> float:
    """Into the plastic by Snell's law, off the track with the wave 1.55 times shorter, and out again."""
    index, distance = 1.55, 1000.0
    aside = distance * math.sin(math.radians(30.0)) - 40.0
    inside = math.asin(math.sin(math.atan2(aside, distance * math.cos(math.radians(30.0)))) / index)
    leaves = math.asin(532.0 / index / 1600.0 - math.sin(inside))
    return math.degrees(math.asin(index * math.sin(leaves)))


CASES: tuple[Case, ...] = (
    Case(
        key="length",
        unit="km",
        # 86.05 cm² / 1.6 µm = 5.378 km.
        expected=lambda: 86.05e-4 / 1.6e-6 / 1000,
        measured=lambda: engine.figures(_PAGE).length_km,
        tolerance=1e-3,
        sources=(_LENGTH,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="playing",
        unit="km",
        # 74 min · 1.2 m/s = 5.328 km.
        expected=lambda: 74 * 60 * 1.2 / 1000,
        measured=lambda: engine.figures(_PAGE).length_km,
        tolerance=0.015,
        sources=(_PLAYING,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="colour",
        unit="nm",
        expected=lambda: _first_nm(_PAGE, 1600.0),
        measured=lambda: engine.figures(_PAGE).colours[0][1],
        tolerance=1e-6,
        sources=(_GRATING, _CD_PITCH),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="plastic",
        unit="°",
        expected=_green_deg,
        measured=lambda: engine.figures(_PAGE).green_deg or math.nan,
        tolerance=1e-9,
        sources=(_CD_PLASTIC, _GRATING),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="dvd",
        unit="nm",
        expected=lambda: _first_nm(_DVD, 740.0),
        measured=lambda: engine.figures(_DVD).colours[0][1],
        tolerance=1e-6,
        sources=(_DVD_PITCH, _GRATING),
        derived=True,
        setting=asdict(_DVD),
    ),
    Case(
        key="bluray",
        unit="nm",
        expected=lambda: _first_nm(_BLURAY, 320.0),
        measured=lambda: engine.figures(_BLURAY).colours[0][1],
        tolerance=1e-6,
        sources=(_BLURAY_PITCH, _GRATING),
        derived=True,
        setting=asdict(_BLURAY),
    ),
)
