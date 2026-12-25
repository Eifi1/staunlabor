"""The voice between the speakers, checked: a difference in level and one in time together, against the worked example of
Wittek and Theile; 6.5 dB and 0.48 ms, each against the half way Sengpiel's listeners gave them; twice the amplitude, against
the tangent law as Pulkki writes it; how many milliseconds a decibel is worth; and how much earlier the nearer loudspeaker is
heard 10 cm beside the middle (derived).

The two tests with Sengpiel's numbers are held to a measurement, not to a formula: the page's straight lines are Wittek and
Theile's, and for differences in time his listeners needed more of it. That gap is what the wide tolerance says.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stereo_panning as engine

_WITTEK = "H. Wittek, G. Theile, “The Recording Angle – Based on Localisation Curves”, 112th AES Convention (2002), §2"
_URL_WITTEK = "https://www.hauptmikrofon.de/HW/AES112_Wittek_Theile.pdf"
_SUM = Source(
    cite=_WITTEK,
    url=_URL_WITTEK,
    quote="This microphone configuration implies interchannel differences of ∆L = 5 dB and ∆t = 0.25 ms, resulting in A∆L = "
    "37,5 % and additionally A∆t = 32,5 %. The sum of both is A = 70%.",
)
_FACTORS = Source(
    cite=_WITTEK,
    url=_URL_WITTEK,
    quote="In this center region shift factors can be applied of approximately Z∆L = 7,5 % / dB and Z∆t = 13 % / 0,1 ms.",
)
_WORTH = Source(
    cite=_WITTEK,
    url=_URL_WITTEK,
    quote="For small interchannel differences we can postulate an equivalence factor of about 0,06 ms/dB. - 1 dB level "
    "difference induces the same shift as 0.06 ms time difference.",
)
_SENGPIEL = Source(
    cite="E. Sengpiel, “Die Lokalisationskurven bei Lautsprecher-Stereofonie”, sengpielaudio.com",
    url="https://www.sengpielaudio.com/Rechner-lokalisationskurven.htm",
    quote="Hörereignisrichtung b1 0 % 25 % 50 % 75 % 100 % Pegeldifferenz ΔL 0 dB 3 dB 6,5 dB 11 dB 18 dB … "
    "Hörereignisrichtung b2 0 % 25 % 50 % 75 % 100 % Laufzeitdifferenz Δt 0 ms 0,23 ms 0,48 ms 0,81 ms 1,5 ms … 1992 wurden "
    "diese Werte mit 25 Testpersonen (Studenten) im Teldec-Regieraum … mit Testsignalen Sprache und Beethoven "
    "Streichquartett ermittelt",
)
_PULKKI = Source(
    cite="V. Pulkki, “Virtual Sound Source Positioning Using Vector Base Amplitude Panning”, Journal of the Audio Engineering "
    "Society 45 (1997), 456–466, §1.1",
    url="https://www.audiolabs-erlangen.com/resources/aps-w23/papers/sap_Pulkki1997.pdf",
    quote="If the listener turns his or her head following the virtual source, the tangent law is more correct, "
    "tan φ/tan φ0 = (g1 − g2)/(g1 + g2) (3) … Eqs. (2) and (3) have been calculated with the assumption that the incoming "
    "sound is different only in magnitude, which is valid for frequencies below 500-600 Hz.",
)
_TRIANGLE = Source(
    cite="Wikipedia, “Stereophonic sound”, §Playback",
    url="https://en.wikipedia.org/wiki/Stereophonic_sound",
    quote="the best results are obtained by using two identical speakers, in front of and equidistant from the listener, with "
    "the listener located on a center line between the two speakers. In effect, an equilateral triangle is formed, with the "
    "angle between the two speakers around 60 degrees as seen from the listener's point of view.",
)

_BOTH = engine.Stereo(level_db=5.0, lead_ms=0.25)
_LEVEL = engine.Stereo(level_db=6.5)
_TIME = engine.Stereo(lead_ms=0.48)
_TWICE = engine.Stereo(level_db=20 * math.log10(2))
_TRADE = engine.Stereo(lead_ms=0.3)
_BESIDE = engine.Stereo(seat_cm=10.0)


def _worth_ms() -> float:
    """What one decibel makes up for: the page's lead over the level it asks for against it."""
    balance = engine.figures(_TRADE).balance_db
    return math.nan if balance is None else -_TRADE.lead_ms / balance


CASES: tuple[Case, ...] = (
    Case(
        key="both",
        unit="%",
        expected=lambda: 37.5 + 32.5,
        measured=lambda: engine.figures(_BOTH).shift,
        tolerance=1e-9,
        sources=(_SUM, _FACTORS),
        setting=asdict(_BOTH),
    ),
    Case(
        key="level",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_LEVEL).shift,
        # 48.75 % on the straight line.
        tolerance=0.05,
        sources=(_SENGPIEL, _FACTORS),
        setting=asdict(_LEVEL),
    ),
    Case(
        key="time",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_TIME).shift,
        # 62.4 % on the straight line: two laboratories, two answers.
        tolerance=0.3,
        sources=(_SENGPIEL, _FACTORS),
        setting=asdict(_TIME),
    ),
    Case(
        key="twice",
        unit="%",
        # g_R = 2, g_L = 1: (2 − 1)/(2 + 1) of the way.
        expected=lambda: 100 * (2 - 1) / (2 + 1),
        measured=lambda: engine.figures(_TWICE).tangent,
        tolerance=1e-9,
        sources=(_PULKKI,),
        setting=asdict(_TWICE),
    ),
    Case(
        key="worth",
        unit="ms",
        expected=lambda: 0.06,
        measured=_worth_ms,
        # 7.5/130 = 0.0577, which the source rounds.
        tolerance=0.05,
        sources=(_WORTH,),
        setting=asdict(_TRADE),
    ),
    Case(
        key="beside",
        unit="ms",
        # √(1.35² + 2.165²) − √(1.15² + 2.165²) = 2.5515 m − 2.4515 m, at 343 m/s.
        expected=lambda: 1000 * (math.sqrt(1.35**2 + 3 * 1.25**2) - math.sqrt(1.15**2 + 3 * 1.25**2)) / 343,
        measured=lambda: engine.figures(_BESIDE).lead_ms,
        tolerance=1e-9,
        sources=(_TRIANGLE,),
        derived=True,
        setting=asdict(_BESIDE),
    ),
)
