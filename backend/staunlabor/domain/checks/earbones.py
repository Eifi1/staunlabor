"""Three tiny bones in the ear, checked: air against water, the Wikibook's areas and lever, Wikipedia's 26 times as decibels, and,
derived from the measured impedance of the inner ear, the share that goes in and the eardrum that would let everything in.

What is measured is the engine's :func:`middle_ear.figures`, which the browser port (``simulate/earbones.ts``) is held to.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import middle_ear as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/Middle_ear"
_BOOK = "https://en.wikibooks.org/wiki/Sensory_Neuroscience:_Hearing_and_speech/Outer_%26_middle_ear/middle_ear"
_BOOK_CITE = "Wikibooks, “Sensory Neuroscience: Hearing and speech”, Middle ear"

_IMPEDANCES = Source(
    cite="Wikipedia, “Middle ear”: air 400 Pa·s/m, cochlear fluids 1.5 × 10⁶ Pa·s/m",
    url=_WIKIPEDIA,
    quote="is approximately equal to that of sea water",
)
_SHARE = Source(
    cite=f"{_BOOK_CITE}: the share is 4·Z₁·Z₂/(Z₁ + Z₂)²",
    url=_BOOK,
    quote="Recall that the more different the impedances for two mediums, the less acoustic energy will be transferred into the second "
    "medium (and the rest will be reflected).",
)
_LOSS = Source(
    cite="M. Ugarteburu and others, “Mammalian middle ear mechanics: A review”, Frontiers in Bioengineering and Biotechnology 10 (2022)",
    url="https://doi.org/10.3389/fbioe.2022.983510",
    quote="(i.e., the impedance mismatch between air and fluid) would exhibit more than 99.9% energy losses due to reflections at their "
    "interface",
)
_AREAS = Source(
    cite=f"{_BOOK_CITE}: pars tensa over stapes footplate, 59.4 mm² / 3.2 mm² = 18.6",
    url=_BOOK,
    quote="ratio is large",
)
_LEVER = Source(
    cite=f"{_BOOK_CITE}: 18.6 × 1.3 = 24.2",
    url=_BOOK,
    quote="The length of the long arm of the malleus is 1.3× longer than that of the incus. This produces a lever effect.",
)
_TIMES = Source(
    cite="Wikipedia, “Middle ear”: an area ratio of 20 and a lever of 1.3",
    url=_WIKIPEDIA,
    quote="Together, they amplify pressure by 26 times, or about 30 dB.",
)
_INNER = Source(
    cite="R. Aibara and others, “Human middle-ear sound transfer function and cochlear input impedance”, Hearing Research 152 (2001), "
    "abstract",
    url="https://doi.org/10.1016/S0378-5955(00)00240-9",
    quote="The mean Z(c) was virtually flat with a value of 21.1 acoustic GOmega MKS between 0.1 and 5.0 kHz.",
)

_WATER = engine.Ear(behind="water", bones="without")
_AREA = engine.Ear(lever=1.0)
_HUMAN = engine.Ear()
_TWENTY = engine.Ear(drum_mm2=64.0)
_MATCH = engine.Ear(drum_mm2=320.0)

#: The inner ear as the footplate of 3.2 mm² feels it, and as the eardrum does, Pa·s/m.
_PLATE = 21.1e9 * 3.2e-6
_DRUM = _PLATE * 3.2 / 59.4 / 1.3**2

CASES: tuple[Case, ...] = (
    Case(
        key="water",
        unit="%",
        expected=lambda: 100 * 4 * 400 * 1.5e6 / (400 + 1.5e6) ** 2,
        measured=lambda: 100 * engine.figures(_WATER).share,
        tolerance=1e-6,
        sources=(_SHARE, _IMPEDANCES, _LOSS),
        setting=asdict(_WATER),
    ),
    Case(
        key="areas",
        unit="",
        expected=lambda: 18.6,
        measured=lambda: engine.figures(_AREA).gain,
        # The source rounds 18.5625 up.
        tolerance=0.003,
        sources=(_AREAS,),
        setting=asdict(_AREA),
    ),
    Case(
        key="lever",
        unit="",
        expected=lambda: 24.2,
        measured=lambda: engine.figures(_HUMAN).gain,
        # The source multiplies its rounded 18.6; unrounded it is 24.13.
        tolerance=0.004,
        sources=(_LEVER, _AREAS),
        setting=asdict(_HUMAN),
    ),
    Case(
        key="decibels",
        unit="dB",
        expected=lambda: 30.0,
        measured=lambda: engine.figures(_TWENTY).gain_db,
        # "about 30": twenty-six times are 28.3 dB.
        tolerance=0.06,
        sources=(_TIMES,),
        setting=asdict(_TWENTY),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 100 * 4 * 400 * _DRUM / (400 + _DRUM) ** 2,
        measured=lambda: 100 * engine.figures(_HUMAN).share,
        tolerance=1e-6,
        sources=(_INNER, _SHARE, _LEVER),
        derived=True,
        setting=asdict(_HUMAN),
    ),
    Case(
        key="match",
        unit="mm²",
        expected=lambda: _PLATE * 3.2 / (400 * 1.3**2),
        measured=lambda: engine.figures(_MATCH).match_mm2,
        tolerance=1e-6,
        sources=(_INNER, _SHARE, _LEVER),
        derived=True,
        setting=asdict(_MATCH),
    ),
)
