"""The bent electron beam: in a glass bulb a beam of electrons glows; between
two large coils it curls into a circle, more current a smaller one, more
voltage a larger one; turned, the bulb shows a helix; a magnet held to the
glass bends the beam, and turned round, the other way.

The exhibit is a fine-beam tube: a glass bulb with a little gas in it (Wikipedia
"Teltron tube": hydrogen at about 1 Pa) and an electron gun at its foot, its
beam made visible where the electrons strike the gas and make it glow. With
the coils off it runs straight across the bulb to the glass. A pair of
Helmholtz coils either side of the bulb makes an even field across it: the
beam curls into a closed circle that comes back to the gun.

**The gun** (:func:`speed_m_s`). Electrons leave the hot cathode with next to
no speed and are drawn through the anode's hole by the voltage ``U``:
``e·U = ½·m·v²``, so ``v = √(2·(e/m)·U)``. At 200 V that is 8 388 km/s, 2.8 %
of the speed of light: no relativity is needed, and with it the circle would
be 0.01 % larger (:func:`relativistic_excess`).

**The circle** (:func:`radius_m`, :func:`period_s`). The magnetic force
``F = −e·v × B`` stands at right angles to the motion: it turns the electron
and never speeds it up. In an even field ``B`` across the beam it goes round a
circle of ``r = m·v/(e·B) = (1/B)·√(2·U/(e/m))``, once every
``T = 2π·m/(e·B)``, whatever its speed (Wikipedia "Cyclotron motion"). Turned,
the gun shoots at ``β`` to the coils' plane: the speed along the field stays,
the speed across it goes round, and the beam is a helix of radius
``m·v·cos β/(e·B)`` that advances ``2π·m·v·sin β/(e·B)`` a turn (:func:`helix`).

**The coils** (:func:`axis_field_t`). Two coils of ``N`` turns and radius
``R``, as far apart as their radius, the current ``I`` the same way round both:
each makes ``μ₀·N·I·R²/(2·(R² + x²)^{3/2})`` on its axis (Wikipedia "Helmholtz
coil", its derivation), and in the middle the two add up to
``(4/5)^{3/2}·μ₀·N·I/R``. The engine takes the middle's field for the whole
bulb, along the coils' axis: on that axis, 6 cm from the middle, the pair's
field is already 2.5 % weaker, and off the axis it changes too; a helix that
runs out along the axis feels it.

**The magnet** (:func:`magnet_field_t`). A bar magnet held to the glass, its
axis pointing at the beam's plane, the near pole a gap in front of the glass:
two poles of strength ``q = m/ℓ``, ``ℓ`` apart, each with a field
``μ₀·q·r̂/(4π·r²)``, north positive (Wikipedia "Magnetic dipole", the pole
model). Far off the two are the dipole every textbook draws; near the glass
the near pole has most of the say, so turning the magnet round turns the bend.

**The path** (:func:`trace`). Through the coils' field and the magnet's
together the electron is stepped by classical Runge–Kutta, ``dr/dt = v``,
``dv/dt = −(e/m)·v × B(r)``, written out over its six numbers; each step a
240th of a turn at the field where it starts, or 2 mm, whichever is shorter.
In the coils' even field alone that is the same step all the way, and a
closed circle's top is its 120th step exactly. The beam ends where it meets
the glass (the last step cut there), strikes the gun's back after a closed
turn, or after :data:`MOST_STEPS` steps.

**What it leaves out.** The gas: the electrons that strike it lose a little
energy and the light comes from those few, which the model does not follow;
the beam's own width and its spreading charge; the field's unevenness across
the bulb (taken as the middle's) and the Earth's field, which a careful
measurement turns the coils against; the magnet's real shape (two points at
its ends, where a real bar's poles lie a little inside them); the glass, which
lets the magnet's field through unchanged; relativity (0.01 % at 200 V).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The elementary charge, exact since 2019, and the electron's mass (CODATA
#: 2022, NIST, read 2026-12-03).
ELEMENTARY_CHARGE_C = 1.602176634e-19
ELECTRON_MASS_KG = 9.1093837139e-31
#: The magnetic constant (CODATA 2022), no longer 4π·10⁻⁷ exactly.
MU0 = 1.25663706127e-6
#: The speed of light, exact.
LIGHT_M_S = 299792458.0
#: ``e/m``, the electron's charge over its mass: 1.758 820 008 38·10¹¹ C/kg,
#: as CODATA 2022 gives the quotient (with the charge's sign, negative).
CHARGE_TO_MASS = ELEMENTARY_CHARGE_C / ELECTRON_MASS_KG

#: The path's step: a 240th of a turn at the field where the step starts, or
#: this many metres, whichever is shorter (a straight beam, a weak field).
STEPS_PER_TURN = 240
STEP_M = 0.002
#: The most steps a path takes: a beam caught in the magnet's field ends here.
MOST_STEPS = 6000
#: The gun, a cylinder behind its hole along the way it shoots: a beam that
#: comes back round runs into it.
GUN_RADIUS_M = 0.006
GUN_LENGTH_M = 0.03
#: How far the beam must have flown before it can strike the gun's back: it
#: leaves from the gun's hole.
LEAVE_M = 0.02
#: How a path ends.
ENDS = ("glass", "gun", "steps")


@dataclass(frozen=True)
class Tube:
    """The fine-beam tube between its coils, and how it is set."""

    #: U: the gun's accelerating voltage.
    voltage_v: float = 200.0
    #: I: the coils' current, the same way round both.
    current_a: float = 1.5
    #: β: the gun turned out of the coils' plane, about the bulb's upright axis.
    tilt_deg: float = 0.0
    #: N: each coil's turns.
    turns: int = 130
    #: R: the coils' radius, and their distance apart.
    coil_radius_m: float = 0.15
    #: The glass bulb's radius.
    bulb_radius_m: float = 0.08
    #: The gun's hole below the bulb's middle, on its upright axis.
    gun_drop_m: float = 0.05

    def __post_init__(self) -> None:
        if not 10 <= self.voltage_v <= 1000:
            raise ValueError("the gun's voltage is 10 to 1000 V")
        if not 0 <= self.current_a <= 3:
            raise ValueError("the coils carry 0 to 3 A")
        if not 0 <= self.tilt_deg <= 90:
            raise ValueError("the gun is turned 0 to 90° out of the coils' plane")
        if not isinstance(self.turns, int) or not 1 <= self.turns <= 1000:
            raise ValueError("each coil has 1 to 1000 turns")
        if not 0.05 <= self.coil_radius_m <= 0.5:
            raise ValueError("the coils' radius is 5 to 50 cm")
        if not 0.03 <= self.bulb_radius_m < self.coil_radius_m:
            raise ValueError("the bulb is 3 cm or more in radius and fits inside the coils")
        if not 0 <= self.gun_drop_m <= 0.8 * self.bulb_radius_m:
            raise ValueError("the gun's hole is in the bulb's lower part, at most 0.8 of its radius below the middle")


@dataclass(frozen=True)
class Magnet:
    """A bar magnet held to the glass, its axis pointing at the beam's plane."""

    #: Where its axis meets the beam's plane, from the bulb's middle: over
    #: the straight beam's first half.
    x_m: float = 0.02
    y_m: float = -0.05
    #: From the glass to its near pole.
    gap_m: float = 0.01
    #: m: its magnetic moment, a strong bar of neodymium (assumed).
    moment_a_m2: float = 6.0
    #: ℓ: from pole to pole.
    length_m: float = 0.06
    #: Its north pole towards the glass, or its south.
    north_in: bool = True

    def __post_init__(self) -> None:
        if not 0.002 <= self.gap_m <= 0.3:
            raise ValueError("the magnet is held 2 mm to 30 cm in front of the glass")
        if not 0.01 <= self.moment_a_m2 <= 50:
            raise ValueError("the magnet's moment is 0.01 to 50 A·m²")
        if not 0.01 <= self.length_m <= 0.3:
            raise ValueError("the magnet is 1 to 30 cm long")


