"""The whispering dishes: two large dishes face each other far apart; a whisper
at the focus of one is heard clearly at the focus of the other, and a step
aside from the focus loses it.

The exhibit is a pair of dishes, 1.6 m across, facing each other 40 m apart
in the open. A ring marks each one's focus, a little in front of its middle.
One visitor whispers into a dish with the mouth at its ring, another holds an
ear to the far ring and hears every word; without the dishes, at that
distance, nothing.

**The rays** (:func:`trace`). Each dish is a paraboloid, ``x = y²/(4f)`` from
its vertex in a section through its axis, its focal length from its diameter
``D`` and depth ``s``, ``f = D²/(16s)``. Sound from the focus meets the dish
and leaves parallel to the axis (the parabola's reflective property); the far
dish, facing it on the same axis, gathers that parallel sound into its own
focus. A ray goes straight until it meets a dish (where a line meets a
parabola: a quadratic, solved in the form that does not lose its small root)
and is reflected about the dish's normal there, ``u′ = u − 2(u·n)n``; after
the far dish it heads for the ear, or it passes the far dish's rim and is
lost. Where the rays from the mouth that come back off the far dish bunch
tightest (least squares over their lines) is the mouth's image, the root mean
square of their distances its blur.

**The waves** (:func:`gain`, :func:`lift`). Rays alone would make the far
focus a point that hears everything; sound is a wave, and a dish gathers what
falls on its opening into a spot about a wavelength wide. Against an ear in
the open, a dish gains ``G = e·(πD/λ)²``, the parabolic antenna's gain, ``e``
the aperture efficiency (typically 0.55 to 0.70 for an antenna; the page
takes the lower end). Friis's transmission formula,
``P_r/P_t = G_t·G_r·(λ/(4πd))²``, with the ear and the mouth alone in the open
``G = 1``, so the dishes lift the level at the ear by ``10·log₁₀(G_t·G_r)``,
for a wavelength well under the dish's width. Close to the dishes the formula
would let the far dish gather more than the near one sends: up to ``A/λ``
(``A`` the opening's area) the beam stays about as wide as the dish, and the
ear gets at most ``e²`` of the mouth's sound, ``(e·4πd/λ)²`` times what it
hears in the open. Where ``G`` falls below 1, the dish does nothing, and the
mouth and the ear count as in the open. Open air loses 20·log₁₀(r) dB from a
level given at 1 m (the inverse-square law).

**Aim** (:func:`aim`). The mouth off the focus tilts and smears the beam: the
paths from the mouth over the dish to a plane across the axis are no longer
all equally long. Summed over the opening as waves, ``η = |Σ w·e^{ikΔ}|²/(Σ w)²``
with ``Δ = |MQ| − x_Q − 2f`` (nought for every point ``Q`` of the dish when the
mouth ``M`` sits at the focus), is the share of the beam's strength still sent
along the axis to the far dish; the opening is taken as evenly lit.

**Ideal and realistic** (:func:`lift`, :func:`real_lift`). The ideal is the
above: an antenna's aperture efficiency, the ear a point at the far focus, the
air lossless. The realistic estimate takes three named losses from it. *The
mouth and the ear are no antenna feeds*: each is taken as a point that sends
or hears alike to every side, which fills the dish unevenly and spills past
its rim; the efficiency that leaves (:func:`point_efficiency`) follows from
the dish's shape, ``e_P = ln²(1 + U)/U`` with ``U = (D/(4f))²`` (the share of
the sphere the dish takes, ``U/(1 + U)``, times the taper of an aperture lit
as ``cos²(θ/2)``), 0.38 for the page's dish. *The ear is not at the exact
focus*: the head holds its opening there only roughly and the dishes are aimed
only roughly, taken as 2 cm beside it (an assumption), which costs the far
dish what the same 2 cm cost the mouth at the near one (the aim's sum, by
reciprocity). *The air absorbs* (:func:`air_db_per_m`), by ISO 9613-1, on an
assumed day of 20 °C and 50 % humidity: 0.030 dB a metre at 4 kHz.

**What it leaves out.** The ground and every other echo: the dishes stand in
free space. The head's shadow over part of the gathered sound, beyond keeping
the ear off the focus; that a real mouth sends more forward than aside. The
dish's own surface errors. Speech is not one tone: a whisper is a hiss over
several kilohertz, which the page plays and computes at 4 kHz, speech at
500 Hz, a hum at 100 Hz. The dish's opening is evenly lit in the aim's sum,
and the near beam's ripples, which make the level close to a dish swing above
and below its average, are smoothed away. How loud a level sounds, which
depends on the pitch.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound in dry air at 20 °C, as the Doppler exhibit's.
SOUND_M_S = 343.0
#: The distance a sound's level is given at.
REFERENCE_M = 1.0
#: The sounds a visitor makes: the pitch the page computes at, Hz, and the
#: level 1 m in front of the mouth, dB. A whisper is a soft hiss, speech and a
#: hum are as loud as a conversation's 40 to 60 dB.
SOUNDS: dict[str, tuple[float, float]] = {
    "whisper": (4000.0, 30.0),
    "speech": (500.0, 55.0),
    "hum": (100.0, 55.0),
}
#: How far the mouth may stray from the focus, in the focal length or the
#: dish's radius, whichever is less.
REACH = 0.5
#: Rays from the mouth for its image and the share that reaches the far dish:
#: enough that a hair's step of the mouth moves them smoothly.
IMAGE_RAYS = 241
#: Reflections a ray may make on the near dish before it is given up.
MAX_REFLECTIONS = 6
#: A hit closer than this, in the focal length, is the surface the ray leaves.
TOUCH = 1e-9
#: The opening summed over for the aim: rings from the middle to the rim, and
#: spokes over half a turn (the other half is its mirror, the mouth lying in
#: the section).
AIM_RINGS = 32
AIM_SPOKES = 32
#: Below this ``det`` over the count squared, the rays are as good as parallel
#: and meet nowhere.
PARALLEL = 1e-12
#: The weakest aim written in decibels: a mouth so far off that nothing of its
#: beam goes the far dish's way would be minus infinity.
AIM_FLOOR = 1e-12
#: The realistic estimate's assumptions: the ear's opening this far beside the
#: far focus, and the day: air at 20 °C, 50 % relative humidity, sea level.
EAR_OFF_M = 0.02
AIR_C = 20.0
AIR_HUMIDITY = 50.0
AIR_KPA = 101.325


@dataclass(frozen=True)
class Dishes:
    #: D: each dish's diameter.
    diameter_m: float = 1.6
    #: s: its depth, from the vertex to the plane of its rim.
    depth_m: float = 0.32
    #: e: its aperture efficiency.
    efficiency: float = 0.55
    #: d: from focus to focus, mouth to ear.
    distance_m: float = 40.0

    def __post_init__(self) -> None:
        if not 0.3 <= self.diameter_m <= 4:
            raise ValueError("a dish is 0.3 to 4 m across")
        # Deeper than a quarter of its width, the focus lies behind the rim
        # and the mouth inside the bowl; flatter than a sixteenth, the focus
        # lies a whole diameter out.
        if not self.diameter_m / 16 <= self.depth_m <= self.diameter_m / 4:
            raise ValueError("a dish is a sixteenth to a quarter of its width deep")
        if not 0.1 <= self.efficiency <= 1:
            raise ValueError("the aperture efficiency is 0.1 to 1")
        if not 5 <= self.distance_m <= 200:
            raise ValueError("the dishes stand 5 to 200 m apart")


@dataclass(frozen=True)
class Mouth:
    #: Its place against the near dish's focus: towards the far dish, and aside.
    forward_m: float = 0.0
    aside_m: float = 0.0


def focal_m(d: Dishes) -> float:
    """``f = D²/(16s)``: a paraboloid's focal length from its width and depth."""
    return d.diameter_m**2 / (16 * d.depth_m)


