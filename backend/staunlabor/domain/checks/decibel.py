"""Ten violins, twice as loud, checked: one violin's level at 10 m in the open, two violins,
twice the distance, ten violins in sones, the same distance by Warren's rule, and the eleventh
violin (derived).

The task's references were written from memory. "10 dB is twice as loud" stands in Wikipedia's
"Sone", but it is one answer of several: Warren's abstract of 1970 has 6 dB, Poulton, Edwards and
Fowler's of 1980 has 11.5. Warren's paper itself was not read (it is sold), only its abstract as
the publisher deposits it; Stevens' of 1955 only as Poulton cites it.

No time loop: the page draws the browser port (``simulate/decibel.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_level as engine

_TUTORIAL = Source(
    cite="University of Edinburgh, “Musical Acoustics, Tutorial 5: Solution Guide”, §1",
    url="https://www2.ph.ed.ac.uk/~dmc/PHY-1-MusAc/Tutorials/MusAc-tut5nsol.pdf",
    quote="The formula for the direct sound from an isotropic sound source is I_D = P/4πR² where P is the sound power "
    "of the source (in W) and R is the distance from the source (in m). … Violin 0.8 [mW] 6.37×10⁻⁷ [W m⁻²] 58 [dB]",
)
_TWO = Source(
    cite="Wikipedia (de), “Schalldruckpegel”, §Sonderfall gleich starker inkohärenter Schallquellen",
    url="https://de.wikipedia.org/wiki/Schalldruckpegel",
    quote="Für n = 2 gleich starke, inkohärente Schallquellen ergibt sich also z. B. ein Pegelzuwachs von "
    "10 · log10(2) dB = 3,01 dB gegenüber dem Fall, dass nur eine Quelle vorhanden ist. Für n = 10 ergibt sich ein "
    "Pegelzuwachs von 10 dB.",
)
_FAR = Source(
    cite="Wikipedia, “Inverse-square law”, §Sound in a gas",
    url="https://en.wikipedia.org/wiki/Inverse-square_law",
    quote="In acoustics, the sound pressure of a spherical wavefront radiating from a point source decreases by 50% as "
    "the distance r is doubled; measured in dB, the decrease is still 6.02 dB",
)
_SONE = Source(
    cite="Wikipedia, “Sone”, §Definition and conversions",
    url="https://en.wikipedia.org/wiki/Sone",
    quote="With this exponent, each 10 phon increase (or 10 dB at 1 kHz) produces almost exactly a doubling of the "
    "loudness in sones.",
)
_WARREN = Source(
    cite="R. M. Warren, “Elimination of Biases in Loudness Judgments for Tones”, J. Acoust. Soc. Am. 48, 1397–1403 "
    "(1970), abstract",
    url="https://doi.org/10.1121/1.1912298",
    quote="Judgments of 50% loudness corresponded to 25% stimulus intensity (6-dB attenuation) for 1000-Hz tones from "
    "42 through 92 dB",
)
_SUM = Source(
    cite="Wikipedia, “Sound pressure”, §Multiple sources",
    url="https://en.wikipedia.org/wiki/Sound_pressure",
    quote="The formula for the sum of the sound pressure levels of n incoherent radiating sources is "
    "L_Σ = 10 log₁₀((p₁² + p₂² + ⋯ + p_n²)/p₀²) dB",
)


def _setting(players: int, distance_m: float = 10.0, rule: str = "stevens") -> dict[str, float | str]:
    return {"players": players, "distance_m": distance_m, "rule": rule}


CASES: tuple[Case, ...] = (
    Case(
        key="one",
        unit="dB",
        # 10·log₁₀(6.37e-7/1e-12) = 58.04 dB.
        expected=lambda: 10 * math.log10(6.37e-7 / 1e-12),
        measured=lambda: engine.figures(engine.Players()).level_db,
        # The intensity is printed with three digits.
        tolerance=1e-4,
        sources=(_TUTORIAL,),
        setting=_setting(1),
    ),
    Case(
        key="two",
        unit="dB",
        expected=lambda: 10 * math.log10(2),
        measured=lambda: engine.figures(engine.Players(players=2)).gain_db,
        tolerance=1e-9,
        sources=(_TWO,),
        setting=_setting(2),
    ),
    Case(
        key="far",
        unit="dB",
        # 20·log₁₀(1/2) = −6.02 dB.
        expected=lambda: 20 * math.log10(0.5),
        measured=lambda: engine.figures(engine.Players(distance_m=20.0)).more_db,
        tolerance=1e-9,
        sources=(_FAR,),
        setting=_setting(1, 20.0),
    ),
    Case(
        key="ten",
        unit="",
        # +10 dB is once the sone's 10 phon: twice as loud.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Players(players=10)).loudness,
        tolerance=1e-9,
        sources=(_SONE, _TWO),
        setting=_setting(10),
    ),
    Case(
        key="warren",
        unit="",
        # A quarter of the intensity at twice the distance: half as loud.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Players(distance_m=20.0, rule="warren")).loudness,
        # 6.02 dB against the 6 he rounds to: 0.24 %.
        tolerance=0.005,
        sources=(_WARREN, _FAR),
        setting=_setting(1, 20.0, "warren"),
    ),
    Case(
        key="eleventh",
        unit="dB",
        # 10·log₁₀(11/10) = 0.41 dB.
        expected=lambda: 10 * math.log10(11) - 10 * math.log10(10),
        measured=lambda: engine.figures(engine.Players(players=10)).step_db,
        tolerance=1e-9,
        sources=(_SUM,),
        derived=True,
        setting=_setting(10),
    ),
)
