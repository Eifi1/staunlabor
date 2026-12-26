"""How the vocal folds flutter, checked: the least pressure against the range measured in people; the pitch against the average
man's; the push on the lower edges and the air through the gap by Bernoulli's law; how a swing of locked edges fades, by the
damped spring's closed form; and that everything runs twice as fast in folds twice as tense (the last two derived).

Read: X. Zhang and others 2018 and D. Robertson and others 2016 (both open), M. Döllinger and others, PLOS ONE 12, e0187486 (2017:
the tension's factor), Titze 2019, Wikipedia's "Phonation" and "Vocal cords". **Not read, only its abstract**: I. Steinecke, H.
Herzel, J. Acoust. Soc. Am. 97, 1874 (1995), whose model this is; its equations and values are taken from the first two.

Wikipedia's "2–3 cm" is meant as a column of water, the unit voice pressures are given in; the article does not say so.

The expected values are worked out here from the sources, never with the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vocal_folds as engine

_ZHANG = (
    "X. Zhang and others, “Pathological Voice Source Analysis System Using a Flow Waveform-Matched Biomechanical Model”, "
    "Applied Bionics and Biomechanics (2018) 3158439"
)
_ZHANG_URL = "https://doi.org/10.1155/2018/3158439"
_WATER_PA = 98.0665
_AIR_KG_M3 = 1.138

_ONSET = Source(
    cite="Wikipedia, “Phonation”, §Voicing",
    url="https://en.wikipedia.org/wiki/Phonation",
    quote="The minimum pressure drop required to achieve phonation is called the phonation threshold pressure (PTP), and for "
    "humans with normal vocal folds, it is approximately 2–3 cm.",
)
_MAN = Source(
    cite="Wikipedia, “Vocal cords”, §Oscillation",
    url="https://en.wikipedia.org/wiki/Vocal_cords",
    quote="This frequency averages about 125 Hz in an adult male, 210 Hz in adult females, and over 300 Hz in children.",
)
_VALUES = Source(
    cite=f"{_ZHANG}, §2.1",
    url=_ZHANG_URL,
    quote="The standard parameters of this model are m1α = 0.125, m2α = 0.025, k1α = 0.08, k2α = 0.008, kcα = 0.025, "
    "r1α = r2α = 0.02, Ps = 0.008, d = 0.25, a01 = a02 = 0.05, and L = 1.4.",
)
_JET = Source(
    cite=f"{_ZHANG}, §2.1, eqs. (3) to (5)",
    url=_ZHANG_URL,
    quote="Bernoulli flow exists below the narrowest glottis gap only, with a jet region above the contraction where pressure is "
    "considered to be constant",
)
_WATER = Source(
    cite="Wikipedia, “Centimetre or millimetre of water”",
    url="https://en.wikipedia.org/wiki/Centimetre_or_millimetre_of_water",
    quote="1 cmH2O (conventional) = 98.0665 pascals",
)
_TENSE = Source(
    cite="M. Döllinger and others, “Biomechanical simulation of vocal fold dynamics in adults based on laryngeal high-speed "
    "videoendoscopy”, PLOS ONE 12 (2017) e0187486, eq. (2)",
    url="https://doi.org/10.1371/journal.pone.0187486",
    quote="This reciprocal relationship between vibrating masses m1α and springs k1α is based on the assumption that the larger "
    "the vibrating mass, the smaller is the stiffness of the vocal folds",
)

#: Both masses as one, g, on both springs, g/ms², with both frictions, g/ms: how fast a swing fades, 1/ms, and how long it takes, ms.
_FADE = (0.02 + 0.02) / (2 * (0.125 + 0.025))
_SWING_MS = 2 * math.pi / math.sqrt((0.08 + 0.008) / (0.125 + 0.025) - _FADE**2)


def _pitch(throat: engine.Throat) -> float:
    """The page's pitch, Hz."""
    return engine.figures(throat, engine.beat(throat)).pitch_hz or 0.0


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"pressure_cm": 8.0, "tension": 1.0, "gap_mm": 0.36, "edges": "free"}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="onset",
        unit="cm",
        # The middle of 2 to 3 cm of water.
        expected=lambda: 2.5,
        measured=lambda: engine.threshold_cm(1.0, 0.36),
        # The source's own range.
        tolerance=0.2,
        sources=(_ONSET, _VALUES),
        setting=_setting(pressure_cm=2.5),
    ),
    Case(
        key="man",
        unit="Hz",
        expected=lambda: 125.0,
        measured=lambda: _pitch(engine.Throat()),
        # An average over many men against one model fold.
        tolerance=0.15,
        sources=(_MAN, _VALUES),
        setting=_setting(),
    ),
    Case(
        key="push",
        unit="cm",
        # 8 · (1 − (0.5/1)²) = 6 cm of water.
        expected=lambda: 8 * (1 - (0.5 / 1) ** 2),
        measured=lambda: engine.push_cm(8.0, 1.0, 0.5),
        tolerance=1e-9,
        sources=(_JET,),
        setting=_setting(),
    ),
    Case(
        key="flow",
        unit="l/s",
        # √(2 · 784.5/1.138) = 37.13 m/s through 1 mm times 14 mm: 0.520 l/s.
        expected=lambda: math.sqrt(2 * 8 * _WATER_PA / _AIR_KG_M3) * 0.001 * 0.014 * 1000,
        measured=lambda: engine.flow_l_s(8.0, 1.0),
        tolerance=1e-9,
        sources=(_JET, _WATER),
        setting=_setting(),
    ),
    Case(
        key="fade",
        unit="mm",
        # 0.1 mm · e^(−0.1333 · 8.330) = 0.0329 mm.
        expected=lambda: 0.1 * math.exp(-_FADE * _SWING_MS),
        measured=lambda: 10 * engine.advance(engine.Throat(edges="locked"), engine.START, _SWING_MS)[0],
        tolerance=1e-6,
        sources=(_VALUES,),
        derived=True,
        setting=_setting(edges="locked"),
    ),
    Case(
        key="double",
        unit="",
        # Twice the springs, half the masses, twice the pressure: the same motion in half the time.
        expected=lambda: 2.0,
        measured=lambda: _pitch(engine.Throat(16.0, 2.0)) / _pitch(engine.Throat(8.0, 1.0)),
        tolerance=1e-6,
        sources=(_TENSE,),
        derived=True,
        setting=_setting(pressure_cm=16.0, tension=2.0),
    ),
)