def radius_m(d: Dishes) -> float:
    return d.diameter_m / 2


def near_x(d: Dishes, y: float) -> float:
    """The near dish, the focus at nought: ``x = −f + y²/(4f)``."""
    f = focal_m(d)
    return -f + y * y / (4 * f)


def far_x(d: Dishes, y: float) -> float:
    """The far dish, facing it, its focus at ``d``: ``x = d + f − y²/(4f)``."""
    f = focal_m(d)
    return d.distance_m + f - y * y / (4 * f)


def rim_x(d: Dishes) -> float:
    """The plane of the near dish's rim: ``s − f`` from the focus."""
    return d.depth_m - focal_m(d)


def reach_m(d: Dishes) -> float:
    """How far the mouth may stray from the focus, either way: half the focal
    length, and on a flat dish half its radius, so it stays in front of it."""
    return REACH * min(focal_m(d), radius_m(d))


def _mouth(d: Dishes, mouth: Mouth) -> None:
    reach = reach_m(d)
    if abs(mouth.forward_m) > reach or abs(mouth.aside_m) > reach:
        raise ValueError("the mouth stays near the focus: half a focal length and half the radius at most")


def wavelength_m(hz: float) -> float:
    if not 20 <= hz <= 20000:
        raise ValueError("a sound is heard from 20 Hz to 20 kHz")
    return SOUND_M_S / hz


