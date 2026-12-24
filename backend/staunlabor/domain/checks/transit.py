"""The shadow of another world checked: how much light HD 209458 loses, from Mandel and
Agol's fit to Hubble's data; the 13 hours an earth takes before its sun, from the paper on
Kepler's noise; the planet's distance from its year, as Charbonneau's team worked it out;
the 55.77 m/s by which 51 Pegasi b pulls its star; the deeper dip in the star's bright
middle (derived); and what Kepler makes of one transit of an earth (derived).

The task's references were written from memory. Its 1.6 %, 3.52 days, 3 hours, 13 hours,
0.5 % and 59 m/s hold. Its "84 ppm" is the earth's share of the sun's disc and what an even
disc would lose; the sun is brighter in the middle, and 104 millionths are missing there.
Mayor and Queloz's paper of 1995 stands behind a paywall and was not read; its 59 m/s are
quoted from the Nobel Committee's background paper.

There is no time loop: the page draws the browser port (``simulate/transit.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' numbers worked by
hand, never the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import exoplanet_transit as engine

_WIKI = "https://en.wikipedia.org/wiki/"

_FIT = Source(
    cite="K. Mandel, E. Agol, “Analytic Lightcurves for Planetary Transit Searches” (2002), §6",
    url="https://arxiv.org/abs/astro-ph/0210099",
    quote="The best-fit parameters in this case are p = 0.12070 ± 0.00027, i = 86.591° ± 0.055, a_p/r∗ = 8.779 ± 0.032 "
    "… Limiting the limb-darkening to quadratic, we find γ1 = 0.296 ± 0.025 and γ2 = 0.34 ± 0.04 … From the "
    "lightcurve, one finds F(z0) = 0.9835 and F(z1/4) = 0.9847.",
)
_DIMMER = Source(
    cite="Wikipedia, “HD 209458 b”, §Transits",
    url=_WIKI + "HD_209458_b",
    quote="Each transit lasts about three hours, during which the planet covers about 1.5% of the star's face.",
)
_HALF = Source(
    cite="R. L. Gilliland et al., “Kepler Mission Stellar and Instrument Noise Properties” (2011), on the noise budget",
    url="https://arxiv.org/abs/1107.5207",
    quote="By design CDPP near 6.5 hours (one-half the time for a central transit of a true Earth-analog) was intended "
    "to be about 20 ppm for the mode of dwarf stars at 12th magnitude, in order to provide slightly more than 4-σ "
    "signal-to-noise ratio for single transits with 85 ppm depth.",
)
_LASTS = Source(
    cite="J. N. Winn, “Transits and Occultations” (2010), §2.3, Eq. (19)",
    url="https://arxiv.org/abs/1001.2010",
    quote="T0 ≡ R⋆P/πa ≈ 13 hr (P/1 yr)^{1/3} (ρ⋆/ρ⊙)^{−1/3}.",
)
_AXIS = Source(
    cite="D. Charbonneau, T. M. Brown, D. W. Latham, M. Mayor, “Detection of Planetary Transits Across a Sun-like "
    "Star” (2000), §3.1",
    url="https://arxiv.org/abs/astro-ph/9911436",
    quote="We find the orbital period to be P = 3.5250 ± 0.003 d … the best fit value of the mass for this star is "
    "Ms = 1.1M⊙; assuming this value, we determine the semimajor axis to be a = 0.0467 A.U.",
)
_PULL = Source(
    cite="Wikipedia, “51 Pegasi b”, the planet's data",
    url=_WIKI + "51_Pegasi_b",
    quote="Inclination 49.8 +5.8 −5.7° … Orbital period 4.2307966 ± 0.0000027 days … Semi-amplitude 55.77 ± 0.15 m/s "
    "… Mass 0.61 +0.06 −0.05 Jupiter mass",
)
_FIRST = Source(
    cite="Nobel Committee for Physics, “Physical Cosmology and an Exoplanet Orbiting a Solar-Type Star” (2019), "
    "§The discovery",
    url="https://www.nobelprize.org/uploads/2019/10/advanced-physicsprize2019.pdf",
    quote="The half-amplitude of the velocity variation was measured to be 59 m/s, more than a factor of four larger "
    "than the ELODIE precision of 13 m/s.",
)
_WOBBLE = Source(
    cite="Wikipedia, “Doppler spectroscopy”, §Example",
    url=_WIKI + "Doppler_spectroscopy",
    quote="The observed Doppler velocity, K = V_star sin(i), where i is the inclination of the planet's orbit to the "
    "line perpendicular to the line-of-sight.",
)
_LIMB = Source(
    cite="Wikipedia, “Limb darkening”, §Calculation of limb darkening",
    url=_WIKI + "Limb_darkening",
    quote="For the Sun at 550 nm, we then have A_1 = −0.47, A_2 = −0.23 … For the Sun at 550 nm, this says that the "
    "average intensity is 80.5% of the intensity at the center.",
)
_DEEPER = Source(
    cite="J. N. Winn, “Transits and Occultations” (2010), §2.5",
    url="https://arxiv.org/abs/1001.2010",
    quote="This causes the flux decline during a transit to be larger than k² when the planet is near the center of the "
    "star, and smaller than k² when the planet is near the limb.",
)
_NOISE = Source(
    cite="Wikipedia, “Kepler space telescope”, §Performance",
    url=_WIKI + "Kepler_space_telescope",
    quote="The objective was a combined differential photometric precision (CDPP) of 20 parts per million (ppm) on a "
    "magnitude-12 star for a 6.5-hour integration. … The obtained accuracy for this observation has a wide range, "
    "depending on the star and position on the focal plane, with a median of 29 ppm.",
)
_SURE = Source(
    cite="P. Tenenbaum et al., “Detection of Potential Transit Signals in the First Three Years of Kepler Mission "
    "Data” (2012), abstract",
    url="https://arxiv.org/abs/1212.2915",
    quote="The detections exhibit signal-to-noise ratios from 7.1 sigma, which is the lower cut-off for detections … "
    "the requirement that all detections include at least 3 transits.",
)

#: The earth's radius over the sun's nominal one, squared: its share of the disc.
_SHARE = (6371.0 / 695_700) ** 2
_KEPLER = engine.INSTRUMENTS["kepler"]
_THEN = replace(engine.world("osiris"), period_days=3.525)


def _kepler_on_an_earth() -> float:
    """``δ̄/29 ppm · √(T/6.5 h)``: the mean of the sun's ``I(r) = 0.3 + 0.93·μ − 0.23·μ²`` along
    a diameter, where ``μ`` is on average ``π/4`` and ``μ²`` two thirds, over the disc's 0.805."""
    mean = _SHARE * (0.3 + 0.93 * math.pi / 4 - 0.23 * 2 / 3) / 0.805
    return mean * 1e6 / 29 * math.sqrt(13 / 6.5)


