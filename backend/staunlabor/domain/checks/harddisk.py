"""The head that flies over the disc, checked: the drive's average swing, against Samsung's data sheet; how much half the disc
quickens the search and how long the farthest block takes from the middle, both against H. Wong's measurements of the same
drive; a bit's length, against his table; the signal lost at a height, against Wallace's rule in decibels; and the time for
100 MB in a thousand pieces, with the mean swing worked out by the power rule (derived).

The task named Wikipedia's "Hard disk drive" and "Disk read-and-write head". The first's "tens of nanometers" and the second's
"3 nanometres" do not agree; the second's is the page's start. Wong's numbers for the longest swing and for the share of the
tracks within one turn went *into* the model, so neither is a check. Of Wong's two ways from the middle block, the one inwards is
the check; outwards he has 2.42 turns and the model 2.32, 4 % less, and the case's words say so.

The page draws the browser port (``simulate/harddisk.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hard_disk as engine

_WONG = "H. Wong, “Discovering Hard Disk Physical Geometry through Microbenchmarking”, 6 September 2019"
_WONG_URL = "https://blog.stuffedcow.net/2019/09/hard-disk-geometry-microbenchmarking/"

_SAMSUNG = Source(
    cite="Samsung, “SpinPoint F3 Desktop Class”, data sheet for the HD754JJ and HD103SJ (in a copy at the Internet Archive)",
    url="https://archive.org/download/manualsonline-id-8609f1c3-7392-45d9-9b35-e22966c7a3e8/"
    "8609f1c3-7392-45d9-9b35-e22966c7a3e8.pdf",
    quote="Average Seek time (typical) 8.9 ms",
)
_HALF = Source(
    cite=f"{_WONG}, “Short stroking” (Samsung HD103SJ)",
    url=_WONG_URL,
    quote="For example, when the beginning of the disk is used, IOPS improves by about 20% when half the disk is used, 55% "
    "when 10% of the disk is used, and doubles when only 0.07% of the disk is used.",
)
_MIDDLE = Source(
    cite=f"{_WONG}, “Access Time” (Samsung HD103SJ)",
    url=_WONG_URL,
    quote="The access time to the innermost track is slightly longer (~2.47 revolutions) than to the outermost track "
    "(~2.42 revolutions) because the middle of the disk by sector count is closer to the outside by physical distance "
    "(track number).",
)
_SWING = Source(
    cite=f"{_WONG}, “Access Time” and “Seek Time” (Samsung HD103SJ)",
    url=_WONG_URL,
    quote="the disk head can reach only a tiny group of outside tracks within half a rotation, about 19% of tracks after one "
    "full revolution … For the Samsung F3, the increase is 21% (17.3 ms to 21.0 ms).",
)
_TABLE = Source(
    cite=f"{_WONG}, the table under “Track pitch and bit density”",
    url=_WONG_URL,
    quote="OD (mm) … OD track size (sectors) … OD linear density (nm/bit) … Samsung SpinPoint F3 HD103SJ … 91 … 2937 … 24",
)
_WALLACE = Source(
    cite="US patent 7,852,581 B2, “Method and system for measuring spacing in a perpendicular magnetic recording”, equations 1 "
    "and 2",
    url="https://patents.google.com/patent/US7852581B2/en",
    quote="The Wallace equation is shown in Equation 1: Amplitude=exp (−2π·HMS/λ) … nm/dB=λ/{2π·20Log10(e)}=λ/54.6",
)
_FORM = Source(
    cite="C. Ruemmler and J. Wilkes, “An introduction to disk drive modeling”, IEEE Computer 27 (1994)",
    url="https://pages.cs.wisc.edu/~dusseau/Classes/CS537-F05/Readings/ruemmler94introduction.pdf",
    quote="their time is proportional to the square root of the seek distance plus the settle time. Long seeks spend most of "
    "their time moving at a constant speed, taking time that is proportional to distance plus a constant overhead.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_TURN = 60_000 / 7200


def _setting(pieces: int = 1000, used: float = 100.0, height: float = 3.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pieces, the part of the disc in use and the head's height."""
    return {"pieces": pieces, "used_percent": used, "height_nm": height}


def _find(used: float) -> float:
    return engine.figures(engine.Setup(used_percent=used)).find_ms


def _from_the_middle() -> float:
    """From the block in the middle by number to the innermost track, and there a whole turn too late, in turns."""
    return engine.swing_ms(1 - engine.way_to(0.5)) / _TURN + 1


def _bit() -> float:
    """91 mm across, 2937 blocks of 512 bytes round: 23.76 nm."""
    return math.pi * 91e6 / (2937 * 512 * 8)


def _pieces() -> float:
    """A thousand pieces: the likelihood of each distance is a cubic, the swing a root or a line, so that every term is
    integrated by the power rule."""
    mean = 1_953_525_168 / 854_134
    outer, fewer = 2937.0, 2 * (2937 - mean)
    # Two tracks a distance d apart, their blocks multiplied and summed over the way: the powers of d.
    powers = (
        outer**2 - outer * fewer + fewer**2 / 3,
        -(outer**2) + outer * fewer - fewer**2 / 2,
        0.0,
        fewer**2 / 6,
    )
    slope = (17.3 - _TURN) / 0.81
    start = 17.3 - slope
    root = (start + 0.12 * slope - 0.8) / math.sqrt(0.12)
    swing = 0.0
    for k, c in enumerate(powers):
        swing += c * (0.8 * 0.12 ** (k + 1) / (k + 1) + root * 0.12 ** (k + 1.5) / (k + 1.5))
        swing += c * (start * (1 - 0.12 ** (k + 1)) / (k + 1) + slope * (1 - 0.12 ** (k + 2)) / (k + 2))
    swing *= 2 / mean**2
    reading = 1e8 / 512 / mean * (_TURN + 0.8)
    return (1000 * (swing + _TURN / 2) + reading) / 1000


CASES: tuple[Case, ...] = (
    Case(
        key="average",
        unit="ms",
        expected=lambda: 8.9,
        measured=lambda: engine.figures(engine.Setup()).swing_ms,
        # A typical value from a data sheet that does not say how it was averaged; the model's swing is a fit to a plot.
        tolerance=0.07,
        sources=(_SAMSUNG,),
        setting=_setting(),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 1.2,
        measured=lambda: _find(100.0) / _find(50.0),
        # "About 20%".
        tolerance=0.03,
        sources=(_HALF,),
        setting=_setting(used=50.0),
    ),
    Case(
        key="middle",
        unit="",
        expected=lambda: 2.47,
        measured=_from_the_middle,
        # The measured time holds the drive's own overhead, and its tracks bend a little.
        tolerance=0.02,
        sources=(_MIDDLE,),
        setting=_setting(),
    ),
    Case(
        key="bit",
        unit="nm",
        expected=lambda: 24.0,
        measured=lambda: engine.BIT_NM,
        # The table is in whole nanometres.
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(),
    ),
    Case(
        key="spacing",
        unit="",
        # 54.6 decibels for every wavelength of height, the wavelength two bits.
        expected=lambda: 10 ** (-54.6 * 10 / (2 * _bit()) / 20),
        measured=lambda: engine.figures(engine.Setup(height_nm=10.0)).signal,
        # 54.6 is rounded.
        tolerance=0.001,
        sources=(_WALLACE,),
        setting=_setting(height=10.0),
    ),
    Case(
        key="pieces",
        unit="s",
        expected=_pieces,
        measured=lambda: engine.figures(engine.Setup()).total_s,
        tolerance=1e-6,
        sources=(_SWING, _FORM, _TABLE),
        derived=True,
        setting=_setting(),
    ),
)
