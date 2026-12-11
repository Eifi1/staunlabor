"""The millstone in a circle, checked: the wheel's spin against rolling without
slipping, its extra push against Magnus's ``N/G = r·ψ̇²/(2g)`` at his own
example and for a ring, the turn that doubles its weight against Dourmashkin's
grain mill, the hinge's hold down against ``τ = Ω × L`` over the lever, and the
axle's pull to the middle against the centripetal force.

What is measured is what the page shows: the engine's figures (``figures``)
for the mill the case sets. The expected values are worked here from the
sources' formulas, the wheel's moment of inertia from the solid cylinder's and
the loop's, not from the engine's ``SPIN_SHARE``.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import edge_mill as engine

_DOURMASHKIN = (
    "P. Dourmashkin, LibreTexts, Classical Mechanics (MIT 8.01), §22.4 Worked Examples, Example 22.5 Grain Mill"
)
_WORKED = (
    "https://phys.libretexts.org/Bookshelves/Classical_Mechanics/Classical_Mechanics_(Dourmashkin)/"
    "22%3A_Three_Dimensional_Rotations_and_Gyroscopes/22.04%3A_Worked_Examples"
)

_ROLLING = Source(
    cite=f"{_DOURMASHKIN}, Eqs. 22.4.20–22.4.22",
    url=_WORKED,
    quote="For rolling without slipping, the speed of the center of mass of the wheel is related to the angular spin "
    "speed by v_cm = bω Also the speed of the center of mass is related to the angular speed about the vertical axis "
    "associated with the circular motion of the center of mass by v_cm = RΩ Therefore equating Equations (22.4.20) "
    "and (22.4.21) we have that ω = ΩR/b",
)
_TWICE = Source(
    cite=f"{_DOURMASHKIN}, Eqs. 22.4.31–22.4.32",
    url=_WORKED,
    quote="The wheel pushes down on the lower millstone with a force equal to twice its weight (normal force). … "
    "Assuming a uniform millwheel, I_cm = (1/2)Mb², … mgR(−θ̂) = (1/2)Ω²mRb(−θ̂) We can now solve Equation "
    "(22.4.31) for the angular speed about the vertical axis Ω = √(2g/b)",
)
_HINGE = Source(
    cite=f"{_DOURMASHKIN}, the hinge at P",
    url=_WORKED,
    quote="The joint (or hinge) at point P therefore must exert a force F_H,A on the end of the axle that has two "
    "components, an inward force F₂ to maintain the circular motion and a downward force F₁ to reflect that the "
    "upward normal force is larger in magnitude than the weight (Figure 22.26). … About point P, F_HA exerts no "
    "torque.",
)
_MAGNUS = Source(
    cite="Wikipedia (deutsch), „Kurvenkreisel“, Abschnitt Kollermühle, nach K. Magnus, Kreisel (1971), S. 98",
    url="https://de.wikipedia.org/wiki/Kurvenkreisel#Kollermühle",
    quote="Bei θ = π⁄2 = 90° und R sin(θ_k) = √(R² − r²) ist wie beim Umlauf auf einem Meridian N = Cψ̇²/r Bei "
    "einem Vollzylinder mit Gewichtskraft G = mg, die sich aus der Masse m und der Schwerebeschleunigung g "
    "zusammensetzt, ist C = mr²/2 = Gr²/(2g). Somit resultiert N/G = r/(2g) ψ̇² Das Verhältnis von Anpressdruck zur "
    "Gewichtskraft ist vom Radius R unabhängig. Bei r = 0,2 m und einer Drehzahl von 100/min übersteigt die "
    "Normalkraft N bereits die Gewichtskraft.",
)
_LOOP = Source(
    cite="Wikipedia, “List of moments of inertia”, thin circular loop",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin circular loop of radius r and mass m. I_z = m r² I_x = I_y = ½ m r²",
)
_CYLINDER = Source(
    cite="Wikipedia, “List of moments of inertia”, solid cylinder",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid cylinder of radius r, height h and mass m. I_z = ½ m r² I_x = I_y = (1/12) m (3r² + h²)",
)
_TORQUE = Source(
    cite="J. Tatum, LibreTexts, Classical Mechanics, §4.10 The Top, Eq. 4.10.29",
    url="https://phys.libretexts.org/Bookshelves/Classical_Mechanics/Classical_Mechanics_(Tatum)/"
    "04%3A_Rigid_Body_Rotation/4.10%3A_The_Top",
    quote="The tip of the angular momentum vector is moving in a small circle of radius L sin θ. We therefore see "
    "that τ = ΩL sin θ. Further, τ is perpendicular to both Ω and L. Therefore, in vector notation, τ = Ω × L "
    "(4.10.29)",
)
_CENTRIPETAL = Source(
    cite="OpenStax, University Physics Volume 1, §6.3 Centripetal Force, Eq. 6.3",
    url="https://openstax.org/books/university-physics-volume-1/pages/6-3-centripetal-force",
    quote="Thus, the magnitude of centripetal force F_c is F_c = m a_c. By substituting the expressions for "
    "centripetal acceleration a_c (a_c = v²/r; a_c = rω²), we get two expressions for the centripetal force F_c in "
    "terms of mass, velocity, angular velocity, and radius of curvature: F_c = m v²/r; F_c = m r ω². (6.3)",
)

#: The page's mill: a stone disc of 50 cm and a tonne, 80 cm from the shaft,
#: 30 turns a minute.
_MILL = engine.Mill()
#: Magnus's example: a wheel of 20 cm at 100 turns a minute.
_MAGNUS_MILL = replace(_MILL, radius_m=0.2, rpm=100.0)
_RING = replace(_MILL, shape="ring")


def _turn(mill: engine.Mill) -> float:
    """``Ω``: turns a minute in radians a second."""
    return 2 * math.pi * mill.rpm / 60


def _spin_hand(mill: engine.Mill) -> float:
    """``ω = Ω·R/b``, ``b`` the wheel's radius, ``R`` the circle its middle runs on."""
    return _turn(mill) * mill.track_m / mill.radius_m


