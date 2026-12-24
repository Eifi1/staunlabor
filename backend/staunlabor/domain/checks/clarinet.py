"""Why the clarinet sounds so low, checked: the lowest tone of a tube as long as a clarinet by UNSW's rough sum, the
clarinet cut to half against the flute, and the next tone the tube can take; the least pressure that sounds, against
the figures an artificially blown clarinet was given; the swing in the mouthpiece and its third partial, derived.

What is measured is the engine's :func:`figures`, the numbers the page shows through the browser port.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reed_clarinet as engine

_URL_OPEN = "https://www.phys.unsw.edu.au/jw/flutes.v.clarinets.html"
_URL_PIPES = "https://www.phys.unsw.edu.au/jw/pipes.html"
_URL_BLOWN = "https://arxiv.org/abs/1310.8045"

_FOUR = Source(
    cite="UNSW, Music Acoustics, “Open vs Closed pipes (Flutes vs Clarinets)”, Standing wave diagrams",
    url=_URL_OPEN,
    quote="Therefore a clarinet can produce a wavelength that is about four times as long as a clarinet, which is "
    "about 4L = 2.4 m. This gives a frequency of c/4L = 140 Hz – one octave lower than the flute.",
)
_ODD = Source(
    cite="UNSW, Music Acoustics, “Open vs Closed pipes (Flutes vs Clarinets)”, Standing wave diagrams",
    url=_URL_OPEN,
    quote="The next wavelength is F3 = c/λ3 = c(3/4L) = 3f1, and in general Fn = c/λn = nc/4L = nf1, but only for "
    "odd n.",
)
_HALF = Source(
    cite="UNSW, Music Acoustics, “Pipes and harmonics: cylindrical and conical bores”",
    url=_URL_PIPES,
    quote="These three pipes all play the same lowest note: the longest wavelength is twice the length of the open "
    "cyclinder (eg flute), twice the length of the cone (eg oboe), but four times the open length of the closed "
    "cylinder (eg clarinet).",
)
_AIR = Source(
    cite="UNSW, Music Acoustics, “Clarinet acoustics: an introduction”, The clarinet is a ‘closed’ pipe",
    url="https://www.phys.unsw.edu.au/jw/clarinetacoustics.html",
    quote="You might want to measure the length of your instrument, take v = 350 m/s for sound in warm, moist air, and "
    "calculate the expected frequency.",
)
_TUBE = Source(
    cite="B. Bergeot, A. Almeida, C. Vergez, B. Gazengel, D. Ferrand, “Response of an artificially blown clarinet to "
    "different blowing pressure profiles” (2013), §2.1",
    url=_URL_BLOWN,
    quote="The total length of cylinder and barrel is l = 0.52m (this is also the effective length of the instrument, "
    "calculated from L = c/4 f, where c is the sound velocity and f the playing frequency) and the internal diameter "
    "is 15mm.",
)
_LEAST = Source(
    cite="B. Bergeot and others, “Response of an artificially blown clarinet to different blowing pressure profiles” "
    "(2013), Table 3, experiment 1, increasing blowing pressure",
    url=_URL_BLOWN,
    quote="P M (kPa) 10.1249 … ζ (Ad.) 0.1858 … P mst (kPa) 3.9811",
)
_STEPS = Source(
    cite="J. Kergomard and others, “Idealized digital models for conical reed instruments, with focus on the internal "
    "pressure waveform”, J. Acoust. Soc. Am. 139 (2016), §I",
    url="https://doi.org/10.1121/1.4942185",
    quote="For reed instruments, the Helmholtz motion is defined by a succession of two episodes of constant "
    "mouthpiece pressure. The ratio of the negative pressure time to the oscillation period is equal to β, while the "
    "pressure values are −pm(1 − β)/β and pm, respectively, where pm is the mouth pressure.",
)
_MIDDLE = Source(
    cite="S. Ollivier, J.-P. Dalmont, J. Kergomard, “Idealized models of reed woodwinds. Part I: analogy with the "
    "bowed string”, Acta Acustica united with Acustica 90 (2004), abstract",
    url="https://hal.science/hal-00088229v1",
    quote="Using idealized resonators, conical resonators are found to be analogous to a string bowed elsewhere than "
    "at the middle",
)
_SQUARE = Source(
    cite="Wikipedia, “Square wave (waveform)”, §Fourier analysis",
    url="https://en.wikipedia.org/wiki/Square_wave_(waveform)",
    quote="The ideal square wave contains only components of odd-integer harmonic frequencies",
)


def _setting(length_m: float = 0.6, blow: float = 0.6, opening: float = 0.4) -> dict[str, float]:
    return {"length_m": length_m, "blow": blow, "opening": opening}


CASES: tuple[Case, ...] = (
    Case(
        key="lowest",
        unit="Hz",
        expected=lambda: 140.0,
        measured=lambda: engine.figures(engine.Setup()).tone_hz,
        # The source takes 340 m/s and rounds; the page takes 350 m/s: 4 % apart.
        tolerance=0.05,
        sources=(_FOUR, _AIR),
        setting=_setting(),
    ),
    Case(
        key="half",
        unit="Hz",
        # The flute's tone: 350/(2 · 0.6) = 291.7 Hz.
        expected=lambda: 350 / (2 * 0.6),
        measured=lambda: engine.figures(engine.Setup(length_m=0.3)).tone_hz,
        tolerance=1e-6,
        sources=(_HALF, _AIR),
        setting=_setting(length_m=0.3),
    ),
    Case(
        key="twelfth",
        unit="Hz",
        # 3 · 350/(4 · 0.5): 525 Hz.
        expected=lambda: 3 * 350 / (4 * 0.5),
        measured=lambda: engine.figures(engine.Setup(length_m=0.5)).next_hz,
        tolerance=1e-6,
        sources=(_ODD, _AIR),
        setting=_setting(length_m=0.5),
    ),
    Case(
        key="least",
        unit="%",
        # 3.9811 of 10.1249 kPa: 39.3 %.
        expected=lambda: 100 * 3.9811 / 10.1249,
        measured=lambda: 100 * engine.figures(engine.Setup(length_m=0.52, opening=0.1858)).threshold,
        # The paper does not state the speed of sound it took; 0.2 % apart.
        tolerance=0.01,
        sources=(_LEAST, _TUBE),
        setting=_setting(length_m=0.52, opening=0.1858),
    ),
    Case(
        key="swing",
        unit="",
        # From −0.6 to +0.6: 1.2.
        expected=lambda: 0.6 + 0.6 * (1 - 0.5) / 0.5,
        measured=lambda: engine.figures(engine.Setup()).swing,
        # The formula has no losses; the page's walls take 6 % of the wave on each way there and back.
        tolerance=0.02,
        sources=(_STEPS, _MIDDLE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="third",
        unit="%",
        expected=lambda: 100 / 3,
        measured=lambda: 100 * engine.figures(engine.Setup(blow=0.8)).partials[2],
        # The page rounds the corners of the square a little.
        tolerance=0.02,
        sources=(_SQUARE, _MIDDLE),
        derived=True,
        setting=_setting(blow=0.8),
    ),
)
