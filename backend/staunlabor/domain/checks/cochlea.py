"""A piano in the ear, checked: the deepest place a cochlear implant reaches, against
English Wikipedia's worked example of Greenwood's map; the width of the ear's filter at
1000 Hz, against Glasberg and Moore's formula; the length of an octave, against the map's
straight part (derived); the least step the ear hears, in hair cells (derived); where the
model's wave of 2000 Hz peaks, against the map its strips are tuned to (a check of the
solution, not of the map); and how many periods that of 1000 Hz makes
on its way, against the Wentzel-Kramers-Brillouin sum (derived).

Not read: Greenwood's paper of 1990 and Glasberg and Moore's (both sold; of the first the
abstract), whose formulas are taken from Wikipedia; the first one's form and slope also
stand in Robles and Ruggero's review.

There is no time loop: the page draws the browser port (``simulate/cochlea.ts``), held
to this engine by ``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cochlea_map as engine

_IMPLANT = Source(
    cite="Wikipedia, “Greenwood function”, §Greenwood function applied",
    url="https://en.wikipedia.org/wiki/Greenwood_function",
    quote="the distance from the apex of the cochlea to the deepest electrode is 10 mm using the mean value of 35 mm "
    "for the length of a standard human cochlea translating to x=10/35 in the Greenwood function (Greenwood 1990). "
    "Therefore, the lowest frequency heard by someone wearing this cochlear implant is calculated by the Greenwood "
    "function to be: f = 165.4(10^(2.1·10/35) − 0.88) = 513 Hz.",
)
_MAP = Source(
    cite="Wikipedia, “Greenwood function”, §Applications of the Greenwood function",
    url="https://en.wikipedia.org/wiki/Greenwood_function",
    quote="For humans, the recommended values for the constants are f = 165.4(10^(2.1x) − 0.88) (Greenwood 1990).",
)
_STRAIGHT = Source(
    cite="L. Robles, M. A. Ruggero, “Mechanics of the mammalian cochlea”, Physiol. Rev. 81 (2001) 1305",
    url="https://doi.org/10.1152/physrev.2001.81.3.1305",
    quote="For the basal 75% of the cochlea (i.e., for x > 0.25), Equation 1 describes a simple linear relation "
    "between BM position and the logarithm of CF; for the 25% apical region, CF octaves are relatively compressed, "
    "occupying BM lengths shorter than at more basal locations.",
)
_ERB = Source(
    cite="Wikipedia, “Equivalent rectangular bandwidth”, §Approximations (Glasberg and Moore 1990)",
    url="https://en.wikipedia.org/wiki/Equivalent_rectangular_bandwidth",
    quote="ERB(f) = 24.7 · (4.37 · f + 1) … The approximation is applicable at moderate sound levels and for values "
    "of f between 100 and 10 000 Hz.",
)
_STEP = Source(
    cite="Wikipedia, “Psychoacoustics”, §Limits of perception",
    url="https://en.wikipedia.org/wiki/Psychoacoustics",
    quote="Frequency resolution of the ear is about 3.6 Hz within the octave of 1000–2000 Hz.",
)
_CELLS = Source(
    cite="Wikipedia, “Basilar membrane”, §Frequency dispersion",
    url="https://en.wikipedia.org/wiki/Basilar_membrane",
    quote="Sound-driven vibrations travel as waves along this membrane, along which, in humans, lie about 3,500 inner "
    "hair cells spaced in a single row.",
)
_PEAK = Source(
    cite="T. Reichenbach, A. J. Hudspeth, “The physics of hearing: fluid mechanics and the active process of the inner "
    "ear”, arXiv:1408.2085, §2.5",
    url="https://arxiv.org/abs/1408.2085",
    quote="Because of viscous damping, the wave's peak occurs slightly basal to the resonant position. The smaller the "
    "damping, the larger is the peak displacement and the closer it approaches the resonant position.",
)
_WKB = Source(
    cite="T. Reichenbach, A. J. Hudspeth, arXiv:1408.2085, §2.4",
    url="https://arxiv.org/abs/1408.2085",
    quote="This dispersion relation agrees with that obtained for the case of a spatially homogenous membrane "
    "impedance, equation (2.21). The local wave vector and wavelength then follow from the local impedance as if the "
    "latter did not vary.",
)

#: The step of 3.6 Hz above 1000 Hz, in semitones.
_STEP_SEMITONES = 12 * math.log2(1 + engine.STEP_HZ / 1000)


def _setting(tone_hz: float, semitones: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the tone, the second one above it, the amplifier at work."""
    return {"tone_hz": tone_hz, "semitones": semitones, "amplifier": "on"}