def speed_m_s(voltage_v: float) -> float:
    """The electrons' speed from the gun: ``e·U = ½·m·v²``."""
    if voltage_v <= 0:
        raise ValueError("the gun's voltage is more than nothing")
    return math.sqrt(2 * CHARGE_TO_MASS * voltage_v)


def light_share(voltage_v: float) -> float:
    """The speed as a share of light's."""
    return speed_m_s(voltage_v) / LIGHT_M_S


def relativistic_excess(voltage_v: float) -> float:
    """How much larger relativity makes the circle, as a share: the momentum
    ``√(2·m·E·(1 + E/(2·m·c²)))`` over ``√(2·m·E)``, less one, with
    ``E = e·U``; written ``x/(√(1 + x) + 1)`` so no digits cancel."""
    if voltage_v <= 0:
        raise ValueError("the gun's voltage is more than nothing")
    x = voltage_v * ELEMENTARY_CHARGE_C / (2 * ELECTRON_MASS_KG * LIGHT_M_S**2)
    return x / (math.sqrt(1 + x) + 1)


def loop_axis_t(turns: int, current_a: float, radius_m: float, x_m: float) -> float:
    """One coil's field on its axis, ``x_m`` from its middle:
    ``μ₀·N·I·R²/(2·(R² + x²)^{3/2})``."""
    return MU0 * turns * current_a * radius_m**2 / (2 * (radius_m**2 + x_m**2) ** 1.5)


