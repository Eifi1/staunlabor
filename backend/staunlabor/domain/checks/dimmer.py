"""Light in slices, checked: the ends of the dial against a manufacturer's application note; the voltage switched on in
the middle of the half wave against Wikipedia; the ripple of a filament lamp's light against a review of flicker; and
two worked by hand from the definition of the effective value: the voltage with half of each half wave blocked, and what
a resistor in series would burn for the same light (both derived).

``ripple`` is the figure the filament's lag was chosen by, so it says that the page's closed form gives it back, not that
it foretells it. The application note was read in a copy on a German electronics site.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import phase_dimmer as engine

_ENDS = Source(
    cite="Teccor Electronics, AN1003 “Phase Control Using Thyristors” (2002), p. AN1003-2",
    url="https://www.mikrocontroller.net/attachment/545164/an1003.pdf",
    quote="In a full-wave circuit, a conduction angle of 150° provides 97% full power while a conduction angle of 30° "
    "provides only 3% of full power control. Therefore, it is usually pointless to obtain conduction angles less than "
    "30° or greater than 150°.",
)
_JUMP = Source(
    cite="Wikipedia, “Dimmer”, “Solid-state dimmer”",
    url="https://en.wikipedia.org/wiki/Dimmer",
    quote="When the dimmer is at 50% power, the switches are switching their highest voltage (>325 V in Europe) and the "
    "sudden surge of power causes the coils on the inductor to move, creating a buzzing sound",
)
_RESISTOR = Source(
    cite="Wikipedia, “Dimmer”, introduction",
    url="https://en.wikipedia.org/wiki/Dimmer",
    quote="A variable resistor would dissipate power as heat and acts as a voltage divider.",
)
_RIPPLE = Source(
    cite="N. J. Miller, F. A. Leon, J. Tan and L. Irvin, “Flicker: A review of temporal light modulation stimulus, "
    "responses, and measures”, Lighting Research & Technology (2022), section 2.1 (archival copy)",
    url="https://www.energy.gov/sites/default/files/2022-08/ssl-miller-etal-2022-LRT-flicker-review-tlm-stimulus-response.pdf",
    quote="In countries and regions with a 50 Hz AC distribution system, incandescent lamps exhibit a sinusoidal 100 Hz "
    "TLM waveform with around 15% modulation depth.",
)
_EFFECTIVE = Source(
    cite="BTU Cottbus-Senftenberg, “E26 Effektivwerte, Thyristor und Triac” (laboratory notes, 2020), p. 1",
    url="https://www-docs.b-tu.de/ag-festkoerperphysik/public/e26.pdf",
    quote="Dieser ist definiert als die Gleichspannung Ueff, die an einem ohmschen Verbraucher die gleiche Arbeit "
    "leistet wie die ihr entsprechende Wechselspannung im zeitlichen Mittel über eine volle Periode.",
)

#: The lamp's current at full voltage and what half of the power leaves of voltage and current, by hand.
_AMPS = 60 / 230
_LEFT = 1 / math.sqrt(2)


def _dimmer(blocked: float) -> engine.Dimmer:
    return engine.Dimmer(blocked_deg=blocked)


def _setting(blocked: float) -> dict[str, float | str]:
    return dict(asdict(_dimmer(blocked)))


def _pct(blocked: float) -> float:
    return 100 * engine.figures(_dimmer(blocked)).share


def _ripple_pct() -> float:
    ripple = engine.figures(_dimmer(0.0)).ripple
    return 100 * ripple if ripple is not None else 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="nearly_all",
        unit="%",
        expected=lambda: 97.0,
        measured=lambda: _pct(30.0),
        # The note's two digits.
        tolerance=5e-3,
        sources=(_ENDS,),
        setting=_setting(30.0),
    ),
    Case(
        key="nearly_none",
        unit="%",
        expected=lambda: 3.0,
        measured=lambda: _pct(150.0),
        # The note gives one digit.
        tolerance=0.05,
        sources=(_ENDS,),
        setting=_setting(150.0),
    ),
    Case(
        key="jump",
        unit="V",
        expected=lambda: 325.0,
        measured=lambda: engine.figures(_dimmer(90.0)).jump_v,
        # Three digits, given as a lower bound.
        tolerance=2e-3,
        sources=(_JUMP,),
        setting=_setting(90.0),
    ),
    Case(
        key="ripple",
        unit="%",
        expected=lambda: 15.0,
        measured=_ripple_pct,
        # "Around 15 %".
        tolerance=0.01,
        sources=(_RIPPLE,),
        setting=_setting(0.0),
    ),
    Case(
        key="half",
        unit="V",
        expected=lambda: 230 * _LEFT,
        measured=lambda: engine.figures(_dimmer(90.0)).rms_v,
        tolerance=1e-9,
        sources=(_EFFECTIVE,),
        setting=_setting(90.0),
        derived=True,
    ),
    Case(
        key="resistor",
        unit="W",
        expected=lambda: _AMPS * _LEFT * (230 - 230 * _LEFT),
        measured=lambda: engine.figures(_dimmer(90.0)).resistor_w,
        tolerance=1e-9,
        sources=(_RESISTOR, _EFFECTIVE),
        setting=_setting(90.0),
        derived=True,
    ),
)
