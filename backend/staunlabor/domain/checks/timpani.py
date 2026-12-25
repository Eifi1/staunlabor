"""The drum with a note, checked: the bare head's lowest tone and its second ratio, as textbooks give them; and the head
over the kettle against what Christian and others measured on a drum of 64 cm at 5360 N/m, as Packer's thesis (Durham,
1993) tables it and Rossing's article sums it up: the principal tone, two of its partials, and how long it rings.

The model takes each swing's shape as the bare membrane's and the kettle as a cylinder, so its tones come out a few per
cent high and the tolerances are the model's, not the rounding's; each says how far off it is. Christian and others'
own paper (1984) was not read, only what the thesis tables from it.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kettledrum as engine

_PACKER = "T. A. Packer, “Acoustics of the orchestral kettledrum”, MSc thesis, Durham University 1993"
_PACKER_URL = "https://etheses.durham.ac.uk/id/eprint/5633/"
_ROSSING = "T. D. Rossing, “Acoustics of Drums”, Physics Today, March 1992, “Kettledrums”"
_ROSSING_URL = "https://aip.brightspotcdn.com/PTO.v45.i3.40_1.online.pdf"

_LOWEST = Source(
    cite="R. Nave, HyperPhysics, “Circular Membrane Modes”, the page's own calculation",
    url="https://hyperphysics.gsu.edu/hbase/Music/cirmem.html",
    quote="fh.f.value=(0.766/fh.d.value)*Math.sqrt(tt/fh.s.value)",
)
_IDEAL = Source(
    cite=_ROSSING,
    url=_ROSSING_URL,
    quote="which in an ideal membrane should have frequencies of 1.34, 1.66 and 1.83 times the frequency of the (1,1) mode.",
)
_NEARLY = Source(
    cite=_ROSSING,
    url=_ROSSING_URL,
    quote="More recent measurements have indicated that the (1,1), (2,1) and (3,1) modes in a timpani have frequencies "
    "nearly in the ratios 1: 1.5: 2. The frequencies of the (4,1) and (5,1) modes are typically 2.44 and 2.90 times "
    "that of the fundamental (1,1) mode",
)
_MEASURED = Source(
    cite=f"{_PACKER}, table 7.1, “Observed frequencies of the normal modes (Tension = 5360 N/m)”",
    url=_PACKER_URL,
    quote="(1,1) 172 1.00 (2,1) 258 1.50 … (3,1) 340 1.97 … (4,1) 420 2.44",
)
_DECAY = Source(
    cite=f"{_PACKER}, table 7.2, “Observed time decays of the normal modes (Tension = 5360 N/m)”",
    url=_PACKER_URL,
    quote="(0,1) <0.3 (1,1) 0.8 (2,1) 1.7",
)
_T60 = Source(
    cite=f"{_PACKER}, 6.2, “Time development”",
    url=_PACKER_URL,
    quote="the time for a 60dB drop in the membrane's sound pressure",
)

_KETTLE = engine.Drum()
_BARE = engine.Drum(surround="none")


def _setting(drum: engine.Drum) -> dict[str, float | str]:
    return dict(asdict(drum))


def _over_principal(drum: engine.Drum, m: int) -> float:
    tones = engine.figures(drum).tones_hz
    return tones[m] / tones[1]


CASES: tuple[Case, ...] = (
    Case(
        key="bare_lowest",
        unit="Hz",
        expected=lambda: 0.766 / 0.64 * math.sqrt(5360 / 0.262),
        measured=lambda: engine.figures(_BARE).tones_hz[0],
        # The source's 0.766 for 2.40483/π = 0.76548.
        tolerance=8e-4,
        sources=(_LOWEST,),
        setting=_setting(_BARE),
    ),
    Case(
        key="bare_second",
        unit="",
        expected=lambda: 1.34,
        measured=lambda: _over_principal(_BARE, 2),
        # Half the source's last digit; here 1.3403.
        tolerance=3.8e-3,
        sources=(_IDEAL,),
        setting=_setting(_BARE),
    ),
    Case(
        key="principal",
        unit="Hz",
        expected=lambda: 172.0,
        measured=lambda: engine.figures(_KETTLE).tones_hz[1],
        # The model is 4.3 % high: one shape a swing, a cylinder for a kettle.
        tolerance=0.05,
        sources=(_MEASURED,),
        setting=_setting(_KETTLE),
    ),
    Case(
        key="second",
        unit="",
        expected=lambda: 1.5,
        measured=lambda: _over_principal(_KETTLE, 2),
        # The model is 0.9 % high.
        tolerance=0.012,
        sources=(_NEARLY, _MEASURED),
        setting=_setting(_KETTLE),
    ),
    Case(
        key="fourth",
        unit="",
        expected=lambda: 2.44,
        measured=lambda: _over_principal(_KETTLE, 4),
        # The model is 1.1 % high.
        tolerance=0.015,
        sources=(_NEARLY, _MEASURED),
        setting=_setting(_KETTLE),
    ),
    Case(
        key="ring",
        unit="s",
        expected=lambda: 0.8,
        measured=lambda: engine.figures(_KETTLE).ring_s[1] or 0.0,
        # Half the table's last digit.
        tolerance=0.0625,
        sources=(_DECAY, _T60),
        setting=_setting(_KETTLE),
    ),
)