def _pair_t(turns: int, current_a: float, radius_m: float, x_m: float) -> float:
    half = radius_m / 2
    return loop_axis_t(turns, current_a, radius_m, x_m - half) + loop_axis_t(turns, current_a, radius_m, x_m + half)


def axis_field_t(tube: Tube, x_m: float) -> float:
    """The pair's field on its axis, ``x_m`` from the middle between the
    coils: the two coils', ``R/2`` either side."""
    return _pair_t(tube.turns, tube.current_a, tube.coil_radius_m, x_m)


def coil_field_t(tube: Tube) -> float:
    """The field in the middle, the one the engine takes for the whole bulb."""
    return axis_field_t(tube, 0.0)


def radius_m(voltage_v: float, field_t: float) -> float:
    """The circle in an even field across the beam: ``r = v/((e/m)·B)``."""
    if field_t <= 0:
        raise ValueError("a circle needs a field")
    return speed_m_s(voltage_v) / (CHARGE_TO_MASS * field_t)


def period_s(field_t: float) -> float:
    """Once round: ``T = 2π/((e/m)·B)``, whatever the speed."""
    if field_t <= 0:
        raise ValueError("a circle needs a field")
    return 2 * math.pi / (CHARGE_TO_MASS * field_t)


@dataclass(frozen=True)
class Helix:
    #: Its turns' radius, and how far it advances along the field each turn.
    radius_m: float
    pitch_m: float


def helix(tube: Tube) -> Helix:
    """The turned gun's helix in the coils' field: the speed across the field,
    ``v·cos β``, goes round; the speed along it, ``v·sin β``, carries the
    turns on by one pitch a period."""
    field = coil_field_t(tube)
    v = speed_m_s(tube.voltage_v)
    beta = math.radians(tube.tilt_deg)
    return Helix(
        radius_m=v * math.cos(beta) / (CHARGE_TO_MASS * field),
        pitch_m=v * math.sin(beta) * period_s(field),
    )


def closes(tube: Tube) -> bool:
    """Whether the flat circle (the gun not turned) stays inside the bulb: its
    middle stands ``r`` above the gun's hole, and its farthest point from the
    bulb's middle is ``|r − drop| + r`` away."""
    if tube.current_a == 0:
        return False
    r = radius_m(tube.voltage_v, coil_field_t(tube))
    return abs(r - tube.gun_drop_m) + r < tube.bulb_radius_m


Point = tuple[float, float, float]


def gun(tube: Tube) -> tuple[Point, Point]:
    """The gun's hole and the way it shoots: right, turned ``β`` out of the
    coils' plane towards the reader, the coils' axis being ``z``."""
    beta = math.radians(tube.tilt_deg)
    return (0.0, -tube.gun_drop_m, 0.0), (math.cos(beta), 0.0, math.sin(beta))


@dataclass(frozen=True)
class Poles:
    #: The near pole (at the glass) and the far one; ``strength_a_m`` is the
    #: near pole's, positive for a north pole.
    near: Point
    far: Point
    strength_a_m: float


def poles(tube: Tube, magnet: Magnet) -> Poles:
    """The magnet's two poles: its axis at ``(x, y)`` in the beam's plane, the
    near pole the gap in front of the glass there, the far one ``ℓ`` beyond."""
    rb = tube.bulb_radius_m
    inside = rb * rb - magnet.x_m**2 - magnet.y_m**2
    if inside <= 0:
        raise ValueError("the magnet is held in front of the bulb")
    near_z = math.sqrt(inside) + magnet.gap_m
    q = magnet.moment_a_m2 / magnet.length_m
    return Poles(
        near=(magnet.x_m, magnet.y_m, near_z),
        far=(magnet.x_m, magnet.y_m, near_z + magnet.length_m),
        strength_a_m=q if magnet.north_in else -q,
    )


