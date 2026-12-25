"""The dead spot in the room, checked: the wavelength of channel 6 against c/f; the dips' distance between the router and one
wall against a standing wave's half wavelength; the direct wave's level against the free-space loss with its published
constant; what a concrete wall sends back against ITU-R P.2040-4; and two levels worked out another way (derived): two waves
by the law of cosines, and all thirteen at the page's dead spot by reflecting the router wall by wall.

The task named Wikipedia's "Multipath propagation" and "Fading" from memory. Both hold: the first says that the waves may
leave "certain areas" too weak, the second that a car need move "only a fraction of a meter". Neither has a formula. The
level at which the connection breaks off, −82 dBm, is IEEE's; its standard was not open, MathWorks quotes the table.

There is no time loop: the page draws the browser port (``simulate/wifihole.ts``), held to this engine by ``simulate/cases``.
The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wifi_dead_spot as engine

_LOSS_URL = "https://en.wikipedia.org/wiki/Free-space_path_loss"
_ITU_URL = "https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.2040-4-202509-I%21%21PDF-E.pdf"

_CHANNEL = Source(
    cite="Wikipedia, “List of WLAN channels”, §2.4 GHz, table, row of channel 6",
    url="https://en.wikipedia.org/wiki/List_of_WLAN_channels",
    quote="6 | 2437 | 2426–2448",
)
_LIGHT = Source(
    cite="Wikipedia, “Free-space path loss”, §Free-space path loss in decibels",
    url=_LOSS_URL,
    quote="where c=299 792 458 m/s in vacuum, ≈ 300 000 km/s",
)
_STANDING = Source(
    cite="Wikipedia, “Standing wave”, §Standing wave on an infinite length string",
    url="https://en.wikipedia.org/wiki/Standing_wave",
    quote="The distance between two consecutive nodes or anti-nodes is half the wavelength, λ/2.",
)
_UNEQUAL = Source(
    cite="Wikipedia, “Standing wave”, §Standing wave ratio, phase, and energy transfer",
    url="https://en.wikipedia.org/wiki/Standing_wave",
    quote="If the two oppositely moving traveling waves are not of the same amplitude, they will not cancel completely at "
    "the nodes, the points where the waves are 180° out of phase, so the amplitude of the standing wave will not be zero at "
    "the nodes, but merely a minimum.",
)
_LOSS = Source(
    cite="Wikipedia, “Free-space path loss”, §Free-space path loss in decibels",
    url=_LOSS_URL,
    quote="For typical radio applications, it is common to find d measured in kilometers and f in gigahertz, in which case "
    "the FSPL equation becomes FSPL(dB) = 20 log10(d_km) + 20 log10(f_GHz) + 92.45",
)
_SENT = Source(
    cite="Wikipedia (de), “Wireless Local Area Network”, table of the 2.4 GHz channels, “Maximale Sendeleistung (EIRP) "
    "Europa”, row of channel 6",
    url="https://de.wikipedia.org/wiki/Wireless_Local_Area_Network",
    quote="6 | 2,437 | 100 mW",
)
_FRESNEL = Source(
    cite="Recommendation ITU-R P.2040-4 (09/2025), §2.2.1.5, equation (37a)",
    url=_ITU_URL,
    quote="When medium 1 is air, equations (31a) to (32b) can be simplified to: R_eTE = (cos θ − √(ε_rc − sin² θ)) / "
    "(cos θ + √(ε_rc − sin² θ))",
)
_CONCRETE = Source(
    cite="Recommendation ITU-R P.2040-4 (09/2025), §3, table 3, Examples of material properties",
    url=_ITU_URL,
    quote="Concrete 5.24 0 0.0462 0.7822 1-100",
)
_ADDED = Source(
    cite="Wikipedia, “Fading”, §Key concepts",
    url="https://en.wikipedia.org/wiki/Fading",
    quote="As a result, the receiver sees the superposition of multiple copies of the transmitted signal, each traversing a "
    "different path. Each signal copy will experience differences in attenuation, delay and phase shift while traveling from "
    "the source to the receiver. This can result in either constructive or destructive interference, which amplifies or "
    "attenuates the signal power seen at the receiver.",
)
_AREAS = Source(
    cite="Wikipedia, “Multipath propagation”, introduction",
    url="https://en.wikipedia.org/wiki/Multipath_propagation",
    quote="When the same signal is received over more than one path, it can create interference and phase shifting of the "
    "signal. Destructive interference causes fading; this may cause a radio signal to become too weak in certain areas to be "
    "received adequately.",
)

#: The sources' numbers and the page's room, written out again by hand, not taken from the engine.
_LIGHT_M_S = 299_792_458.0
_LENGTH_M = _LIGHT_M_S / 2437e6
_EPSILON = 5.24
_WIDE, _DEEP = 5.0, 4.0
_ROUTER = (0.5, 1.8)
_PHONE = (3.8 + 0.29, 1.6 + 0.20)
_PAGE = engine.Setup()


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "band": "2.4",
        "walls": "all",
        "material": "concrete",
        "antennas": 1.0,
        "apart_cm": 12.0,
        "loss_db": 45.0,
        "x_cm": 29.0,
        "y_cm": 20.0,
    }
    out.update(values)
    return out


def _free_dbm(way_m: float) -> float:
    """100 mW is 20 dBm; the loss by ``20·lg(4πd/λ)``, without the rounded constant."""
    return 10 * math.log10(100) - 20 * math.log10(4 * math.pi * way_m / _LENGTH_M)


def _off_wall(cos_angle: float) -> float:
    """P.2040's (37a) for concrete, ``sin² θ`` as ``1 − cos² θ``."""
    root = math.sqrt(_EPSILON - (1 - cos_angle**2))
    return (cos_angle - root) / (cos_angle + root)


