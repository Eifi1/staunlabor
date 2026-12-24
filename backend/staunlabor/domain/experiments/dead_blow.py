"""The hammer without a kick (the page ``hammer``): a head that carries loose shot
strikes, starts to bounce, and is stopped by its own filling, which lands late.

**Two heads of the same weight**, a kilogram, come down equally fast: a solid one and
a hollow one, of whose weight a share ``r`` is loose shot lying at the back of its
hollow. The solid one bounces off with the share ``e`` of its speed (Newton's
coefficient of restitution). The hollow one's shell does too, but the shot has met
nothing yet: it flies on at the full speed, crosses the free way ``s`` and lands on the
inside of the face. Shell and shot then go on together with the momentum both had.

**The blow** (:func:`strike`). The face is a spring that gives back less than it took:
pressed for the first time it pushes back with ``k·x``, on the way out it follows a
steeper line, ``(k/e²)·(x − x_r)``, and lets go at a dent ``x_r`` (the linear
hysteretic spring of O. R. Walton and R. L. Braun, J. Rheol. 30, 949, 1986, whose
``e = √(k₁/k₂)``). So a blow gives back ``e²`` of its energy at every speed and mass,
and a second blow presses anew. Every stretch between two events is a piece of a sine
or a straight line, so it is written down, not stepped; only the moment the shot lands
is searched for, by halving.

**The shot** is one lump that does not bounce: what its many grains lose in rubbing and
knocking against each other is put into that one landing.

**What decides.** If the shot lands after the face has let go, the two momenta are
``e·(1 − r)`` upwards and ``r`` downwards, and they cancel at ``r = e/(1 + e)``
(:func:`quiet_share`). If it lands while the face still presses, it only pushes the
face in further, and the hammer bounces much as a solid one does.

**Assumed**, not measured: the weight, the speed (5 m/s), the three faces' stiffnesses
(orders of magnitude) and that every face has the restitution the visitor sets.

**Left out**: weight and hand, small beside the blow in its first hundredth of a second;
the handle; the struck thing's own giving way (it stands fast); the shot's own thickness
and that its grains land one after another, which spreads their push; that they lie at
the front at a second blow and loosen there again. F. Pacheco-Vázquez and S. Dorbolo
(Sci. Rep. 3, 2158, 2013) dropped tubes whose beads struck together with them, not after:
there it took 1.5 times ``e`` times the empty tube's mass, half as much again as here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Both heads: their whole mass, kg, and their speed at the blow, m/s. Assumed.
HEAD_KG = 1.0
SPEED = 5.0
#: How stiff the faces are, N/m: orders of magnitude, assumed.
FACES: dict[str, float] = {"steel": 5.0e7, "plastic": 2.0e6, "rubber": 3.0e5}
#: The moment of the shot's landing is halved out so many times.
HALVINGS = 60
#: More stretches than any blow has: the search for the end stops there.
MOST_STRETCHES = 12


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the shot's share of the head's mass, its free way, m, the
    share of the speed a blow gives back, and the face."""

    share: float = 0.37
    gap_m: float = 0.01
    restitution: float = 0.6
    face: str = "steel"

    def __post_init__(self) -> None:
        if not (0 <= self.share <= 0.8):
            raise ValueError("the shot is naught to 80 per cent of the head")
        if not (0.001 <= self.gap_m <= 0.05):
            raise ValueError("the shot has 1 to 50 millimetres of free way")
        if not (0.05 <= self.restitution <= 1):
            raise ValueError("a blow gives back 5 to 100 per cent of the speed")
        if self.face not in FACES:
            raise ValueError("the face is of steel, plastic or rubber")


@dataclass(frozen=True)
class Stretch:
    """The shell between two events, from ``start`` s for ``lasts`` s: its way down since
    it first touched, m, swings about ``centre`` with ``a·cos + b·sin`` at ``omega`` per
    second, or, in the air (``omega`` 0), runs evenly from ``a`` at the speed ``b``.
    ``stiff`` is the face's stiffness on the way, N/m, ``mass`` what moves, kg."""

    start: float
    lasts: float
    centre: float
    a: float
    b: float
    omega: float
    stiff: float
    mass: float