def gain(d: Dishes, hz: float) -> float:
    """``G = e·(πD/λ)²``: one dish against an ear in the open."""
    return d.efficiency * (math.pi * d.diameter_m / wavelength_m(hz)) ** 2


def rayleigh_m(d: Dishes, hz: float) -> float:
    """``A/λ``: up to here the beam stays about as wide as the dish."""
    return math.pi * d.diameter_m**2 / 4 / wavelength_m(hz)


def far_field_m(d: Dishes, hz: float) -> float:
    """``2D²/λ``: from here Friis's formula holds."""
    return 2 * d.diameter_m**2 / wavelength_m(hz)


def aim(d: Dishes, hz: float, mouth: Mouth) -> float:
    """``η``: the share of the beam's strength the mouth, off the focus, still
    sends along the axis; 1 at the focus. The opening evenly lit, summed in
    rings and spokes (the mouth in the section: half a turn, mirrored)."""
    _mouth(d, mouth)
    f = focal_m(d)
    r = radius_m(d)
    k = 2 * math.pi / wavelength_m(hz)
    mx, my = mouth.forward_m, mouth.aside_m
    # Added one by one, as the port does: Python's ``sum`` compensates its
    # rounding (3.12 on), a loop in the browser does not.
    re = im = total = 0.0
    for i in range(AIM_RINGS):
        rho = r * (i + 0.5) / AIM_RINGS
        xq = -f + rho * rho / (4 * f)
        for j in range(AIM_SPOKES):
            phi = math.pi * (j + 0.5) / AIM_SPOKES
            yq = rho * math.cos(phi)
            zq = rho * math.sin(phi)
            path = math.sqrt((xq - mx) ** 2 + (yq - my) ** 2 + zq * zq) - xq - 2 * f
            re += rho * math.cos(k * path)
            im += rho * math.sin(k * path)
            total += rho
    return (re * re + im * im) / (total * total)


def beam_cap(d: Dishes, hz: float) -> float:
    """``(e·4πd/λ)²``: the most the dishes can lift the level, the beam no
    wider than the dish and the ear getting ``e²`` of the mouth's sound."""
    return (d.efficiency * 4 * math.pi * d.distance_m / wavelength_m(hz)) ** 2


def _lift(d: Dishes, hz: float, eta: float) -> tuple[float, bool]:
    """The lift for an aim ``η``, and whether the beam's cap set it."""
    g = gain(d, hz)
    friis = max(1.0, eta * g) * max(1.0, g)
    cap = beam_cap(d, hz)
    return max(1.0, min(friis, cap)), cap < friis


def lift(d: Dishes, hz: float, mouth: Mouth) -> float:
    """How many times the sound's power at the far ear the dishes give, against
    the mouth and the ear alone in the open: Friis's ``G_t·G_r``, the near dish
    aimed by ``η``, either dish no worse than none, and never past the beam's
    cap."""
    return _lift(d, hz, aim(d, hz, mouth))[0]


def point_efficiency(d: Dishes) -> float:
    """``e_P = ln²(1 + U)/U``, ``U = (D/(4f))²``: the aperture efficiency of
    a dish whose feed is a point sending alike to every side — the share of the
    sphere it takes, ``U/(1 + U)``, times the taper of an aperture lit as
    ``cos²(θ/2) = 1/(1 + u)``, ``(1 + U)·ln²(1 + U)/U²``."""
    u = (d.diameter_m / (4 * focal_m(d))) ** 2
    return math.log1p(u) ** 2 / u


