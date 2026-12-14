"""Coriolis at the billiard table: the cue ball strikes the object ball off
centre, and its path after the hit runs straight at first and then bends (the
page ``billiards``).

The exhibit is the players' own. Struck without spin ("stun"), the cue ball
and the object ball part at a right angle; struck so that it rolls, the cue
ball first runs along the same line and then bends forward, leaving about 30°
from the line it came in on (the "30° rule").

**The hit** (Alciatore, TP 3.1; Wikipedia, "Elastic collision"). Two equal,
smooth, perfectly elastic balls: the force acts along the line of their
centres alone, so the object ball takes the cue ball's velocity along that line,
``v·cos φ``, and the cue ball keeps the part across it, ``v·sin φ`` along the
tangent line, ``φ`` the cut angle. Smooth balls pass no spin on: the cue ball
keeps all of its spin, the object ball leaves with none.

**The cue's height.** A level cue striking ``h`` above the centre gives the
impulse ``J = m·v`` and the angular impulse ``h·J = (2/5)·m·R²·ω``: the spin
carries the centre at ``R·ω = (5/2)·(h/R)·v``. At ``h = (2/5)·R`` that is
``v`` itself, rolling from the start; below the centre it turns backwards
(draw). This module takes the spin at the hit to be the cue's: the run from
the cue to the object ball, where the cloth turns every spin towards rolling,
is left out.

**On the cloth** (Coriolis 1835; Alciatore, TP A.4). A sliding ball's contact
point slips at ``u = v − w``, ``w = ω × r`` the velocity its spin alone would
give the centre rolling. The cloth's friction ``μ·m·g`` acts against the slip;
it slows the centre at ``μ·g`` and changes ``w`` at ``(5/2)·μ·g``, both along
``−û``, so the slip shrinks at ``(7/2)·μ·g`` without turning. A constant force
in a constant direction: the path is a parabola, for ``Δt = 2·|u₀|/(7·μ·g)``,
and then the ball rolls on in a straight line at ``v_f = (5/7)·v₀ +
(2/7)·w₀``, which does not depend on ``μ``. For a rolling cue ball after a
cut, ``tan θ_c = sin φ·cos φ/(sin² φ + 2/5)``, at most 33.7° (Wallace &
Schroeder; Alciatore, TP 3.3); without spin it keeps to the tangent line,
``90° − φ``; a ball sliding without spin rolls after ``12/49·v²/(μ·g)``
(Alciatore, TP 4.1; Coriolis's ``24/49·W₀²/(2fg)``). Closed forms throughout,
for each phase: nothing is stepped.

**The table.** A pool ball 2.25 in (57.15 mm) across and the cloth's sliding
friction 0.2, both Alciatore's typical values.

**What it leaves out, and why.** Friction between the balls, which throws the
object ball a little off the line of centres and the cue ball a little forward
(Alciatore's TP A.5 and A.6: under a few degrees); the balls' restitution below
one; side spin, which a level cue's height cannot give and which does not change
the slip at the contact anyway; the cue's own speed lost to the hit and the
cue's angle; rolling resistance and the spin's slow decay once the balls roll,
which only end the run; the cushions; and the run to the object ball, so that
the spin the reader picks is the spin at the hit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: A pool ball's diameter, 2.25 in, m (Alciatore's "ball diameter: 2.25 in").
BALL_DIAMETER_M = 0.05715
#: The cloth's sliding friction, Alciatore's typical value (0.15 to 0.4).
CLOTH_FRICTION = 0.2
#: The cue's height, over the radius, at which the ball rolls from the start: 2/5.
ROLLING_TIP = 0.4
#: How far above or below the centre the cue may strike, over the radius:
#: farther out the tip slips off the ball.
TIP_LIMIT = 0.5
#: ``(5/2)·h/R``: the spin's speed over the ball's for a level cue, ``m·R²/I``.
SPIN_PER_TIP = 2.5
#: The widest cut the engine takes, degrees: at 90° the balls miss.
CUT_MAX_DEG = 85.0


@dataclass(frozen=True)
class Shot:
    #: ``φ``: between the cue ball's line and the line of the centres at the hit.
    cut_deg: float = 30.0
    #: ``h/R``: where the cue strikes, above the centre (+) or below it (−).
    tip: float = ROLLING_TIP
    #: ``v``: the cue ball's speed at the hit.
    speed_m_s: float = 2.0
    #: ``μ``: the cloth's sliding friction.
    friction: float = CLOTH_FRICTION

    def __post_init__(self) -> None:
        if not 0.0 <= self.cut_deg <= CUT_MAX_DEG:
            raise ValueError("the cut angle is between 0° (full) and 85°")
        if not -TIP_LIMIT <= self.tip <= TIP_LIMIT:
            raise ValueError("the cue strikes at most half the radius above or below the centre")
        if not 0.1 <= self.speed_m_s <= 6.0:
            raise ValueError("the cue ball runs at between 0.1 and 6 m/s")
        if not 0.05 <= self.friction <= 0.6:
            raise ValueError("the cloth's friction is between 0.05 and 0.6")


def spin_ratio(tip: float) -> float:
    """``R·ω/v = (5/2)·h/R``: 1 rolls, 0 slides without spin, below naught draws."""
    return SPIN_PER_TIP * tip


@dataclass(frozen=True)
class Run:
    """One ball on the cloth from the hit on, in the aim's frame: ``y`` along
    the cue ball's line, ``x`` across it, the object ball's centre at the
    origin. Sliding, a constant acceleration; then rolling, straight on."""

    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float
    #: ``−μ·g·û₀``, while it slides.
    ax_m_s2: float
    ay_m_s2: float
    #: ``Δt = 2·|u₀|/(7·μ·g)``.
    slide_s: float
    #: ``(5/7)·v₀ + (2/7)·w₀``: how it rolls on.
    fx_m_s: float
    fy_m_s: float


def run(start: tuple[float, float], v: tuple[float, float], w: tuple[float, float], friction: float) -> Run:
    """A ball at ``start`` moving at ``v``, its spin carrying the centre at
    ``w`` were it rolling: it slides until its contact stops slipping, then
    rolls. A ball whose contact does not slip rolls (or lies) from the start."""
    ux, uy = v[0] - w[0], v[1] - w[1]
    slip = math.hypot(ux, uy)
    if slip == 0.0:
        return Run(start[0], start[1], v[0], v[1], 0.0, 0.0, 0.0, v[0], v[1])
    a = friction * G
    return Run(
        x_m=start[0],
        y_m=start[1],
        vx_m_s=v[0],
        vy_m_s=v[1],
        ax_m_s2=-a * ux / slip,
        ay_m_s2=-a * uy / slip,
        slide_s=2 * slip / (7 * a),
        fx_m_s=v[0] - 2 * ux / 7,
        fy_m_s=v[1] - 2 * uy / 7,
    )


def position(r: Run, t: float) -> tuple[float, float]:
    """Where the ball's centre is ``t`` seconds after the hit: on its parabola
    while it slides, then on the straight line."""
    if t < 0:
        raise ValueError("the run starts at the hit")
    s = min(t, r.slide_s)
    x = r.x_m + r.vx_m_s * s + r.ax_m_s2 * s * s / 2
    y = r.y_m + r.vy_m_s * s + r.ay_m_s2 * s * s / 2
    rolled = t - s
    return x + r.fx_m_s * rolled, y + r.fy_m_s * rolled


@dataclass(frozen=True)
class Hit:
    cue: Run
    target: Run


def hit(shot: Shot) -> Hit:
    """The two balls just after the hit. The line of the centres runs from the
    cue ball to the object ball along ``n = (−sin φ, cos φ)``, so the cue ball's
    centre is one diameter back along it, and the tangent line is
    ``t = (cos φ, sin φ)``."""
    phi = math.radians(shot.cut_deg)
    s, c = math.sin(phi), math.cos(phi)
    v = shot.speed_m_s
    d = BALL_DIAMETER_M
    spin = (0.0, spin_ratio(shot.tip) * v)
    cue = run((d * s, -d * c), (v * s * c, v * s * s), spin, shot.friction)
    target = run((0.0, 0.0), (-v * c * s, v * c * c), (0.0, 0.0), shot.friction)
    return Hit(cue, target)


def heading_deg(vx: float, vy: float) -> float:
    """The direction ``(vx, vy)`` points, in degrees from the cue ball's line
    towards the cue ball's side: 0 straight on, 90 square across, 180 back."""
    return math.degrees(math.atan2(vx, vy))


