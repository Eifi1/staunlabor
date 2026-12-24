"""The Earth on a flat sheet: three world maps, a coastline moved about them, and a flight (the page ``worldmap``).

A map is a rule that gives every place of a ball a place on a sheet. Three are here: Mercator's (Snyder 1987,
equations 7-1 and 7-2), the Equal Earth map (Šavrič, Patterson and Jenny 2018, as Wikipedia states it) and
Winkel's "tripel" of 1921 (Wikipedia). All three are for the same globe of radius 1, so their sizes compare.

What a map does to a small circle on the ball is Tissot's ellipse, from the rule's derivatives: by how much it
is stretched the most and the least, and which way (:func:`ellipse`). What it does to a whole coastline is
reckoned with the coastline itself (``map_outlines.py``): :func:`moved` slides it over the ball like a rigid
shell, north staying north at its centre, so its true size and shape never change, and :func:`figures` compares
the area drawn with the true one. :func:`flight` has the shortest way from Zurich to Los Angeles and the way of
constant compass course, which is straight on Mercator's map.

Left out: the Earth's flattening (a ball of 6371 km here), winds and air routes, small islands, and every bay
smaller than some 0.4 degrees.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.map_outlines import OUTLINES

MapName = Literal["mercator", "equal_earth", "winkel"]
Point = tuple[float, float]
Ring = list[Point]

MAPS: tuple[str, ...] = ("mercator", "equal_earth", "winkel")
#: The Earth as a ball, km.
EARTH_KM = 6371.0
#: The Equal Earth map's four numbers.
A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796
#: The width of Winkel's plain half: the cosine of its standard parallel.
WINKEL_COS = 2 / math.pi
#: Where the pieces' centres lie on the Earth, whole degrees east and north.
HOME: dict[str, Point] = {
    "greenland": (-42.0, 73.0),
    "africa": (19.0, 7.0),
    "south_america": (-60.0, -14.0),
    "australia": (134.0, -26.0),
}
#: How far south and north a piece's centre may go, so that all of it stays between 60° south and 84° north.
LAT_LIMITS: dict[str, Point] = {
    "greenland": (-47.0, 73.0),
    "africa": (-18.0, 58.0),
    "south_america": (-18.0, 59.0),
    "australia": (-47.0, 69.0),
}
#: The Mercator map's edges on the page, degrees: the poles would lie infinitely far out.
SOUTH_EDGE, NORTH_EDGE = -60.0, 84.0
#: Zurich's and Los Angeles's airports.
ZURICH: Point = (8 + 32 / 60 + 57 / 3600, 47 + 27 / 60 + 53 / 3600)
LOS_ANGELES: Point = (-(118 + 24 / 60 + 29 / 3600), 33 + 56 / 60 + 33 / 3600)
#: Below this angle the Winkel map's two quotients are taken from their series.
SMALL = 3e-3


def _check_map(name: str) -> None:
    if name not in MAPS:
        raise ValueError("the map is Mercator's, the Equal Earth map or Winkel's")


def _radians(lon_deg: float, lat_deg: float) -> Point:
    if not (math.isfinite(lon_deg) and abs(lat_deg) <= 89.9):
        raise ValueError("a place on the map: any longitude, a latitude within 89.9 degrees")
    return math.radians(lon_deg), math.radians(lat_deg)


def _winkel_parts(lam: float, phi: float) -> tuple[float, float]:
    """``α/sin α`` for ``cos α = cos φ · cos(λ/2)``, and its derivative by ``cos α``."""
    alpha = math.acos(max(-1.0, min(1.0, math.cos(phi) * math.cos(lam / 2))))
    if alpha < SMALL:
        return 1 + alpha * alpha / 6, -(1 / 3 + 2 * alpha * alpha / 15)
    sine = math.sin(alpha)
    return alpha / sine, -(sine - alpha * math.cos(alpha)) / sine**3


def project(name: MapName, lon_deg: float, lat_deg: float) -> Point:
    """The place on the sheet, right and up from its middle, in radii of the globe."""
    _check_map(name)
    lam, phi = _radians(lon_deg, lat_deg)
    if name == "mercator":
        return lam, math.asinh(math.tan(phi))
    if name == "equal_earth":
        t = math.asin(math.sqrt(3) / 2 * math.sin(phi))
        slope = 9 * A4 * t**8 + 7 * A3 * t**6 + 3 * A2 * t**2 + A1
        return 2 * math.sqrt(3) / 3 * lam * math.cos(t) / slope, A4 * t**9 + A3 * t**7 + A2 * t**3 + A1 * t
    g, _ = _winkel_parts(lam, phi)
    return (lam * WINKEL_COS + 2 * math.cos(phi) * math.sin(lam / 2) * g) / 2, (phi + math.sin(phi) * g) / 2


def slopes(name: MapName, lon_deg: float, lat_deg: float) -> tuple[float, float, float, float]:
    """``∂x/∂λ, ∂x/∂φ, ∂y/∂λ, ∂y/∂φ``."""
    _check_map(name)
    lam, phi = _radians(lon_deg, lat_deg)
    if name == "mercator":
        return 1.0, 0.0, 0.0, 1 / math.cos(phi)
    if name == "equal_earth":
        t = math.asin(math.sqrt(3) / 2 * math.sin(phi))
        turn = math.sqrt(3) / 2 * math.cos(phi) / math.cos(t)
        slope = 9 * A4 * t**8 + 7 * A3 * t**6 + 3 * A2 * t**2 + A1
        bend = 72 * A4 * t**7 + 42 * A3 * t**5 + 6 * A2 * t
        wide = 2 * math.sqrt(3) / 3
        x_t = wide * lam * (-math.sin(t) * slope - math.cos(t) * bend) / slope**2
        return wide * math.cos(t) / slope, x_t * turn, 0.0, slope * turn
    g, q = _winkel_parts(lam, phi)
    half = lam / 2
    c_lam, c_phi = -math.cos(phi) * math.sin(half) / 2, -math.sin(phi) * math.cos(half)
    x_lam = math.cos(phi) * math.cos(half) * g + 2 * math.cos(phi) * math.sin(half) * q * c_lam
    x_phi = -2 * math.sin(phi) * math.sin(half) * g + 2 * math.cos(phi) * math.sin(half) * q * c_phi
    y_lam = math.sin(phi) * q * c_lam
    y_phi = math.cos(phi) * g + math.sin(phi) * q * c_phi
    return (x_lam + WINKEL_COS) / 2, x_phi / 2, y_lam / 2, (y_phi + 1) / 2


@dataclass(frozen=True, slots=True)
class Ellipse:
    """What the map makes of a small circle: the longest and the shortest stretch, which way the longest
    points, degrees anticlockwise from the map's right, and how much the area grows."""

    long: float
    short: float
    tilt_deg: float
    area: float