def _pole_field(strength: float, pole: Point, x: float, y: float, z: float) -> Point:
    """One pole's field at ``(x, y, z)``: ``μ₀·q·(r − r₀)/(4π·|r − r₀|³)``."""
    dx, dy, dz = x - pole[0], y - pole[1], z - pole[2]
    d2 = dx * dx + dy * dy + dz * dz
    k = MU0 / (4 * math.pi) * strength / (d2 * math.sqrt(d2))
    return k * dx, k * dy, k * dz


def magnet_field_t(at: Poles, x: float, y: float, z: float) -> Point:
    """The magnet's field at ``(x, y, z)``: its two poles', the far one the
    near one's opposite."""
    a = _pole_field(at.strength_a_m, at.near, x, y, z)
    b = _pole_field(-at.strength_a_m, at.far, x, y, z)
    return a[0] + b[0], a[1] + b[1], a[2] + b[2]


def dipole_field_t(moment: Point, x: float, y: float, z: float) -> Point:
    """A point dipole's field at ``(x, y, z)`` from it:
    ``μ₀/(4π)·(3·r·(m·r)/r⁵ − m/r³)``. For the checks and the page's account
    of the far field, beside the two poles."""
    r2 = x * x + y * y + z * z
    r = math.sqrt(r2)
    dot = moment[0] * x + moment[1] * y + moment[2] * z
    k = MU0 / (4 * math.pi)
    return (
        k * (3 * x * dot / (r2 * r2 * r) - moment[0] / (r2 * r)),
        k * (3 * y * dot / (r2 * r2 * r) - moment[1] / (r2 * r)),
        k * (3 * z * dot / (r2 * r2 * r) - moment[2] / (r2 * r)),
    )


def field_t(tube: Tube, at: Poles | None, x: float, y: float, z: float) -> Point:
    """The field at ``(x, y, z)``: the coils' middle field along ``z``, and the
    magnet's, if one is held."""
    coils = coil_field_t(tube)
    if at is None:
        return 0.0, 0.0, coils
    bx, by, bz = magnet_field_t(at, x, y, z)
    return bx, by, bz + coils


@dataclass(frozen=True)
class Trace:
    #: The beam's points from the gun's hole, one a step.
    x_m: tuple[float, ...]
    y_m: tuple[float, ...]
    z_m: tuple[float, ...]
    #: Where it ended: at the glass, at the gun's back, or after the most steps.
    end: str
    #: Its length, and its speed at the end over its speed at the gun.
    length_m: float
    speed_share: float


def _accel(k: float, b: Point, vx: float, vy: float, vz: float) -> Point:
    """``−(e/m)·v × B``."""
    return (
        -k * (vy * b[2] - vz * b[1]),
        -k * (vz * b[0] - vx * b[2]),
        -k * (vx * b[1] - vy * b[0]),
    )


def _past_gun(hole: Point, way: Point, x: float, y: float, z: float) -> bool:
    """Whether ``(x, y, z)`` lies in the gun: within its radius of its axis,
    behind its hole by at most its length."""
    dx, dy, dz = x - hole[0], y - hole[1], z - hole[2]
    back = -(dx * way[0] + dy * way[1] + dz * way[2])
    if not 0 <= back <= GUN_LENGTH_M:
        return False
    ax, ay, az = dx + back * way[0], dy + back * way[1], dz + back * way[2]
    return ax * ax + ay * ay + az * az < GUN_RADIUS_M * GUN_RADIUS_M


def _to_glass(rb: float, p: Point, q: Point) -> float:
    """Where along the step from ``p`` (inside) to ``q`` (outside) the glass
    is: the share ``s`` with ``|p + s·(q − p)| = rb``."""
    dx, dy, dz = q[0] - p[0], q[1] - p[1], q[2] - p[2]
    a = dx * dx + dy * dy + dz * dz
    b = p[0] * dx + p[1] * dy + p[2] * dz
    c = p[0] * p[0] + p[1] * p[1] + p[2] * p[2] - rb * rb
    return (-b + math.sqrt(b * b - a * c)) / a


