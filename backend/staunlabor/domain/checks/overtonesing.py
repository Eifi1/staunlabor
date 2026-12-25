"""Two notes from one mouth, checked: which partial the resonances lift and which note it is, by how much it stands out, against the
measurements and the model of Bergevin et al.; and derived, one partial's lead worked out a second way.

Read on 2026-12-25: the paper's whole text with its appendix (Europe PMC, PMC7064340), Wikipedia's "Harmonic series (music)" and
"Tuvan throat singing" from their wikitext. The model's resonances are the paper's, its widths Klatt's: ``singers`` and ``peak`` hold
the two together against figures of the paper that were not put in. The threshold of 15 dB is the lower end of ``singers``' range.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import overtone_singing as engine
from staunlabor.domain.experiments.vowel_tubes import BANDWIDTHS_HZ, transfer

_BERGEVIN = "C. Bergevin et al., “Overtone focusing in biphonic Tuvan throat singing”, eLife 9, e50476 (2020)"
_DOI = "https://doi.org/10.7554/eLife.50476"

_EXAMPLE = Source(
    cite=f"{_BERGEVIN}, “Computational modeling”",
    url=_DOI,
    quote="Taking the 12th harmonic (12×150=1800 Hz) as an example target frequency",
)
_SINGERS = Source(
    cite=f"{_BERGEVIN}, “Audio recordings”",
    url=_DOI,
    quote="±1 overtones are as much 15–35 dB and ±2 overtones are 35–65 dB below the central overtone",
)
_PEAK = Source(
    cite=f"{_BERGEVIN}, Appendix 1, “Additional modeling analysis figures”",
    url=_DOI,
    quote="a single formant peak centered at 1800 Hz, which is at least 15 dB higher in amplitude than any of the other formants",
)
_NOTES = Source(
    cite="Wikipedia, “Tuvan throat singing”",
    url="https://en.wikipedia.org/wiki/Tuvan_throat_singing",
    quote="Thus, if the fundamental frequency were C3, the overtones would be G5, B♭5, C6, D6, E6, G6, A6.",
)
_SIXTH = Source(
    cite="Wikipedia, “Harmonic series (music)”, table of the first 31 harmonics, row 13, variance +41 cents",
    url="https://en.wikipedia.org/wiki/Harmonic_series_(music)",
    quote="13/8 (1.625)",
)


def _setting(pitch: float, target: float) -> dict[str, float | str]:
    return {"pitch_hz": pitch, "target_hz": target, "tight": 100.0}


def _page(pitch: float, target: float) -> engine.SongFigures:
    return engine.figures(engine.Song(pitch, target))


def _focus_over_first() -> float:
    """The merged resonances' peak over the first resonance's, the mouth's filter alone, dB."""
    resonances = engine.resonances_hz(engine.Song(150.0, 1800.0))
    return 20 * math.log10(transfer(1800.0, resonances) / transfer(resonances[0], resonances))


def _by_hand() -> float:
    """The twelfth partial over the eleventh, resonance by resonance: each a pole, its response a complex number."""

    def level(n: int) -> float:
        s = 2j * math.pi * n * 150
        out = 1 / n
        for hz, width in zip((529, 1800, 1800, 3094, 4236), BANDWIDTHS_HZ, strict=False):
            pole = complex(math.pi * width, 2 * math.pi * hz)
            out *= abs(pole * pole.conjugate() / ((s + pole) * (s + pole.conjugate())))
        return 20 * math.log10(out)

    return level(12) - level(11)


CASES: tuple[Case, ...] = (
    Case(
        key="example",
        unit="Hz",
        expected=lambda: 1800.0,
        measured=lambda: _page(150.0, 1800.0).melody_hz,
        tolerance=1e-9,
        sources=(_EXAMPLE,),
        setting=_setting(150.0, 1800.0),
    ),
    Case(
        key="octaves",
        unit="",
        # C3 to C6: three octaves of twelve semitones.
        expected=lambda: 36.0,
        measured=lambda: float(_page(150.0, 1200.0).key),
        tolerance=1e-9,
        sources=(_NOTES,),
        setting=_setting(150.0, 1200.0),
    ),
    Case(
        key="sixth",
        unit="ct",
        # 1200·log2(13/8) = 840.5; the table rounds to whole cents: +41 against the minor sixth.
        expected=lambda: 41.0,
        measured=lambda: _page(150.0, 1950.0).off_cents,
        tolerance=0.0125,
        sources=(_SIXTH,),
        setting=_setting(150.0, 1950.0),
    ),
    Case(
        key="singers",
        unit="dB",
        # The middle of 15 to 35 dB, the tolerance reaching both ends; 164 Hz was the drone of two of the three singers.
        expected=lambda: 25.0,
        measured=lambda: _page(164.0, 1640.0).lead_db,
        tolerance=0.4,
        sources=(_SINGERS,),
        setting=_setting(164.0, 1640.0),
    ),
    Case(
        key="peak",
        unit="dB",
        # 14.8 dB: the paper's tube has its losses along its length, the page's resonances have Klatt's widths.
        expected=lambda: 15.0,
        measured=_focus_over_first,
        tolerance=0.05,
        sources=(_PEAK,),
        setting=_setting(150.0, 1800.0),
    ),
    Case(
        key="hand",
        unit="dB",
        expected=_by_hand,
        measured=lambda: _page(150.0, 1800.0).lead_db,
        tolerance=1e-9,
        sources=(_EXAMPLE, _PEAK),
        derived=True,
        setting=_setting(150.0, 1800.0),
    ),
)
