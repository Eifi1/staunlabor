"""The missing piece, checked: Temperley's own worked example, two notes and the chance of the third; the start, one note cut
out of a tune, and one cut out of notes drawn by lot, both with every sum written out here once more (derived); a hole with
nothing heard around it (derived); and what covers it: silence, against the threshold in quiet, and the noise, by the width
of the ear's filter (derived).

Read on 2026-12-26: Temperley 2006 and 2008 in full, Wikipedia's "Phonemic restoration effect" and "Auditory scene analysis",
the abstract of DeWitt and Samuel 1990 (the paper itself was not read), Warren 1970 as Wikipedia and Ishida and Arai (2016) tell it,
and the open paper on interrupted sentences of 2020. That one hears a note that is not there is no case: the
model says which note fits, not how it feels.
"""

from __future__ import annotations

import math
from dataclasses import asdict
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import melody_gap as engine

_EXAMPLE = Source(
    cite="D. Temperley, “A probabilistic model of melody perception”, Proc. 7th Int. Conf. on Music Information Retrieval "
    "(ISMIR 2006), §4",
    url="https://archives.ismir.net/ismir2006/paper/000030.pdf",
    quote="For example, given a context of (Bb4, C4) and a continuation tone of D4, the model’s expectation judgment would be "
    "log(P(Bb4, C4, D4) / P(Bb4, C4)) = –1.955.",
)
_MODEL = Source(
    cite="D. Temperley, “A probabilistic model of melody perception”, Cognitive Science 32, 418–444 (2008), §3",
    url="https://doi.org/10.1080/03640210701864089",
    quote="The probability of a pitch occurring at any point is given by its RPK profile value: the normalized product of its "
    "range profile value (given the central pitch), its proximity profile value (given the previous pitch), and its key "
    "profile value (given the chosen key).",
)
_NUMBERS = Source(
    cite="D. Temperley, “A probabilistic model of melody perception”, Cognitive Science 32, 418–444 (2008), table 1 and §3",
    url="https://doi.org/10.1080/03640210701864089",
    quote="Central pitch mean 68 … Central pitch variance 13.2 … Range variance 29.0 … Proximity variance 7.2 … (P(k) = .88/12 "
    "for each major key, .12/12 for each minor key.)",
)
_QUIET = Source(
    cite="T. Painter, A. Spanias, “Perceptual coding of digital audio”, Proc. IEEE 88(4), 451–515 (2000), §II-A, eq. (1)",
    url="https://doi.org/10.1109/5.842996",
    quote="The quiet (absolute) threshold is well approximated [46] by the nonlinear function T_q(f) = "
    "3.64(f/1000)^−0.8 − 6.5e^(−0.6(f/1000−3.3)²) + 10^−3(f/1000)⁴ (dB SPL) which is representative of a young "
    "listener with acute hearing.",
)
_WIDTH = Source(
    cite="Wikipedia, “Equivalent rectangular bandwidth”, §Approximations (Glasberg and Moore 1990)",
    url="https://en.wikipedia.org/wiki/Equivalent_rectangular_bandwidth",
    quote="ERB(f) = 24.7 · (4.37 · f + 1) … The approximation is applicable at moderate sound levels and for values "
    "of f between 100 and 10 000 Hz.",
)
_RATIO = Source(
    cite="“Critical band class”, lecture slides, New York University, “Model of masking: Power spectrum model”",
    url="https://www.cns.nyu.edu/~msl/courses/2223/Lectures/Poeppel/Critical_band_class.pdf",
    quote="The threshold corresponds to some signal-to-noise ratio K at the output of the filter. … (Fletcher estimated K=1; "
    "Scharf, 1970, revised that to about 0.4)",
)

_PAGE = engine.Setup()
_PAIR = engine.Setup(tune="pair", cut=3)
_ALONE = engine.Setup(before=0, after=0)
_DICE = engine.Setup(tune="dice", cut=3)
_SILENT = engine.Setup(fill="silence")
#: E above middle C, kHz.
_E_KHZ = 0.44 * 2 ** (-5 / 12)

_KEYS = [
    (tonic, profile, share / 12)
    for profile, share in ((engine.MAJOR, 0.88), (engine.MINOR, 0.12))
    for tonic in range(12)
]