def air_db_per_m(hz: float, celsius: float = AIR_C, humidity: float = AIR_HUMIDITY, kpa: float = AIR_KPA) -> float:
    """The air's absorption of a pure tone, dB a metre: ISO 9613-1, from the
    oxygen's and the nitrogen's relaxation frequencies."""
    if not 20 <= hz <= 20000:
        raise ValueError("a sound is heard from 20 Hz to 20 kHz")
    if not -20 <= celsius <= 50 or not 10 <= humidity <= 100 or not 50 <= kpa <= 110:
        raise ValueError("ISO 9613-1 holds from −20 to 50 °C and 10 to 100 % humidity, near sea level")
    t = celsius + 273.15
    t0, t01, pr = 293.15, 273.16, 101.325
    psat = pr * 10 ** (-6.8346 * (t01 / t) ** 1.261 + 4.6151)
    h = humidity * (psat / pr) / (kpa / pr)
    fr_o = (kpa / pr) * (24 + 4.04e4 * h * (0.02 + h) / (0.391 + h))
    fr_n = (kpa / pr) * (t / t0) ** -0.5 * (9 + 280 * h * math.exp(-4.170 * ((t / t0) ** (-1 / 3) - 1)))
    f2 = hz * hz
    return (
        8.686
        * f2
        * (
            1.84e-11 * (kpa / pr) ** -1 * (t / t0) ** 0.5
            + (t / t0) ** -2.5
            * (
                0.01275 * math.exp(-2239.1 / t) / (fr_o + f2 / fr_o)
                + 0.1068 * math.exp(-3352.0 / t) / (fr_n + f2 / fr_n)
            )
        )
    )


def heard_gain(d: Dishes, hz: float) -> float:
    """The far dish, realistically: ``e_P·(πD/λ)²`` for an ear that hears
    alike from every side, less what its opening ``EAR_OFF_M`` beside the
    focus costs."""
    return point_efficiency(d) * (math.pi * d.diameter_m / wavelength_m(hz)) ** 2 * aim(d, hz, Mouth(aside_m=EAR_OFF_M))


def _real_lift(d: Dishes, hz: float, eta: float) -> tuple[float, bool]:
    """The realistic lift for the mouth's aim ``η``, and whether the beam's cap set it."""
    ep = point_efficiency(d)
    ear = aim(d, hz, Mouth(aside_m=EAR_OFF_M))
    g0 = (math.pi * d.diameter_m / wavelength_m(hz)) ** 2
    both = max(1.0, eta * ep * g0) * max(1.0, ear * ep * g0)
    cap = (ep * 4 * math.pi * d.distance_m / wavelength_m(hz)) ** 2 * ear
    return max(1.0, min(both, cap)), cap < both


def real_lift(d: Dishes, hz: float, mouth: Mouth) -> float:
    """The realistic estimate of the lift: both dishes with ``e_P``, the ear
    ``EAR_OFF_M`` beside the far focus, either dish no worse than none, the
    beam's cap with ``e_P``. The air's loss is the open air's too, and not in it."""
    return _real_lift(d, hz, aim(d, hz, mouth))[0]


def open_db(level_db: float, distance_m: float) -> float:
    """A level given at 1 m, heard ``distance_m`` away in the open:
    ``L − 20·log₁₀(r/1 m)``."""
    if distance_m <= 0:
        raise ValueError("the ear is some way from the mouth")
    return level_db - 20 * math.log10(distance_m / REFERENCE_M)


def sound(name: str) -> tuple[float, float]:
    if name not in SOUNDS:
        raise ValueError(f"no sound {name!r}")
    return SOUNDS[name]


# ── the rays ────────────────────────────────────────────────────────────────


def _roots(a: float, b: float, c: float) -> tuple[float, ...]:
    """The real roots of ``a·t² + b·t + c``, ``a ≥ 0``, smaller first; the
    form that keeps a small root (``c/q``) exact, as a ray leaving a dish has."""
    if a == 0.0:
        return () if b == 0.0 else (-c / b,)
    disc = b * b - 4 * a * c
    if disc < 0:
        return ()
    s = math.sqrt(disc)
    q = -0.5 * (b + s) if b >= 0 else -0.5 * (b - s)
    if q == 0.0:
        return (0.0,)
    r1, r2 = q / a, c / q
    return (r1, r2) if r1 <= r2 else (r2, r1)


def _hit(d: Dishes, a: float, b: float, c: float, py: float, uy: float) -> float:
    """The nearest meeting ahead of the ray with a dish, within its rim, past
    the surface it leaves; infinite if none."""
    r = radius_m(d)
    for t in _roots(a, b, c):
        if t > TOUCH * focal_m(d) and abs(py + t * uy) <= r:
            return t
    return math.inf


@dataclass(frozen=True)
class Ray:
    #: Its way from the mouth, against the axis towards the far dish, rad.
    angle_rad: float
    #: Its path: the start, every reflection, and where it ends, x and y apart.
    xs: tuple[float, ...]
    ys: tuple[float, ...]
    reflections: int
    #: "ear" (off the far dish towards its focus), "past" (past the far dish's
    #: rim, or out to the side) or "trapped".
    end: str
    #: Its way after its last reflection, a unit vector.
    out: tuple[float, float]


