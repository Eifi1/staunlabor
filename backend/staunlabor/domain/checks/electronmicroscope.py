"""Seeing without light, checked: the electrons' wave at 300 kV, against a printed table;
the wave at 75 kV, against what E. Ruska and M. Knoll forecast in 1932 (derived); the light
microscope's finest detail, against Wikipedia's round 200 nm; a round lens at 200 kV,
against H. Rose; its best opening, against M. Weyland and D. A. Muller; and the finest
detail at 100 kV, against the narrowest place sought by halving (derived).

The task's row was written from memory. Its "hundred thousand times shorter" holds
(Wikipedia; Ruska's "five orders of magnitude"), and is only half the story: the picture is
some 700 times finer, not a hundred thousand. Rose's paper prints the wave at 200 kV as
"roughly 25 pm", a slip for 2.5; its own "d = 100λ" and 0.25 nm say so. M. Haider and
others' paper of 1998 on the first corrected microscope was not to be had and is not quoted.

There is no time loop: the page draws the browser port (``simulate/electronmicroscope.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electron_wave_microscope as engine

_TABLE = Source(
    cite="Y. Liao, “Practical Electron Microscopy and Database”, Table 4787",
    url="https://www.globalsino.com/EM/page4787.html",
    quote="Wavelength of incident electrons at commonly used accelerating voltages. … 300,000 0.00196958",
)
_RUSKA = Source(
    cite="E. Ruska, “The development of the electron microscope and of electron microscopy”, Nobel lecture (1986)",
    url="https://www.nobelprize.org/uploads/2018/06/ruska-lecture.pdf",
    quote="we replaced the wave length of the light by the wave length of electrons at an accelerating voltage of 75 kV "
    "and inserted into the Abbe relation the imaging aperture of 2 X 10 -2 rad … we came up with a resolution limit of "
    "2.2 Å = 2.2 x 10-10m, a value that was in fact obtained 40 years later.",
)
_LIGHT = Source(
    cite="Wikipedia, “Electron microscope”",
    url="https://en.wikipedia.org/wiki/Electron_microscope",
    quote="electron microscopes have a much higher resolution of about 0.1 nm, which compares to about 200 nm for light "
    "microscopes.",
)
_ROSE = Source(
    cite="H. Rose, W. Wan, “Aberration Correction in Electron Microscopy”, Proc. Particle Accelerator Conf. (2005) 44",
    url="https://accelconf.web.cern.ch/accelconf/p05/PAPERS/WOAC001.PDF",
    quote="The wavelength of the electrons at an acceleration voltage of 200 kV is roughly 25 pm giving a resolution "
    "limit of about 0.25 nm, which does not suffice to resolve individual atoms of non-periodic objects.",
)
_MULLER = Source(
    cite="M. Weyland, D. A. Muller, “Tuning the convergence angle for optimum STEM performance” (2005), Figure 2",
    url="https://arxiv.org/abs/2008.12870",
    quote="Balancing spherical aberration against diffraction. … Note resultant convergence angle is 6-7 mrad, to give a "
    "probe size of ~2.8Å, which is a more pessimistic estimate than the wave optical treatment.",
)
_NOTES = Source(
    cite="Northwestern University, course notes 465, “Imaging”, §2 Classical effects of Aberrations",
    url="https://numis.northwestern.edu/465/Pdf_Notes_2019/imaging.pdf",
    quote="A simple argument is that we cannot resolve better than the larger of D and R, and since R decreases with "
    "increasing α whilst D behaves in the opposite fashion there is an optimum value of α",
)


def _narrowest_nm(volts: float, lens_error_m: float) -> float:
    """The larger of the two discs at its smallest over all openings, sought by thirds, in
    metres and radians with this file's own constants."""
    h, charge, mass, light = 6.62607015e-34, 1.602176634e-19, 9.1093837139e-31, 299_792_458.0
    energy = charge * volts
    # The momentum from the total energy, not from the engine's bracket: (pc)² = (E + mc²)² − (mc²)².
    rest = mass * light**2
    wave = h * light / math.sqrt((energy + rest) ** 2 - rest**2)
    low, high = 1e-4, 1.0
    for _ in range(200):
        left, right = low + (high - low) / 3, high - (high - low) / 3
        discs = [max(0.61 * wave / a, lens_error_m * a**3) for a in (left, right)]
        low, high = (low, right) if discs[0] < discs[1] else (left, high)
    middle = (low + high) / 2
    return 1e9 * max(0.61 * wave / middle, lens_error_m * middle**3)


def _setting(specimen: str, kilovolts: float, opening_mrad: float, light_nm: float = 550.0) -> dict[str, float | str]:
    return {
        "specimen": specimen,
        "light_nm": light_nm,
        "kilovolts": kilovolts,
        "opening_mrad": opening_mrad,
        "lens": "round",
    }


CASES: tuple[Case, ...] = (
    Case(
        key="wave",
        unit="pm",
        expected=lambda: 1.96958,
        measured=lambda: engine.figures(engine.Look(kilovolts=300.0)).wave_pm,
        # The table was reckoned with older constants: 1.96958 against 1.96875.
        tolerance=1e-3,
        sources=(_TABLE,),
        setting=_setting("flu", 300.0, 5.6),
    ),
    Case(
        key="forecast",
        unit="pm",
        # Ruska took λ/α without the 0.61: 0.22 nm times 0.02 are 4.4 pm.
        expected=lambda: 220.0 * 0.02,
        measured=lambda: engine.figures(engine.Look(kilovolts=75.0)).wave_pm,
        # His 2.2 Å has two digits; the wave is 4.32 pm.
        tolerance=0.025,
        sources=(_RUSKA,),
        derived=True,
        setting=_setting("flu", 75.0, 20.0),
    ),
    Case(
        key="light",
        unit="nm",
        expected=lambda: 200.0,
        measured=lambda: engine.figures(engine.Look(light_nm=500.0)).light.detail_nm,
        # The source rounds and names no colour; blue-green light of 500 nm gives 218.
        tolerance=0.1,
        sources=(_LIGHT,),
        setting=_setting("flu", 100.0, 6.6, 500.0),
    ),
    Case(
        key="round_lens",
        unit="nm",
        expected=lambda: 0.25,
        measured=lambda: engine.figures(engine.Look(kilovolts=200.0)).best_nm,
        # "About 0.25", without the lens's Cs; with 1.2 mm it is 0.256.
        tolerance=0.03,
        sources=(_ROSE,),
        setting=_setting("atoms", 200.0, 6.0),
    ),
    Case(
        key="opening",
        unit="mrad",
        expected=lambda: 6.5,
        measured=lambda: engine.figures(engine.Look(kilovolts=200.0)).best_mrad,
        # "6-7 mrad", read off a curve that adds the discs' squares and halves the lens's: 5.98 here.
        tolerance=0.1,
        sources=(_MULLER,),
        setting=_setting("mosaic", 200.0, 6.0),
    ),
    Case(
        key="crossing",
        unit="nm",
        expected=lambda: _narrowest_nm(100_000.0, 1.2e-3),
        measured=lambda: engine.figures(engine.Look()).best_nm,
        tolerance=1e-6,
        sources=(_NOTES,),
        derived=True,
        setting=_setting("dna", 100.0, 6.6),
    ),
)