def _two_waves_dbm() -> float:
    """The direct wave, 3.59 m, and the far wall's, 9.5 m − 4.09 m = 5.41 m, head on: the law of cosines."""
    straight, round_about = 3.59, 5.41
    weak = abs(_off_wall(1.0)) * straight / round_about
    # Upside down: half a turn more.
    turned = 2 * math.pi * (round_about - straight) / _LENGTH_M + math.pi
    squared = 1 + weak**2 + 2 * weak * math.cos(turned)
    return _free_dbm(straight) - 45 + 10 * math.log10(squared)


def _all_waves_dbm() -> float:
    """The router reflected wall by wall, never twice in the same wall running: each image once, however it is come by."""
    images = {(round(_ROUTER[0], 9), round(_ROUTER[1], 9)): (0, 0)}
    rim = [(_ROUTER[0], _ROUTER[1], 0, 0, "")]
    for _ in range(2):
        rim = [
            place
            for x, y, across, along, last in rim
            for place in (
                (-x, y, across + 1, along, "left"),
                (2 * _WIDE - x, y, across + 1, along, "right"),
                (x, -y, across, along + 1, "near"),
                (x, 2 * _DEEP - y, across, along + 1, "far"),
            )
            if place[4] != last
        ]
        images.update({(round(x, 9), round(y, 9)): (across, along) for x, y, across, along, _ in rim})
    total = 0j
    for (x, y), (across, along) in images.items():
        way = math.dist((x, y), _PHONE)
        strength = _off_wall(abs(x - _PHONE[0]) / way) ** across * _off_wall(abs(y - _PHONE[1]) / way) ** along
        total += strength / way * cmath.exp(2j * math.pi * way / _LENGTH_M)
    return _free_dbm(1.0) - 45 + 20 * math.log10(abs(total))


CASES: tuple[Case, ...] = (
    Case(
        key="wavelength",
        unit="cm",
        # 299 792 458 / 2 437 000 000 = 0.12302 m.
        expected=lambda: 100 * _LENGTH_M,
        measured=lambda: engine.figures(_PAGE).wavelength_cm,
        tolerance=1e-12,
        sources=(_LIGHT, _CHANNEL),
        setting=_setting(),
    ),
    Case(
        key="half",
        unit="cm",
        # 12.302 cm / 2 = 6.151 cm.
        expected=lambda: 100 * _LENGTH_M / 2,
        measured=lambda: engine.figures(engine.Setup(walls="one")).dips_cm or 0.0,
        # The dips are found on a grid of a millimetre: nine gaps, 55.4 cm, to a tenth of a centimetre.
        tolerance=0.002,
        sources=(_STANDING, _UNEQUAL),
        setting=_setting(walls="one"),
    ),
    Case(
        key="free",
        unit="dBm",
        # 20 − (20·lg 0.00359 + 20·lg 2.437 + 92.45) = −31.289 dBm.
        expected=lambda: 20 - (20 * math.log10(0.00359) + 20 * math.log10(2.437) + 92.45),
        measured=lambda: engine.figures(engine.Setup(walls="none", loss_db=0.0)).level_dbm,
        # The source rounds its constant to a hundredth of a decibel.
        tolerance=2e-4,
        sources=(_LOSS, _SENT),
        setting=_setting(walls="none", loss_db=0.0),
    ),
    Case(
        key="concrete",
        unit="",
        # Head on: (√5.24 − 1)/(√5.24 + 1) = 0.3919.
        expected=lambda: (math.sqrt(_EPSILON) - 1) / (math.sqrt(_EPSILON) + 1),
        measured=lambda: engine.figures(engine.Setup(walls="one")).wall_share,
        tolerance=1e-9,
        sources=(_FRESNEL, _CONCRETE),
        setting=_setting(walls="one"),
    ),
    Case(
        key="two",
        unit="dBm",
        expected=_two_waves_dbm,
        measured=lambda: engine.figures(engine.Setup(walls="one")).level_dbm,
        tolerance=1e-9,
        sources=(_ADDED, _FRESNEL),
        derived=True,
        setting=_setting(walls="one"),
    ),
    Case(
        key="thirteen",
        unit="dBm",
        expected=_all_waves_dbm,
        measured=lambda: engine.figures(_PAGE).level_dbm,
        tolerance=1e-9,
        sources=(_ADDED, _AREAS, _FRESNEL),
        derived=True,
        setting=_setting(),
    ),
)
