"""The gears that know eclipses, checked: the Moon's 254 rounds in 19 years, against Freeth and colleagues' 235 + 19; the turning of
the Moon's orbit, against the 0.112579655 turns a year of Freeth's own account; the pin and slot's swing, against the 6.5° the
2006 letter gives for 1.1 and 9.6 mm; the pointer of the Saros dial after 19 years, against Spinellis's 4/223 · 235/19; the
51 months that carry a sign, against Freeth's count (2014); and the drift of one Metonic cycle, against Wikipedia's 0.087 days.

The task's references were Wikipedia's two articles. The numbers of teeth are not in their text: they are read from Fig. 5 of the
2006 letter, whose supplement (the counts' errors) was not reached. The 2006 letter's count of signs, 16 seen and 35
supposed, is also 51. The American Mathematical Society's column on the gears stands behind a bot challenge and was not read.

There is no time loop: the page draws the browser port (``simulate/antikythera.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gear_train_calendar as engine

_CITE = (
    "T. Freeth, Y. Bitsakis, X. Moussas and others, “Decoding the ancient Greek astronomical calculator known as the "
    "Antikythera Mechanism”, Nature 444, 587-591 (2006)"
)
_DOI = "https://doi.org/10.1038/nature05357"
_ROUNDS = Source(
    cite=f"{_CITE}, Box 1",
    url=_DOI,
    quote="The Metonic cycle results from the close equality of 19 years to 235 lunar months. … The Moon appears to return "
    "to the same point in the sky relative to the zodiac in a sidereal month, and in 19 years there are 235 + 19 = 254 "
    "sidereal months.",
)
_SLOT = Source(
    cite=f"{_CITE}, Fig. 6",
    url=_DOI,
    quote="Our estimate of the distance between the arbors on the k gears is about 1.1 mm, with a pin distance of 9.6 mm, "
    "giving an angular variation of 6.5°.",
)
_APOGEE = Source(
    cite="T. Freeth, “Decoding an Ancient Computer”, Scientific American, December 2009, p. 82",
    url="https://www.scientificamerican.com/article/decoding-an-ancient-computer/",
    quote="The time it takes for the body to get back to the perigee is thus a bit longer than the time it takes it to come "
    "back to the same point in the zodiac. The difference was just 0.112579655 turns a year.",
)
_SAROS = Source(
    cite="D. Spinellis, “The Antikythera Mechanism: A Computer Science Perspective”, Computer 41(5), 22-27 (2008), the author's copy",
    url="https://www2.dmst.aueb.gr/dds/pubs/jrnl/2008-Computer-Antikythera/html/Spi08d.htm",
    quote="We already know from the Metonic calendar that there are 235 synodic months in 19 years. For the Saros display we "
    "need four revolutions in 223 synodic months, a ratio of 4/223 * 235/19. The sequence b2-l1-l2-m1-m3-e3-e4-f1-f2-g1 "
    "establishes this ratio",
)
_CITE_PLOS = (
    "T. Freeth, “Eclipse Prediction on the Ancient Greek Astronomical Calculating Machine Known as the Antikythera "
    "Mechanism”, PLoS ONE 9(7), e103275 (2014)"
)
_RULE = Source(
    cite=f"{_CITE_PLOS}, the Eclipse Year Model",
    url="https://doi.org/10.1371/journal.pone.0103275",
    quote="A lunar glyph: if Full Moon is ≤20 EYu from the node point. A solar glyph: if New Moon is ≤20 EYu from the node "
    "point, if North of the node. ≤7 EYu from the node point, if South of the node. These limits were determined by "
    "trial-and-error so that the model fits the data.",
)
_SIGNS = Source(
    cite=f"{_CITE_PLOS}, the Eclipse Year Model",
    url="https://doi.org/10.1371/journal.pone.0103275",
    quote="There are 51 glyphs, with 38 predictions of lunar eclipses and 28 predictions of solar eclipses.",
)
_CYCLE = Source(
    cite="Wikipedia, “Metonic cycle”, §Mathematical basis",
    url="https://en.wikipedia.org/wiki/Metonic_cycle",
    quote="a span of 19 tropical years (365.2422 × 19) lasts 6,939.602 days … a span of 235 synodic months (29.53059 × 235) "
    "lasts 6,939.689 days. Thus the algorithm is correct to 0.087 days (2 hours, 5 minutes and 16 seconds).",
)


def _setting(years: float, offset_mm: float = 1.1) -> dict[str, float | str]:
    return {"years": years, "day": 0.0, "teeth": 127.0, "offset_mm": offset_mm}


_METONIC = engine.Setup(years=19, day=0.0)

CASES: tuple[Case, ...] = (
    Case(
        key="rounds",
        unit="",
        expected=lambda: 235 + 19,
        measured=lambda: engine.figures(_METONIC).rounds,
        # A product of whole numbers' ratios: rounding only.
        tolerance=1e-12,
        sources=(_ROUNDS,),
        setting=_setting(19.0),
    ),
    Case(
        key="apogee",
        unit="1/a",
        expected=lambda: 0.112579655,
        measured=lambda: engine.figures(_METONIC).apogee_turns,
        # The source gives nine places.
        tolerance=1e-8,
        sources=(_APOGEE,),
        setting=_setting(19.0),
    ),
    Case(
        key="swing",
        unit="°",
        expected=lambda: 6.5,
        measured=lambda: engine.figures(_METONIC).most_deg,
        # "About 1.1 mm": the triangle gives 6.58°, 1.2 % more.
        tolerance=0.02,
        sources=(_SLOT,),
        setting=_setting(19.0),
    ),
    Case(
        key="saros",
        unit="",
        expected=lambda: 4 / 223 * 235 / 19 * 19,
        measured=lambda: engine.figures(_METONIC).saros_turns,
        tolerance=1e-12,
        sources=(_SAROS,),
        setting=_setting(19.0),
    ),
    Case(
        key="signs",
        unit="",
        expected=lambda: 51,
        measured=lambda: float(len(engine.glyphs())),
        # A count.
        tolerance=1e-12,
        sources=(_SIGNS, _RULE),
        setting=_setting(0.0),
    ),
    Case(
        key="drift",
        unit="d",
        expected=lambda: math.fsum((29.53059 * 235, -365.2422 * 19)),
        measured=lambda: engine.figures(_METONIC).drift_d,
        # The source's month is rounded to 0.00001 days, which 235 months make 0.3 % of the difference.
        tolerance=0.005,
        sources=(_CYCLE,),
        setting=_setting(19.0),
    ),
)
