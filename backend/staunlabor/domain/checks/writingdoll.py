"""The machine that writes, checked: a rim's farthest place against the design rule of Carnegie Mellon's "Introduction to Mechanisms"
(sourced); how steep the W's discs are with one piece of writing and with eight on them, what a round tip takes off the W's middle peak,
and how much rim forty letters leave each (derived).

The W is made for reckoning by hand: four strokes of 17 mm (8 across, 15 up or down) and 32 mm back through the air, 100 mm in all,
so that every stroke takes 17 % of the piece and the way back 32 %. The page itself starts with another word.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cam_writer as engine

_CMU = "Y. Zhang, S. Finger, S. Behrens, “Introduction to Mechanisms”, chapter 6 “Cams”, Carnegie Mellon University"
_CMU_URL = "https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt6.html"
_RIM = Source(
    cite=f"{_CMU}, § 6.5.1",
    url=_CMU_URL,
    quote="Suppose the displacement of the follower is S when the angular displacement of the cam is [θ]. At this moment, the "
    "coordinates of the knife edge of the follower should be (So + S, e).",
)
_BASE = Source(
    cite=f"{_CMU}, § 6.3",
    url=_CMU_URL,
    quote="Prime circle (reference circle): The smallest circle from the cam center through the pitch curve.",
)
_STEEP = Source(
    cite=f"{_CMU}, § 6.3",
    url=_CMU_URL,
    quote="Pressure angle: The angle at any point between the normal to the pitch curve and the instantaneous direction of the "
    "follower motion. This angle is important in cam design because it represents the steepness of the cam profile.",
)
_ROLLER = Source(
    cite=f"{_CMU}, § 6.5.3",
    url=_CMU_URL,
    quote="The cam profile bb is a product of the enveloping motion of a series of rollers.",
)
_LETTERS = Source(
    cite="Wikipedia, “Jaquet-Droz automata”, § The writer",
    url="https://en.wikipedia.org/wiki/Jaquet-Droz_automata",
    quote="Using a system similar to the one used for the draughtsman for each letter, he is able to write any custom text up to 40 "
    "letters long",
)

_ONE = engine.Setup(shape="w")
_EIGHT = engine.Setup(shape="w", pieces=8)
_LARGE = engine.Setup(shape="w", pieces=8, base_mm=60.0)
_FORTY = engine.Setup(shape="w", pieces=40)


def _figures(setup: engine.Setup) -> engine.WriterFigures:
    return engine.figures(setup, engine.work(engine.word(setup.shape), setup))


def _steepest(pieces: int) -> float:
    """The third disc: 4 mm up in a quarter of the way back, 8 % of the piece, from its lowest place, 30 mm."""
    return math.degrees(math.atan(4 / 30 * pieces / (2 * math.pi * 0.08)))


def _corner() -> float:
    """The middle peak: 15 mm of the hand, 5 of the tip, in 17 % of the piece on either side, 65 mm from the axle; tip 1 mm, lever 3."""
    slope = 5 / 65 * 8 / (2 * math.pi * 0.17)
    return 3 * (math.hypot(1, slope) - 1)


CASES: tuple[Case, ...] = (
    Case(
        key="largest",
        unit="mm",
        expected=lambda: 30 + 32 / 3,
        measured=lambda: _figures(_ONE).largest_mm,
        tolerance=1e-9,
        sources=(_RIM, _BASE),
        setting=dict(asdict(_ONE)),
    ),
    Case(
        key="steepest",
        unit="°",
        expected=lambda: _steepest(1),
        measured=lambda: _figures(_ONE).steepest_deg,
        tolerance=1e-9,
        sources=(_STEEP,),
        setting=dict(asdict(_ONE)),
        derived=True,
    ),
    Case(
        key="crowded",
        unit="°",
        expected=lambda: _steepest(8),
        measured=lambda: _figures(_EIGHT).steepest_deg,
        tolerance=1e-9,
        sources=(_STEEP,),
        setting=dict(asdict(_EIGHT)),
        derived=True,
    ),
    Case(
        key="corner",
        unit="mm",
        expected=_corner,
        measured=lambda: _figures(_LARGE).furthest_mm,
        # The hand's sum takes the rim's two flanks as straight; on the disc they are bent.
        tolerance=0.03,
        sources=(_ROLLER,),
        setting=dict(asdict(_LARGE)),
        derived=True,
    ),
    Case(
        key="room",
        unit="mm",
        expected=lambda: 2 * math.pi * 30 / 40,
        measured=lambda: _figures(_FORTY).room_mm,
        tolerance=1e-9,
        sources=(_LETTERS, _BASE),
        setting=dict(asdict(_FORTY)),
        derived=True,
    ),
)
