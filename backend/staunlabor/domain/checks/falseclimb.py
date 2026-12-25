"""Speeding up or climbing, checked: the pull's tilt in a centrifuge, against the one Groen and
others give; half a ``g`` against the tilt an astronaut study gives; a climb that speeds up,
against the teaching module's formula, and the pull's strength against its other one; the
delay, against its equation; and a dive with the same push as level flight (derived: no
source read states it).

Read on 2026-12-25: Groen and others 2022 (the publisher's PDF at TNO), the abstracts of Correia
Grácio and others 2013, Clément and others 2001 and Eriksson and others 2008 (Europe PMC), the
teaching module. Not read: Clark and Graybiel 1949, the NTSB's full report. The expected
values are the sources' numbers or their formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import somatogravic_illusion as engine

_MODULE = "https://www.polyu.edu.hk/aae/AAEVirtualLab/modules/spatial-disorientation/somatogravic.html"
_MODULE_CITE = (
    "K. K. H. Ng, “Speeding up feels like climbing”, Spatial Disorientation, a teaching module, "
    "The Hong Kong Polytechnic University (2026)"
)

_CENTRIFUGE = Source(
    cite="E. L. Groen, T. K. Clark, M. M. J. Houben, J. E. Bos, R. J. Mumaw, “Objective Evaluation of the Somatogravic "
    "Illusion from Flight Data of an Airplane Accident”, Safety 2022, 8, 85, §1",
    url="https://doi.org/10.3390/safety8040085",
    quote="This resulted in a centripetal acceleration of 4.1 m/s2 corresponding to a tilt of the GIA vector of 22.5 deg. "
    "All subjects experienced the somatogravic illusion with an average magnitude that was about equal to the tilt of "
    "the GIA vector and a standard deviation of about 8 deg.",
)
_ASTRONAUTS = Source(
    cite="G. Clément, S. T. Moore, T. Raphan, B. Cohen, “Perception of tilt (somatogravic illusion) in response to "
    "sustained linear acceleration during space flight”, Exp. Brain Res. 2001, abstract",
    url="https://doi.org/10.1007/s002210100706",
    quote="Pre-flight centrifugation, producing linear accelerations of 0.5 g and 1 g along the Gy (interaural) axis, "
    "induced illusions of roll-tilt of 20 degrees and 34 degrees for gravito-inertial acceleration (GIA) vector tilts of "
    "27 degrees and 45 degrees , respectively.",
)
_TILT = Source(
    cite=_MODULE_CITE,
    url=_MODULE,
    quote="felt pull f = a − g (vectors); with a along a path inclined γ: f = (a cos γ, g + a sin γ); tilt β = "
    "atan2(a cos γ, g + a sin γ) → atan(a/g) in level flight",
)
_LAG = Source(
    cite=_MODULE_CITE,
    url=_MODULE,
    quote="felt pitch = real pitch + βfelt; dβfelt/dt = (β − βfelt)/τ (τ = how fast the illusion builds)",
)
_STRENGTH = Source(
    cite=_MODULE_CITE,
    url=_MODULE,
    quote="size of the pull |f|/g = √((a/g)² + 2(a/g) sin γ + 1); g = 9.80665 m/s²",
)
_TAU = Source(
    cite="B. J. Correia Grácio, K. N. de Winkel, E. L. Groen, M. Wentink, J. E. Bos, “The time constant of the "
    "somatogravic illusion”, Exp. Brain Res. 2013, abstract",
    url="https://doi.org/10.1007/s00221-012-3313-3",
    quote="Results showed that the time constant of the somatogravic illusion was on the order of two seconds, in "
    "contrast to the higher time constant found in fixed-radius centrifugation studies.",
)

#: The sources' numbers, written out again by hand.
_G = 9.80665
_TEN = math.radians(10)
_CENTRIFUGE_FLIGHT = engine.Flight(accel_ms2=4.1)
_HALF_G = engine.Flight(accel_ms2=0.5 * _G)
_CLIMB = engine.Flight(accel_ms2=2.0, pitch_deg=10.0)
_SHORT = engine.Flight(accel_ms2=2.0, push_s=2.0)
#: The start's push of 2 m/s², ten degrees nose down: gravity adds its share to the speeding up.
_DIVE = engine.Flight(accel_ms2=2.0 + _G * math.sin(_TEN), pitch_deg=-10.0)


def _setting(flight: engine.Flight) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "accel_ms2": flight.accel_ms2,
        "pitch_deg": flight.pitch_deg,
        "push_s": flight.push_s,
        "tau_s": flight.tau_s,
        "view": flight.view,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="centrifuge",
        unit="°",
        expected=lambda: 22.5,
        measured=lambda: engine.figures(_CENTRIFUGE_FLIGHT).vector_deg,
        # The source rounds both numbers: 4.1 m/s² gives 22.69°.
        tolerance=0.01,
        sources=(_CENTRIFUGE,),
        setting=_setting(_CENTRIFUGE_FLIGHT),
    ),
    Case(
        key="half_g",
        unit="°",
        expected=lambda: 27.0,
        measured=lambda: engine.figures(_HALF_G).vector_deg,
        # The source rounds to a degree: atan 0.5 = 26.57°.
        tolerance=0.02,
        sources=(_ASTRONAUTS,),
        setting=_setting(_HALF_G),
    ),
    Case(
        key="climb",
        unit="°",
        # 10° + atan2(2 · cos 10°, 9.80665 + 2 · sin 10°) = 20.97°.
        expected=lambda: 10 + math.degrees(math.atan2(2 * math.cos(_TEN), _G + 2 * math.sin(_TEN))),
        measured=lambda: engine.figures(_CLIMB).vector_deg,
        # The same angle by another road: only the last bits may differ. So below.
        tolerance=1e-9,
        sources=(_TILT, _LAG),
        setting=_setting(_CLIMB),
    ),
    Case(
        key="strength",
        unit="g",
        expected=lambda: math.sqrt((2 / _G) ** 2 + 2 * (2 / _G) * math.sin(_TEN) + 1),
        measured=lambda: engine.figures(_CLIMB).strength_g,
        tolerance=1e-9,
        sources=(_STRENGTH,),
        setting=_setting(_CLIMB),
    ),
    Case(
        key="delay",
        unit="°",
        # After one τ all but 1/e of atan(2/9.80665) = 11.53° is there: 7.29°.
        expected=lambda: (1 - 1 / math.e) * math.degrees(math.atan(2 / _G)),
        measured=lambda: engine.figures(_SHORT).felt_end_deg,
        tolerance=1e-9,
        sources=(_LAG, _TAU),
        derived=True,
        setting=_setting(_SHORT),
    ),
    Case(
        key="dive",
        unit="°",
        # atan(2 / (9.80665 · cos 10°)) = 11.70°, the nose 10° down.
        expected=lambda: math.degrees(math.atan(2 / (_G * math.cos(_TEN)))),
        measured=lambda: engine.figures(_DIVE).vector_deg,
        tolerance=1e-9,
        sources=(_TILT,),
        derived=True,
        setting=_setting(_DIVE),
    ),
)