def trace(d: Dishes, x: float, y: float, angle_rad: float) -> Ray:
    """A ray from ``(x, y)`` in front of the near dish, ``angle_rad`` from the
    axis, followed over the near dish to the far one; it ends on the far dish,
    heading for the ear, or where it would pass its rim."""
    r = radius_m(d)
    if not (abs(y) < r and near_x(d, y) < x < far_x(d, y)):
        raise ValueError("a ray starts between the dishes")
    f = focal_m(d)
    c4 = 1 / (4 * f)
    dist = d.distance_m
    px, py = x, y
    ux, uy = math.cos(angle_rad), math.sin(angle_rad)
    xs, ys = [px], [py]
    k = 0
    end = "trapped"
    while k < MAX_REFLECTIONS:
        a = c4 * uy * uy
        # x = −f + y²/(4f) and x = d + f − y²/(4f), along p + t·u.
        t_near = _hit(d, a, 2 * c4 * py * uy - ux, c4 * py * py - f - px, py, uy)
        t_far = _hit(d, a, 2 * c4 * py * uy + ux, c4 * py * py + px - dist - f, py, uy)
        if math.isinf(t_near) and math.isinf(t_far):
            # Past both: drawn on to the far dish's vertex plane (or back to the
            # near one's), or a diameter out from the axis, whichever comes first.
            stop = dist + f if ux > 0 else -f
            t_x = (stop - px) / ux if ux != 0 else math.inf
            t_y = (math.copysign(2 * r, uy) - py) / uy if uy != 0 else math.inf
            t_out = min(t_x, t_y)
            xs.append(px + t_out * ux)
            ys.append(py + t_out * uy)
            end = "past"
            break
        far = t_far < t_near
        t = t_far if far else t_near
        hx, hy = px + t * ux, py + t * uy
        xs.append(hx)
        ys.append(hy)
        # The normal of x = ∓f ± y²/(4f): (1, ∓y/(2f)); its sign does not matter.
        ny = 2 * c4 * hy if far else -2 * c4 * hy
        norm = math.sqrt(1 + ny * ny)
        nx, ny = 1 / norm, ny / norm
        dot = ux * nx + uy * ny
        ux, uy = ux - 2 * dot * nx, uy - 2 * dot * ny
        px, py = hx, hy
        k += 1
        if far:
            end = "ear"
            break
    return Ray(angle_rad=angle_rad, xs=tuple(xs), ys=tuple(ys), reflections=k, end=end, out=(ux, uy))


def fan_angles(d: Dishes, mouth: Mouth, n: int) -> list[float]:
    """``n`` ways from the mouth, evenly over the angles into the near dish
    from rim to rim, through its vertex, each in the middle of its share."""
    if n < 1:
        raise ValueError("a fan has a ray at least")
    r = radius_m(d)
    rim = rim_x(d)
    up = math.atan2(r - mouth.aside_m, rim - mouth.forward_m)
    down = math.atan2(-r - mouth.aside_m, rim - mouth.forward_m) + 2 * math.pi
    return [up + (down - up) * (j + 0.5) / n for j in range(n)]


def fan(d: Dishes, mouth: Mouth, n: int) -> tuple[Ray, ...]:
    _mouth(d, mouth)
    return tuple(trace(d, mouth.forward_m, mouth.aside_m, a) for a in fan_angles(d, mouth, n))


@dataclass(frozen=True)
class Image:
    x: float
    y: float
    #: The root mean square of the rays' distances from it: its blur.
    spread_m: float
    rays: int


def image(rays: tuple[Ray, ...]) -> Image | None:
    """Where the rays off the far dish bunch tightest: the point nearest all
    their lines (least squares). None if fewer than two come, or if they are
    as good as parallel."""
    chosen = [r for r in rays if r.end == "ear"]
    if len(chosen) < 2:
        return None
    sxx = sxy = syy = bx = by = 0.0
    for r in chosen:
        px, py = r.xs[-1], r.ys[-1]
        ux, uy = r.out
        a, b, c = 1 - ux * ux, -ux * uy, 1 - uy * uy
        sxx += a
        sxy += b
        syy += c
        bx += a * px + b * py
        by += b * px + c * py
    det = sxx * syy - sxy * sxy
    if det <= PARALLEL * len(chosen) * len(chosen):
        return None
    ix = (syy * bx - sxy * by) / det
    iy = (sxx * by - sxy * bx) / det
    squares = 0.0
    for r in chosen:
        px, py = r.xs[-1], r.ys[-1]
        ux, uy = r.out
        off = (ix - px) * uy - (iy - py) * ux
        squares += off * off
    return Image(x=ix, y=iy, spread_m=math.sqrt(squares / len(chosen)), rays=len(chosen))


