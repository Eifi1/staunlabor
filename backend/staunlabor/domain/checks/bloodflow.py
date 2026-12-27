"""The echo from moving blood, checked: a textbook's worked shift of 649 Hz; no shift straight across; the pulse rate a
shift of 1000 Hz needs; a shift beyond the limit, read backwards (derived); how deep an echo may come from (derived); and
what five degrees of error in the angle cost (derived).

Read on 2026-12-25: OpenStax 17.7, Meola and others 2021 and Uppal and Mogra 2010 (both in Europe PMC's open full text), US
patent 4,817,618, Wikipedia's "Doppler ultrasonography" and "Aliasing". Meola prints the speed of sound as "1540 cm/s"; it is
m/s, as OpenStax has it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import doppler_ultrasound as engine

_MEOLA = (
    "M. Meola and others, “Basics for performing a high-quality color Doppler sonography of the vascular access”, 2021"
)
_MEOLA_URL = "https://doi.org/10.1177/11297298211018060"
_UPPAL = "T. Uppal and R. Mogra, “RBC motion and the basis of ultrasound Doppler instrumentation”, 2010"
_UPPAL_URL = "https://doi.org/10.1002/j.2205-0140.2010.tb00216.x"
_PATENT = "US patent 4,817,618, “Range-continuity anti-aliasing”"
_PATENT_URL = "https://patents.google.com/patent/US4817618A/en"

_OPENSTAX = Source(
    cite="OpenStax, College Physics 2e, 17.7, example 17.8",
    url="https://openstax.org/books/college-physics-2e/pages/17-7-ultrasound",
    quote="Ultrasound that has a frequency of 2.50 MHz is sent toward blood in an artery that is moving toward the source "
    "at 20.0 cm/s … Use the speed of sound in human tissue as 1540 m/s. … Calculate to find the beat frequency: 649 Hz.",
)
_ACROSS = Source(
    cite=_UPPAL,
    url=_UPPAL_URL,
    quote="The cosine of 90° is zero, so if the ultrasound beam is perpendicular to the direction of moving blood, there "
    "will be no Doppler shift and it will appear as though there is no flow in the vessel.",
)
_TWICE = Source(
    cite=_MEOLA,
    url=_MEOLA_URL,
    quote="For example, to sample a Doppler shift of 1000 Hz, the PRF setting must be at least 2000 Hz so that the "
    "Doppler shift is sampled at least two times for each cycle.",
)
_INSIDE = Source(
    cite=_PATENT,
    url=_PATENT_URL,
    quote="Any Doppler-shifted frequency outside of this interval (hereafter called the “Nyquist interval”) will be "
    "aliased, that is, it will appear to be at a frequency that is inside this interval.",
)
_ALIASES = Source(
    cite="Wikipedia, “Aliasing”, §Complex sinusoids",
    url="https://en.wikipedia.org/wiki/Aliasing",
    quote="In that case, the frequencies of the aliases are given by just: f_N(f) = f + N f_s.",
)
_DELAY = Source(
    cite=_PATENT,
    url=_PATENT_URL,
    quote="The signal from a desired range cell of depth, d, is sampled by delaying the sample with respect to the "
    "insonifying pulse by a time, t, found by: t=2d/c, (eq 3) Where c is the propagation velocity of the insonifying "
    "signal. Equation 3 does not separate the desired range's signal from signals coming from deeper ranges (which were "
    "insonified by prior pulses).",
)
_EQUATION = Source(
    cite=_MEOLA,
    url=_MEOLA_URL,
    quote="The Doppler equation states that: ΔF = (2 F0 x V x cos θ)/c where ΔF is the Doppler shift, F0 is the pulse "
    "frequency, V is the velocity of blood flow towards, or away from the transducer, cos θ is the cosine function of the "
    "angle of incidence between the pulse wave and vectorial direction of the stream",
)

_BOOK = engine.Setup(peak_cm_s=20.0, angle_deg=0.0, mhz=2.5)
_SIDE = engine.Setup(angle_deg=90.0)
#: The speed whose shift is 1000 Hz at 60° and 5 MHz: 1000 · 1540 / (2 · 5e6 · 0.5) m/s.
_SLOW = engine.Setup(peak_cm_s=30.8, pulses_khz=2.0)
#: The speed whose shift is 3600 Hz there: six tenths of 6000 pulses a second.
_FAST = engine.Setup(peak_cm_s=110.88)
_DEEP = engine.Setup(pulses_khz=8.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "peak_cm_s": setup.peak_cm_s,
        "angle_deg": setup.angle_deg,
        "mhz": setup.mhz,
        "pulses_khz": setup.pulses_khz,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="echo",
        unit="Hz",
        expected=lambda: 649.0,
        measured=lambda: engine.figures(_BOOK).shift_hz,
        # The source rounds to whole hertz.
        tolerance=0.001,
        sources=(_OPENSTAX,),
        setting=_setting(_BOOK),
    ),
    Case(
        key="across",
        unit="Hz",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_SIDE).shift_hz,
        tolerance=1e-9,
        sources=(_ACROSS,),
        setting=_setting(_SIDE),
    ),
    Case(
        key="twice",
        unit="Hz",
        # 1000 Hz at 2000 pulses a second is the last shift still read as it is.
        expected=lambda: 1000.0,
        measured=lambda: engine.shift_hz(_SLOW, engine.figures(_SLOW).limit_cm_s or 0.0),
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=_setting(_SLOW),
    ),
    Case(
        key="backwards",
        unit="Hz",
        # 3600 − 6000 = −2400 Hz.
        expected=lambda: 3600.0 - 6000.0,
        measured=lambda: engine.figures(_FAST).read_hz,
        tolerance=1e-9,
        sources=(_ALIASES, _INSIDE),
        setting=_setting(_FAST),
        derived=True,
    ),
    Case(
        key="depth",
        unit="cm",
        # 1540 m/s · 125 µs / 2 = 9.625 cm.
        expected=lambda: 100 * 1540 * 125e-6 / 2,
        measured=lambda: engine.figures(_DEEP).depth_cm,
        tolerance=1e-9,
        sources=(_DELAY,),
        setting=_setting(_DEEP),
        derived=True,
    ),
    Case(
        key="angle",
        unit="%",
        # cos 60° / cos 65° − 1 = 18.3 %.
        expected=lambda: 100 * (0.5 / math.sin(math.radians(25)) - 1),
        measured=lambda: engine.figures(engine.Setup()).off_percent or 0.0,
        tolerance=1e-9,
        sources=(_EQUATION,),
        setting=_setting(engine.Setup()),
        derived=True,
    ),
)
