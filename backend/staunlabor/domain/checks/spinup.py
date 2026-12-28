"""Half of it stays in the rubbing, checked: a textbook's two flywheels (their common speed and the share lost), a machine
design lecture's time and heat of a clutch that takes hold, and the friction torque of two full discs (all sourced); the heat
of two discs that turn against each other, from the formula for bodies that stick together after a collision (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import disc_coupling as engine

_BOOK = "https://openstax.org/books/university-physics-volume-1/pages/11-3-conservation-of-angular-momentum"
_FLYWHEELS = Source(
    cite="OpenStax, University Physics Volume 1, § 11.3, Example “Coupled Flywheels”",
    url=_BOOK,
    quote="A flywheel rotates without friction at an angular velocity ω0=600rev/min on a frictionless, vertical shaft of "
    "negligible rotational inertia. A second flywheel, which is at rest and has a moment of inertia three times that of the "
    "rotating flywheel, is dropped onto it",
)
_LOST = Source(
    cite="OpenStax, University Physics Volume 1, § 11.3, Example “Coupled Flywheels”, solution",
    url=_BOOK,
    quote="Thus, 3/4 of the initial kinetic energy is lost to the coupling of the two flywheels.",
)
_LECTURE = "https://archive.nptel.ac.in/content/storage2/courses/112106137/pdf/3_6.pdf"
_TIME = Source(
    cite="K. Gopinath and M. M. Mayuram, “Machine Design II”, Indian Institute of Technology Madras, “Energy considerations”",
    url=_LECTURE,
    quote="The clutch or brake operation is completed at the instance in which the two angular velocities θ1 and θ2 become "
    "equal. Let the time required for the entire operation be t1",
)
_HEAT = Source(
    cite="K. Gopinath and M. M. Mayuram, “Machine Design II”, Indian Institute of Technology Madras, “Energy considerations”",
    url=_LECTURE,
    quote="Thus the energy absorbed during clutch slip is a function of the magnitude of the inertia and the angular velocities only.",
)
_GRIP = Source(
    cite="K. Gopinath and M. M. Mayuram, “Machine Design II”, Indian Institute of Technology Madras, worked out example 1",
    url=_LECTURE,
    quote="The coefficient of friction is 0.25",
)
_FACES = Source(
    cite="Mechanics Map (Pennsylvania State University), “Disc Friction”, solid circular contact area",
    url="https://mechanicsmap.psu.edu/websites/7_friction/7-6_disc_friction/discfriction.html",
    quote="In cases where we have a solid circular contact area such as with a solid circular shaft in an end bearing … we "
    "simply set the inner radius to zero and we can simplify the formula.",
)
_STICK = Source(
    cite="Wikipedia, “Inelastic collision”, § Perfectly inelastic collision",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote="The reduction of total kinetic energy is equal to the total kinetic energy before the collision in a center of "
    "momentum frame with respect to the system of two particles",
)
_DISC = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin, solid disk of radius r and mass m.",
)

#: The first disc has 2 kg: 6 kg are three times its inertia.
_THREE = engine.Discs(second_kg=6.0)
_FIRM = engine.Discs(press_n=40.0)
_HALFWAY = engine.Discs(second_rpm=300.0)
_AGAINST = engine.Discs(second_rpm=-600.0)
#: ½ · 2 kg · (0.15 m)².
_INERTIA = 0.0225

CASES: tuple[Case, ...] = (
    Case(
        key="common",
        unit="1/min",
        expected=lambda: 150.0,
        measured=lambda: engine.outcome(_THREE).common_rpm,
        tolerance=1e-9,
        sources=(_FLYWHEELS, _DISC),
        setting=dict(asdict(_THREE)),
    ),
    Case(
        key="lost",
        unit="",
        expected=lambda: 0.75,
        measured=lambda: engine.outcome(_THREE).share,
        tolerance=1e-9,
        sources=(_LOST,),
        setting=dict(asdict(_THREE)),
    ),
    Case(
        key="time",
        unit="s",
        # 40 N give 1 N·m; 600 turns a minute are 20π rad/s.
        expected=lambda: _INERTIA * _INERTIA * 20 * math.pi / (1.0 * 2 * _INERTIA),
        measured=lambda: engine.outcome(_FIRM).time_s,
        tolerance=1e-9,
        sources=(_TIME, _DISC),
        setting=dict(asdict(_FIRM)),
    ),
    Case(
        key="heat",
        unit="J",
        # 300 turns a minute between them are 10π rad/s.
        expected=lambda: _INERTIA * _INERTIA * (10 * math.pi) ** 2 / (2 * 2 * _INERTIA),
        measured=lambda: engine.outcome(_HALFWAY).heat_j,
        tolerance=1e-9,
        sources=(_HEAT, _DISC),
        setting=dict(asdict(_HALFWAY)),
    ),
    Case(
        key="torque",
        unit="N·m",
        expected=lambda: 2 / 3 * 0.25 * 20 * 0.15,
        measured=lambda: engine.outcome(engine.Discs()).torque_nm,
        tolerance=1e-9,
        sources=(_FACES, _GRIP),
        setting=dict(asdict(engine.Discs())),
    ),
    Case(
        key="against",
        unit="J",
        # Moments of inertia for masses, turning speeds for speeds: 1200 turns a minute between them, 40π rad/s.
        expected=lambda: 0.5 * _INERTIA / 2 * (40 * math.pi) ** 2,
        measured=lambda: engine.outcome(_AGAINST).heat_j,
        tolerance=1e-9,
        sources=(_STICK, _DISC),
        setting=dict(asdict(_AGAINST)),
        derived=True,
    ),
)