def _setting(name: str, trial: engine.Trial, transits: int = 1) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one of its planets, its year, the noise and the transits taken."""
    return {
        "world": name,
        "period_days": trial.period_days,
        "noise_ppm": trial.noise_ppm,
        "transits": transits,
    }


_EARTH = engine.world("earth", _KEPLER)

CASES: tuple[Case, ...] = (
    Case(
        key="depth",
        unit="%",
        # 1 − 0.9835.
        expected=lambda: 1.65,
        measured=lambda: 100 * engine.figures(engine.world("osiris"), 1).depth,
        # The source's light is rounded to a ten-thousandth, 0.6 % of the dip, and read from a fit
        # with another law for the disc's edge.
        tolerance=0.015,
        sources=(_FIT, _DIMMER),
        setting=_setting("osiris", engine.world("osiris"), 2),
    ),
    Case(
        key="duration",
        unit="h",
        # Twice 6.5 hours.
        expected=lambda: 13.0,
        measured=lambda: engine.figures(_EARTH, 1).duration_h,
        # The source's 6.5 is rounded, and the page counts from the first touch to the last.
        tolerance=0.02,
        sources=(_HALF, _LASTS),
        setting=_setting("earth", _EARTH, 4),
    ),
    Case(
        key="distance",
        unit="au",
        # The source's 0.0467.
        expected=lambda: 0.0467,
        measured=lambda: engine.figures(_THEN, 1).distance_au,
        # The source is rounded to its third figure, its mass to its second.
        tolerance=0.005,
        sources=(_AXIS,),
        setting=_setting("osiris", _THEN, 2),
    ),
    Case(
        key="wobble",
        unit="m/s",
        # The source's 55.77.
        expected=lambda: 55.77,
        measured=lambda: engine.figures(engine.world("pegasi"), 1).star_speed_m_s,
        # The planet's mass is rounded to its second figure.
        tolerance=0.02,
        sources=(_PULL, _WOBBLE, _FIRST),
        setting=_setting("pegasi", engine.world("pegasi")),
    ),
    Case(
        key="middle",
        unit="ppm",
        # 83.9 millionths over 0.805.
        expected=lambda: _SHARE * 1e6 / 0.805,
        measured=lambda: 1e6 * engine.figures(_EARTH, 1).depth,
        # The source's 80.5 % is rounded.
        tolerance=0.001,
        sources=(_LIMB, _DEEPER),
        derived=True,
        setting=_setting("earth", _EARTH, 16),
    ),
    Case(
        key="signal",
        unit="",
        # 91.4 millionths over 29, times √(13/6.5).
        expected=_kepler_on_an_earth,
        measured=lambda: engine.figures(_EARTH, 1).signal,
        # The hand's planet is a dot, without the slopes as it comes and goes.
        tolerance=0.02,
        sources=(_NOISE, _HALF, _SURE),
        derived=True,
        setting=_setting("earth", _EARTH, 1),
    ),
)