def ellipse(name: MapName, lon_deg: float, lat_deg: float) -> Ellipse:
    """Tissot's ellipse at a place: the two singular values of the map's stretch there."""
    x_lam, x_phi, y_lam, y_phi = slopes(name, lon_deg, lat_deg)
    along = math.cos(math.radians(lat_deg))
    a, b, c, d = x_lam / along, x_phi, y_lam / along, y_phi
    even, odd = math.hypot((a + d) / 2, (c - b) / 2), math.hypot((a - d) / 2, (c + b) / 2)
    tilt = (math.atan2(c - b, a + d) + math.atan2(c + b, a - d)) / 2
    return Ellipse(even + odd, even - odd, math.degrees(tilt), a * d - b * c)


def _check_piece(piece: str) -> None:
    if piece not in OUTLINES:
        raise ValueError("the piece is Greenland, Africa, South America or Australia")


def _polar(piece: str) -> list[list[Point]]:
    """The coastline as seen from the piece's centre: distance and course from north, radians."""
    lam0, phi0 = _radians(*HOME[piece])
    rings = []
    for flat in OUTLINES[piece]:
        ring = []
        for lon, lat in zip(flat[::2], flat[1::2], strict=True):
            lam, phi = math.radians(lon) - lam0, math.radians(lat)
            east = math.cos(phi) * math.sin(lam)
            north = math.cos(phi0) * math.sin(phi) - math.sin(phi0) * math.cos(phi) * math.cos(lam)
            up = math.sin(phi0) * math.sin(phi) + math.cos(phi0) * math.cos(phi) * math.cos(lam)
            ring.append((math.atan2(math.hypot(east, north), up), math.atan2(east, north)))
        rings.append(ring)
    return rings


POLAR = {piece: _polar(piece) for piece in OUTLINES}


def moved(piece: str, lon_deg: float, lat_deg: float) -> list[Ring]:
    """The coastline with its centre at another place: every point keeps its distance and its course from
    there. Degrees; the longitude runs on past 180."""
    _check_piece(piece)
    south, north = LAT_LIMITS[piece]
    if not (math.isfinite(lon_deg) and south <= lat_deg <= north):
        raise ValueError(f"the piece's centre lies between {south:g} and {north:g} degrees of latitude")
    phi0 = math.radians(lat_deg)
    rings = []
    for ring in POLAR[piece]:
        there = []
        for far, course in ring:
            up = math.sin(phi0) * math.cos(far) + math.cos(phi0) * math.sin(far) * math.cos(course)
            aside = math.sin(far) * math.sin(course)
            ahead = math.cos(phi0) * math.cos(far) - math.sin(phi0) * math.sin(far) * math.cos(course)
            there.append(
                (lon_deg + math.degrees(math.atan2(aside, ahead)), math.degrees(math.asin(max(-1.0, min(1.0, up)))))
            )
        rings.append(there)
    return rings


