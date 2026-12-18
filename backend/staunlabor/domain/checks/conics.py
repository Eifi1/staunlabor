"""Conic sections of light, checked: the circle's radius straight across the
cone; the ellipse's focus-to-directrix ratio against the eccentricity
``cos β/cos α`` and its sum of focal distances against ``2a`` from the
vertices' formula; the parabola's vertex and its focus against the German
Wikipedia's direct derivation from the cone; and the hyperbola's difference of
focal distances against ``2a``.

The plan's references were written from memory. Dandelin's memoir (Nouveaux
mémoires de l'Académie royale de Bruxelles 2, 1822, 171–200) could not be read:
the Biodiversity Heritage Library refuses automated reads and no other copy was
found. Hilbert and Cohn-Vossen's *Anschauliche Geometrie* is online only as a
loan. The cases quote Wikipedia instead: the English "Conic section" (its
``e = cos α/cos β`` names the angles the other way round), "Dandelin spheres",
"Ellipse", "Hyperbola" and "Parabola", and the German "Kegelschnitt" and
"Dandelinsche Kugel", whose direct derivation names them as the page does.

What is measured is what the page draws: where the beam meets the screen
(:func:`spot`, through :func:`at_spot`), Dandelin's spheres' foci and
directrices (:func:`spheres`) and the vertices (:func:`vertices`). The
expected values are the sources' closed forms worked by hand from the angles
and the distance written out again here, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import laser_conics as engine

_URL_CONIC = "https://en.wikipedia.org/wiki/Conic_section"
_URL_DANDELIN = "https://en.wikipedia.org/wiki/Dandelin_spheres"
_URL_KEGEL = "https://de.wikipedia.org/wiki/Kegelschnitt"
_URL_KUGEL = "https://de.wikipedia.org/wiki/Dandelinsche_Kugel"

_ECCENTRICITY = Source(
    cite="Wikipedia, “Conic section”, §Eccentricity, focus and directrix (citing Thomas & Finney 1979, p. 434)",
    url=_URL_CONIC,
    quote="Alternatively, one can define a conic section purely in terms of plane geometry: it is the locus of all "
    "points P whose distance to a fixed point F (called the focus) is a constant multiple e (called the "
    "eccentricity) of the distance from P to a fixed line L (called the directrix). … If the angle between the "
    "surface of the cone and its axis is β and the angle between the cutting plane and the axis is α, the "
    "eccentricity is e = cos α / cos β.",
)
_FOCI = Source(
    cite="Wikipedia, “Dandelin spheres”, introduction and §Proof of the focus-directrix property",
    url=_URL_DANDELIN,
    quote="The intersection of the cone and the plane is a conic section, and the point at which either sphere "
    "touches the plane is a focus of the conic section … Each Dandelin sphere intersects the cone at a circle; let "
    "both of these circles define their own planes. The intersections of these two parallel planes with the conic "
    "section's plane will be two parallel lines; these lines are the directrices of the conic section.",
)
_SUM = Source(
    cite="Wikipedia, “Dandelin spheres”, caption of the first figure",
    url=_URL_DANDELIN,
    quote="For a point P on the ellipse, the tangent segments PF1 and PF2 can each be reflected to other tangents of "
    "equal length, PF1 = PP1 and PF2 = PP2, with PP1 and PP2 colinear along the ray SP. Their combined length "
    "P1P + PP2 = P1P2 = L is the distance between circles k1 and k2, and is independent of the choice of P; thus "
    "any point on the ellipse has PF1 + PF2 = L.",
)
_ELLIPSE = Source(
    cite="Wikipedia, “Ellipse”, §Definition as locus of points",
    url="https://en.wikipedia.org/wiki/Ellipse",
    quote="Given two fixed points F1, F2 called the foci and a distance 2a which is greater than the distance between "
    "the foci, the ellipse is the set of points P such that the sum of the distances |PF1|, |PF2| is equal to 2a: "
    "E = {P ∈ ℝ² | |PF2| + |PF1| = 2a}. … The major axis intersects the ellipse at two vertices V1, V2, which have "
    "distance a to the center.",
)
_HYPERBOLA = Source(
    cite="Wikipedia, “Hyperbola”, §As locus of points",
    url="https://en.wikipedia.org/wiki/Hyperbola",
    quote="A hyperbola is a set of points, such that for any point P of the set, the absolute difference of the "
    "distances |PF1|, |PF2| to two fixed points F1, F2 (the foci) is constant, usually denoted by 2a, a > 0: "
    "H = {P : ||PF2| − |PF1|| = 2a}. … The line through the foci is called the major axis. It contains the "
    "vertices V1, V2, which have distance a to the center.",
)
_KUGEL_HYPERBEL = Source(
    cite="Wikipedia (de), „Dandelinsche Kugel“, §Hyperbel und Dandelinsche Kugeln",
    url=_URL_KUGEL,
    quote="Die Dandelin-Kugeln befinden sich nun auf beiden Seiten der Spitze S des Doppelkegels. … Für die Differenz "
    "der Brennpunktabstände kann nun gefolgert werden: |PF₁ − PF₂| = |PP₁ − PP₂| = P₁P₂ (konstant). Damit ist "
    "gezeigt, dass für eine Hyperbel die Differenz der Brennpunktabstände konstant ist.",
)
_FRAME = Source(
    cite="Wikipedia (de), „Kegelschnitt“, §Direkte Herleitung einer Kegelschnittgleichung",
    url=_URL_KEGEL,
    quote="Der (Doppel-)Kegel ist durch den Ortsvektor s der Spitze S, den Achseneinheitsvektor a und den halben "
    "Öffnungswinkel α gegeben. Der Winkel zwischen der Ebene des Kegelschnitts und der Kegelachse wird mit β "
    "bezeichnet, der Abstand zwischen Kegelspitze und Ebene mit s_z. … Als vorläufiger Ursprung O dient der "
    "Fußpunkt des Lotes von der Kegelspitze S auf die Ebene. Der Schnittpunkt von Kegelachse und Ebene soll auf der "
    "positiven x-Achse liegen … s = (0, 0, s_z) und a = (cos β, 0, −sin β).",
)
_VERTICES = Source(
    cite="Wikipedia (de), „Kegelschnitt“, §Direkte Herleitung einer Kegelschnittgleichung",
    url=_URL_KEGEL,
    quote="Um die x-Koordinaten der Hauptscheitel zu erhalten, setzt man die rechte Seite gleich null und löst nach x "
    "auf. Im Falle einer Ellipse oder Hyperbel (α ≠ β) ergibt sich eine quadratische Gleichung mit den Lösungen "
    "x₁,₂ = s_z (cos β sin β ± cos α sin α)/(cos²α − cos²β). Im Falle einer Parabel (α = β) ist die Gleichung "
    "linear mit der Lösung x_S = s_z/tan(2α).",
)
_VERTEX_EQUATION = Source(
    cite="Wikipedia (de), „Kegelschnitt“, §Direkte Herleitung einer Kegelschnittgleichung und "
    "§Scheitelgleichung eines regulären Kegelschnitts",
    url=_URL_KEGEL,
    quote="Setzt man hier ε = cos β/cos α und p = s_z tan α, so ergibt sich die Scheitelgleichung "
    "y² = (ε² − 1) x′² + 2p x′. … Im Fall einer Parabel ist (p/2,0) der Brennpunkt. Für den Kreis (mit ε = 0) "
    "liegt der Mittelpunkt bei (p,0) und der Radius ist p.",
)
_CIRCLE = Source(
    cite="Wikipedia (de), „Kegelschnitt“, §Reguläre Kegelschnitte",
    url=_URL_KEGEL,
    quote="Wichtiger Spezialfall: Bei einem Schnittwinkel β = 90° ist die Ellipse ein Kreis. … Sind die beiden "
    "genannten Winkel gleich groß (β = α), so ist die Schnittkurve eine Parabel.",
)

#: The page's cone and screen, written out again from the page's words, not
#: taken from the engine: the beam 30° from the axis, the screen's axle 1 m
#: from the laser; the screen at 60° (an ellipse), 90° (a circle), 30° (a
#: parabola) or 20° (a hyperbola) to the axis.
_ALPHA = math.radians(30.0)
_D_M = 1.0
_ELLIPSE_DEG = 60.0
_CIRCLE_DEG = 90.0
_PARABOLA_DEG = 30.0
_HYPERBOLA_DEG = 20.0
#: Where the beam is stopped for a case: a quarter turn, straight up, and a
#: third of a turn from the screen's far end.
_QUARTER = 90.0
_THIRD = 120.0


def _s_z(beta_deg: float) -> float:
    """The source's ``s_z``, the laser's distance from the screen's plane:
    the axle is ``D`` along the axis, which meets the plane at ``β``."""
    return _D_M * math.sin(math.radians(beta_deg))


def _two_a(beta_deg: float) -> float:
    """``|x₁ − x₂| = 2·s_z·cos α·sin α/|cos²α − cos²β|``, the source's two
    vertices apart."""
    b = math.radians(beta_deg)
    return 2 * _s_z(beta_deg) * math.cos(_ALPHA) * math.sin(_ALPHA) / abs(math.cos(_ALPHA) ** 2 - math.cos(b) ** 2)


def _setting(beta_deg: float, turn_deg: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's cone and axle, the screen
    at ``beta_deg``; given ``turn_deg``, the beam stopped there."""
    out: dict[str, float | str] = {"half_angle_deg": 30.0, "tilt_deg": beta_deg, "distance_m": _D_M}
    if turn_deg is not None:
        out["turn_deg"] = turn_deg
    return out