def _cylinder(mill: engine.Mill) -> float:
    """``I_z = ½·m·r²`` of the solid cylinder, about its axle."""
    return mill.mass_kg * mill.radius_m**2 / 2


def _twice_hand() -> float:
    """``Ω = √(2g/b)``, in turns a minute."""
    return math.sqrt(2 * G / _MILL.radius_m) * 60 / (2 * math.pi)


def _over_weight(mill: engine.Mill) -> float:
    """What the page shows beyond the weight, as a share of it: ``ΔN/(m·g)``."""
    f = engine.figures(mill)
    return f.extra_n / f.weight_n


def _setting(mill: engine.Mill) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole mill, its turn included."""
    return asdict(mill)


CASES: tuple[Case, ...] = (
    Case(
        key="spin",
        unit="1/s",
        expected=lambda: _spin_hand(_MILL),
        measured=lambda: engine.figures(_MILL).spin_rad_s,
        tolerance=1e-12,
        sources=(_ROLLING,),
        setting=_setting(_MILL),
    ),
    Case(
        key="magnus",
        unit="",
        # Magnus's ``N`` is the push the gyroscope adds, against the weight ``G``.
        expected=lambda: _MAGNUS_MILL.radius_m * _turn(_MAGNUS_MILL) ** 2 / (2 * G),
        measured=lambda: _over_weight(_MAGNUS_MILL),
        tolerance=1e-12,
        sources=(_MAGNUS,),
        setting=_setting(_MAGNUS_MILL),
    ),
    Case(
        key="twice",
        unit="1/min",
        expected=_twice_hand,
        measured=lambda: engine.figures(_MILL).twice_rpm,
        tolerance=1e-12,
        sources=(_TWICE,),
        setting=_setting(replace(_MILL, rpm=_twice_hand())),
    ),
    Case(
        key="ring",
        unit="",
        # ``N = C·ψ̇²/r`` with the loop's ``C = m·r²``, over ``G = m·g``.
        expected=lambda: _RING.mass_kg * _RING.radius_m**2 * _turn(_RING) ** 2 / _RING.radius_m / (_RING.mass_kg * G),
        measured=lambda: _over_weight(_RING),
        tolerance=1e-12,
        sources=(_MAGNUS, _LOOP),
        derived=True,
        setting=_setting(_RING),
    ),
    Case(
        key="couple",
        unit="N",
        # ``τ = Ω·L`` about the hinge, ``L = I·ω`` of the cylinder, at the lever ``R``.
        expected=lambda: _turn(_MILL) * _cylinder(_MILL) * _spin_hand(_MILL) / _MILL.track_m,
        measured=lambda: engine.figures(_MILL).extra_n,
        tolerance=1e-12,
        sources=(_TORQUE, _HINGE, _CYLINDER, _ROLLING),
        derived=True,
        setting=_setting(_MILL),
    ),
    Case(
        key="pull",
        unit="N",
        expected=lambda: _MILL.mass_kg * _MILL.track_m * _turn(_MILL) ** 2,
        measured=lambda: engine.figures(_MILL).pull_n,
        tolerance=1e-12,
        sources=(_CENTRIPETAL,),
        setting=_setting(_MILL),
    ),
)