@dataclass(frozen=True)
class Blow:
    """A blow worked out: its stretches, the last without an end; when the shot landed
    (``None`` without shot) and whether the face still pressed then; the energy lost in
    that landing, J; how often the head struck."""

    stretches: tuple[Stretch, ...]
    landed_s: float | None
    pressed: bool
    shot_j: float
    strikes: int


@dataclass(frozen=True)
class BlowFigures:
    """The page's numbers: the shot-filled head's, then (``solid_…``) the solid one's."""

    rebound: float
    jump_m: float
    peak_n: float
    impulse_ns: float
    push_s: float
    landed_s: float | None
    pressed: bool
    strikes: int
    second_s: float | None
    before_j: float
    back_j: float
    shot_j: float
    struck_j: float
    quiet_share: float
    solid_rebound: float
    solid_jump_m: float
    solid_peak_n: float
    solid_impulse_ns: float
    solid_push_s: float
    solid_struck_j: float


def way_m(p: Stretch, since: float) -> float:
    """The shell's way down so long after the stretch began, m."""
    if p.omega == 0:
        return p.a + p.b * since
    return p.centre + p.a * math.cos(p.omega * since) + p.b * math.sin(p.omega * since)


def speed_down(p: Stretch, since: float) -> float:
    """The shell's speed then, m/s, downwards."""
    if p.omega == 0:
        return p.b
    return p.omega * (p.b * math.cos(p.omega * since) - p.a * math.sin(p.omega * since))


def force_n(p: Stretch, since: float) -> float:
    """What the face presses with, N."""
    return p.stiff * (way_m(p, since) - p.centre)


def _pressing(start: float, way: float, speed: float, mass: float, stiff: float, centre: float) -> Stretch:
    omega = math.sqrt(stiff / mass)
    return Stretch(start, math.inf, centre, way - centre, speed / omega, omega, stiff, mass)


def _until(p: Stretch, reach: float | None) -> float:
    """How long a pressing stretch lasts: until it turns (``reach`` None) or, on the way
    out's line, until it lets go of the face or is pressed to ``reach`` again."""
    turn = math.atan2(p.b, p.a) / p.omega
    if reach is None:
        return turn
    swing = math.hypot(p.a, p.b)
    if p.b > 0 and p.centre + swing > reach:
        return turn - math.acos((reach - p.centre) / swing) / p.omega
    return turn + math.pi / (2 * p.omega)


def _landing(p: Stretch, gap: float) -> float | None:
    """When in this stretch the shot, still at full speed, has crossed its way."""

    def ahead(since: float) -> float:
        return SPEED * (p.start + since) - way_m(p, since) - gap

    if p.omega == 0:
        return -ahead(0.0) / (SPEED - p.b)
    if ahead(p.lasts) < 0:
        return None
    low, high = 0.0, p.lasts
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if ahead(middle) < 0:
            low = middle
        else:
            high = middle
    return high


def _cut(p: Stretch, lasts: float) -> Stretch:
    return Stretch(p.start, lasts, p.centre, p.a, p.b, p.omega, p.stiff, p.mass)