def trace(tube: Tube, magnet: Magnet | None = None) -> Trace:
    """The beam from the gun's hole, stepped by classical Runge–Kutta through
    the coils' field and the magnet's, to the glass, the gun's back or the
    most steps."""
    at = poles(tube, magnet) if magnet is not None else None
    k = CHARGE_TO_MASS
    v0 = speed_m_s(tube.voltage_v)
    hole, way = gun(tube)
    x, y, z = hole
    vx, vy, vz = v0 * way[0], v0 * way[1], v0 * way[2]
    xs, ys, zs = [x], [y], [z]
    rb = tube.bulb_radius_m
    flown = 0.0
    end = "steps"
    for _ in range(MOST_STEPS):
        b1 = field_t(tube, at, x, y, z)
        strength = math.sqrt(b1[0] * b1[0] + b1[1] * b1[1] + b1[2] * b1[2])
        h = STEP_M / v0
        if strength > 0:
            h = min(h, 2 * math.pi / (STEPS_PER_TURN * k * strength))
        a1 = _accel(k, b1, vx, vy, vz)
        x2, y2, z2 = x + h / 2 * vx, y + h / 2 * vy, z + h / 2 * vz
        vx2, vy2, vz2 = vx + h / 2 * a1[0], vy + h / 2 * a1[1], vz + h / 2 * a1[2]
        a2 = _accel(k, field_t(tube, at, x2, y2, z2), vx2, vy2, vz2)
        x3, y3, z3 = x + h / 2 * vx2, y + h / 2 * vy2, z + h / 2 * vz2
        vx3, vy3, vz3 = vx + h / 2 * a2[0], vy + h / 2 * a2[1], vz + h / 2 * a2[2]
        a3 = _accel(k, field_t(tube, at, x3, y3, z3), vx3, vy3, vz3)
        x4, y4, z4 = x + h * vx3, y + h * vy3, z + h * vz3
        vx4, vy4, vz4 = vx + h * a3[0], vy + h * a3[1], vz + h * a3[2]
        a4 = _accel(k, field_t(tube, at, x4, y4, z4), vx4, vy4, vz4)
        nx = x + h / 6 * (vx + 2 * vx2 + 2 * vx3 + vx4)
        ny = y + h / 6 * (vy + 2 * vy2 + 2 * vy3 + vy4)
        nz = z + h / 6 * (vz + 2 * vz2 + 2 * vz3 + vz4)
        vx += h / 6 * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0])
        vy += h / 6 * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1])
        vz += h / 6 * (a1[2] + 2 * a2[2] + 2 * a3[2] + a4[2])
        if nx * nx + ny * ny + nz * nz >= rb * rb:
            s = _to_glass(rb, (x, y, z), (nx, ny, nz))
            nx, ny, nz = x + s * (nx - x), y + s * (ny - y), z + s * (nz - z)
            end = "glass"
        flown += math.sqrt((nx - x) ** 2 + (ny - y) ** 2 + (nz - z) ** 2)
        x, y, z = nx, ny, nz
        xs.append(x)
        ys.append(y)
        zs.append(z)
        if end == "glass":
            break
        if flown > LEAVE_M and _past_gun(hole, way, x, y, z):
            end = "gun"
            break
    return Trace(
        x_m=tuple(xs),
        y_m=tuple(ys),
        z_m=tuple(zs),
        end=end,
        length_m=flown,
        speed_share=math.sqrt(vx * vx + vy * vy + vz * vz) / v0,
    )


@dataclass(frozen=True)
class BeamFigures:
    #: The electrons' speed, and as a share of light's.
    speed_m_s: float
    light_share: float
    #: The coils' field in the middle, and per ampere.
    field_t: float
    field_per_a_t: float
    #: The flat circle's radius and its time once round; ``None`` with the
    #: coils off.
    radius_m: float | None
    period_s: float | None
    #: The turned gun's helix; ``None`` with the coils off.
    helix_radius_m: float | None
    pitch_m: float | None
    #: Whether the flat circle stays inside the bulb.
    closes: bool
    #: How much larger relativity would make the circle, as a share.
    relativistic_excess: float


def figures(tube: Tube) -> BeamFigures:
    """The page's numbers for ``tube``, its gun as turned."""
    field = coil_field_t(tube)
    on = tube.current_a > 0
    turned = helix(tube) if on else None
    return BeamFigures(
        speed_m_s=speed_m_s(tube.voltage_v),
        light_share=light_share(tube.voltage_v),
        field_t=field,
        field_per_a_t=_pair_t(tube.turns, 1.0, tube.coil_radius_m, 0.0),
        radius_m=radius_m(tube.voltage_v, field) if on else None,
        period_s=period_s(field) if on else None,
        helix_radius_m=turned.radius_m if turned else None,
        pitch_m=turned.pitch_m if turned else None,
        closes=closes(tube),
        relativistic_excess=relativistic_excess(tube.voltage_v),
    )
