"""The room felt out with light, checked: the time for 2.5 m there and back (Wikipedia), how far black is seen by a scanner that reaches
30 m on white (SLAMTEC's data sheet), how narrow the angle is in which glass answers by itself (Foster and others); and, derived, how
exact the clock must be for the data sheet's 3 cm, where a mirror puts a dot, and how far a wall is seen at a slant."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import time_of_flight as engine

_TIME = Source(
    cite="Wikipedia, “Time-of-flight camera”, Principle",
    url="https://en.wikipedia.org/wiki/Time-of-flight_camera",
    quote="As light has a speed of approximately c = 300,000,000 meters per second, this delay is very short: an object 2.5 m away "
    "will delay the light by",
)
_LIDAR = Source(
    cite="Wikipedia, “Lidar”, Principles, d = c·t/2",
    url="https://en.wikipedia.org/wiki/Lidar",
    quote="t is the time spent for the laser light to travel to the object or surface being detected, then travel back to the detector.",
)
_SHEET_URL = "https://wiki.slamtec.com/download/attachments/83066883/SLAMTEC_rplidar_datasheet_S2_v2.0_en.pdf?api=v2"
_SHEET = "SLAMTEC, “RPLIDAR S2, Introduction and Datasheet”, v2.0, Figure 2-1"
_BLACK = Source(
    cite=_SHEET,
    url=_SHEET_URL,
    quote="White object: 0.05-30 meters (under 90% reflection) Black object: 0.05-10 meters (under 10% reflection)",
)
_ACCURACY = Source(cite=_SHEET, url=_SHEET_URL, quote="Accuracy ±30mm")
_GLASS = Source(
    cite="P. Foster, Z. Sun, J. J. Park and B. Kuipers, “VisAGGE: Visible Angle Grid for Glass Environments”, ICRA (2013), Section V.A",
    url="https://web.eecs.umich.edu/~kuipers/papers/Foster-icra-13.pdf",
    quote="This would imply that the glass should be visible in a 2◦ wide range, as was indeed observed in Figure 7.",
)
_MIRROR = Source(
    cite="X. Zhao, Z. Yang and S. Schwertfeger, “Mapping with Reflection - Detection and Utilization of Reflection in 3D Lidar Scans”, "
    "arXiv:1909.12483, Section III.B",
    url="https://arxiv.org/abs/1909.12483",
    quote="The sensor, unaware of the reflection, will report the reflected point to be located behind the glass.",
)
_SLANT = Source(
    cite="X. Guo, “Ranging Performance Analysis in Automotive DToF Lidars”, arXiv:2501.17884, Eq. (5)",
    url="https://arxiv.org/abs/2501.17884",
    quote="According to Lambert’s cosine law, the radiant flux on the Lambertian surface is equal to 𝑐𝑜𝑠𝜃 times the normal radiant intensity",
)

_PAGE = engine.Setup()
_AT_GLASS = engine.Setup(pane="glass")
_AT_MIRROR = engine.Setup(pane="mirror", error_ns=0)
_FAR = engine.Setup(pane="black", reach_m=30)


def _mirrored_m() -> float:
    """How far from the left wall the scanner sets the dots of that very wall, seen in the mirror, m: their mean."""
    left = engine.SEGMENTS.index(((0.0, 5.0), (0.0, 0.0)))
    dots = [e.dot[0] for e in engine.scan(_AT_MIRROR) if e.kind == "ghost" and e.segment == left and e.dot]
    return sum(dots) / len(dots)


CASES: tuple[Case, ...] = (
    Case(
        key="time",
        unit="ns",
        expected=lambda: 16.66,
        measured=lambda: engine.flight_ns(2.5),
        # The source takes 300 000 km/s, 0.07 % too fast, and cuts off after two decimals.
        tolerance=0.0015,
        sources=(_TIME, _LIDAR),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="black",
        unit="m",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(_FAR).black_m,
        tolerance=1e-9,
        sources=(_BLACK,),
        setting=dict(asdict(_FAR)),
    ),
    Case(
        key="glass",
        unit="°",
        expected=lambda: 2.0,
        # One flash a degree.
        measured=lambda: engine.figures(_AT_GLASS).own * 360 / engine.BEAMS,
        tolerance=1e-9,
        sources=(_GLASS,),
        setting=dict(asdict(_AT_GLASS)),
    ),
    Case(
        key="clock",
        unit="ns",
        expected=lambda: 2 * 0.03 / 0.299792458,
        measured=lambda: 0.03 / engine.figures(_PAGE).error_m * _PAGE.error_ns,
        tolerance=1e-9,
        sources=(_ACCURACY,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
    Case(
        key="mirror",
        unit="m",
        expected=lambda: 2 * 5.05,
        measured=_mirrored_m,
        tolerance=1e-9,
        sources=(_MIRROR,),
        setting=dict(asdict(_AT_MIRROR)),
        derived=True,
    ),
    Case(
        key="slant",
        unit="m",
        expected=lambda: 30 / math.sqrt(2),
        measured=lambda: engine.reach_m(30, engine.WHITE, math.cos(math.radians(60))),
        tolerance=1e-9,
        sources=(_SLANT,),
        setting=dict(asdict(engine.Setup(reach_m=30))),
        derived=True,
    ),
)