@dataclass(frozen=True)
class Beam:
    #: Where the rays off the near dish cross the plane of its rim, on average.
    y_m: float
    #: Their way against the axis, on average, rad: the beam's tilt.
    tilt_rad: float


def beam(rays: tuple[Ray, ...], d: Dishes) -> Beam | None:
    """The middle of the beam off the near dish: the rays' average place in the
    plane of its rim and their average way after their first reflection, of
    those that head towards the far dish. None if none does."""
    rim = rim_x(d)
    ys = tilts = 0.0
    count = 0
    for r in rays:
        if r.reflections < 1 or len(r.xs) < 3:
            continue
        x1, y1, x2, y2 = r.xs[1], r.ys[1], r.xs[2], r.ys[2]
        dx, dy = x2 - x1, y2 - y1
        if dx <= 0:
            continue
        ys += y1 + (rim - x1) * dy / dx
        tilts += math.atan2(dy, dx)
        count += 1
    if count == 0:
        return None
    return Beam(y_m=ys / count, tilt_rad=tilts / count)


@dataclass(frozen=True)
class WhisperFigures:
    focal_m: float
    wavelength_m: float
    #: One dish's gain ``G``, and in decibels.
    gain: float
    gain_db: float
    #: ``A/λ``, up to where the beam stays as wide as the dish, and Friis's
    #: far field from ``2D²/λ``.
    rayleigh_m: float
    far_field_m: float
    #: The mouth's aim ``η``, and in decibels.
    aim: float
    aim_db: float
    #: The level at the far ear, in the open and with the dishes, and the lift.
    open_db: float
    with_db: float
    lift_db: float
    #: Whether the beam's cap, not Friis's formula, sets the lift.
    capped: bool
    #: The realistic estimate: the efficiency of a point at the focus, what
    #: the ear 2 cm off costs, the air's loss over the distance, the levels at
    #: the far ear without and with the dishes, and the lift.
    point_efficiency: float
    ear_db: float
    air_db: float
    real_open_db: float
    real_with_db: float
    real_lift_db: float
    real_capped: bool
    #: The share of the mouth's rays (``IMAGE_RAYS``) that come off the far dish.
    caught: float
    #: Their image from the ear, and its blur; None if fewer than two come.
    image_dx_m: float | None
    image_dy_m: float | None
    spread_m: float | None


def figures(d: Dishes, name: str, mouth: Mouth) -> WhisperFigures:
    """The page's numbers for the sound ``name`` from the mouth at ``mouth``."""
    hz, level = sound(name)
    g = gain(d, hz)
    eta = aim(d, hz, mouth)
    up, capped = _lift(d, hz, eta)
    real, real_capped = _real_lift(d, hz, eta)
    heard = open_db(level, d.distance_m)
    air = air_db_per_m(hz) * d.distance_m
    rays = fan(d, mouth, IMAGE_RAYS)
    img = image(rays)
    return WhisperFigures(
        focal_m=focal_m(d),
        wavelength_m=wavelength_m(hz),
        gain=g,
        gain_db=10 * math.log10(g),
        rayleigh_m=rayleigh_m(d, hz),
        far_field_m=far_field_m(d, hz),
        aim=eta,
        aim_db=10 * math.log10(max(eta, AIM_FLOOR)),
        open_db=heard,
        with_db=heard + 10 * math.log10(up),
        lift_db=10 * math.log10(up),
        capped=capped,
        point_efficiency=point_efficiency(d),
        ear_db=10 * math.log10(max(aim(d, hz, Mouth(aside_m=EAR_OFF_M)), AIM_FLOOR)),
        air_db=air,
        real_open_db=heard - air,
        real_with_db=heard - air + 10 * math.log10(real),
        real_lift_db=10 * math.log10(real),
        real_capped=real_capped,
        caught=sum(1 for r in rays if r.end == "ear") / IMAGE_RAYS,
        image_dx_m=img.x - d.distance_m if img else None,
        image_dy_m=img.y if img else None,
        spread_m=img.spread_m if img else None,
    )
