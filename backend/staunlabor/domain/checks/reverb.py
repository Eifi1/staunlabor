"""How long a hall rings on, checked: Sabine's own calculation of the Leipzig
Gewandhaus, 2.30 s, and of the Boston Symphony Hall before it was built, 2.31 s, in
boxes of their volume and with their audiences; the mean free path he measured in a
lecture-room of the Boston Public Library, 7.8 m, against ``4V/S``; Wikipedia's Sabine
equation on a cube of brick; its Eyring equation on a room of felt; and the same brick
cube twice as long, wide and high, which rings twice as long (derived).

Sabine's *Collected Papers on Acoustics* (Harvard, 1922) was read as the Internet
Archive's text of the scan. Eyring's paper of 1930 is behind a paywall and was not read;
his formula is Wikipedia's. The two concert halls are not boxes: the page takes their
length and breadth and the height that gives Sabine's whole volume, stage recess
included, so its wall is not his to the square metre, which is a twentieth of the
absorption.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import room_reverberation as engine

_BOOK = "W. C. Sabine, Collected Papers on Acoustics (Harvard University Press, 1922)"
_SCAN = "https://archive.org/details/collectedpaperso00sabiuoft/page/{}/mode/1up"
_URL_REVERB = "https://en.wikipedia.org/wiki/Reverberation"

_HALLS = Source(
    cite=f"{_BOOK}, “Calculation in advance of construction”, p. 67",
    url=_SCAN.format(67),
    quote="V and a being determined for each of the three halls, the duration, T, of the residual sound after standard "
    "initial intensity can be calculated. The results, in seconds, are as follows: Leipzig Gewandhaus 2.30 … "
    "New Boston Music Hall 2.31",
)
_LEIPZIG = Source(
    cite=f"{_BOOK}, p. 63 and p. 65",
    url=_SCAN.format(63),
    quote="This increases the volume of the hall about 200 cubic meters, making the total volume 11,400 cubic meters. "
    "… [Leipzig Gewandhaus:] Total audience 1,517, Orchestra 80",
)
_BOSTON = Source(
    cite=f"{_BOOK}, p. 64 and p. 65",
    url=_SCAN.format(64),
    quote="The total volume of the new Boston Music Hall is, therefore, 18,300 cubic meters. … [Boston Music Hall, "
    "New:] Total audience 2,579, Orchestra 80",
)
_PERSON = Source(
    cite=f"{_BOOK}, “Absorbing power of an audience”, p. 58",
    url=_SCAN.format(58),
    quote="Adding these together we get as the absorbing power of an audience, seated with moderate compactness, .44 "
    "per person. … As each person occupied on an average .46 of a square meter of floor area, it is evident that the "
    "absorbing power per square meter was .96 of a unit.",
)
_WALLS = Source(
    cite=f"{_BOOK}, “Absorbing power of wall-surfaces”, p. 56",
    url=_SCAN.format(56),
    quote="Open window 1.000, Wood-sheathing (hard pine) .061, Plaster on wood lath .034, Plaster on wire lath .033, "
    "Glass, single thickness .027, Plaster on tile .025, Brick set in Portland cement .025",
)
_FELT = Source(
    cite=f"{_BOOK}, “Miscellaneous”, p. 60",
    url=_SCAN.format(60),
    quote="Hairfelt, 2.5 cm. thick, 8 cm. from wall .78",
)
_PATH = Source(
    cite=f"{_BOOK}, “Rate of decay of residual sound”, p. 39 and p. 40",
    url=_SCAN.format(40),
    quote="Between the two or three hundred reflections that occur during its audibility the residual sound "
    "establishes an average distance between reflections that depends merely on the dimensions of the room, and may be "
    "called “its mean free path.” … the attendant's room had very nearly the same relative proportions as the "
    "lecture-room (about 2 : 3 : 6) … The results of this reduction are 7.8, 8.0 and 8.0, a satisfactory agreement.",
)
_LINEAR = Source(
    cite=f"{_BOOK}, “Rate of decay of residual sound”, p. 40",
    url=_SCAN.format(40),
    quote="The length of the mean free path is, therefore, as was to be expected, proportional to the linear "
    "dimensions of the room",
)
_FREE = Source(
    cite="Wikipedia, “Mean free path”, §Acoustics",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="where V is the volume of the cavity, S is the total inside surface area of the cavity, and F is a constant "
    "related to the shape of the cavity. For most simple cavity shapes, F is approximately 4.",
)
_SABINE = Source(
    cite="Wikipedia, “Reverberation”, §Sabine equation",
    url=_URL_REVERB,
    quote="T60 = 24 ln 10¹/c20 · V/(Sa) ≈ 0.1611 s m⁻¹ · V/(Sa). where c20 is the speed of sound in the room (at "
    "20 °C), V is the volume of the room in m3, S total surface area of room in m2, a is the average absorption "
    "coefficient of room surfaces, and the product Sa is the total absorption in sabins.",
)
_EYRING = Source(
    cite="Wikipedia, “Reverberation”, §Eyring equation",
    url=_URL_REVERB,
    quote="The Eyring reverberation time is given by the equation: T60 ≈ −0.161 V/(S ln(1 − a)).",
)

#: The halls as the page builds them (Boston's walls were plaster on tile, which the page has not: brick stands
#: in for it, at the same .025), and the lecture-room of 2140 m³ in the proportions 2 : 3 : 6.
_GEWANDHAUS = engine.Room(38.0, 19.0, 15.8, "plaster", "plaster", "wood", 1597)
_SYMPHONY = engine.Room(39.5, 22.8, 20.3, "brick", "plaster", "wood", 2659)
_LECTURE = engine.Room(23.4, 11.7, 7.8, "plaster", "plaster", "wood")
_CUBE = engine.Room(10.0, 10.0, 10.0, "brick", "brick", "brick")
_TWICE = engine.Room(20.0, 20.0, 20.0, "brick", "brick", "brick")
_FELT_ROOM = engine.Room(10.0, 8.0, 4.0, "felt", "felt", "felt")


def _eyring(r: engine.Room) -> float:
    """The page's Eyring time, which a room of felt has."""
    time = engine.figures(r).eyring_s
    return math.nan if time is None else time