def _at(beta_deg: float, turn_deg: float) -> engine.SpotFigures:
    found = engine.at_spot(engine.Setup(tilt_deg=beta_deg), math.radians(turn_deg))
    assert found is not None, "the case's beam meets the screen"
    return found


def _parabola() -> engine.ConicsFigures:
    return engine.figures(engine.Setup(tilt_deg=_PARABOLA_DEG))


def _ratio() -> float:
    found = _at(_ELLIPSE_DEG, _QUARTER).ratio
    assert found is not None, "an ellipse has a directrix"
    return found


def _focal(beta_deg: float) -> float:
    found = _at(beta_deg, _THIRD).focal_m
    assert found is not None, "an ellipse and a hyperbola have two foci"
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="circle",
        unit="m",
        # p = s_z·tan α = 1 m · sin 90° · tan 30° = 0.57735 m.
        expected=lambda: _s_z(_CIRCLE_DEG) * math.tan(_ALPHA),
        measured=lambda: _at(_CIRCLE_DEG, _THIRD).to_foci_m[0],
        # Closed forms on both sides: only the last bits of a sine and a square root.
        tolerance=1e-12,
        sources=(_CIRCLE, _VERTEX_EQUATION, _FOCI),
        setting=_setting(_CIRCLE_DEG, _THIRD),
    ),
    Case(
        key="eccentricity",
        unit="",
        # cos 60°/cos 30° = 0.5/0.86603 = 0.57735 (the source's α and β swapped).
        expected=lambda: math.cos(math.radians(_ELLIPSE_DEG)) / math.cos(_ALPHA),
        measured=_ratio,
        tolerance=1e-12,
        sources=(_ECCENTRICITY, _FOCI, _VERTEX_EQUATION),
        setting=_setting(_ELLIPSE_DEG, _QUARTER),
    ),
    Case(
        key="focal_sum",
        unit="m",
        # 2 · 0.86603 · 0.86603 · 0.5/(0.75 − 0.25) = 1.5 m.
        expected=lambda: _two_a(_ELLIPSE_DEG),
        measured=lambda: _focal(_ELLIPSE_DEG),
        tolerance=1e-12,
        sources=(_SUM, _ELLIPSE, _VERTICES, _FRAME),
        setting=_setting(_ELLIPSE_DEG, _THIRD),
    ),
    Case(
        key="parabola_vertex",
        unit="m",
        # x_S = s_z/tan 2α = 0.5/1.73205 = 0.28868 m from the foot of the
        # perpendicular, which lies D·cos β = 0.86603 m before the axle:
        # −0.57735 m from it.
        expected=lambda: _s_z(_PARABOLA_DEG) / math.tan(2 * _ALPHA) - _D_M * math.cos(math.radians(_PARABOLA_DEG)),
        measured=lambda: _parabola().near_vertex_m,
        tolerance=1e-12,
        sources=(_CIRCLE, _VERTICES, _FRAME),
        setting=_setting(_PARABOLA_DEG),
    ),
    Case(
        key="parabola_focus",
        unit="m",
        # p/2 = s_z·tan α/2 = 0.5 · 0.57735/2 = 0.14434 m beyond the vertex.
        expected=lambda: _s_z(_PARABOLA_DEG) * math.tan(_ALPHA) / 2,
        measured=lambda: _parabola().foci_m[0] - _parabola().near_vertex_m,
        tolerance=1e-12,
        sources=(_VERTEX_EQUATION, _FOCI),
        setting=_setting(_PARABOLA_DEG),
    ),
    Case(
        key="hyperbola",
        unit="m",
        # 2 · 0.34202 · 0.86603 · 0.5/|0.75 − 0.88302| = 2.22668 m.
        expected=lambda: _two_a(_HYPERBOLA_DEG),
        measured=lambda: _focal(_HYPERBOLA_DEG),
        tolerance=1e-12,
        sources=(_KUGEL_HYPERBEL, _HYPERBOLA, _VERTICES, _FRAME),
        setting=_setting(_HYPERBOLA_DEG, _THIRD),
    ),
)