@dataclass(frozen=True)
class BilliardsFigures:
    #: ``R·ω/v`` at the hit.
    spin: float
    #: The share of the object ball the cue ball covers on its line, ``1 − sin φ``.
    fraction: float
    #: Where the cue ball rolls on to, from its line; naught if it lies still.
    cue_deg: float
    #: Where the object ball runs, from the cue ball's line, to the other side: ``φ``.
    target_deg: float
    #: Between the two balls' paths once both roll.
    between_deg: float
    #: How far the cue ball's path turns while it slides: from the tangent line's
    #: ``90° − φ`` to where it rolls on (forward +, back −); naught after a full hit.
    bend_deg: float
    #: The cue ball lies still after the hit: a full stun shot.
    stopped: bool
    cue_slide_s: float
    #: How far from where it struck the cue ball is when it begins to roll.
    cue_roll_m: float
    cue_speed_m_s: float
    target_slide_s: float
    target_roll_m: float
    target_speed_m_s: float


def _rolls_at_m(r: Run) -> float:
    x, y = position(r, r.slide_s)
    return math.hypot(x - r.x_m, y - r.y_m)


def figures(shot: Shot) -> BilliardsFigures:
    h = hit(shot)
    cue_speed = math.hypot(h.cue.fx_m_s, h.cue.fy_m_s)
    cue_deg = heading_deg(h.cue.fx_m_s, h.cue.fy_m_s)
    target_deg = -heading_deg(h.target.fx_m_s, h.target.fy_m_s)
    return BilliardsFigures(
        spin=spin_ratio(shot.tip),
        fraction=1 - math.sin(math.radians(shot.cut_deg)),
        cue_deg=cue_deg,
        target_deg=target_deg,
        between_deg=cue_deg + target_deg,
        # A full hit leaves the cue ball at rest on the line: it starts from
        # there straight, forward, back or not at all, and bends nowhere.
        bend_deg=0.0 if shot.cut_deg == 0.0 else 90.0 - shot.cut_deg - cue_deg,
        stopped=cue_speed == 0.0,
        cue_slide_s=h.cue.slide_s,
        cue_roll_m=_rolls_at_m(h.cue),
        cue_speed_m_s=cue_speed,
        target_slide_s=h.target.slide_s,
        target_roll_m=_rolls_at_m(h.target),
        target_speed_m_s=math.hypot(h.target.fx_m_s, h.target.fy_m_s),
    )