def reach_deg(piece: str, lat_deg: float) -> float:
    """How far east or west the piece's centre may go at a latitude before a part leaves the map's side."""
    return 180.0 - max(abs(lon) for ring in moved(piece, 0.0, lat_deg) for lon, _ in ring)


def true_area_km2(piece: str) -> float:
    """The piece's area on the ball, millions of km²: triangles from its centre to every stretch of coast,
    ``tan(E/2) = t₁t₂ sin γ/(1 + t₁t₂ cos γ)`` with ``t = tan(distance/2)``."""
    _check_piece(piece)
    total = 0.0
    for ring in POLAR[piece]:
        excess = 0.0
        for (d1, c1), (d2, c2) in zip(ring, ring[1:] + ring[:1], strict=True):
            both = math.tan(d1 / 2) * math.tan(d2 / 2)
            excess += 2 * math.atan2(both * math.sin(c2 - c1), 1 + both * math.cos(c2 - c1))
        total += abs(excess)
    return total * EARTH_KM**2 / 1e6


def drawn_area_km2(name: MapName, piece: str, lon_deg: float, lat_deg: float) -> float:
    """The area the piece takes up on the map, measured with the scale of the map's globe, millions of km²."""
    total = 0.0
    for ring in moved(piece, lon_deg, lat_deg):
        flat = [project(name, lon, lat) for lon, lat in ring]
        total += abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(flat, flat[1:] + flat[:1], strict=True))) / 2
    return total * EARTH_KM**2 / 1e6


@dataclass(frozen=True, slots=True)
class Figures:
    """The piece's true and drawn area, millions of km², how many times too large it is drawn, how many of it
    fit into Africa in truth and on this map (Africa at home), and the ellipse at its centre."""

    true_km2: float
    drawn_km2: float
    growth: float
    africa_true: float
    africa_drawn: float
    centre: Ellipse


def figures(name: MapName, piece: str, lon_deg: float, lat_deg: float) -> Figures:
    _check_map(name)
    true, drawn = true_area_km2(piece), drawn_area_km2(name, piece, lon_deg, lat_deg)
    return Figures(
        true_km2=true,
        drawn_km2=drawn,
        growth=drawn / true,
        africa_true=true_area_km2("africa") / true,
        africa_drawn=drawn_area_km2(name, "africa", *HOME["africa"]) / drawn,
        centre=ellipse(name, lon_deg, lat_deg),
    )


@dataclass(frozen=True, slots=True)
class Flight:
    """The shortest way and the way of constant course: their lengths, km, and their places."""

    great_km: float
    rhumb_km: float
    great: Ring
    rhumb: Ring


def flight(steps: int) -> Flight:
    """Zurich to Los Angeles in ``steps`` equal steps, on the great circle (Snyder's 5-3a) and at one course."""
    if not 1 <= steps <= 1000:
        raise ValueError("a flight is drawn in 1 to 1000 steps")
    (lam1, phi1), (lam2, phi2) = _radians(*ZURICH), _radians(*LOS_ANGELES)
    half = math.sin((phi2 - phi1) / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin((lam2 - lam1) / 2) ** 2
    arc = 2 * math.asin(math.sqrt(half))
    psi1, psi2 = math.asinh(math.tan(phi1)), math.asinh(math.tan(phi2))
    course = math.atan2(lam2 - lam1, psi2 - psi1)
    great, rhumb = [], []
    for i in range(steps + 1):
        s = i / steps
        a, b = math.sin((1 - s) * arc) / math.sin(arc), math.sin(s * arc) / math.sin(arc)
        x = a * math.cos(phi1) * math.cos(lam1) + b * math.cos(phi2) * math.cos(lam2)
        y = a * math.cos(phi1) * math.sin(lam1) + b * math.cos(phi2) * math.sin(lam2)
        z = a * math.sin(phi1) + b * math.sin(phi2)
        great.append((math.degrees(math.atan2(y, x)), math.degrees(math.atan2(z, math.hypot(x, y)))))
        phi = phi1 + s * (phi2 - phi1)
        lam = lam1 + math.tan(course) * (math.asinh(math.tan(phi)) - psi1)
        rhumb.append((math.degrees(lam), math.degrees(phi)))
    return Flight(arc * EARTH_KM, abs((phi2 - phi1) / math.cos(course)) * EARTH_KM, great, rhumb)
