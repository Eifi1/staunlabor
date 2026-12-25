"""The mirror on the Moon, checked: the round trip, the photons in a pulse, the share that meets Apollo 11's prisms and the
share of the returned ones that a telescope of one metre catches, against Murphy's figures; what the bare ground would send
back (derived from the geometric albedo's definition); and how long until the average is good to a millimetre (derived).

Read on 2026-12-25: T. W. Murphy, arXiv:1309.6294, and Murphy et al., arXiv:0710.0890, both in full where they are used;
Wikipedia's "Moon" and "Geometric albedo" as wikitext.

What is measured is the engine as the page shows it (:func:`lunar_laser_ranging.figures`); the expected values are the
sources' numbers, or their formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lunar_laser_ranging as engine

_CITE = "T. W. Murphy, “Lunar laser ranging: the millimeter challenge”, Rep. Prog. Phys. 76, 076901 (2013)"
_URL = "https://arxiv.org/abs/1309.6294"

_TRIP = Source(
    cite=f"{_CITE}, §1.2",
    url=_URL,
    quote="the time-averaged distance between Earth and Moon centers is 385,000.6 km, corresponding to 2.56 s of "
    "round-trip light travel time.",
)
_PULSE = Source(
    cite="T. W. Murphy et al., “The Apache Point Observatory Lunar Laser-ranging Operation: Instrument Description and "
    "First Detections”, PASP 120, 20 (2008), §3.1 and §3.2.5",
    url="https://arxiv.org/abs/0710.0890",
    quote="… to produce 115 mJ pulses of 532 nm light with pulse widths of about 90 ps (FWHM). … Of the 3 × 10^17 photons "
    "in the outgoing pulse, about 10^13 strike the 25.4 mm-diameter corner cube.",
)
_THERE = Source(
    cite=f"{_CITE}, §1.2",
    url=_URL,
    quote="Even a one-arcsecond (5 µrad) beam—limited by atmospheric turbulence—spreads to 1.9 km at the lunar surface. This "
    "translates into a one-in-25-million chance of a photon launched from Earth finding the Apollo 11 reflector, for "
    "instance",
)
_BACK = Source(
    cite=f"{_CITE}, §1.3",
    url=_URL,
    quote="Total internal reflection corner cubes like those used for Apollo produce a central irradiance that is 0.15 times "
    "that of a simplistic top-hat illumination pattern of angular diameter λ/D, where λ is the wavelength and D is the "
    "corner cube diameter. The result is that a 1 m circular aperture on Earth receives about 5 × 10^−9 of the flux "
    "incident on the reflector at a wavelength of 532 nm.",
)
_LOSSES = Source(
    cite=f"{_CITE}, §1.3",
    url=_URL,
    quote="The net throughput is then ∼ 2 × 10^−16 for a 1 m aperture … total throughput tends to be in the range of 10^−18. "
    "… Missing from this discussion is the apparent degradation of the lunar reflector response, reduced by a factor of "
    "ten across the board",
)
_SPREAD = Source(
    cite=f"{_CITE}, §1.3 and table 1",
    url=_URL,
    quote="A typical case of 200 ps RMS corresponds to 30 mm of one-way distance, and thus requires 900 measurements "
    "(photons) in order to achieve a statistical uncertainty in the neighborhood of 1 mm. … Total APOLLO 93 [ps] 14 [mm]",
)
_ALBEDO = Source(
    cite="Wikipedia, “Moon”, infobox (after Lucey et al. 2014)",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="Albedo 0.169 (geometric V-band)",
)
_GEOMETRIC = Source(
    cite="Wikipedia, “Geometric albedo”, lead",
    url="https://en.wikipedia.org/wiki/Geometric_albedo",
    quote="the geometric albedo of a celestial body is the ratio of its actual brightness as seen from the light source (i.e. "
    "at zero phase angle) to that of an idealized flat, fully reflecting, diffusively scattering (Lambertian) disk with "
    "the same cross-section.",
)

#: The sources' numbers, not taken from the engine: APOLLO's pulse in photons, a second of arc, the page's distance, m.
_FIRED = 0.115 * 532e-9 / (6.62607015e-34 * 299_792_458.0)
_ARCSEC = math.pi / 648_000
_D = 385_000e3

_PAGE = engine.Link()
_MEAN = engine.Link(distance_km=385_000.6)
_APOLLO_11 = engine.Link(target="apollo11")
_ONE_METRE = engine.Link(target="apollo11", prisms="clean", telescope_m=1.0)
_GROUND = engine.Link(target="ground")


def _setting(link: engine.Link) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "target": link.target,
        "prisms": link.prisms,
        "distance_km": link.distance_km,
        "beam_arcsec": link.beam_arcsec,
        "telescope_m": link.telescope_m,
    }


def _ground_photons() -> float:
    """The spot as a white, matt disc: each photon spread over the half sky with the cosine, 1/π per solid angle straight back;
    the Moon's ground gives the albedo's share of that, and the telescope covers its area over d²."""
    telescope = math.pi * (3.5 / 2) ** 2
    return _FIRED * 0.169 / math.pi * telescope / _D**2


def _millimetre_seconds() -> float:
    """The photons a millimetre takes, over those that 20 pulses a second bring back."""
    needed = 14.0**2 + 30.0**2
    # 300 round prisms of 3.8 cm in a round spot of one arcsecond; then 0.15 of an even spot of the angle λ/D.
    there = 300 * 0.038**2 / (_ARCSEC * _D) ** 2
    back = 0.15 * 3.5**2 / (532e-9 / 0.038 * _D) ** 2
    return needed / (20 * _FIRED * there * back * 0.1 * 0.005)


CASES: tuple[Case, ...] = (
    Case(
        key="trip",
        unit="s",
        # 2 · 385,000.6 km / c = 2.5684 s; the source cuts it to 2.56.
        expected=lambda: 2.56,
        measured=lambda: engine.figures(_MEAN).trip_s,
        # One unit of the source's last digit is 0.39 %.
        tolerance=4e-3,
        sources=(_TRIP,),
        setting=_setting(_MEAN),
    ),
    Case(
        key="pulse",
        unit="",
        # 0.115 J · 532 nm / (h·c) = 3.08e17.
        expected=lambda: 3e17,
        measured=lambda: engine.figures(_PAGE).fired,
        # The source gives one digit.
        tolerance=5e-2,
        sources=(_PULSE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="there",
        unit="",
        # 100 · (3.8 cm / 1.867 km)² = 4.14e-8, one in 24.1 million.
        expected=lambda: 1 / 25e6,
        measured=lambda: engine.figures(_APOLLO_11).hit / engine.figures(_APOLLO_11).fired,
        # "One in 25 million" is rounded.
        tolerance=5e-2,
        sources=(_THERE,),
        setting=_setting(_APOLLO_11),
    ),
    Case(
        key="back",
        unit="",
        # 0.15 · (1 m · 3.8 cm / (532 nm · 385,000 km))² = 5.16e-9.
        expected=lambda: 5e-9,
        measured=lambda: engine.figures(_ONE_METRE).caught / engine.figures(_ONE_METRE).hit,
        # The source says "about" and gives one digit.
        tolerance=5e-2,
        sources=(_BACK,),
        setting=_setting(_ONE_METRE),
    ),
    Case(
        key="ground",
        unit="",
        # 3.08e17 · 0.169/π · 9.62 m² / (385,000 km)² = 1.075 photons a pulse.
        expected=_ground_photons,
        measured=lambda: engine.figures(_GROUND).caught,
        tolerance=1e-9,
        sources=(_GEOMETRIC, _ALBEDO),
        derived=True,
        setting=_setting(_GROUND),
    ),
    Case(
        key="millimetre",
        unit="s",
        # 1096 photons at 24.2 a second: 45.2 s.
        expected=_millimetre_seconds,
        measured=lambda: engine.figures(_PAGE).mm_seconds or 0.0,
        tolerance=1e-9,
        sources=(_SPREAD, _BACK, _LOSSES),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