def _figures(tone_hz: float, semitones: float = 0.0) -> engine.CochleaFigures:
    return engine.figures(engine.Setting(tone_hz, semitones))


def _summed_periods(hz: float) -> float:
    """The phase of ``k^(3/2)·exp(−i∫k)`` from the window to the wave's peak, in periods."""
    end, steps = _figures(hz).tones[0].peak_mm, 4000

    def k(mm: float) -> complex:
        r = 165.4 * (10 ** (2.1 * (1 - mm / 35)) - 0.88) / hz
        return engine.KAPPA / cmath.sqrt(complex(r * r - 1, r / engine.Q_ON))

    travelled = sum(k((i + 0.5) * end / steps).real for i in range(steps)) * end / steps
    return (travelled - 1.5 * (cmath.phase(k(end)) - cmath.phase(k(0)))) / (2 * math.pi)


CASES: tuple[Case, ...] = (
    Case(
        key="implant",
        unit="mm",
        # 10 mm from the far end of 35: 25 mm from the window.
        expected=lambda: 35.0 - 10.0,
        measured=lambda: _figures(513.0).tones[0].place_mm,
        # The source rounds to whole hertz.
        tolerance=1e-3,
        sources=(_IMPLANT,),
        setting=_setting(513.0),
    ),
    Case(
        key="erb",
        unit="Hz",
        expected=lambda: 24.7 * (4.37 + 1),
        measured=lambda: _figures(1000.0).tones[0].erb_hz,
        tolerance=1e-6,
        sources=(_ERB,),
        setting=_setting(1000.0),
    ),
    Case(
        key="octave",
        unit="mm",
        # 35·log₁₀2/2.1 = 5.02 mm where the map is straight.
        expected=lambda: 35 * math.log10(2) / 2.1,
        measured=lambda: _figures(4000.0, 12.0).apart_mm,
        # The rule leaves out the 0.88, which still shortens this octave by 2.6 %.
        tolerance=0.03,
        sources=(_MAP, _STRAIGHT),
        derived=True,
        setting=_setting(4000.0, 12.0),
    ),
    Case(
        key="step",
        unit="",
        # The slope at 1000 Hz, 158.3 Hz a millimetre, and 100 cells a millimetre.
        expected=lambda: 3.6 / (2.1 * math.log(10) / 35 * (1000 + 165.4 * 0.88)) * 3500 / 35,
        measured=lambda: _figures(1000.0, _STEP_SEMITONES).cells,
        # The rule takes the slope at the lower tone; it grows a little towards the upper one.
        tolerance=0.003,
        sources=(_STEP, _CELLS, _MAP),
        derived=True,
        setting=_setting(1000.0, _STEP_SEMITONES),
    ),
    Case(
        key="peak",
        unit="mm",
        # Greenwood's place for 2000 Hz, 16.45 mm; the wave peaks 0.14 mm before it.
        expected=lambda: 35 * (1 - math.log10(2000 / 165.4 + 0.88) / 2.1),
        measured=lambda: _figures(2000.0).tones[0].peak_mm,
        # "Slightly basal to the resonant position".
        tolerance=0.015,
        sources=(_MAP, _PEAK),
        setting=_setting(2000.0),
    ),
    Case(
        key="periods",
        unit="",
        expected=lambda: _summed_periods(1000.0),
        measured=lambda: _figures(1000.0).tones[0].periods,
        # The sum holds where the wavelength changes slowly; near the peak it does not quite.
        tolerance=0.01,
        sources=(_WKB,),
        derived=True,
        setting=_setting(1000.0),
    ),
)