def strike(s: Setup) -> Blow:
    """The blow from the first touch until the head flies off for good."""
    stiff, back = FACES[s.face], FACES[s.face] / s.restitution**2
    shot = s.share * HEAD_KG
    free = shot > 0
    mass = HEAD_KG - shot
    t, way, speed = 0.0, 0.0, SPEED
    # Where the face was touched, and how deep it has been pressed from there.
    touch, deepest, fresh, pressing = 0.0, 0.0, True, True
    landed: float | None = None
    pressed, shot_j, strikes = False, 0.0, 1
    done: list[Stretch] = []
    for _ in range(MOST_STRETCHES):
        dent = touch + deepest * (1 - s.restitution**2)
        if not pressing:
            p = Stretch(t, math.inf, 0.0, way, speed, 0.0, 0.0, mass)
            if speed > 0:
                p = _cut(p, (touch - way) / speed)
        elif fresh:
            p = _pressing(t, way, speed, mass, stiff, touch)
            p = _cut(p, _until(p, None))
        else:
            p = _pressing(t, way, speed, mass, back, dent)
            p = _cut(p, _until(p, touch + deepest))
        lands = _landing(p, s.gap_m) if free else None
        if lands is not None:
            p = _cut(p, lands)
        done.append(p)
        if p.lasts == math.inf:
            break
        t += p.lasts
        way, speed = way_m(p, p.lasts), speed_down(p, p.lasts)
        if fresh and pressing:
            deepest = way - touch
        if lands is not None:
            landed, pressed, free = t, pressing, False
            shot_j = mass * shot / HEAD_KG * (SPEED - speed) ** 2 / 2
            speed = (mass * speed + shot * SPEED) / HEAD_KG
            mass = HEAD_KG
        elif not pressing:
            pressing, fresh, deepest = True, True, 0.0
            strikes += 1
        elif fresh:
            fresh, speed = False, 0.0
        elif speed > 0:
            fresh = True
        else:
            pressing, touch = False, dent
    return Blow(tuple(done), landed, pressed, shot_j, strikes)


def _pushes(blow: Blow) -> tuple[Stretch, ...]:
    return tuple(p for p in blow.stretches if p.omega > 0)


def _peak(blow: Blow) -> float:
    """The greatest force: at an end of a pressing stretch or where it turns."""
    peak = 0.0
    for p in _pushes(blow):
        turn = math.atan2(p.b, p.a) / p.omega
        peak = max(peak, force_n(p, min(max(turn, 0.0), p.lasts)))
    return peak


def _impulse(blow: Blow) -> float:
    """The force summed over the time, N·s: the sines' areas."""
    return sum(
        p.stiff / p.omega * (p.a * math.sin(p.omega * p.lasts) + p.b * (1 - math.cos(p.omega * p.lasts)))
        for p in _pushes(blow)
    )


def quiet_share(restitution: float) -> float:
    """The share of shot whose momentum just cancels the shell's bounce, if it lands late."""
    return restitution / (1 + restitution)


def figures(s: Setup, blow: Blow | None = None) -> BlowFigures:
    """The page's numbers for the shot-filled head and, beside it, for a solid one."""
    blow = blow or strike(s)
    solid = strike(Setup(0.0, s.gap_m, s.restitution, s.face))
    rebound, solid_rebound = -blow.stretches[-1].b, -solid.stretches[-1].b
    before = HEAD_KG * SPEED**2 / 2
    back, solid_back = (HEAD_KG * v**2 / 2 for v in (rebound, solid_rebound))
    flights = [i for i, p in enumerate(blow.stretches[:-1]) if p.omega == 0]
    second = blow.stretches[flights[-1] + 1].start if blow.strikes > 1 else None
    return BlowFigures(
        rebound=rebound,
        jump_m=rebound**2 / (2 * G),
        peak_n=_peak(blow),
        impulse_ns=_impulse(blow),
        push_s=sum(p.lasts for p in _pushes(blow)),
        landed_s=blow.landed_s,
        pressed=blow.pressed,
        strikes=blow.strikes,
        second_s=second,
        before_j=before,
        back_j=back,
        shot_j=blow.shot_j,
        struck_j=before - back - blow.shot_j,
        quiet_share=quiet_share(s.restitution),
        solid_rebound=solid_rebound,
        solid_jump_m=solid_rebound**2 / (2 * G),
        solid_peak_n=_peak(solid),
        solid_impulse_ns=_impulse(solid),
        solid_push_s=sum(p.lasts for p in _pushes(solid)),
        solid_struck_j=before - solid_back,
    )
