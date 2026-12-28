"""The joint that jerks, checked: the fastest turning behind one joint, the bend for a permitted swing and the greatest acceleration, each
against a worked example; two joints that cancel (Mills on Hooke; Wikipedia); two that add up, against a joint of 60°; and, derived, the
greatest lead."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import universal_joint as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/Universal_joint"
_LECTURE = "https://uomustansiriyah.edu.iq/media/lectures/5/5_2021_12_11!08_27_23_PM.pdf"
_LECTURE_CITE = "Mustansiriyah University, Baghdad, “Universal joint” (lecture notes, 2021)"
_HANDBOOK = Source(
    cite="Mechanical Design Handbook, “Flexible Couplings & Universal Joint Design”",
    url="https://mechanical-design-handbook.blogspot.com/2007/09/flexible-couplings-and-universal-joint.html",
    quote="Drive shaft rotates at 100 RPM with a shaft angle of 25°. Max Speed: 100 × sec(25°) ≈ 110.34 RPM",
)
_PERMITTED = Source(
    cite=f"{_LECTURE_CITE}, example 2 (its answer: 19.64°)",
    url=_LECTURE,
    quote="If the total permissible variation in speed of the driven shaft is not to exceed ± 6% of the mean speed, find the greatest "
    "permissible angle between the centre lines of the shafts.",
)
_FLYWHEEL = Source(
    cite=f"{_LECTURE_CITE}, example 1 (its answer: 3080.29 rad/s²)",
    url=_LECTURE,
    quote="The driving shaft runs at a uniform speed of 1500 r.p.m. The driven shaft carries a flywheel of mass 12 kg and 100 mm radius of "
    "gyration. Find the maximum angular acceleration of the driven shaft and the maximum torque required.",
)
_DOUBLE = Source(
    cite="Wikipedia, “Universal joint”, section “Double Cardan shaft”",
    url=_WIKIPEDIA,
    quote="the angular velocity of the driven shaft will match that of the driving shaft, provided that both the driving shaft and the "
    "driven shaft are at equal angles with respect to the intermediate shaft (but not necessarily in the same plane) and that the two "
    "universal joints are 90 degrees out of phase.",
)
_HOOKE = Source(
    cite="A. Mills, “Robert Hooke’s ‘universal joint’ and its application to sundials and the sundial-clock”, "
    "Notes Rec. R. Soc. 61 (2007) 219-236, abstract",
    url="https://doi.org/10.1098/rsnr.2006.0172",
    quote="With appropriate setting of phase and shaft angles this ‘double Hooke's joint’ could annul the variable output velocity "
    "characteristic of the single universal.",
)
_SIXTY = Source(
    cite="Wikipedia (German), “Kreuzgelenk”, on the figure of the speeds",
    url="https://de.wikipedia.org/wiki/Kreuzgelenk",
    quote="dass die Geschwindigkeit der Abgangswelle während einer Umdrehung zweimal auf das Doppelte der Geschwindigkeit der Eingangswelle "
    "beschleunigt und zweimal wieder auf die Hälfte abgebremst wird, wenn das Gelenk stark abgewinkelt ist (hier um 60°).",
)
_ANGLES = Source(
    cite="H. Stachel, “Gleichlauf-Kugelgelenke”, Institut für Geometrie, TU Wien, equation (2)",
    url="https://www.geometrie.tuwien.ac.at/stachel/087_Gleichlauf.pdf",
    quote="Bei β […] ≠ 0° ist die Bewegungsübertragung mittels eines Kreuzgelenkes ungleichförmig, denn für entsprechende Drehwinkel […] gilt "
    "die Gleichung tan ϕ20 = 1/cos β · tan ϕ10",
)

_SLOW = engine.Setup(first_deg=25.0, second_deg=0.0, rpm=100.0)
_SWING = engine.Setup(first_deg=19.64, second_deg=0.0, rpm=500.0)
_FAST = engine.Setup(first_deg=20.0, second_deg=20.0, rpm=1500.0)
_CROSSED = engine.Setup(first_deg=45.0, second_deg=45.0, twist_deg=90.0)
_PAGE = engine.Setup()


def _swing_pct() -> float:
    f = engine.figures(_SWING)
    return 100 * (f.middle_high - f.middle_low) / _SWING.rpm


def _greatest_lead_deg() -> float:
    """``tan φ = tan θ/cos β`` where both shafts turn equally fast: ``tan θ`` is the root of ``cos β`` and ``φ`` its complement."""
    return 90 - 2 * math.degrees(math.atan(math.sqrt(math.cos(math.radians(_PAGE.first_deg)))))


CASES: tuple[Case, ...] = (
    Case(
        key="faster",
        unit="1/min",
        expected=lambda: 110.34,
        measured=lambda: engine.figures(_SLOW).middle_high,
        tolerance=1e-4,
        sources=(_HANDBOOK,),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="permitted",
        unit="%",
        expected=lambda: 12,
        measured=_swing_pct,
        # The angle is rounded to a hundredth of a degree, the cosine before it to four digits.
        tolerance=2e-3,
        sources=(_PERMITTED,),
        setting=dict(asdict(_SWING)),
    ),
    Case(
        key="flywheel",
        unit="rad/s²",
        expected=lambda: 3080.29,
        measured=lambda: engine.figures(_FAST).middle_rad_s2,
        # The example takes 157 rad/s for 1500 1/min.
        tolerance=2e-3,
        sources=(_FLYWHEEL,),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="double",
        unit="1/min",
        expected=lambda: 1500,
        measured=lambda: engine.figures(_FAST).last_high,
        tolerance=1e-9,
        sources=(_DOUBLE, _HOOKE),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="crossed",
        unit="1/min",
        # A single joint of 60° doubles the 1000 1/min; two of 45° against each other must too: cos² 45° = cos 60°.
        expected=lambda: 2 * _CROSSED.rpm,
        measured=lambda: engine.figures(_CROSSED).last_high,
        tolerance=1e-9,
        sources=(_SIXTY,),
        setting=dict(asdict(_CROSSED)),
        derived=True,
    ),
    Case(
        key="lead",
        unit="°",
        expected=_greatest_lead_deg,
        measured=lambda: engine.figures(_PAGE).middle_lead_deg,
        tolerance=1e-9,
        sources=(_ANGLES,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