def _setting(r: engine.Room) -> dict[str, float | str]:
    return {
        "length_m": r.length_m,
        "width_m": r.width_m,
        "height_m": r.height_m,
        "walls": r.walls,
        "ceiling": r.ceiling,
        "floor": r.floor,
        "people": float(r.people),
        "cushions_m2": r.cushions_m2,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="gewandhaus",
        unit="s",
        # Sabine: 0.164 · 11,400 / 810 = 2.31, printed as 2.30.
        expected=lambda: 2.30,
        measured=lambda: engine.figures(_GEWANDHAUS).sabine_s,
        # His factor is 0.164 to our 0.161, his absorption 810 m² to the box's 788.
        tolerance=0.03,
        sources=(_HALLS, _LEIPZIG, _PERSON, _WALLS),
        setting=_setting(_GEWANDHAUS),
    ),
    Case(
        key="boston",
        unit="s",
        expected=lambda: 2.31,
        measured=lambda: engine.figures(_SYMPHONY).sabine_s,
        # The same, 1292 m² to the box's 1264.
        tolerance=0.03,
        sources=(_HALLS, _BOSTON, _PERSON, _WALLS),
        setting=_setting(_SYMPHONY),
    ),
    Case(
        key="path",
        unit="m",
        expected=lambda: 7.8,
        measured=lambda: engine.figures(_LECTURE).path_m,
        # His three readings, 7.8, 8.0 and 8.0, lie 2.6 % apart.
        tolerance=0.03,
        sources=(_PATH, _FREE),
        setting=_setting(_LECTURE),
    ),
    Case(
        key="cube",
        unit="s",
        # 0.1611 · 1000 / (600 · 0.025) = 10.74 s.
        expected=lambda: 0.1611 * 1000 / (600 * 0.025),
        measured=lambda: engine.figures(_CUBE).sabine_s,
        # The source's 0.1611 is rounded to four figures.
        tolerance=5e-4,
        sources=(_SABINE, _WALLS),
        setting=_setting(_CUBE),
    ),
    Case(
        key="felt",
        unit="s",
        # −0.161 · 320 / (304 · ln 0.22) = 0.1119 s.
        expected=lambda: -0.161 * 320 / (304 * math.log(1 - 0.78)),
        measured=lambda: _eyring(_FELT_ROOM),
        # The source's 0.161 is rounded to three figures.
        tolerance=2e-3,
        sources=(_EYRING, _FELT),
        setting=_setting(_FELT_ROOM),
    ),
    Case(
        key="twice",
        unit="s",
        # Twice as far between two hits, as much taken at each: 2 · 10.74 s = 21.48 s.
        expected=lambda: 2 * 0.1611 * 1000 / (600 * 0.025),
        measured=lambda: engine.figures(_TWICE).sabine_s,
        tolerance=5e-4,
        sources=(_LINEAR, _SABINE),
        derived=True,
        setting=_setting(_TWICE),
    ),
)
