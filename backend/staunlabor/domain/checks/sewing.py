"""The lockstitch, checked: how often a piece of thread runs through the needle's eye and
how fast, against a Singer patent of 1946; the time of one turn of the hook, against a
patent on the hook geared two to one; thread to a length of seam, against Coats' ratio; and
one passage of the bobbin per stitch, none with the bobbin on an axle, against Tony
Phillips' column on the stitch's topology and Wikipedia.

The expected values are the sources' numbers, written by hand; what is measured is the
engine's :func:`figures` and :func:`moment`, which the page shows through its port
(``simulate/sewing.ts``). The patents' fractions were read on the scanned pages: the web
text of US 2,394,511 has lost the ½ of its 4½ inches.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lockstitch as engine

INCH = 25.4

_SINGER = "A. B. Clayton (The Singer Manufacturing Company), “Lock-stitch sewing machine”, US patent 2,394,511 (1946)"
_SINGER_URL = "https://patents.google.com/patent/US2394511A/en"

_PASSES = Source(
    cite=_SINGER,
    url=_SINGER_URL,
    quote="In sewing relatively thin or light weight material with stitches of medium length, i. e. sixteen stitches to "
    "the inch, each particle of thread passes through the needle-eye approximately 100 times (50 down and 50 up) before "
    "that particle of thread is incorporated in the seam.",
)
_DRAWN = Source(
    cite=_SINGER,
    url=_SINGER_URL,
    quote="In conventional sewing machines, this necessitates the passage, through the eye of the needle, of "
    "approximately 4½ inches of thread.",
)
_SPEED = Source(
    cite=_SINGER,
    url=_SINGER_URL,
    quote="When the machine is operating at 5,000 stitches per minute, which is not uncommon, 45,000 inches of thread is "
    "passed through the needle-eye per minute, (i. e. 750 inches per second) at a varying speed",
)
_HOOK = Source(
    cite="“Lock stitch sewing machine”, US patent 2,583,538",
    url="https://patents.google.com/patent/US2583538A/en",
    quote="the 2 to 1 ratio machine provides only 1/113 of a second for the take-up mechanism, at machine speeds of "
    "3400 R. P. M.",
)
_TWICE = Source(
    cite="“Lock stitch sewing machine”, US patent 2,583,538",
    url="https://patents.google.com/patent/US2583538A/en",
    quote="in a 2 to 1 ratio machine, wherein the rotary hook makes two revolutions for each revolution of the main machine "
    "shaft",
)
_RATIO = Source(
    cite="Coats, “Thread Consumption Ratios”, the table's row for stitch 301",
    url="https://www.coats.com/en/?p=13061",
    quote="Total Thread Usage (cm per cm of seam) … 301 Lockstitch 2.5 … Needle Thread % 50 … Looper / Under (incl. "
    "Cover) Threads % 50 … The above ratios are arrived at with a stitch density of 7 stitches per cm (18 stitches per "
    "inch).",
)
_TWIST = Source(
    cite="T. Phillips, “Math and the Sewing Machine”, Stony Brook University (2015)",
    url="https://www.math.stonybrook.edu/~tony/whatsnew/may15/sewing-machine.html",
    quote="at each stitch the upper thread links the lower, always in the same direction. If the cloth is removed, the "
    "threads can be seen to be evenly twisted, one about the other, with one complete twist per stitch.",
)
_LOOSE = Source(
    cite="Wikipedia, “Bobbin”, §Sewing",
    url="https://en.wikipedia.org/wiki/Bobbin",
    quote="The bobbin case has to be free-floating (not attached to an axle) in order to allow the top thread to pass "
    "around the bobbin completely and hook the bobbin thread.",
)

#: Sixteen stitches to the inch in cloth of half a millimetre: "relatively thin", the number is chosen.
_THIN = engine.Seam(stitch=INCH / 16, cloth=0.5)
_FAST = engine.Seam(rate=5000.0)
_GEARED = engine.Seam(rate=3400.0)
#: Seven stitches to the centimetre; Coats gives no thickness, and 0.36 mm is the one that fits.
_COATS = engine.Seam(stitch=10 / 7, cloth=0.36)
_PAGE = engine.Seam()
#: The wheel's turns in the last two cases: the eighth stitch is done, the cloth moved on.
_TURNS = 8.3


def _setting(s: engine.Seam, turns: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "stitch": s.stitch,
        "cloth": s.cloth,
        "pull": s.pull,
        "rate": s.rate,
        "bobbin": s.bobbin,
        "loose": "yes" if s.loose else "no",
        "turns": turns,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="passes",
        unit="",
        expected=lambda: 50,
        measured=lambda: engine.figures(_THIN).passes,
        # "Approximately", and the cloth's thickness is ours: with 0.45 to 1.1 mm it would hold as well.
        tolerance=0.15,
        sources=(_PASSES, _DRAWN),
        derived=True,
        setting=_setting(_THIN),
    ),
    Case(
        key="eye_speed",
        unit="m/s",
        # 750 inches a second.
        expected=lambda: 750 * INCH / 1000,
        measured=lambda: engine.figures(_FAST).eye_speed,
        tolerance=1e-9,
        sources=(_SPEED, _DRAWN),
        setting=_setting(_FAST),
    ),
    Case(
        key="hook_turn",
        unit="ms",
        # 1/113 of a second; exactly 1/113.3.
        expected=lambda: 1000 / 113,
        measured=lambda: engine.figures(_GEARED).hook_turn,
        tolerance=0.005,
        sources=(_HOOK, _TWICE),
        setting=_setting(_GEARED),
    ),
    Case(
        key="ratio",
        unit="",
        expected=lambda: 2.5,
        measured=lambda: engine.figures(_COATS).ratio,
        tolerance=0.005,
        sources=(_RATIO,),
        derived=True,
        setting=_setting(_COATS),
    ),
    Case(
        key="twist",
        unit="",
        # One complete twist a stitch, eight stitches.
        expected=lambda: 8,
        measured=lambda: float(engine.moment(_TURNS, True).passed),
        tolerance=1e-12,
        sources=(_TWIST,),
        setting=_setting(_PAGE, _TURNS),
    ),
    Case(
        key="axle",
        unit="",
        expected=lambda: 0,
        measured=lambda: float(engine.moment(_TURNS, False).passed),
        tolerance=1e-12,
        sources=(_LOOSE,),
        derived=True,
        setting=_setting(engine.Seam(loose=False), _TURNS),
    ),
)
