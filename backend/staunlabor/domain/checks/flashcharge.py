"""Saving up for a flash, checked: the energy in a compact camera's capacitor, in a studio-sized one and in a beacon's
that flashes once a second, against their sources' figures; the time the light stays over a tenth of its peak; a flash
let off after half the time, one aperture short; and the power of the flash added up over its whole length against what
the capacitor held (all three derived).

Heimann's application notes were read in a copy on another site, not at the maker's. Expected values are the
sources' formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import camera_flash as engine

_H_CITE = "Heimann (Siemens), “Xenon FlashTubes, Application Notes”"
_H_URL = "https://bms.isjtr.ro/other/Siemens/Siemens_XenonFlashTubes_ApplicationNotes.pdf"

_CAMERA = Source(
    cite="Wikipedia, “Flashtube”, section “Safety” (read on 2026-12-25)",
    url="https://en.wikipedia.org/wiki/Flashtube",
    quote="a 330 microfarad capacitor charged to 300 volts (common ballpark values found in cameras) stores almost 15 "
    "joules of energy",
)
_GUN = Source(
    cite=f"{_H_CITE}, 9, “Electronic Flashgun for Photography - Sample Calculation”",
    url=_H_URL,
    quote="Suppose we use a CG 4330 flash tube and operate it at 360 volt anode potential in conjunction with a 930µf "
    "capacitor. […] = 60 Watt seconds per flash",
)
_BEACON = Source(
    cite=f"{_H_CITE}, 10, “Emergency Beacon - Sample Calculation”",
    url=_H_URL,
    quote="operate it at 500 volts anode potential with a 100 µfd capacitor. Let's also assume that the required "
    "repetition rate is one flash per second. […] = 12.5 Watt seconds per flash and the average power is then "
    "Wavg = E x frequency = 12.5 x 1 = 12.5 Watts",
)
_CONSTANT = Source(
    cite=f"{_H_CITE}, 2, “Flash Tube Circuitry”",
    url=_H_URL,
    quote="a large reduction in impedance between the end electrodes which then remains roughly constant until the "
    "discharge is completed",
)
_DECAY = Source(
    cite="Wikipedia, “RC circuit”, section “Natural response” (read on 2026-12-25)",
    url="https://en.wikipedia.org/wiki/RC_circuit",
    quote="V(t) = V_0 \\cdot e^{-\\frac{t}{RC}}",
)
_LENGTH = Source(
    cite="Wikipedia, “Flash (photography)”, section “Flash duration” (read on 2026-12-25)",
    url="https://en.wikipedia.org/wiki/Flash_(photography)",
    quote="t0.1 is the length of time the light intensity is above 0.1 (10%) of the peak intensity",
)
_STOP = Source(
    cite="Wikipedia, “Flash (photography)” (read on 2026-12-25)",
    url="https://en.wikipedia.org/wiki/Flash_(photography)",
    quote="EV10.0 is defined as 6400 watt-seconds, and EV9.0 is one stop lower, i.e. 3200 watt-seconds",
)
_ENERGY = Source(
    cite=f"{_H_CITE}, 9, “Electronic Flashgun for Photography - Sample Calculation”",
    url=_H_URL,
    quote="E = 1/2 CV2 (Ignoring residual voltage on capacitor)",
)

_PAGE = engine.Flash()
_CAMERA_FLASH = engine.Flash(capacitance_uf=330.0, volts=300.0, waited_s=20.0)
_GUN_FLASH = engine.Flash(capacitance_uf=930.0, volts=360.0, power_w=6.0, tube_ohm=1.5, waited_s=12.0)
_BEACON_FLASH = engine.Flash(capacitance_uf=100.0, volts=500.0, power_w=12.5, waited_s=1.0)
#: Half of the time 160 µF take to 320 V at 1.2 W.
_HALF_S = 0.5 * 160e-6 * 320**2 / 1.2 / 2
_EARLY = replace(_PAGE, waited_s=_HALF_S)


def _setting(flash: engine.Flash) -> dict[str, float | str]:
    return dict(asdict(flash))


def _added_up_j(flash: engine.Flash) -> float:
    """The power into the tube added up by Simpson's rule over twenty times R·C, in joules."""
    steps, end_ms = 2000, 20 * engine.figures(flash).tau_ms
    width = end_ms / steps
    weights = [1 if k in (0, steps) else 4 if k % 2 else 2 for k in range(steps + 1)]
    return sum(w * engine.flash_w(flash, k * width) for k, w in enumerate(weights)) * width / 3 / 1000


CASES: tuple[Case, ...] = (
    Case(
        key="camera",
        unit="J",
        expected=lambda: 15.0,
        measured=lambda: engine.figures(_CAMERA_FLASH).stored_j,
        # "Almost 15": 14.85.
        tolerance=0.015,
        sources=(_CAMERA,),
        setting=_setting(_CAMERA_FLASH),
    ),
    Case(
        key="gun",
        unit="J",
        expected=lambda: 60.0,
        measured=lambda: engine.figures(_GUN_FLASH).stored_j,
        # The source rounds 60.264 to two digits.
        tolerance=0.005,
        sources=(_GUN,),
        setting=_setting(_GUN_FLASH),
    ),
    Case(
        key="beacon",
        unit="s",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_BEACON_FLASH).full_s,
        tolerance=1e-9,
        sources=(_BEACON,),
        setting=_setting(_BEACON_FLASH),
    ),
    Case(
        key="tenth",
        unit="ms",
        # The power goes with the square of the voltage: exp(−2t/RC) = 1/10.
        expected=lambda: 1000 * 1.0 * 160e-6 * math.log(10) / 2,
        measured=lambda: engine.figures(_PAGE).tenth_ms,
        tolerance=1e-9,
        sources=(_DECAY, _LENGTH, _CONSTANT),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="early",
        unit="V",
        # Half the energy, one aperture: the voltage goes with its square root.
        expected=lambda: 320 / math.sqrt(2),
        measured=lambda: engine.figures(_EARLY).volts_now,
        tolerance=1e-9,
        sources=(_STOP, _ENERGY),
        setting=_setting(_EARLY),
        derived=True,
    ),
    Case(
        key="sum",
        unit="J",
        expected=lambda: 0.5 * 160e-6 * 320**2,
        measured=lambda: _added_up_j(_PAGE),
        tolerance=1e-6,
        sources=(_ENERGY, _DECAY),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