@cache
def _row(last: int | None, centre: int, key: int) -> dict[int, float]:
    """Every next note's chance, from nine octaves of pitches scaled to the sum 1."""
    tonic, profile, _ = _KEYS[key]
    row = {
        x: profile[(x - tonic) % 12]
        * math.exp(-((x - centre) ** 2) / 58 - (0 if last is None else (x - last) ** 2 / 14.4))
        for x in range(14, 122)
    }
    whole = sum(row.values())
    return {x: value / whole for x, value in row.items()}


def _summed(before: tuple[int, ...], missing: int, after: tuple[int, ...]) -> float:
    """The chance of ``missing`` between the two, among the page's 25 pitches: key by key, centre by centre, note by note."""

    def whole_tune(notes: tuple[int, ...]) -> float:
        total = 0.0
        for key, (_, _, share) in enumerate(_KEYS):
            for centre in range(44, 93):
                chance = share * math.exp(-((centre - 68) ** 2) / 26.4)
                for last, x in zip((None, *notes[:-1]), notes, strict=True):
                    chance *= _row(last, centre, key)[x]
                total += chance
        return total

    every = {x: whole_tune((*before, x, *after)) for x in range(53, 78)}
    return every[missing] / sum(every.values())


CASES: tuple[Case, ...] = (
    Case(
        key="temperley",
        unit="%",
        # e^(−1.955) = 14.16 %.
        expected=lambda: 100 * math.exp(-1.955),
        measured=lambda: 100 * engine.figures(_PAIR).missing_chance,
        # The paper rounds the logarithm to three places: up to 0.05 %.
        tolerance=1e-3,
        sources=(_EXAMPLE,),
        setting=asdict(_PAIR),
    ),
    Case(
        key="page",
        unit="%",
        # E in the ode, all 14 other notes heard: 39.23 %.
        expected=lambda: 100 * _summed((64, 64, 65, 67, 67, 65), 64, (62, 60, 60, 62, 64, 64, 62, 62)),
        measured=lambda: 100 * engine.figures(_PAGE).missing_chance,
        tolerance=1e-6,
        sources=(_MODEL, _NUMBERS),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="alone",
        unit="%",
        # The same E with nothing heard: 5.52 %.
        expected=lambda: 100 * _summed((), 64, ()),
        measured=lambda: 100 * engine.figures(_ALONE).missing_chance,
        tolerance=1e-6,
        sources=(_MODEL, _NUMBERS),
        derived=True,
        setting=asdict(_ALONE),
    ),
    Case(
        key="dice",
        unit="bit",
        # The third note drawn, A, 0.15 %: 9.36 bits.
        expected=lambda: -math.log2(_summed((62, 64), 69, (63, 68, 66, 63, 71, 60, 69, 60, 60, 66, 68, 70))),
        measured=lambda: engine.figures(_DICE).bits,
        tolerance=1e-6,
        sources=(_MODEL, _NUMBERS),
        derived=True,
        setting=asdict(_DICE),
    ),
    Case(
        key="silence",
        unit="dB",
        # At 329.6 Hz one hears from 8.81 dB on; the note has 55: −46.19 dB.
        expected=lambda: 3.64 * _E_KHZ**-0.8 - 6.5 * math.exp(-0.6 * (_E_KHZ - 3.3) ** 2) + 1e-3 * _E_KHZ**4 - 55,
        measured=lambda: engine.figures(_SILENT).spare_db,
        tolerance=1e-9,
        sources=(_QUIET,),
        setting=asdict(_SILENT),
    ),
    Case(
        key="noise",
        unit="dB",
        # 75 − 10·lg(402.3) + 10·lg(60.28) + 10·lg(0.4) − 55 = 7.78 dB.
        expected=lambda: 20 + 10 * math.log10(0.4 * 24.7 * (4.37 * _E_KHZ + 1) / (370 * (2**0.75 - 2**-0.75))),
        measured=lambda: engine.figures(_PAGE).spare_db,
        # The filter's tails beyond the noise's band, left out by hand: 0.01 dB.
        tolerance=5e-3,
        sources=(_RATIO, _WIDTH),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
