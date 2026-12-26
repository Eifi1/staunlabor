"""The star's lines, checked: where hydrogen's are strongest, how few of the Sun's hydrogen atoms are ready for them, how nearly all
its calcium has lost an electron and how far calcium's ready atoms outnumber hydrogen's, all against the ASTR4410 lecture notes that
work the textbook's (Carroll and Ostlie's) two examples; the glow's strongest wavelength against Wien's law; and helium's ready
share in the Sun, from the notes' Boltzmann equation (derived).

What is measured is the engine's :func:`star_spectrum.figures` and :func:`star_spectrum.stages`, which the browser port
(``simulate/starspectrum.ts``) is held to. The textbook itself was not read, only the notes.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import star_spectrum as engine

_CITE = "ASTR4410 Modern Astrophysics, lecture notes, “The Classification of Stellar Spectra”"
_URL = "https://saturnaxis.github.io/ModernAstro/Chapter_8/classification-of-stellar-spectra.html"


def _notes(quote: str) -> Source:
    return Source(cite=_CITE, url=_URL, quote=quote)


_WIEN = Source(
    cite="Wikipedia, “Wien's displacement law”",
    url="https://en.wikipedia.org/wiki/Wien%27s_displacement_law",
    quote="b ≈ 2898 μm⋅K",
)
_NIST = Source(
    cite="NIST Atomic Spectra Database, lines of He I: observed wavelength, energy of the lower level in eV, its configuration, term "
    "and J",
    url="https://physics.nist.gov/PhysRefData/ASD/lines_form.html",
    quote="587.5621 [20.96408688908] 1s.2p 3P* 2",
)

_BEST = engine.Star(temperature_k=9900.0)
_NOTES_SUN = engine.Star(temperature_k=5777.0, electron_pa=1.5)
_SUN = engine.Star()

CASES: tuple[Case, ...] = (
    Case(
        key="peak",
        unit="K",
        expected=lambda: 9900.0,
        measured=lambda: engine.figures(_BEST).hydrogen_best_k,
        # The notes read it off a curve drawn in steps.
        tolerance=0.01,
        sources=(_notes("The peak occurs at T ~ 9900 K."),),
        setting=asdict(_BEST),
    ),
    Case(
        key="hydrogen",
        unit="",
        expected=lambda: 2e8,
        measured=lambda: 1 / engine.figures(_NOTES_SUN).hydrogen_ready,
        # "~200 million": rounded by the notes, from 5.06e-9.
        tolerance=0.02,
        sources=(
            _notes(
                "only one of every ~200 million hydrogen atoms is in the first excited state and capable of producing Balmer lines."
            ),
        ),
        setting=asdict(_NOTES_SUN),
    ),
    Case(
        key="ionized",
        unit="",
        expected=lambda: 918.0,
        measured=lambda: engine.stages("calcium", _NOTES_SUN)[1] / engine.stages("calcium", _NOTES_SUN)[0],
        # The notes take 1.32 and 2.30 for the sums over calcium's steps, the page NIST's 1.36 and 2.35.
        tolerance=0.02,
        sources=(_notes("The ratio of ionized to neutral calcium is: 918"),),
        setting=asdict(_NOTES_SUN),
    ),
    Case(
        key="calcium",
        unit="",
        expected=lambda: 400.0,
        measured=lambda: engine.figures(_NOTES_SUN).calcium_per_hydrogen,
        # The notes count all calcium but that on the step at 3.12 eV as ready; NIST's sum also has the two steps at 1.7 eV.
        tolerance=0.2,
        sources=(
            _notes(
                "there are ~400 times more Ca II ions (with electrons in the ground state) than neutral hydrogen atoms (with "
                "electrons in the 1st excited state)"
            ),
        ),
        setting=asdict(_NOTES_SUN),
    ),
    Case(
        key="wien",
        unit="nm",
        expected=lambda: 2898e3 / 5772,
        measured=lambda: engine.figures(_SUN).peak_nm,
        # The constant is rounded to four digits.
        tolerance=1e-3,
        sources=(_WIEN,),
        setting=asdict(_SUN),
    ),
    Case(
        key="helium",
        unit="",
        expected=lambda: 9 * math.exp(-20.964087 / (8.617333262e-5 * 5772)),
        measured=lambda: engine.figures(_SUN).helium_ready,
        tolerance=1e-6,
        sources=(
            _notes("The Boltzmann equation (Eqn. (4.6)) provides the fraction of atoms in a higher energy state"),
            _NIST,
        ),
        derived=True,
        setting=asdict(_SUN),
    ),
)
