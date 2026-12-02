"""Write what the engine answers for the experiments' two simulations, so the
browser can be held to it: `frontend/src/features/experiments/simulate/engine-cases.json`.

The pendulum (`pendulum.py`, the block the swinging exhibits stand on) and the
pendulum wave's tuning (`wave.py`) are written here too: Jacobi's functions,
the exact angle, a stepped swing, the row's lengths and lags.

The ball in the hanging sphere and the magnet car on its ramps answer a hand
sixty times a second, and the race's balls in their pit are a time loop the
API's budget has no room for, so they run in the browser
(`frontend/src/features/experiments/simulate/sphere.ts`, `coil.ts`), ported
from `domain/experiments/sphere.py`, `coil.py` and `platform.py`. A port is only as good as
the check that it still says what the original says; this script is the
original's half of that check, the course's way (`write-dynamics-cases.py`):
it runs the engine on a handful of cases — a sweep, a jump, a hollow ball, a
swing along a line, a ball started on its orbit; the press rule, the buttons
the wrong way round, a late and an early hand, an open coil, nobody pressing,
a recorded visitor, another build — and writes every figure and a thinned copy
of every curve. `simulate.test.ts` runs the port on the same inputs and
compares; `tests/unit/test_experiments_browser.py` fails the backend suite when
the engine no longer writes this file as it stands.

The runs are shorter than a visitor's: long enough to cross every branch (a
capture into the orbit, a top reached, a car trapped), short enough that both
halves of the check take seconds.

Run from `backend/`:

    uv run python ../scripts/write-experiments-cases.py

Pure arithmetic and a file write: no database, no settings, nothing random.
"""

from __future__ import annotations

import importlib
import json
import math
import sys
from dataclasses import asdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
# `backend/` is not an installed package; the tests find it as their rootdir.
sys.path.insert(0, str(ROOT / "backend"))

# By module path: the barrel exports `run` under two names and the modules'
# constants are the modules' own.
sphere = importlib.import_module("staunlabor.domain.experiments.sphere")
coil = importlib.import_module("staunlabor.domain.experiments.coil")
platform = importlib.import_module("staunlabor.domain.experiments.platform")
race = importlib.import_module("staunlabor.domain.experiments.race")
pit = importlib.import_module("staunlabor.domain.experiments.pit")
elephant = importlib.import_module("staunlabor.domain.experiments.elephant")
smoke = importlib.import_module("staunlabor.domain.experiments.smoke")
cannon = importlib.import_module("staunlabor.domain.experiments.cannon")
pendulum = importlib.import_module("staunlabor.domain.experiments.pendulum")
numerics = importlib.import_module("staunlabor.domain.experiments.numerics")
wave = importlib.import_module("staunlabor.domain.experiments.wave")
harmonograph = importlib.import_module("staunlabor.domain.experiments.harmonograph")
cone = importlib.import_module("staunlabor.domain.experiments.cone")
parabola = importlib.import_module("staunlabor.domain.experiments.parabola")
coupled = importlib.import_module("staunlabor.domain.experiments.coupled")
peg = importlib.import_module("staunlabor.domain.experiments.peg")
maxwell = importlib.import_module("staunlabor.domain.experiments.maxwell")
chaos = importlib.import_module("staunlabor.domain.experiments.chaos")
waterwheel = importlib.import_module("staunlabor.domain.experiments.waterwheel")
foucault = importlib.import_module("staunlabor.domain.experiments.foucault")
coriolis = importlib.import_module("staunlabor.domain.experiments.coriolis")
cradle = importlib.import_module("staunlabor.domain.experiments.cradle")
well = importlib.import_module("staunlabor.domain.experiments.well")
resonance = importlib.import_module("staunlabor.domain.experiments.resonance")
gyroscope = importlib.import_module("staunlabor.domain.experiments.gyroscope")
arch = importlib.import_module("staunlabor.domain.experiments.arch")
levitation = importlib.import_module("staunlabor.domain.experiments.levitation")
circuit = importlib.import_module("staunlabor.domain.experiments.circuit")
plates = importlib.import_module("staunlabor.domain.experiments.plates")
vessel = importlib.import_module("staunlabor.domain.experiments.vessel")
bounce = importlib.import_module("staunlabor.domain.experiments.bounce")
overhang = importlib.import_module("staunlabor.domain.experiments.overhang")
galton = importlib.import_module("staunlabor.domain.experiments.galton")
needle = importlib.import_module("staunlabor.domain.experiments.needle")
brownian = importlib.import_module("staunlabor.domain.experiments.brownian")
decay = importlib.import_module("staunlabor.domain.experiments.decay")
film = importlib.import_module("staunlabor.domain.experiments.film")
diver = importlib.import_module("staunlabor.domain.experiments.diver")
ship = importlib.import_module("staunlabor.domain.experiments.ship")
chladni = importlib.import_module("staunlabor.domain.experiments.chladni")
colour = importlib.import_module("staunlabor.domain.experiments.colour")
rainbow = importlib.import_module("staunlabor.domain.experiments.rainbow")
sky = importlib.import_module("staunlabor.domain.experiments.sky")
slits = importlib.import_module("staunlabor.domain.experiments.slits")
polarizer = importlib.import_module("staunlabor.domain.experiments.polarizer")
contact = importlib.import_module("staunlabor.domain.experiments.contact")
jet = importlib.import_module("staunlabor.domain.experiments.jet")
beats = importlib.import_module("staunlabor.domain.experiments.beats")
spring = importlib.import_module("staunlabor.domain.experiments.spring")
string = importlib.import_module("staunlabor.domain.experiments.string")
kapitza = importlib.import_module("staunlabor.domain.experiments.kapitza")
metronomes = importlib.import_module("staunlabor.domain.experiments.metronomes")
doppler = importlib.import_module("staunlabor.domain.experiments.doppler")
buckling = importlib.import_module("staunlabor.domain.experiments.buckling")
cage = importlib.import_module("staunlabor.domain.experiments.cage")
stirling = importlib.import_module("staunlabor.domain.experiments.stirling")
strobe = importlib.import_module("staunlabor.domain.experiments.strobe")
moire = importlib.import_module("staunlabor.domain.experiments.moire")
unstir = importlib.import_module("staunlabor.domain.experiments.unstir")
wheels = importlib.import_module("staunlabor.domain.experiments.wheels")
rollers = importlib.import_module("staunlabor.domain.experiments.rollers")
mirage = importlib.import_module("staunlabor.domain.experiments.mirage")
caustic = importlib.import_module("staunlabor.domain.experiments.caustic")
kelvin = importlib.import_module("staunlabor.domain.experiments.kelvin")
rubens = importlib.import_module("staunlabor.domain.experiments.rubens")
slinky = importlib.import_module("staunlabor.domain.experiments.slinky")
# Newton's cannon: `orbit` is the barrel's name for the hanging sphere's orbit.
newton_cannon = importlib.import_module("staunlabor.domain.experiments.newton_cannon")
reaction = importlib.import_module("staunlabor.domain.experiments.reaction")

TARGET = ROOT / "frontend/src/features/experiments/simulate/engine-cases.json"
#: Points kept per curve: enough to see a curve that went wrong, few enough that
#: the file stays a test fixture rather than a data set.
KEPT = 24


def _on_orbit() -> dict[str, Any]:
    still = sphere.Sphere(rolling_resistance=0.0)
    o = sphere.orbit(still, 2.0)
    assert o is not None
    return {
        "sphere": still,
        "drive": sphere.Drive(radius_m=0.0, sweep_s=0.0, hold_s=4.0),
        "start_angle_deg": o.angle_deg,
        "start_speed_m_s": o.speed_m_s,
    }


SPHERE_CASES: dict[str, dict[str, Any]] = {
    "a sweep carries the ball up": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.02, start_hz=0.7, end_hz=2.0, sweep_s=12.0, hold_s=3.0),
    },
    "a jump leaves it near the bottom": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.02, end_hz=2.5, sweep_s=0.0, hold_s=6.0),
    },
    "a hollow ball": {
        "sphere": sphere.Sphere(ball=sphere.BallKind.HOLLOW),
        "drive": sphere.Drive(radius_m=0.02, start_hz=0.6, end_hz=1.6, sweep_s=6.0, hold_s=2.0),
    },
    "back and forth along a line": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.015, end_hz=0.95, sweep_s=0.0, hold_s=6.0, path=sphere.DrivePath.LINE),
    },
    "started on its orbit": _on_orbit(),
    "shaken hard along a line from high up: it leaves the wall": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.05, end_hz=3.0, sweep_s=0.0, hold_s=1.0, path=sphere.DrivePath.LINE),
        "start_angle_deg": 85.0,
    },
    "a small sphere, a big ball, much resistance, a coarse step": {
        "sphere": sphere.Sphere(shell_radius_m=0.10, ball_radius_m=0.04, rolling_resistance=0.05),
        "drive": sphere.Drive(radius_m=0.03, start_hz=1.0, end_hz=2.2, sweep_s=4.0, hold_s=2.0),
        "start_angle_deg": 30.0,
        "step_s": 2e-3,
    },
}

_FAST_FROM_THE_MIDDLE = {"start_x_m": 0.0, "start_speed_m_s": 1.4}

COIL_CASES: dict[str, dict[str, Any]] = {
    "the rule": {"visitor": coil.PressRule(), "duration_s": 9.0},
    "the buttons the wrong way round": {"visitor": coil.PressRule(reversed=True), "duration_s": 4.0},
    "a hand 30 ms late": {"visitor": coil.PressRule(late_s=0.03), "duration_s": 6.0},
    "a hand 20 ms early": {"visitor": coil.PressRule(late_s=-0.02), "duration_s": 4.0},
    "an open coil": {"exhibit": coil.CoilExhibit(idle=coil.Idle.OPEN), "visitor": coil.PressRule(), "duration_s": 4.0},
    "nobody pressing": {"visitor": None, "duration_s": 4.0},
    "a recorded visitor": {
        "exhibit": coil.CoilExhibit(idle=coil.Idle.OPEN),
        "visitor": coil.Scripted(
            presses=(
                (0.30, 0.36, coil.Press.PLUS),
                (0.40, 0.47, coil.Press.MINUS),
                (1.00, 1.20, coil.Press.MINUS),
                (2.00, 2.05, coil.Press.PLUS),
            )
        ),
        "duration_s": 3.0,
    },
    "400 turns at 3 V": {
        "exhibit": coil.CoilExhibit(coil=coil.Coil(turns=400, resistance_ohm=6.6), supply_v=3.0),
        "visitor": coil.PressRule(),
        "duration_s": 6.0,
    },
    "a heavy car on short steep ramps, fast from the middle": {
        "exhibit": coil.CoilExhibit(
            track=coil.Track(car_mass_kg=0.5, ramp_length_m=0.15, ramp_radius_m=0.3, rolling_resistance=0.02)
        ),
        "visitor": coil.PressRule(window_m=0.04),
        "duration_s": 3.0,
        **_FAST_FROM_THE_MIDDLE,
    },
}

#: The timing curve the page draws: one pass at a metre a second.
TIMING_SPEED_M_S = 1.0
TIMING_LATES_S = (-0.04, -0.02, 0.0, 0.01, 0.02, 0.04, 0.06)


#: The platform: pulling in and out under the bearing's friction; hand weights
#: and a push without friction; a spin the bearing stops; and the inertia's
#: parts at postures across the range, which is what the page computes live.
PLATFORM_CASES: dict[str, dict[str, Any]] = {
    "stand_up_and_lean_out": {
        "body": platform.Body(),
        "platform": platform.Platform(),
        "start": platform.Posture(lean_m=0.3),
        "momentum": 20.0,
        "moves": (
            platform.Move(at_s=1.0, lean_m=0.0, over_s=2.0),
            platform.Move(at_s=5.0, lean_m=0.3, over_s=1.0),
        ),
        "duration_s": 8.0,
    },
    "a_push_without_friction": {
        "body": platform.Body(mass_kg=85.0, shoulder_m=0.25),
        "platform": platform.Platform(friction_n_m=0.0, mass_kg=30.0, radius_m=0.45),
        "start": platform.Posture(),
        "momentum": 0.0,
        "moves": (
            platform.Move(at_s=0.5, lean_m=0.35, over_s=0.5, push=12.0),
            platform.Move(at_s=2.0, lean_m=0.1, over_s=1.5),
        ),
        "duration_s": 5.0,
    },
    "the_bearing_stops_it": {
        "body": platform.Body(),
        "platform": platform.Platform(friction_n_m=2.0),
        "start": platform.Posture(lean_m=0.15),
        "momentum": 5.0,
        "moves": (),
        "duration_s": 4.0,
    },
}

#: Leans the inertia is written out at, part by part.
POSTURES = [0.0, 0.05, 0.13, 0.3, 0.4, 0.217]

#: The pit the race's balls jump into: the default race, hollow balls on the
#: shortest run, blocks that slide (and so do not turn) on the longest — each
#: run until the balls lie still, which crosses every contact: a side, the
#: bottom, a wall, ball on ball.
PIT_CASES: dict[str, Any] = {
    "the default race": race.Race(),
    "hollow balls, the shortest run": race.Race(drop_m=0.4, run_m=0.45, ball=race.RaceBall.HOLLOW),
    "blocks that slide, the longest run": race.Race(drop_m=0.3, run_m=1.8, ball=race.RaceBall.SLIDING),
}


#: The elephant: the ball rising from the rim to its height, a push it comes
#: back from, a tilt it cannot hold, too little air to lift it, and another build
#: whose jet is tilted once the ball has risen (tilted from the start, the rise
#: carries it out sideways: 20° below a static limit of 36° is too much there).
ELEPHANT_CASES: dict[str, dict[str, Any]] = {
    "from the rim to its height": {"elephant": elephant.Elephant(), "moves": (), "duration_s": 3.0},
    "a push it comes back from": {
        "elephant": elephant.Elephant(),
        "moves": (elephant.Move(at_s=1.5, tilt_deg=0.0, over_s=0.0, nudge_m_s=0.8),),
        "duration_s": 3.0,
    },
    "a tilt it cannot hold": {
        "elephant": elephant.Elephant(),
        "moves": (elephant.Move(at_s=1.0, tilt_deg=70.0, over_s=1.5),),
        "duration_s": 4.0,
    },
    "too little air": {
        "elephant": elephant.Elephant(jet=elephant.Jet(speed_m_s=11.0)),
        "moves": (),
        "duration_s": 1.0,
    },
    "another build, held tilted": {
        "elephant": elephant.Elephant(
            jet=elephant.Jet(opening_m=0.06, speed_m_s=18.0),
            ball=elephant.FloatingBall(diameter_m=0.12, mass_kg=0.02),
            coanda=0.6,
        ),
        "moves": (elephant.Move(at_s=1.0, tilt_deg=20.0, over_s=1.0),),
        "duration_s": 3.0,
    },
}

#: Single evaluations of the forces, where a run passes quickly or never.
ELEPHANT_POINTS = ((0.05, 0.0, 0.0), (0.3, 0.04, 0.0), (0.5, -0.1, 30.0), (1.2, 0.2, 60.0), (-0.1, 0.0, 0.0))


#: The smoke ring: presses as a hand makes them — smooth, too fast, too slow,
#: uneven with a pause and a pull back up — and a narrow hole that leaves a
#: trailing jet; and the three kinds of flight.
SMOKE_PRESSES: dict[str, dict[str, Any]] = {
    "half a second": {"exhibit": smoke.SmokeExhibit(), "push": smoke.Push(0.08, 0.5)},
    "a jab": {"exhibit": smoke.SmokeExhibit(), "push": smoke.Push(0.08, 0.1)},
    "a slow press": {"exhibit": smoke.SmokeExhibit(), "push": smoke.Push(0.06, 2.0)},
    "a narrow hole": {
        "exhibit": smoke.SmokeExhibit(drum=smoke.Drum(hole_m=0.15, ring_m=0.3)),
        "push": smoke.Push(0.08, 0.5),
    },
}
#: A hand's press as sampled, uneven: down, a pause, a little back up, down again.
SMOKE_HAND = (
    (0.0, 0.05, 0.1, 0.2, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7),
    (0.0, 0.004, 0.015, 0.035, 0.035, 0.03, 0.033, 0.05, 0.07, 0.08),
)
SMOKE_FLIGHTS = {"half a second": 3.0, "a jab": 2.0, "a slow press": 4.0}

#: The ball cannon: the exhibit's stack through its impact and the start of
#: the climb, two balls with a gap, the big ball on top, one lossless ball, and
#: a stiff, soft-bouncing stack — Hertz's contacts closing, overlapping and
#: opening, a contact staying closed at the end — and the big ball on top from
#: high up, its contacts resting through the fall in large steps and then
#: struck by the floor. Short: every step of a
#: contact is fifty small ones, and the page's drops are run in the browser.
CANNON_CASES: dict[str, dict[str, Any]] = {
    "the exhibit": {"stack": cannon.BallStack(), "duration_s": 0.6},
    "cut off mid-impact": {"stack": cannon.BallStack(), "duration_s": 0.455},
    "two balls, a gap": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.10), cannon.Ball(0.05)), gap_m=0.03, drop_m=0.6),
        "duration_s": 0.5,
    },
    "upside down": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.05), cannon.Ball(0.07), cannon.Ball(0.10)), drop_m=0.3),
        "duration_s": 0.4,
    },
    "upside down from high up": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.05), cannon.Ball(0.07), cannon.Ball(0.10)), drop_m=1.5),
        "duration_s": 0.65,
    },
    "one ball, lossless": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.07),), floor_restitution=1.0, drop_m=0.5),
        "duration_s": 0.6,
    },
    "stiff and soft-bouncing": {
        "stack": cannon.BallStack(floor_restitution=0.5, ball_restitution=0.4, drop_m=0.4, youngs_mpa=40.0),
        "duration_s": 0.5,
    },
}


#: Jacobi's functions where the AGM is short and where it is long, on both sides
#: of zero and past a period, and at the ends of the parameter.
JACOBI_POINTS: tuple[tuple[float, float], ...] = (
    (0.3, 0.0),
    (0.3, 1e-20),
    (-2.2, 0.1),
    (1.7, 0.5),
    (5.0, 0.9),
    (11.0, 0.999),
    (0.7, 1.0),
)

#: The exact pendulum: small, wide, nearly over the top, and a minute in.
PENDULUM_ANGLES: tuple[tuple[float, float, float], ...] = (
    (0.34, 15.0, 0.37),
    (0.34, 15.0, 60.0),
    (0.21, 2.0, 59.3),
    (1.0, 90.0, 1.1),
    (2.0, 170.0, 7.7),
    (0.5, 0.0, 1.0),
)

#: The stepped pendulum: free, damped, and at a coarse step.
SWING_CASES: dict[str, dict[str, Any]] = {
    "a wide free swing": {"length_m": 0.5, "amplitude_deg": 60.0, "duration_s": 3.0},
    "a damped swing": {"length_m": 1.0, "amplitude_deg": 20.0, "duration_s": 4.0, "damping_per_s": 0.3},
    "a coarse step": {"length_m": 0.2, "amplitude_deg": 120.0, "duration_s": 2.0, "step_s": 5e-3},
}

#: The pendulum wave: the default row, a textbook one let go wide, and a short
#: row of few swings.
WAVE_CASES: dict[str, Any] = {
    "the default row": wave.PendulumWave(),
    "tuned for small swings, let go at 30°": wave.PendulumWave(tuned_deg=0.0, amplitude_deg=30.0),
    "five pendulums, a slow cycle": wave.PendulumWave(count=5, cycle_s=90.0, longest_swings=40, amplitude_deg=8.0),
}


#: The harmonograph: the default drawing, an undamped pair let go at different
#: widths, phases past half a swing, and a near 1:1 at a coarse step.
HG = harmonograph.HarmonographPendulum
HARMONOGRAPH_CASES: dict[str, dict[str, Any]] = {
    "the default drawing": {"h": harmonograph.Harmonograph(), "duration_s": 6.0},
    "undamped, let go at 30° and 5°": {
        "h": harmonograph.Harmonograph(
            pen=HG(amplitude_deg=30.0, damping_per_s=0.0), board=HG(length_m=0.36, amplitude_deg=5.0, damping_per_s=0.0)
        ),
        "duration_s": 4.0,
    },
    "phases past half a swing, heavily damped": {
        "h": harmonograph.Harmonograph(
            pen=HG(phase_deg=250.0, damping_per_s=0.5), board=HG(length_m=0.2, phase_deg=135.0, damping_per_s=0.3)
        ),
        "duration_s": 3.0,
    },
    "near one to one, a coarse step": {
        "h": harmonograph.Harmonograph(board=HG(length_m=0.79, phase_deg=90.0)),
        "duration_s": 5.0,
        "step_s": 4e-3,
    },
}


#: The double cone: the default, up the rails; steep rails, down them from the
#: top; rails at the boundary, where it stays; a fat cone on wide short rails at
#: a coarse step.
CONE_CASES: dict[str, dict[str, Any]] = {
    "the default, up the rails": {"ex": cone.ConeExhibit(), "duration_s": 3.0},
    "steep rails, down them": {"ex": cone.ConeExhibit(rails=cone.Rails(slope_deg=10.0)), "duration_s": 4.0},
    "at the boundary": {
        "ex": cone.ConeExhibit(rails=cone.Rails(slope_deg=7.546280442894854)),
        "duration_s": 0.5,
        "start_x_m": 0.1,
    },
    "a fat cone, wide short rails, a coarse step": {
        "ex": cone.ConeExhibit(cone.DoubleCone(0.12, 35.0), cone.Rails(30.0, 6.0, 0.05, 0.15)),
        "duration_s": 2.0,
        "step_s": 4e-3,
    },
}

#: The water parabola: a surface wet, at the dry rate, dry, spilling, at rest;
#: and the water spinning up, spinning down, and from one rate to a faster one.
PARABOLA_RATES = (0.0, 6.0, 13.20380416563516, 15.0, 25.0)
PARABOLA_SPINS: dict[str, dict[str, Any]] = {
    "spinning up": {"v": parabola.Vessel(), "vessel_rate": 10.0, "duration_s": 20.0},
    "spinning down": {"v": parabola.Vessel(), "vessel_rate": 0.0, "duration_s": 20.0, "start_rate": 12.0},
    "a shallow wide dish, faster, a coarse step": {
        "v": parabola.Vessel(radius_m=0.5, height_m=0.2, fill_m=0.02),
        "vessel_rate": 6.0,
        "duration_s": 10.0,
        "start_rate": 3.0,
        "step_s": 0.05,
    },
}

#: The coupled pendulums: one pushed, both together, against each other wide,
#: unequal and damped, and no spring at all at a coarse step.
CB = coupled.Bob
COUPLED_CASES: dict[str, dict[str, Any]] = {
    "one pushed": {"cp": coupled.CoupledPendulums(), "start": coupled.Start.ONE, "amplitude_deg": 5.0},
    "both together": {"cp": coupled.CoupledPendulums(), "start": coupled.Start.TOGETHER, "amplitude_deg": 10.0},
    "against each other, wide": {
        "cp": coupled.CoupledPendulums(spring_n_m=3.0),
        "start": coupled.Start.AGAINST,
        "amplitude_deg": 40.0,
    },
    "unequal and damped": {
        "cp": coupled.CoupledPendulums(right=CB(0.6, 0.3), spring_at_m=0.4, damping_per_s=0.2),
        "start": coupled.Start.ONE,
        "amplitude_deg": 15.0,
    },
    "no spring, a coarse step": {
        "cp": coupled.CoupledPendulums(spring_n_m=0.0),
        "start": coupled.Start.ONE,
        "amplitude_deg": 20.0,
        "step_s": 5e-3,
    },
}

#: Galileo's pendulum: the same height, over the top, slack and taut again, and
#: a long string at a coarse step.
PEG_CASES: dict[str, dict[str, Any]] = {
    "the same height": {"p": peg.PegPendulum(), "duration_s": 5.0},
    "over the top": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.62), "duration_s": 3.0},
    "slack, then taut": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.58), "duration_s": 4.0},
    "the page's slack string, wound over the peg in flight": {
        "p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.55),
        "duration_s": 4.0,
    },
    "slack, then off the peg in flight": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.45), "duration_s": 4.0},
    "a long string, a coarse step": {
        "p": peg.PegPendulum(length_m=3.0, peg_depth_m=2.0, start_deg=70.0),
        "duration_s": 6.0,
        "step_s": 4e-3,
    },
}

#: Maxwell's wheel: the default disc over two bounces, a lossless ring, and a
#: heavy wheel on a fat axle with soft strings, sampled finely.
MAXWELL_CASES: dict[str, dict[str, Any]] = {
    "the default disc": {"w": maxwell.MaxwellWheel(), "duration_s": 14.0, "samples": 50},
    "a ring without losses": {
        "w": maxwell.MaxwellWheel(shape=maxwell.Shape.RING, loss=0.0, drop_m=0.3),
        "duration_s": 8.0,
        "samples": 50,
    },
    "a heavy wheel, a fat axle, soft strings": {
        "w": maxwell.MaxwellWheel(mass_kg=3.0, axle_radius_m=0.02, stiffness_n_m=500.0, loss=0.1),
        "duration_s": 3.0,
        "samples": 400,
    },
}

#: The double pendulum: wild, gentle, unequal and damped at a coarse step; and
#: the Lyapunov measurement, short, so both halves of the check stay quick.
CHAOS_CASES: dict[str, dict[str, Any]] = {
    "wild": {"dp": chaos.DoublePendulum(), "start": (120.0, 120.0), "duration_s": 4.0},
    "gentle": {"dp": chaos.DoublePendulum(), "start": (5.0, 7.0), "duration_s": 3.0},
    "a light upper arm, the step cut to a seventh": {
        "dp": chaos.DoublePendulum(length1_m=0.1, length2_m=0.1, mass1_kg=0.05, mass2_kg=2.0),
        "start": (120.0, 120.0),
        "duration_s": 1.0,
        # Its arms whip round so fast that the last digit's rounding grows by
        # 10⁷ in 3 s: the two sides agree to the cases' digits for half a second.
        "lyapunov_s": 0.5,
    },
    "unequal and damped, a coarse step": {
        "dp": chaos.DoublePendulum(length2_m=0.5, mass2_kg=0.2, damping_per_s=0.1),
        "start": (-90.0, 170.0),
        "duration_s": 3.0,
        "step_s": 4e-3,
        "nudge_deg": 0.5,
    },
}

#: The waterwheel: still, steady after one reversal, chaotic, and a strong brake
#: at a coarse step; and the page's 200 s run in each of the behaviours it names.
WATERWHEEL_CASES: dict[str, dict[str, Any]] = {
    "still": {"w": waterwheel.WaterWheel(rho=0.5), "duration_s": 20.0},
    "steady": {"w": waterwheel.WaterWheel(rho=10.0), "duration_s": 30.0},
    "chaotic": {"w": waterwheel.WaterWheel(), "duration_s": 30.0},
    "the page's run, steady": {"w": waterwheel.WaterWheel(rho=10.0), "duration_s": 200.0},
    "the page's run, chaotic": {"w": waterwheel.WaterWheel(), "duration_s": 200.0},
    "below ρ_H, wandering on": {"w": waterwheel.WaterWheel(rho=16.0), "duration_s": 200.0},
    "a repeating pattern": {"w": waterwheel.WaterWheel(sigma=15.0, rho=32.0), "duration_s": 200.0},
    "not yet settled": {"w": waterwheel.WaterWheel(leak_per_s=0.01), "duration_s": 200.0},
    "a strong brake, a coarse step": {
        "w": waterwheel.WaterWheel(sigma=30.0, rho=60.0, leak_per_s=1.0),
        "duration_s": 5.0,
        "step_tau": 0.04,
    },
}

#: Foucault's pendulum: Winterthur, the pole, the equator, the south; the bob's
#: place a second, an hour and a day in.
FOUCAULT_CASES = (
    foucault.FoucaultPendulum(),
    foucault.FoucaultPendulum(length_m=67.0, amplitude_m=3.0, latitude_deg=90.0),
    foucault.FoucaultPendulum(latitude_deg=0.0),
    foucault.FoucaultPendulum(length_m=5.0, amplitude_m=0.2, latitude_deg=-33.9),
)
FOUCAULT_TIMES = (0.0, 1.3, 3600.0, 86400.0)

#: The carousel: a puck and a ball thrown straight and aimed ahead, clockwise
#: and still platforms, a ball that never leaves.
CC = coriolis.Carousel
CT = coriolis.Throw
CORIOLIS_CASES = (
    (CC(), CT()),
    (CC(), CT(aim_deg=40.0, body=coriolis.Body.BALL)),
    (CC(radius_m=4.0, rpm=-12.0), CT(speed_m_s=6.0, aim_deg=-30.0)),
    (CC(rpm=0.0), CT(speed_m_s=1.0, aim_deg=20.0, body=coriolis.Body.BALL)),
    (CC(rpm=30.0), CT(speed_m_s=0.5, aim_deg=80.0, body=coriolis.Body.BALL)),
)

#: Newton's cradle: touching and gapped, elastic and damped, two lifted, a
#: short row of big balls; each impact, and a short run through one.
CRADLE_CASES = (
    (cradle.Cradle(), cradle.Pull()),
    (cradle.Cradle(gap_m=1e-4, restitution=1.0), cradle.Pull()),
    (cradle.Cradle(), cradle.Pull(balls=2, angle_deg=20.0)),
    (cradle.Cradle(count=3, diameter_m=0.05, string_m=0.3, restitution=0.8), cradle.Pull(angle_deg=45.0)),
)

#: Where the heights and the contact are written out along the rails.
CONE_POINTS = (0.0, 0.07, 0.15, 0.3)


#: The gravity well: the exhibit's start, a rosette without resistance, a wide
#: shallow funnel thrown outward, and a ball sent almost straight at the hole.
WELL_CASES = (
    (well.Funnel(), well.Launch()),
    (well.Funnel(rolling_resistance=0.0), well.Launch(0.3, 10.0)),
    (well.Funnel(k_m2=0.005, rim_m=0.6, hole_m=0.02, rolling_resistance=0.004), well.Launch(0.6, -15.0)),
    (well.Funnel(), well.Launch(0.1, 80.0)),
)


#: Resonance: the exhibit's rack in step with its third rod and between two,
#: swept, and a stiff, well-damped rack of three.
RESONANCE_CASES = (
    (resonance.Rack(), 2.0933, 0.0),
    (resonance.Rack(), 2.0, 0.0),
    (resonance.Rack(), 1.5, 0.05),
    (resonance.Rack(lengths_m=(0.3, 0.25, 0.2), diameter_m=0.004, damping_ratio=0.05, table_m=0.002), 20.0, -0.5),
)


#: The gyroscope wheel: let go from rest and turning steadily, tilted up, slow
#: enough to nod widely, and still (it drops).
GYROSCOPE_CASES = (
    (gyroscope.Wheel(), gyroscope.Release()),
    (gyroscope.Wheel(), gyroscope.Release(tilt_deg=70.0, steady=True)),
    (gyroscope.Wheel(mass_kg=1.0, radius_m=0.2, axle_m=0.25, rpm=60.0), gyroscope.Release(tilt_deg=110.0)),
    (gyroscope.Wheel(rpm=0.0), gyroscope.Release()),
)


#: The arch: the exhibit's semicircle, a pointed arch loaded off the middle, a
#: catenary loaded on the other side, one too thin to stand, and a fine one.
ARCH_CASES = (
    (arch.Arch(), arch.Load()),
    (arch.Arch(shape="pointed", thickness_m=0.1), arch.Load(0.5, 500.0)),
    (arch.Arch(shape="catenary", blocks=12), arch.Load(-0.3, 2000.0)),
    (arch.Arch(thickness_m=0.08), arch.Load()),
    (arch.Arch(span_m=5.0, thickness_m=0.4, blocks=40), arch.Load(0.0, 3000.0)),
)


#: The floating top: the exhibit's, one too heavy and one too light, the exhibit's
#: warmed until it lands and cooled until it slides, a solid disc and a ring
#: half again as strong with a stronger top.
LEVITATION_CASES = (
    (levitation.Base(), levitation.Top(), 0.0),
    (levitation.Base(), levitation.Top(mass_kg=0.0239), 0.0),
    (levitation.Base(), levitation.Top(mass_kg=0.0230), 0.0),
    (levitation.Base(), levitation.Top(), 3.5),
    (levitation.Base(), levitation.Top(), -4.5),
    (levitation.Base(inner_radius_m=0.0), levitation.Top(mass_kg=0.01), 1.0),
    (levitation.Base(magnetisation_a_m=4.8e5), levitation.Top(moment_a_m2=0.9, mass_kg=0.05), -2.0),
)

#: Heights the field and the lift are compared at, in metres.
LEVITATION_HEIGHTS = (0.0, 0.004, 0.02, 0.0436, 0.046, 0.0481, 0.07, 0.15)


#: The slow LC circuit: the exhibit's; more resistance, and nearly too much; the
#: critical case exactly (ω₀ = γ = 5/s) and a hair either side of it, where the
#: three solutions meet; creeping back; a quick one on a higher battery.
CIRCUIT_CASES = (
    circuit.Circuit(),
    circuit.Circuit(resistance_ohm=300.0),
    circuit.Circuit(resistance_ohm=2000.0),
    circuit.Circuit(inductance_h=4.0, capacitance_f=0.01, resistance_ohm=40.0),
    circuit.Circuit(inductance_h=4.0, capacitance_f=0.01, resistance_ohm=40.0 * (1 - 1e-6)),
    circuit.Circuit(inductance_h=4.0, capacitance_f=0.01, resistance_ohm=40.0 * (1 + 1e-6)),
    circuit.Circuit(resistance_ohm=4000.0),
    circuit.Circuit(inductance_h=20.0, capacitance_f=20e-6, resistance_ohm=10.0, voltage_v=20.0),
)

#: When after the switch the cases are compared, in seconds.
CIRCUIT_TIMES = (0.0, 0.05, 0.2429, 0.5, 1.0, 2.5, 7.0, 15.0)

#: The draining vessel: the exhibit's tube with a hand that pulls the lowest
#: plug, then the top one, puts the top one back, pulls the middle one and lets
#: it run to the lowest hole and stop there; all three at once; a wide hole in a
#: narrow tube on no stand, the level starting under the top hole, so one plug
#: pulled lets nothing out; a long run from a fat tube, the level falling past
#: a hole and the hand acting on the same step as another.
VESSEL_CASES: tuple[dict[str, Any], ...] = (
    {
        "vessel": vessel.DrainingVessel(),
        "plugs": (
            vessel.Plug(0.0, 0, True),
            vessel.Plug(3.0, 2, True),
            vessel.Plug(7.5, 2, False),
            vessel.Plug(9.0, 1, True),
        ),
        "duration_s": 80.0,
    },
    {
        "vessel": vessel.DrainingVessel(),
        "plugs": (vessel.Plug(0.0, 0, True), vessel.Plug(0.0, 1, True), vessel.Plug(0.0, 2, True)),
        "duration_s": 60.0,
    },
    {
        "vessel": vessel.DrainingVessel(
            diameter_m=0.04, fill_m=0.5, hole_diameter_m=0.01, discharge=0.95, stand_m=0.0, holes_m=(0.0, 0.3, 0.6)
        ),
        "plugs": (vessel.Plug(0.5, 2, True), vessel.Plug(1.0, 0, True), vessel.Plug(1.0, 1, True)),
        "duration_s": 8.0,
    },
    {
        "vessel": vessel.DrainingVessel(diameter_m=0.2, hole_diameter_m=0.004, holes_m=(0.1, 0.5)),
        "plugs": (vessel.Plug(2.0, 1, True), vessel.Plug(2.0, 0, True), vessel.Plug(400.0, 0, False)),
        "duration_s": 600.0,
    },
)

#: Levels and moments the closed form and the jets are compared at.
VESSEL_LEVELS = (0.0, 0.05, 0.2, 0.35, 0.5, 0.9, 1.0)
VESSEL_TIMES = (0.0, 5.0, 19.99, 40.0, 68.0, 70.0)


#: The falling plates: the exhibit's column; a strong one of short magnets; a
#: weak one of long magnets, tall. Each with the exhibit's four plates, and the
#: exhibit's column also with brass, a narrow tall strip, teeth that fit the
#: plate exactly (so the count's floor is a whole number), the finest teeth and
#: a thick slotted copper plate.
PLATE_COLUMNS = (
    plates.MagnetColumn(),
    plates.MagnetColumn(field_t=0.4, pitch_m=0.01, drop_m=0.3),
    plates.MagnetColumn(field_t=0.05, pitch_m=0.2, drop_m=2.0),
)
PLATE_EXTRAS = (
    plates.Plate("brass"),
    plates.Plate("copper", width_m=0.01, height_m=0.5),
    plates.Plate("aluminium", height_m=0.118, tooth_m=0.008),
    plates.Plate("aluminium", tooth_m=0.001),
    plates.Plate("copper", thickness_m=0.05, tooth_m=0.03),
)
#: After the plate is let go, in seconds; and how far its top edge has fallen,
#: in metres, where the brake and the currents are compared.
PLATE_TIMES = (0.0, 0.003, 0.02, 0.1, 0.5, 2.0, 9.0)
PLATE_DEPTHS = (0.0, 0.0137, 0.2)
#: Points on the plate the stream function is compared at: ``(x, y)`` from the
#: middle and up from the lower edge, in metres; and the loops summed.
PLATE_POINTS = ((0.0, 0.004), (0.02, 0.031), (-0.045, 0.0602), (0.0, 0.0085), (0.049, 0.119))
PLATE_TERMS = 16

#: The bouncing ball: the exhibit's two from 30 cm, the table-tennis ball by
#: the rules' 305 mm; a heavy small ball the air cannot touch; a light big one
#: the air holds back hard, bouncing nearly forever; a dull ball from a
#: centimetre; a basketball-like one from a metre and a half.
BOUNCE_CASES = (
    (bounce.STEEL, 0.30),
    (bounce.TABLE_TENNIS, 0.30),
    (bounce.TABLE_TENNIS, 0.305),
    (bounce.BouncingBall(mass_kg=10, diameter_m=0.005, restitution=0.9), 0.5),
    (bounce.BouncingBall(mass_kg=0.05, diameter_m=0.3, restitution=0.99), 2.0),
    (bounce.BouncingBall(mass_kg=0.0027, diameter_m=0.04, restitution=0.5), 0.01),
    (bounce.BouncingBall(mass_kg=0.6, diameter_m=0.24, restitution=0.8), 1.5),
)
#: After the ball is let go, in seconds.
BOUNCE_TIMES = (0.0, 0.05, 0.2, 0.26, 0.5, 0.9, 1.7, 3.3, 6.0, 30.0)

#: The overhang: stacks that hold, at the edge exactly and short of it, and
#: stacks that tip at the bottom, in the middle and at the top; one block, and
#: blocks sitting off their footing altogether.
OVERHANG_STACKS = (
    (-1.0,),
    (-0.4,),
    (-0.6, -0.3, 0.1),
    (-0.9, -0.7, -0.5, -0.3),
    (-0.5, -0.2, 0.3, 0.2, 0.25),
    (-1.0, -1.0, -1.0, -1.0, 0.1),
    (-0.2, 0.9, -0.5),
    (-1.9, 1.5),
)
#: Reaches the fewest blocks are found for, in lengths.
OVERHANG_REACHES = (0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0)

#: The Cartesian diver: the exhibit's let go just off its hover depth both
#: ways, from the surface unsqueezed and squeezed hard; a diver with more air
#: in a deep bottle; a heavy wide one in a short bottle.
DIVER_RUNS = (
    (diver.Diver(), diver.Bottle(), "hover-", 10000.0),
    (diver.Diver(), diver.Bottle(), "hover+", 10000.0),
    (diver.Diver(), diver.Bottle(), 0.0, 0.0),
    (diver.Diver(), diver.Bottle(), 0.0, 20000.0),
    (diver.Diver(air_m3=2.5e-6), diver.Bottle(depth_m=1.5), 0.4, 30000.0),
    (
        diver.Diver(glass_kg=0.02, glass_m3=5e-6, air_m3=1.6e-5, diameter_m=0.03),
        diver.Bottle(depth_m=0.1),
        0.05,
        4000.0,
    ),
)
DIVER_STEPS = 1500
#: Squeezes the hover depth and depths the bubble and lift are compared at.
DIVER_SQUEEZES = (0.0, 5000.0, 9000.0, 10883.5, 15000.0)
DIVER_DEPTHS = (0.0, 0.07, 0.3, 1.2)

#: The ship that rights itself: the weight on the deck let go at 20° and,
#: undamped, at half a degree; in the keel from lying on its side; up the mast
#: from 2°, going over; at the height where it just lolls; on the deck past
#: where it can come back; a wider hull with a heavier weight heeled the other
#: way. Every build's stability curve over a whole turn, and its figures.
SHIP_RUNS = (
    (ship.Hull(), ship.Weight(), ship.DAMPING_PER_S, 20.0),
    (ship.Hull(), ship.Weight(), 0.0, 0.5),
    (ship.Hull(), ship.Weight(height_m=-0.15), ship.DAMPING_PER_S, 90.0),
    (ship.Hull(), ship.Weight(height_m=0.35), ship.DAMPING_PER_S, 2.0),
    (ship.Hull(), ship.Weight(height_m=0.278), ship.DAMPING_PER_S, 1.0),
    (ship.Hull(), ship.Weight(), 1.0, 80.0),
    (ship.Hull(beam_m=0.3), ship.Weight(mass_kg=2.5, height_m=0.3), 2.0, -30.0),
)
SHIP_STEPS = 1000
SHIP_ANGLES = tuple(7.5 * k for k in range(-24, 25))


#: Light: the observer at the fit's bell centres and the ends of the range;
#: lamps from a candle's glow to a blue sky's; colours inside the screen's
#: range, below it, above it and dark.
COLOUR_WAVELENGTHS = (380.0, 437.0, 442.0, 501.1, 555.0, 568.8, 599.8, 700.0, 780.0)
COLOUR_LAMPS = (1500.0, 3000.0, 5800.0, 6500.0, 15000.0)
COLOUR_SCREEN = ((0.18, 0.18, 0.18), (-0.1, 0.5, 0.2), (2.0, -1.0, 0.5), (0.002, 0.5, 1.0), (-0.2, 0.0, -0.1))

#: The glass-bead rainbow: the exhibit's glass, a raindrop, a dense bead
#: that rings close to the head's shadow, and a weak one without dispersion;
#: rays from the centre to the rim, through the rainbow ray.
RAINBOW_BEADS = (
    rainbow.GLASS,
    rainbow.WATER,
    rainbow.Bead(index=1.9, dispersion_nm2=8000.0),
    rainbow.Bead(index=1.3, dispersion_nm2=0.0),
)
RAINBOW_IMPACTS = (0.0, 0.2, 0.5, 0.75, 0.9, 0.99)
RAINBOW_WAVELENGTHS = (400.0, 589.3, 700.0)

#: Why the sky is blue: the exhibit's tube, a long cloudy one, a short clear
#: wide one; the sun from the horizon to overhead; the light scattered down at
#: and near one air.
SKY_TUBES = (
    sky.Tube(),
    sky.Tube(length_m=2.5, cloudiness_per_m=3.0),
    sky.Tube(length_m=0.3, radius_m=0.1, cloudiness_per_m=0.2),
)
SKY_HEIGHTS = (0.0, 2.0, 5.0, 10.0, 30.0, 60.0, 88.61, 90.0)
SKY_DOWN = ((0.05, 1.0), (0.2, 1.0 + 1e-9), (0.2, 1.5), (1.0, 38.0))

#: The double slit: the exhibit's, a wide pair close to the wall, a far one, a
#: pair barely wider apart than a slit; violet, green and red lasers; the wall
#: across the middle band and a half again (the page's span), 81 points.
SLITS = (
    slits.Slits(),
    slits.Slits(spacing_m=0.3e-3, width_m=0.08e-3, distance_m=1.5),
    slits.Slits(spacing_m=1e-3, width_m=0.2e-3, distance_m=5.0),
    slits.Slits(spacing_m=0.12e-3, width_m=0.1e-3, distance_m=0.5),
)
SLITS_NM = (405.0, 532.0, 650.0)
SLITS_POINTS = 81

#: The third polarising filter: an ideal sheet, Polaroid's, and a poor one that
#: passes a tenth across; stacks of one to five filters at angles past 90° and
#: below 0°; the middle of three over half a turn, behind a crossed and a
#: slanted last; up to the most filters between a crossed pair.
POLARIZER_SHEETS = (polarizer.IDEAL, polarizer.POLAROID, polarizer.Sheet(transmission=0.5, extinction=0.1))
POLARIZER_STACKS = ((0.0,), (0.0, 90.0), (0.0, 30.0), (0.0, 45.0, 90.0), (10.0, -35.0, 120.0, 181.5, 90.0))
POLARIZER_MIDDLES = tuple(15.0 * k for k in range(13))
POLARIZER_LASTS = (90.0, 60.0)
POLARIZER_BETWEEN = (0, 1, 2, 5, 10, polarizer.MOST_BETWEEN)

#: Cold or warm?: the exhibit's table, a warm room and a warm hand with a small
#: cube, a cold room and a cold hand with the largest cube; every block on each,
#: at times from naught past the aluminium's melting of the cube to an hour.
CONTACT_TABLES = (
    contact.Table(),
    contact.Table(room_c=30.0, hand_c=36.0, cube_m=0.02),
    contact.Table(room_c=5.0, hand_c=20.0, cube_m=0.06),
)
CONTACT_TIMES = (0.0, 0.25, 1.0, 10.0, 60.0, 267.0, contact.ICE_SPAN_S, 3600.0)

#: The light in the water jet: the exhibit's jet with the laser straight, at
#: 30°, just past its limit, past it and steeply down; the sharpest bend the
#: bounds allow, straight (some light out), up and steeply down (some back off
#: the inner edge); a level just below the leak; a fast thin jet of glass's index.
JET_BEAMS = (
    (jet.Jet(), (0.0, 30.0, 41.0, 45.0, -50.0)),
    (jet.Jet(level_m=0.005, hole_m=0.01), (0.0, 20.0, -60.0)),
    (jet.Jet(level_m=0.006), (0.0,)),
    (jet.Jet(level_m=0.3, hole_m=0.002, drop_m=0.8, index=1.5), (10.0, 45.0)),
)
#: Where the axis and its normal are written, as shares of the way to the basin;
#: the cosines the reflectance is written at.
JET_ALONG = (0.0, 0.25, 0.5, 1.0)
JET_COSINES = (1.0, 0.9, 0.7, 0.66, 0.5, 0.2, 0.0)

#: Beats: the exhibit's fork, a low heavy one ringing long, a high light one
#: ringing short; riders from none to the heaviest at the tip; the sound over
#: five seconds, finely enough to follow a 1000 Hz fork.
BEATS_FORKS = (
    beats.Fork(),
    beats.Fork(frequency_hz=256.0, prong_kg=0.05, decay_s=10.0),
    beats.Fork(frequency_hz=1000.0, prong_kg=0.005, decay_s=2.0),
)
BEATS_RIDERS = (
    beats.Rider(mass_kg=0.0, position=0.0),
    beats.Rider(),
    beats.Rider(mass_kg=0.002, position=0.5),
    beats.Rider(mass_kg=0.005, position=1.0),
    beats.Rider(mass_kg=0.0003, position=0.15),
)
BEATS_TIMES = tuple(5.0 * k / 20000 for k in range(20001))

#: Doppler: the exhibit's car; seven tenths of sound beside the road and on it;
#: at sound; half again as fast beside the road and on it; a standing car; one
#: just below sound close to the road; times before the car passes, at it, at
#: the fronts' pile-up and after, and the instants the fronts are drawn at.
DOPPLER_PASSES = (
    doppler.Pass(),
    doppler.Pass(speed_m_s=0.7 * doppler.SOUND_M_S),
    doppler.Pass(speed_m_s=0.7 * doppler.SOUND_M_S, distance_m=0.0),
    doppler.Pass(speed_m_s=doppler.SOUND_M_S),
    doppler.Pass(speed_m_s=1.5 * doppler.SOUND_M_S),
    doppler.Pass(speed_m_s=1.5 * doppler.SOUND_M_S, distance_m=0.0),
    doppler.Pass(speed_m_s=0.0, tone_hz=250.0, distance_m=60.0),
    doppler.Pass(speed_m_s=0.99 * doppler.SOUND_M_S, tone_hz=1000.0, distance_m=5.0),
)
DOPPLER_TIMES = (-12.0, -1.0, -0.3, -0.05, 0.0, 0.02, 0.0435, 0.06, 0.25, 1.0, 9.0)
DOPPLER_SENT = (-2.0, -0.1, 0.0, 0.3)
DOPPLER_COSINES = (-1.0, -0.5, 0.0, 0.3, 0.9)
DOPPLER_FRONTS_AT = (-0.2, 0.0, 0.25, 1.0)


def thin(values: Any) -> Any:
    """A curve as its length and every so many of its points, the last always
    among them; anything else as it is, recursively."""
    if isinstance(values, (list, tuple)) and values and all(isinstance(v, (int, float)) for v in values):
        if len(values) > KEPT and any(isinstance(v, float) for v in values):
            step = max(1, len(values) // KEPT)
            at = sorted({*range(0, len(values), step), len(values) - 1})
            return {"length": len(values), "at": at, "values": [float(values[i]) for i in at]}
        if len(values) > KEPT:
            # The presses: integers, thinned the same way.
            step = max(1, len(values) // KEPT)
            at = sorted({*range(0, len(values), step), len(values) - 1})
            return {"length": len(values), "at": at, "values": [values[i] for i in at]}
        return list(values)
    if isinstance(values, dict):
        return {k: thin(v) for k, v in values.items()}
    if isinstance(values, (list, tuple)):
        return [thin(v) for v in values]
    return values


def _visitor(visitor: Any) -> Any:
    if visitor is None:
        return None
    if isinstance(visitor, coil.Scripted):
        return {"kind": "scripted", **asdict(visitor)}
    return {"kind": "rule", **asdict(visitor)}


def _pendulum_cases(out: dict[str, Any]) -> None:
    """The pendulum block and the exhibits on it: Jacobi's functions, the exact
    angle, the stepped swing, the wave's lengths and lags."""
    # The pendulum's constants as `pendulum.ts` spells them; the sampling and
    # the longest run have moved to `numerics.py`, which every stepped run shares.
    out["constants"]["pendulum"] = {
        "G": pendulum.G,
        "STEP_S": pendulum.STEP_S,
        "SAMPLES_PER_S": numerics.SAMPLES_PER_S,
        "MAX_DURATION_S": numerics.MAX_DURATION_S,
    }
    for u, m in JACOBI_POINTS:
        out["jacobi"].append({"u": u, "m": m, "sncndn": list(pendulum.jacobi(u, m))})
    for length, amplitude, t in PENDULUM_ANGLES:
        out["pendulum_angles"].append(
            {
                "length_m": length,
                "amplitude_deg": amplitude,
                "t": t,
                "angle_deg": pendulum.angle_deg(length, amplitude, t),
                "period_s": pendulum.period_s(length, amplitude),
            }
        )
    for name, case in SWING_CASES.items():
        out["swing"].append({"name": name, **case, "run": thin(asdict(pendulum.swing(**case)))})
    for name, row in WAVE_CASES.items():
        out["wave"].append(
            {
                "name": name,
                "wave": asdict(row),
                "lengths_m": list(wave.lengths_m(row)),
                "lag_deg": list(wave.lag_deg(row)),
                "spread_deg": wave.spread_deg(row),
            }
        )


def _cradle_cases(out: dict[str, Any]) -> None:
    for cr, pull in CRADLE_CASES:
        out["cradle"].append(
            {
                "cr": asdict(cr),
                "pull": asdict(pull),
                "impact": asdict(cradle.impact(cr, pull)),
                "duration_s": CRADLE_S,
                "every": _every(cradle),
                "run": thin(asdict(cradle.run(cr, pull, CRADLE_S))),
            }
        )


def _well_cases(out: dict[str, Any]) -> None:
    for f, launch in WELL_CASES:
        out["well"].append(
            {
                "f": asdict(f),
                "launch": asdict(launch),
                "circular": [
                    [r, well.circular_speed_m_s(f, r), well.circular_period_s(f, r)]
                    for r in (f.hole_m, f.start_m, f.rim_m)
                ],
                "duration_s": WELL_S,
                "every": _every(well),
                "run": thin(asdict(well.run(f, launch, WELL_S))),
            }
        )


def _resonance_cases(out: dict[str, Any]) -> None:
    out["resonance_constants"] = {
        "BETA1": resonance.BETA1,
        "GAMMA": resonance.GAMMA,
        "LAMBDA": resonance.LAMBDA,
        "G": resonance.G,
        "shape": [resonance.shape(i / 10) for i in range(11)],
    }
    for rack, drive, sweep in RESONANCE_CASES:
        out["resonance"].append(
            {
                "rack": asdict(rack),
                "drive_hz": drive,
                "sweep_hz_per_s": sweep,
                "natural_hz": [resonance.natural_hz(rack, length) for length in rack.lengths_m],
                "steady_m": [resonance.steady_m(rack, length, drive) for length in rack.lengths_m],
                "duration_s": RESONANCE_S,
                "every": _every(resonance),
                "run": thin(asdict(resonance.run(rack, drive, RESONANCE_S, sweep))),
            }
        )


def _gyroscope_cases(out: dict[str, Any]) -> None:
    for w, release in GYROSCOPE_CASES:
        y, m = gyroscope.start(w, release)
        out["gyroscope"].append(
            {
                "wheel": asdict(w),
                "release": asdict(release),
                "start": list(y),
                "motion": asdict(m),
                "rates": (
                    [gyroscope.precession_rad_s(w), gyroscope.nutation_rad_s(w), gyroscope.suitcase_torque_n_m(w, 90.0)]
                    if w.rpm > 0
                    else []
                ),
                "duration_s": GYROSCOPE_S,
                "every": _every(gyroscope),
                "run": thin(asdict(gyroscope.run(w, release, GYROSCOPE_S))),
            }
        )


def _arch_cases(out: dict[str, Any]) -> None:
    for stone, load in ARCH_CASES:
        out["arch"].append(
            {
                "arch": asdict(stone),
                "load": asdict(load),
                "joints": [asdict(j) for j in arch.joints(stone)],
                "blocks": [asdict(b) for b in arch.blocks(stone)],
                "thrust": asdict(arch.thrust(stone, load)),
            }
        )


def _levitation_cases(out: dict[str, Any]) -> None:
    for base, top, warming in LEVITATION_CASES:
        out["levitation"].append(
            {
                "base": asdict(base),
                "top": asdict(top),
                "warming_k": warming,
                "field": [list(levitation.axis_field(base, z)) for z in LEVITATION_HEIGHTS],
                "lift_kg": [levitation.lift_kg(base, top, z, warming) for z in LEVITATION_HEIGHTS],
                "holds": [levitation.holds(base, z) for z in LEVITATION_HEIGHTS],
                "hover": asdict(levitation.hover(base, top, warming)),
            }
        )


def _circuit_cases(out: dict[str, Any]) -> None:
    for c in CIRCUIT_CASES:
        out["circuit"].append(
            {
                "circuit": asdict(c),
                "regime": circuit.regime(c),
                "rates": list(circuit.rates(c)),
                "states": [list(circuit.state(c, t)) for t in CIRCUIT_TIMES],
                "energies": [list(circuit.energies(c, t)) for t in CIRCUIT_TIMES],
                "figures": asdict(circuit.figures(c)),
            }
        )


def _vessel_cases(out: dict[str, Any]) -> None:
    out["vessel"] = []
    for case in VESSEL_CASES:
        v = case["vessel"]
        out["vessel"].append(
            {
                "vessel": asdict(v),
                "plugs": [asdict(p) for p in case["plugs"]],
                "duration_s": case["duration_s"],
                "figures": asdict(vessel.figures(v)),
                "ranges": [[vessel.jet_range_m(v, h, y) for y in v.holes_m] for h in VESSEL_LEVELS],
                "exact": [[vessel.level_exact(v, y, t) for t in VESSEL_TIMES] for y in v.holes_m],
                "drain_s": [vessel.drain_time_s(v, y) for y in v.holes_m],
                "run": thin(asdict(vessel.run(v, case["plugs"], case["duration_s"]))),
            }
        )


def _plates_cases(out: dict[str, Any]) -> None:
    pairs = [(c, p) for c in PLATE_COLUMNS for p in plates.EXHIBIT_PLATES]
    pairs += [(PLATE_COLUMNS[0], p) for p in PLATE_EXTRAS]
    for c, p in pairs:
        out["plates"].append(
            {
                "column": asdict(c),
                "plate": asdict(p),
                "teeth": list(plates.teeth(p)),
                "mass_kg": plates.mass_kg(p),
                "brake": plates.brake(c, p),
                "brake_at": [plates.brake_at(c, p, s) for s in PLATE_DEPTHS],
                "motion": [list(plates.motion(c, p, t)) for t in PLATE_TIMES],
                "figures": asdict(plates.figures(c, p)),
                "stream": [
                    plates.stream(c, p, s, 0.3, px, py, PLATE_TERMS) for s in PLATE_DEPTHS for px, py in PLATE_POINTS
                ],
            }
        )


def _bounce_cases(out: dict[str, Any]) -> None:
    for ball, height in BOUNCE_CASES:
        run = bounce.bounces(ball, height)
        out["bounce"].append(
            {
                "ball": asdict(ball),
                "height_m": height,
                "terminal_m_s": bounce.terminal_speed(ball),
                "run": {
                    "impacts_s": thin(list(run.impacts_s)),
                    "speeds_m_s": thin(list(run.speeds_m_s)),
                    "apexes_m": thin(list(run.apexes_m)),
                    "still_s": run.still_s,
                },
                "states": [list(bounce.state(ball, height, run, t)) for t in BOUNCE_TIMES],
                "figures": asdict(bounce.figures(ball, height)),
            }
        )


def _overhang_cases(out: dict[str, Any]) -> None:
    out["overhang"] = {
        "harmonic": [list(overhang.harmonic(n)) for n in range(1, overhang.MOST_BLOCKS + 1)],
        "even": [list(overhang.even(n)) for n in range(1, overhang.MOST_BLOCKS + 1)],
        "stacks": [
            {
                "lefts": list(s),
                "layers": [asdict(layer) for layer in overhang.layers(s)],
                "holds": overhang.holds(s),
                "overhang": overhang.overhang(s),
            }
            for s in OVERHANG_STACKS
        ],
        "blocks_for": [[r, overhang.blocks_for(r)] for r in OVERHANG_REACHES],
    }


#: The Galton board: level and tilted boards, one row and the widest, the
#: shares all to one side (p = 0 and 1) and nearly so; runs from seeds at both
#: ends of the 32 bits, the exhibit's, a long one and one-sided ones.
GALTON_BOARDS = (
    (1, 0.5),
    (2, 0.5),
    (8, 0.5),
    (12, 0.5),
    (12, 0.7),
    (12, 0.0),
    (12, 1.0),
    (24, 0.5),
    (24, 0.13),
    (5, 0.999),
)
GALTON_SEEDS = (0, 1, galton.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
GALTON_RUNS = (
    (galton.EXHIBIT_ROWS, galton.LEVEL, galton.EXHIBIT_BALLS, galton.EXHIBIT_SEED),
    (12, 0.7, 200, 7),
    (1, 0.5, 40, 0),
    (24, 0.5, 300, 2**32 - 1),
    (6, 0.0, 20, 3),
    (6, 1.0, 20, 3),
    (12, 0.5, galton.MOST_BALLS, galton.EXHIBIT_SEED + 1),
)
#: The balls whose every turn is written, from the start of each run.
GALTON_TURNS = 5


def _galton_cases(out: dict[str, Any]) -> None:
    out["galton"] = {
        "boards": [
            {
                "rows": n,
                "p": p,
                "shares": list(galton.shares(n, p)),
                "figures": asdict(galton.figures(n, p)),
                "normal": [galton.normal(n, p, k) for k in range(n + 1)] if 0 < p < 1 else None,
            }
            for n, p in GALTON_BOARDS
        ],
        "paths": [list(galton.paths(n)) for n in range(1, galton.MOST_ROWS + 1)],
        "uniforms": [{"seed": seed, "draws": list(galton.uniforms(seed, 64))} for seed in GALTON_SEEDS],
        "runs": [
            {
                "rows": n,
                "p": p,
                "balls": balls,
                "seed": seed,
                "counts": list(run.counts),
                "mean": run.mean,
                "variance": run.variance,
                "first_bins": list(run.bins[:100]),
                "turns": [list(t) for t in galton.turns(n, p, GALTON_TURNS, seed)],
            }
            for n, p, balls, seed in GALTON_RUNS
            for run in (galton.drop(n, p, balls, seed),)
        ],
    }


#: Buffon's needle: seeds at both ends of the 32 bits and the exhibit's; the
#: shortest needle, a half, Lazzarini's 5/6, the exhibit's, past one spacing
#: in halves to the longest, two and three a band edge each; drops of the
#: exhibit's needles, a long and a short one, the longest from the last seed,
#: Lazzarini's 3408 and a long drop from the next seed.
NEEDLE_SEEDS = (0, 1, needle.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
NEEDLE_RATIOS = (needle.SHORTEST, 0.5, 5 / 6, 1.0, 1.5, 2.0, 2.5, needle.LONGEST)
NEEDLE_COUNTS = (1, 10, 100, 1000, needle.MOST_NEEDLES)
NEEDLE_DROPS = (
    (needle.EXHIBIT_RATIO, 1000, needle.EXHIBIT_SEED),
    (2.0, 1000, 7),
    (needle.SHORTEST, 500, 0),
    (needle.LONGEST, 500, 2**32 - 1),
    (5 / 6, 3408, needle.EXHIBIT_SEED),
    (needle.EXHIBIT_RATIO, 20000, needle.EXHIBIT_SEED + 1),
)
#: The needles whose every number is written, and the crossings, from the start of each.
NEEDLE_LAID = 20
NEEDLE_FIRST = 200


def _needle_cases(out: dict[str, Any]) -> None:
    out["needle"] = {
        "constants": {
            name: getattr(needle, name)
            for name in ("SHORTEST", "LONGEST", "MOST_NEEDLES", "FLOOR_WIDTH", "FLOOR_STRIPS")
        },
        "uniforms": [{"seed": seed, "draws": list(needle.uniforms(seed, 64))} for seed in NEEDLE_SEEDS],
        "needles": [
            {"seed": seed, "needles": [asdict(n) for n in needle.needles(NEEDLE_LAID, seed)]} for seed in NEEDLE_SEEDS
        ],
        "figures": [
            {
                "ratio": ratio,
                "figures": asdict(needle.figures(ratio)),
                "spread": [needle.spread(ratio, count) for count in NEEDLE_COUNTS],
            }
            for ratio in NEEDLE_RATIOS
        ],
        "drops": [
            {
                "ratio": ratio,
                "count": count,
                "seed": seed,
                "hits": d.hits,
                "total": d.total,
                "first_crossings": list(d.crossings[:NEEDLE_FIRST]),
                "estimate": needle.estimate(ratio, count, d.total),
            }
            for ratio, count, seed in NEEDLE_DROPS
            for d in (needle.drop(ratio, count, seed),)
        ],
    }


#: The soap film: the exhibit's rings from touching to past the tear, the
#: distances where the film stops being the least and where it tears, a hair
#: either side of each; small and large rings; the rings a tenth of a millimetre
#: apart, where the thin catenoid's bracket doubles the most.
FILM_RINGS = (
    (film.EXHIBIT_RADIUS_M, film.START_DISTANCE_M),
    (0.05, 0.0001),
    (0.05, 0.02),
    (0.05, 0.05),
    (0.05, film.EQUAL_RATIO * 0.05 * (1 - 1e-9)),
    (0.05, film.EQUAL_RATIO * 0.05 * (1 + 1e-9)),
    (0.05, 0.06),
    (0.05, film.TEAR_RATIO * 0.05 * (1 - 1e-9)),
    (0.05, film.TEAR_RATIO * 0.05 * (1 + 1e-9)),
    (0.05, 0.12),
    (0.03, 0.01),
    (0.08, 0.1),
    (1.0, 0.0001),
    (1.0, 2.0),
)
#: Where along the axis the film's radius is compared, as shares of half the distance.
FILM_ZS = (-1.0, -0.5, 0.0, 0.3, 1.0)


def _film_cases(out: dict[str, Any]) -> None:
    def case(radius: float, distance: float) -> dict[str, Any]:
        rings = film.Rings(radius, distance)
        both = film.catenoids(rings)
        return {
            "rings": asdict(rings),
            "catenoids": None if both is None else [asdict(c) for c in both],
            "tears": film.tears(rings),
            "figures": asdict(film.figures(rings)),
            "profile": None
            if both is None
            else [[film.radius_at(c.neck_m, z * distance / 2) for z in FILM_ZS] for c in both],
        }

    out["film"] = {
        "constants": {
            "tangent_t": film.TANGENT_T,
            "tear_ratio": film.TEAR_RATIO,
            "equal_t": film.EQUAL_T,
            "equal_ratio": film.EQUAL_RATIO,
        },
        "spans": [[t / 4, film.span(t / 4)] for t in range(0, 33)],
        "zs": list(FILM_ZS),
        "cases": [case(r, d) for r, d in FILM_RINGS],
    }


def _diver_cases(out: dict[str, Any]) -> None:
    for d, b, start, squeeze in DIVER_RUNS:
        if isinstance(start, str):
            start = diver.hover_depth_m(d, squeeze) + (0.005 if start.endswith("+") else -0.005)
        out["diver"].append(
            {
                "diver": asdict(d),
                "bottle": asdict(b),
                "start_m": start,
                "squeeze_pa": squeeze,
                "run": {
                    "depth_m": thin([z for z, _ in diver.run(d, b, start, squeeze, DIVER_STEPS)]),
                    "speed_m_s": thin([v for _, v in diver.run(d, b, start, squeeze, DIVER_STEPS)]),
                },
                "hover_m": [diver.hover_depth_m(d, s) for s in DIVER_SQUEEZES],
                "bubble_m3": [[diver.bubble_m3(d, z, s) for z in DIVER_DEPTHS] for s in DIVER_SQUEEZES],
                "lift_n": [[diver.lift_n(d, z, s) for z in DIVER_DEPTHS] for s in DIVER_SQUEEZES],
                "figures": asdict(diver.figures(d, b)),
            }
        )


def _ship_cases(out: dict[str, Any]) -> None:
    out["ship"] = []
    for hull, weight, damping, start in SHIP_RUNS:
        states = ship.run(hull, weight, damping, start, SHIP_STEPS)
        radians = [math.radians(a) for a in SHIP_ANGLES]
        out["ship"].append(
            {
                "hull": asdict(hull),
                "weight": asdict(weight),
                "damping_per_s": damping,
                "start_deg": start,
                "run": {"phi": thin([p for p, _ in states]), "rate": thin([r for _, r in states])},
                "arm_m": ship.curve_m(hull, weight, list(SHIP_ANGLES)),
                "centre": [list(ship.buoyancy_centre(hull, weight, a)) for a in radians],
                "waterline": [ship.waterline(ship.section(hull), ship.displaced_m2(hull, weight), a) for a in radians],
                "gravity_m": ship.gravity_m(hull, weight),
                "inertia_kg_m2": ship.inertia_kg_m2(hull, weight),
                "figures": asdict(ship.figures(hull, weight)),
            }
        )


def _colour_cases(out: dict[str, Any]) -> None:
    """The observer, lamps, what a lamp looks like through a filter, and the
    screen's mapping: what the light exhibits colour their drawings with."""
    filters = {
        "red": [1 / (1 + math.exp(-(nm - 600) / 15)) for nm in colour.WAVELENGTHS_NM],
        "rayleigh": [(450 / nm) ** 4 for nm in colour.WAVELENGTHS_NM],
        "line": [1.0 if nm == 520 else 0.0 for nm in colour.WAVELENGTHS_NM],
    }
    out["colour"] = {
        "matching": [list(colour.matching(nm)) for nm in COLOUR_WAVELENGTHS],
        "lamps": [
            {
                "kelvin": k,
                "spectrum": thin(colour.lamp(k)),
                "xyz": list(colour.tristimulus(colour.lamp(k))),
                "rgb": list(colour.linear_rgb(colour.tristimulus(colour.lamp(k)))),
                "seen": {name: list(colour.seen(colour.lamp(k), f)) for name, f in filters.items()},
            }
            for k in COLOUR_LAMPS
        ],
        "screen": [{"rgb": list(c), "shown": list(colour.on_screen(c))} for c in COLOUR_SCREEN],
    }


def _rainbow_cases(out: dict[str, Any]) -> None:
    for bead in RAINBOW_BEADS:
        n = rainbow.index_at(bead, rainbow.SODIUM_NM)
        ring = rainbow.ring(bead)
        out["rainbow"].append(
            {
                "bead": asdict(bead),
                "index": [rainbow.index_at(bead, nm) for nm in RAINBOW_WAVELENGTHS],
                "exit": [rainbow.exit_angle(n, b) for b in RAINBOW_IMPACTS],
                "share": [rainbow.ray_share(n, b) for b in RAINBOW_IMPACTS],
                "paths": [asdict(rainbow.trace(n, b)) for b in RAINBOW_IMPACTS],
                "rainbow": [rainbow.rainbow_impact(n), rainbow.rainbow_angle(n)],
                "profiles": [thin(rainbow.profile(bead, nm)) for nm in RAINBOW_WAVELENGTHS],
                "ring": {key: thin([c[k] for c in ring]) for k, key in enumerate(("r", "g", "b"))},
                "figures": asdict(rainbow.figures(bead)),
            }
        )


def _sky_cases(out: dict[str, Any]) -> None:
    lamp, sun = colour.lamp(sky.LAMP_K), colour.lamp(sky.SUN_K)
    for tube in SKY_TUBES:
        places = [0.0, tube.length_m / 4, tube.length_m / 2, tube.length_m]
        out["sky"]["tubes"].append(
            {
                "tube": asdict(tube),
                "side": [thin(sky.side_light(tube, at)) for at in places],
                "side_hue": [list(sky.hue(lamp, sky.side_light(tube, at))) for at in places],
                "side_brightness": [sky.brightness(lamp, sky.side_light(tube, at)) for at in places],
                "end": thin(sky.end_light(tube)),
                "end_hue": list(sky.hue(lamp, sky.end_light(tube))),
                "figures": asdict(sky.figures(tube)),
            }
        )
    for h in SKY_HEIGHTS:
        for ozone in (True, False):
            out["sky"]["sun"].append(
                {
                    "height_deg": h,
                    "ozone": ozone,
                    "air_mass": sky.air_mass(h),
                    "ozone_light": thin(sky.ozone_light(h)),
                    "sun": thin(sky.sun_light(h, ozone=ozone)),
                    "sun_hue": list(sky.hue(sun, sky.sun_light(h, ozone=ozone))),
                    "sun_brightness": sky.brightness(sun, sky.sun_light(h, ozone=ozone)),
                    "sky": thin(sky.sky_light(h, ozone=ozone)),
                    "sky_hue": list(sky.hue(sun, sky.sky_light(h, ozone=ozone))),
                }
            )
    out["sky"]["down"] = [{"tau": tau, "m": m, "light": sky.scattered_down(tau, m)} for tau, m in SKY_DOWN]


#: The Faraday cage: four bars, the exhibit's twelve, sixty a grid step apart,
#: and the closed shell; the field at the middle, inside the innermost row,
#: away from the bars inside, on a bar, beside and just outside one, round the
#: cage, on the middle line across the field and far off, in every quarter.
CAGE_BARS = (4, 12, 60, cage.SHELL)
CAGE_POINTS = (
    (0.0, 0.0),
    (0.02, 0.01),
    (0.3, 0.2),
    (-0.5, 0.4),
    (0.9, 0.1),
    (0.97, -0.25),
    (1.0, 0.0),
    (1.05, 0.02),
    (1.2, 0.0),
    (-1.3, -0.6),
    (0.0, 1.5),
    (2.5, 3.0),
)


#: The Stirling engine: the exhibit on hot water, on a hand, on ice and on a
#: plate at the room's own temperature; the hottest plate the engine takes
#: under a cold room and the coldest under a warm one; a piston all but in
#: step with the displacer (a loop too thin to start anywhere); one lagging a
#: third of a turn with no air beside the displacer; much air, a long stroke
#: and stiff bearings; a light flywheel without dry friction a few degrees
#: over the room. Each engine's turn, loop and ideal loop (thinned), its volumes,
#: pressure and torque at every twelfth of a turn and two angles outside one
#: turn, its figures; and the flywheel from the rest angle, pushed forwards
#: and pushed backwards, five seconds of it sampled twenty times a second
#: (from rest it starts by itself on hot water and stays on ice; pushed
#: against the work, it stops and turns round).
STIRLING_ENGINES = (
    stirling.StirlingEngine(),
    stirling.StirlingEngine(plate_c=stirling.HAND_C),
    stirling.StirlingEngine(plate_c=stirling.ICE_C),
    stirling.StirlingEngine(plate_c=stirling.ROOM_C),
    stirling.StirlingEngine(plate_c=stirling.PLATE_MAX_C, room_c=0.0),
    stirling.StirlingEngine(plate_c=stirling.PLATE_MIN_C, room_c=40.0),
    stirling.StirlingEngine(phase_deg=2.0),
    stirling.StirlingEngine(phase_deg=120.0, clearance_m=0.0),
    stirling.StirlingEngine(clearance_m=0.005, stroke_m=0.03, friction_n_m=0.002),
    stirling.StirlingEngine(plate_c=24.0, friction_n_m=0.0, inertia_kg_m2=1e-4, damping_n_m_s=1e-5),
)
STIRLING_ANGLES = (*(k * math.pi / 6 for k in range(12)), -1.0, 40.0)
STIRLING_STARTS = (
    stirling.Flywheel(),
    stirling.Flywheel(speed_rad_s=stirling.PUSH_RAD_S),
    stirling.Flywheel(speed_rad_s=-stirling.PUSH_RAD_S),
)
STIRLING_RUN_S = 5.0
STIRLING_SAMPLES = 20


def _stirling_cases(out: dict[str, Any]) -> None:
    def engine(e: Any) -> dict[str, Any]:
        points = stirling.loop(e)
        ideal = stirling.ideal_loop(e)
        return {
            "engine": asdict(e),
            "cycle": asdict(stirling.cycle(e)),
            "figures": asdict(stirling.figures(e)),
            "volumes": [list(stirling.volumes_m3(e, a)) for a in STIRLING_ANGLES],
            "pressure": [stirling.pressure_pa(e, a) for a in STIRLING_ANGLES],
            "torque": [stirling.torque_n_m(e, a) for a in STIRLING_ANGLES],
            "loop": thin(
                {
                    "angle": [p.angle_rad for p in points],
                    "volume": [p.volume_m3 for p in points],
                    "pressure": [p.pressure_pa for p in points],
                }
            ),
            "ideal": thin({"volume": [v for v, _ in ideal], "pressure": [p for _, p in ideal]}),
            "runs": [
                {
                    "start": asdict(s),
                    "run": thin(asdict(stirling.run(e, s, STIRLING_RUN_S, STIRLING_SAMPLES))),
                }
                for s in STIRLING_STARTS
            ],
        }

    out["stirling"] = {
        "constants": {
            name: getattr(stirling, name)
            for name in (
                "ZERO_C",
                "ROOM_C",
                "ICE_C",
                "HAND_C",
                "HOT_WATER_C",
                "ROOM_PA",
                "CYCLE_STEPS",
                "STEP_S",
                "REST_RAD",
                "PUSH_RAD_S",
                "PLATE_MIN_C",
                "PLATE_MAX_C",
                "BISECTIONS",
                "NO_LOOP",
            )
        },
        "angles": list(STIRLING_ANGLES),
        "run_s": STIRLING_RUN_S,
        "samples": STIRLING_SAMPLES,
        "engines": [engine(e) for e in STIRLING_ENGINES],
    }


def _cage_cases(out: dict[str, Any]) -> None:
    """Each cage's first three sweeps from the start, its relaxed potential
    and field at every point (thinned), when it settled, and the field read
    between the points where a page reads it. Not the last sweep's change:
    that is rounding, and a last bit of a cosine apart would move it."""
    out["cage"] = {"points": [list(p) for p in CAGE_POINTS], "cages": []}
    for bars in CAGE_BARS:
        relaxed = cage.relax(bars)
        early = cage.start(bars)
        changes = [cage.sweep(bars, early) for _ in range(3)]
        shown = asdict(cage.figures(cage.Cage(bars=bars)))
        del shown["last_change_v"]
        out["cage"]["cages"].append(
            {
                "bars": bars,
                "held": list(cage.held(bars)),
                "first_changes": changes,
                "after_three": thin(early[: cage.ROWS * cage.COLUMNS]),
                "phi": thin(list(relaxed.phi)),
                "radial": thin(list(relaxed.radial)),
                "turning": thin(list(relaxed.turning)),
                "settled_after": relaxed.settled_after,
                "centre": cage.centre_share(relaxed),
                "surface": cage.surface_share(relaxed),
                "fields": [list(cage.field(relaxed, x, y)) for x, y in CAGE_POINTS],
                "figures": shown,
            }
        )


#: The stroboscope: the exhibit's wheel; the check cases' (an object at 60
#: turns a second under 60 and 61 flashes, the film's twelve spokes, the
#: four-spoke wheel); a wheel at rest; half a spoke a flash, exactly and a
#: float's hair from it; a whole spoke a hair off (100 a minute is 1.666…);
#: a fast wheel whose standing rates lie high on the dial; one turn a flash;
#: a lamp slower than the slowest the dial lists; a two-spoke wheel standing
#: while its mark is half a turn a flash, undecided. Each wheel's spokes
#: and mark at every flash rate of a sweep across the dial, as the trick's
#: chart reads them, and where it stands at the first flashes and an hour on.
STROBE_WHEELS = (
    strobe.Strobe(),
    strobe.Strobe(rpm=3600.0, flash_hz=60.0, spokes=1),
    strobe.Strobe(rpm=3600.0, flash_hz=61.0, spokes=1),
    strobe.Strobe(rpm=120.0, flash_hz=24.0, spokes=12),
    strobe.Strobe(rpm=300.0, flash_hz=24.0, spokes=4),
    strobe.Strobe(rpm=0.0),
    strobe.Strobe(rpm=300.0, flash_hz=60.0),
    strobe.Strobe(rpm=100.0, flash_hz=20.0),
    strobe.Strobe(rpm=100.0, flash_hz=10.0),
    strobe.Strobe(rpm=3600.0, flash_hz=97.3, spokes=12),
    strobe.Strobe(rpm=300.0, flash_hz=5.0, spokes=7),
    strobe.Strobe(rpm=37.0, flash_hz=0.5, spokes=1),
    strobe.Strobe(rpm=3000.0, flash_hz=100.0, spokes=2),
)
STROBE_SWEEP_HZ = tuple(1 + k * 0.37 for k in range(268))
STROBE_FLASHES = (0, 1, 2, 3, 5, 61, 109_801)


def _strobe_cases(out: dict[str, Any]) -> None:
    out["strobe"] = {
        "sweep_hz": list(STROBE_SWEEP_HZ),
        "wheels": [
            {
                "wheel": asdict(w),
                "figures": asdict(strobe.figures(w)),
                "seen_hz": [strobe.seen_hz(w.rpm / 60, f, w.spokes) for f in STROBE_SWEEP_HZ],
                "mark_hz": [strobe.seen_hz(w.rpm / 60, f, 1) for f in STROBE_SWEEP_HZ],
                "steps": [strobe.seen_step(w.rpm / 60, f, w.spokes) for f in STROBE_SWEEP_HZ],
                "angles_deg": [strobe.angle_deg(w.rpm / 60, w.flash_hz, j) for j in STROBE_FLASHES],
                "still_wide_hz": list(strobe.still_flash_hz(w.rpm / 60, w.spokes, 0.5, 1000.0, 12)),
            }
            for w in STROBE_WHEELS
        ],
        "flashes": list(STROBE_FLASHES),
        "constants": {
            "STILL": strobe.STILL,
            "LAMP_LOWEST_HZ": strobe.LAMP_LOWEST_HZ,
            "LAMP_HIGHEST_HZ": strobe.LAMP_HIGHEST_HZ,
            "STILL_LISTED": strobe.STILL_LISTED,
        },
    }


#: Moiré: the exhibit's sheets; the check cases' (parallel, 1 and 1.05 mm; 1 and
#: 1.1 mm at 10°; 1 and 1.25 mm, beating); sheets alike and parallel, no
#: bands; turned the other way with the top sheet slid off the middle; turned
#: too far for broad bands; a coarse sheet on a fine one at a slant; a quarter
#: turn, a grid. Each with its figures, its bands near the middle, and the
#: lines and the light at places across the page's drawing; the band spacing
#: over the angles the trick's chart draws.
MOIRE_SHEETS = (
    moire.Moire(),
    moire.Moire(top_period_m=1.05e-3, angle_deg=0.0),
    moire.Moire(top_period_m=1.10e-3, angle_deg=10.0),
    moire.Moire(top_period_m=1.25e-3, angle_deg=0.0),
    moire.Moire(angle_deg=0.0),
    moire.Moire(angle_deg=-7.5, x_m=0.3e-3, y_m=-0.2e-3),
    moire.Moire(angle_deg=20.0),
    moire.Moire(period_m=0.8e-3, top_period_m=1.2e-3, angle_deg=3.0, x_m=-2e-3, y_m=1.5e-3),
    moire.Moire(angle_deg=90.0),
)
MOIRE_PLACES = tuple(
    (x * 1e-3, y * 1e-3)
    for x in (-20.0, -11.3, -5.0, -0.7, 0.0, 2.9, 7.25, 13.0, 20.0)
    for y in (-20.0, -3.1, 0.0, 8.6, 19.5)
)
MOIRE_REACH_M = 0.022
MOIRE_ANGLES_DEG = tuple(k * 0.25 for k in range(81))


def _moire_cases(out: dict[str, Any]) -> None:
    def sweep(s: Any) -> list[float | None]:
        return [moire.spacing_m(moire.Moire(**{**asdict(s), "angle_deg": a})) for a in MOIRE_ANGLES_DEG]

    out["moire"] = {
        "places": [list(p) for p in MOIRE_PLACES],
        "angles_deg": list(MOIRE_ANGLES_DEG),
        "reach_m": MOIRE_REACH_M,
        "sheets": [
            {
                "sheets": asdict(s),
                "figures": asdict(moire.figures(s)),
                "gradient": list(moire.gradient(s)),
                "dark_m": moire.dark_bands_m(s, MOIRE_REACH_M),
                "bottom": [moire.bottom_lines(s, x, y) for x, y in MOIRE_PLACES],
                "top": [moire.top_lines(s, x, y) for x, y in MOIRE_PLACES],
                "shift": [moire.shift(s, x, y) for x, y in MOIRE_PLACES],
                "seen": [moire.seen(s, x, y) for x, y in MOIRE_PLACES],
                "sweep_m": sweep(s),
            }
            for s in MOIRE_SHEETS
        ],
        "nearest": [[v, moire.nearest(v)] for v in (-1.5, -0.5, -0.49, 0.0, 0.5, 1.5, 2.4999)],
        "constants": {
            "LINE_SHARE": moire.LINE_SHARE,
            "BROAD": moire.BROAD,
            "NO_BANDS": moire.NO_BANDS,
        },
    }


#: Unstirring:the exhibit's glycerine with a smaller drop; water's viscosity in
#: a gap of 2 mm with a drop nearly as wide, so its points are kicked off both
#: walls; honey in a wide gap.
UNSTIR_COUETTES = (
    unstir.Couette(particles=48),
    unstir.Couette(inner_m=0.03, outer_m=0.032, viscosity_pa_s=unstir.WATER_PA_S, drop_m=0.00099, particles=40, seed=7),
    unstir.Couette(inner_m=0.05, outer_m=0.09, viscosity_pa_s=unstir.HONEY_PA_S, drop_m=0.01, particles=30, seed=0),
)
UNSTIR_RATES = (0.0, 0.5, unstir.PACE_RAD_S, -3.0)
#: Places across the gap, as shares of it from the inner wall.
UNSTIR_ACROSS = (0.0, 0.1, 0.5, 0.9, 1.0)
UNSTIR_TIMES = (0.0, 1.0, 60.0)
UNSTIR_SEEDS = (0, 1960, 2**32 - 1)
UNSTIR_REFLECTS = (
    (0.0299, 0.03, 0.045),
    (0.0452, 0.03, 0.045),
    (0.04, 0.03, 0.045),
    (0.0, 0.03, 0.045),
    (0.03, 0.03, 0.045),
)
UNSTIR_CRANKS = ((4.0, unstir.PACE_RAD_S, unstir.FRAME_S), (-0.3, 2.0, 0.05), (0.0, 1.0, 0.02), (1.25, 0.7, 0.03))


def _unstir_moves() -> list[tuple[float, float]]:
    """A visitor's turn: half a turn forward at the pace frame by frame, back
    at twice the pace in longer frames, a rest, a turn with no time passing,
    and an uneven hand."""
    hand = [((k % 7) * 0.02 - 0.05, 0.008 + 0.004 * (k % 5)) for k in range(30)]
    return [
        *unstir.cranked(0.5),
        *unstir.cranked(-0.5, 2 * unstir.PACE_RAD_S, unstir.MOST_STEP_S),
        *[(0.0, unstir.MOST_STEP_S)] * 10,
        (3.0, 0.0),
        *hand,
    ]


def _unstir_crank(turns: float, pace: float, frame: float) -> dict[str, Any]:
    moves = unstir.cranked(turns, pace, frame)
    return {
        "turns": turns,
        "pace": pace,
        "frame": frame,
        "turn": thin([m[0] for m in moves]),
        "dt": thin([m[1] for m in moves]),
    }


def _unstir_cases(out: dict[str, Any]) -> None:
    moves = _unstir_moves()
    couettes = []
    for c in UNSTIR_COUETTES:
        places = [c.inner_m + share * (c.outer_m - c.inner_m) for share in UNSTIR_ACROSS]
        first = unstir.start(c)
        snapshots = []
        ink = first
        for begin, end in ((0, 40), (40, 120), (120, len(moves))):
            ink = unstir.run(c, moves[begin:end], ink)
            snapshots.append(
                {
                    "until": end,
                    "ink": thin(asdict(ink)),
                    "apart_m": unstir.apart_m(first, ink),
                    "wandered_m": unstir.wandered_m(first, ink),
                }
            )
        couettes.append(
            {
                "couette": asdict(c),
                "figures": asdict(unstir.figures(c)),
                "places_m": places,
                "shares": [unstir.share(c, r) for r in places],
                "speeds_m_s": [[unstir.speed_m_s(c, rate, r) for r in places] for rate in UNSTIR_RATES],
                "coefficients": [list(unstir.coefficients(c, rate)) for rate in UNSTIR_RATES],
                "reynolds": [unstir.reynolds(c, rate) for rate in UNSTIR_RATES],
                "taylor": [unstir.taylor(c, rate) for rate in UNSTIR_RATES],
                "wander_m": [unstir.wander_m(c, t) for t in UNSTIR_TIMES],
                "start": thin(asdict(first)),
                "snapshots": snapshots,
            }
        )
    draws = []
    for seed in UNSTIR_SEEDS:
        state, values = seed, []
        for _ in range(6):
            state, x = unstir.uniform(state)
            values.append(x)
        draws.append({"seed": seed, "values": values, "state": state})
    out["unstir"] = {
        "constants": {
            name: getattr(unstir, name)
            for name in (
                "K_B",
                "ROOM_K",
                "INK_RADIUS_M",
                "GLYCERINE_PA_S",
                "GLYCERINE_KG_M3",
                "WATER_PA_S",
                "HONEY_PA_S",
                "THINNEST_PA_S",
                "THICKEST_PA_S",
                "PACE_RAD_S",
                "TURNS",
                "FRAME_S",
                "MOST_STEP_S",
                "MOST_PARTICLES",
                "TAYLOR_CRITICAL",
                "GOLDEN_RAD",
            )
        },
        "rates": list(UNSTIR_RATES),
        "times": list(UNSTIR_TIMES),
        "moves": [list(m) for m in moves],
        "couettes": couettes,
        "draws": draws,
        "reflects": [[*case, unstir.reflect(*case)] for case in UNSTIR_REFLECTS],
        "cranks": [_unstir_crank(turns, pace, frame) for turns, pace, frame in UNSTIR_CRANKS],
    }


def _slits_ys(s: Any) -> list[float]:
    span = 1.5 * 700e-9 * s.distance_m / s.width_m
    return [span * (2 * k / (SLITS_POINTS - 1) - 1) for k in range(SLITS_POINTS)]


def _slits_cases(out: dict[str, Any]) -> None:
    for s in SLITS:
        ys = _slits_ys(s)

        def channels(pattern: list[tuple[float, float, float]]) -> dict[str, Any]:
            return {key: thin([c[k] for c in pattern]) for k, key in enumerate(("r", "g", "b"))}

        out["slits"].append(
            {
                "slits": asdict(s),
                "both": [thin([slits.intensity(s, nm, y) for y in ys]) for nm in SLITS_NM],
                "one": [thin([slits.intensity(s, nm, y, both=False) for y in ys]) for nm in SLITS_NM],
                "dark": [[slits.dark_m(s, nm, k) for k in range(4)] for nm in SLITS_NM],
                "laser": [list(slits.laser_colour(nm)) for nm in SLITS_NM],
                "laser_both": channels(slits.laser_pattern(s, 532.0, ys)),
                "laser_one": channels(slits.laser_pattern(s, 650.0, ys, both=False)),
                "white_both": channels(slits.white_pattern(s, ys)),
                "white_one": channels(slits.white_pattern(s, ys, both=False)),
                "figures": [asdict(slits.figures(s, nm)) for nm in SLITS_NM],
            }
        )


def _jet_cases(out: dict[str, Any]) -> None:
    out["jet"] = []
    for j, tilts in JET_BEAMS:
        land = jet.landing_m(j)
        beams = []
        for tilt in tilts:
            b = jet.beam(j, tilt)
            beams.append({"tilt_deg": tilt, "beam": thin(asdict(b)), "figures": asdict(jet.figures_of(j, b))})
        out["jet"].append(
            {
                "jet": asdict(j),
                "speed_m_s": jet.speed_m_s(j),
                "bend_radius_m": jet.bend_radius_m(j),
                "landing_m": land,
                "critical": jet.critical_angle(j.index),
                "axis": [jet.axis_y(j, s * land) for s in JET_ALONG],
                "normal": [list(jet.axis_normal(j, s * land)) for s in JET_ALONG],
                "reflectance": [jet.reflectance(j.index, c) for c in JET_COSINES],
                "beams": beams,
            }
        )


def _polarizer_cases(out: dict[str, Any]) -> None:
    out["polarizer"] = [
        {
            "sheet": asdict(sheet),
            "stacks": [{"angles": list(a), "through": polarizer.through(a, sheet)} for a in POLARIZER_STACKS],
            "three": [
                {
                    "last_deg": last,
                    "middles": list(POLARIZER_MIDDLES),
                    "light": [polarizer.three(m, sheet, last) for m in POLARIZER_MIDDLES],
                }
                for last in POLARIZER_LASTS
            ],
            "between": [
                {
                    "between": n,
                    "angles": thin(polarizer.evenly(n)),
                    "light": polarizer.stacked(n, sheet),
                }
                for n in POLARIZER_BETWEEN
            ],
            "figures": asdict(polarizer.figures(sheet)),
        }
        for sheet in POLARIZER_SHEETS
    ]


#: The floating image: the toy with its coin in the middle, beside it, near
#: the hole's edge, under the upper mirror and raised on a stand; lifted a
#: centimetre (the image sinks) and 3.25 cm (a second image); a large one
#: lifted a whole focal length with the widest hole, its rays out between the
#: rims; a small one with the narrowest hole, its rays trapped.
MIRAGE_CASES = (
    (
        mirage.Mirage(),
        (
            mirage.Coin(),
            mirage.Coin(x_m=0.01),
            mirage.Coin(x_m=0.03),
            mirage.Coin(x_m=0.05),
            mirage.Coin(x_m=-0.02, raised_m=0.01),
        ),
    ),
    (mirage.Mirage(lift_m=0.01), (mirage.Coin(),)),
    (mirage.Mirage(lift_m=0.0325), (mirage.Coin(),)),
    (mirage.Mirage(focal_m=0.2, hole_m=0.3, lift_m=0.2), (mirage.Coin(x_m=0.03, width_m=0.05),)),
    (mirage.Mirage(focal_m=0.03, hole_m=0.003), (mirage.Coin(width_m=0.005),)),
)
#: Where the mirrors are written out, in the rim's radius; the heights the
#: mirror equation is asked at, in the focal length.
MIRAGE_ACROSS = (-1.0, -0.3, 0.0, 0.5, 0.99)
MIRAGE_HEIGHTS = (0.0, 0.01, 0.2, 0.5)
#: The rays drawn from each coin's middle.
MIRAGE_FAN = 9


def _mirage_cases(out: dict[str, Any]) -> None:
    out["mirage"] = {
        "constants": {
            name: getattr(mirage, name)
            for name in ("RIM", "IMAGE_RAYS", "MAX_REFLECTIONS", "FAN_LEAST", "FAN_MOST", "FIRST", "SECOND", "REACH")
        },
        "across": list(MIRAGE_ACROSS),
        "heights": list(MIRAGE_HEIGHTS),
        "fan": MIRAGE_FAN,
        "mirages": [],
    }
    for m, coins in MIRAGE_CASES:
        rim = mirage.rim_m(m)
        out["mirage"]["mirages"].append(
            {
                "mirage": asdict(m),
                "rim_m": rim,
                "height_m": mirage.height_m(m),
                "hole_rim_y": mirage.hole_rim_y(m),
                "bottom_y": [mirage.bottom_y(m, s * rim) for s in MIRAGE_ACROSS],
                "top_y": [mirage.top_y(m, s * rim) for s in MIRAGE_ACROSS],
                "mirror_image_y": [mirage.mirror_image_y(m, h * m.focal_m) for h in MIRAGE_HEIGHTS],
                "coins": [
                    {
                        "coin": asdict(coin),
                        "points": [list(p) for p in points],
                        "figures": asdict(mirage.figures(m, coin)),
                        "fan": [asdict(r) for r in mirage.fan(m, *points[1], MIRAGE_FAN)],
                        "images": [
                            [
                                None if image is None else asdict(image)
                                for image in (mirage.image_of(m, *p), mirage.image_of(m, *p, mirage.SECOND))
                            ]
                            for p in points
                        ],
                    }
                    for coin in coins
                    for points in (mirage.coin_points(m, coin),)
                ],
            }
        )


#: The heart in the coffee cup: the sun from the left (the nephroid) and a
#: lamp on the rim (the cardioid); a lamp two and a half radii away and the
#: sun from below right, each through two reflections; a lamp so far that it
#: is nearly the sun. Rays from grazing the wall on one side to the other,
#: through the middle one; where they cross the middle line, all but the two
#: grazing ones, which cross none.
CAUSTIC_SETUPS = (
    caustic.Caustic(),
    caustic.Caustic(light="lamp"),
    caustic.Caustic(light="lamp", from_deg=40.0, distance=2.5, reflections=2),
    caustic.Caustic(from_deg=-75.0, reflections=2),
    caustic.Caustic(light="lamp", from_deg=200.0, distance=1000.0),
)
CAUSTIC_INCIDENCES = (-math.pi / 2, -1.2, -0.5, 0.0, 0.1, 0.8, 1.45, math.pi / 2)
#: The fan's rays, a curve's points, and the small picture: its rays and cells.
CAUSTIC_FAN = 7
CAUSTIC_CURVE = 41
CAUSTIC_RAYS = 60
CAUSTIC_CELLS = 12


def _caustic_cases(out: dict[str, Any]) -> None:
    out["caustic"] = {
        "constants": {
            name: getattr(caustic, name)
            for name in ("MAX_REFLECTIONS", "LAMP_NEAREST", "LAMP_FARTHEST", "CURVE_POINTS", "MOST_RAYS", "MOST_CELLS")
        },
        "incidences": list(CAUSTIC_INCIDENCES),
        "fan": CAUSTIC_FAN,
        "curve": CAUSTIC_CURVE,
        "rays": CAUSTIC_RAYS,
        "cells": CAUSTIC_CELLS,
        "setups": [
            {
                "setup": asdict(s),
                "toward": list(caustic.toward(s)),
                "widest": caustic.widest(s),
                "paths": [asdict(caustic.trace(s, i)) for i in CAUSTIC_INCIDENCES],
                "fan": caustic.fan(s, CAUSTIC_FAN),
                "curves": [caustic.curve(s, k, CAUSTIC_CURVE) for k in range(1, s.reflections + 1)],
                "crossing": [caustic.crossing(s, i) for i in CAUSTIC_INCIDENCES[1:-1]],
                "meets": list(caustic.meets(s)),
                "figures": asdict(caustic.figures(s)),
                "light": caustic.light(s, CAUSTIC_RAYS, CAUSTIC_CELLS),
            }
            for s in CAUSTIC_SETUPS
        ],
    }


#: Kelvin's thunderstorm: the exhibit; fast drops through a narrow gap (the
#: interval's check case); slow drops through the widest gap of the slider;
#: the most drops through the narrowest gap, a spark every few frames and
#: several in a long step.
KELVIN_DROPPERS = (
    kelvin.Dropper(),
    kelvin.Dropper(drops_per_s=80.0, gap_m=0.002),
    kelvin.Dropper(drops_per_s=10.0, gap_m=0.01),
    kelvin.Dropper(drops_per_s=1000.0, gap_m=1e-4),
)
#: The cans stepped from: the start, its stray volt the other way, even cans,
#: alike ones, past a narrow gap's breakdown, a hair under the exhibit's.
KELVIN_CANS = (
    kelvin.start(),
    kelvin.Cans(-1.0, 0.0),
    kelvin.Cans(0.0, 0.0),
    kelvin.Cans(5.0, 5.0),
    kelvin.Cans(6000.0, -6000.0),
    kelvin.Cans(7499.0, -7499.0),
)
#: The steps asked: none, a frame, the longest frame, a second.
KELVIN_STEPS = (0.0, kelvin.FRAME_S, 0.05, 1.0)
#: A run from the start: several sparks at the exhibit's rate.
KELVIN_RUN_S = 30.0


def _kelvin_cases(out: dict[str, Any]) -> None:
    out["kelvin"] = {
        "constants": {
            name: getattr(kelvin, name)
            for name in ("BREAKDOWN_V_M", "START_V", "REMAINDER_V", "FRAME_S", "NARROWEST_GAP_M", "MAX_DURATION_S")
        },
        "cans": [asdict(c) for c in KELVIN_CANS],
        "steps_s": list(KELVIN_STEPS),
        "run_s": KELVIN_RUN_S,
        "droppers": [
            {
                "dropper": asdict(d),
                "growth_per_s": kelvin.growth_per_s(d),
                "breakdown_v": kelvin.breakdown_v(d),
                "figures": asdict(kelvin.figures(d)),
                "charges": [list(kelvin.drop_charges_c(d, c)) for c in KELVIN_CANS],
                "energy_j": [kelvin.energy_j(d, c) for c in KELVIN_CANS],
                "power_w": [kelvin.drops_power_w(d, c) for c in KELVIN_CANS],
                "to_spark_s": [kelvin.to_spark_s(d, c) for c in KELVIN_CANS],
                "steps": [[asdict(kelvin.advance(d, c, dt)) for dt in KELVIN_STEPS] for c in KELVIN_CANS],
                "run": thin(asdict(kelvin.run(d, KELVIN_RUN_S))),
            }
            for d in KELVIN_DROPPERS
        ],
    }


def _contact_cases(out: dict[str, Any]) -> None:
    """Every block on every table: its effusivity and diffusivity, the
    fingertip on it, the heat, flux, depth and ice at each time, the time to
    melt the cube and a millimetre of it, and the table's figures."""
    times = list(CONTACT_TIMES)
    out["contact"] = {
        "materials": {name: asdict(m) for name, m in contact.MATERIALS},
        "skin": asdict(contact.SKIN),
        "constants": {
            name: getattr(contact, name)
            for name in ("ROOM_C", "HAND_C", "ICE_C", "ICE_DENSITY", "ICE_FUSION_J_KG", "CUBE_M", "ICE_SPAN_S")
        },
        "times": times,
        "tables": [
            {
                "table": asdict(t),
                "figures": asdict(contact.figures(t)),
                "blocks": [
                    {
                        "name": name,
                        "effusivity": contact.effusivity(m),
                        "diffusivity": contact.diffusivity(m),
                        "finger_c": contact.finger_c(m, t),
                        "finger_heat_j_m2": [contact.finger_heat_j_m2(m, t, s) for s in times],
                        "heat_j_m2": [contact.heat_j_m2(m, t.room_c, contact.ICE_C, s) for s in times],
                        "flux_w_m2": [contact.flux_w_m2(m, t.room_c, contact.ICE_C, s) for s in times if s > 0],
                        "depth_m": [contact.depth_m(m, s) for s in times],
                        "melted_m": [contact.melted_m(m, t, s) for s in times],
                        "melted_share": [contact.melted_share(m, t, s) for s in times],
                        "melt_s": contact.melt_time_s(m, t),
                        "melt_mm_s": contact.melt_time_s(m, t, 1e-3),
                    }
                    for name, m in contact.MATERIALS
                ],
            }
            for t in CONTACT_TABLES
        ],
    }


#: The buckling ruler: the exhibit's, a long thin one, and a short thick wide
#: one of a softer metal, each held the three ways; the grid at its fewest
#: pieces, an odd count, and its finest; the elastica unloaded, below, at and
#: a breath past the critical load, then up to the most the page puts on,
#: bowed to either side; the elliptic integrals from a straight ruler to past
#: the page's most bent one.
BUCKLING_RULERS = (
    buckling.Ruler(),
    buckling.Ruler(length_m=0.5, width_m=0.02, thickness_m=0.0005),
    buckling.Ruler(length_m=0.15, width_m=0.04, thickness_m=0.002, youngs_gpa=70.0),
)
BUCKLING_PIECES = (4, 5, 37, buckling.MOST_PIECES)
BUCKLING_RATIOS = (0.0, 0.5, 1.0, 1.0001, 1.02, 1.3, 1.6, buckling.MOST_RATIO)
BUCKLING_MODULI = (0.0, 0.1, 0.5, 0.7071, 0.9, 0.95)
BUCKLING_PHIS = (0.0, 0.3, 1.0, 1.4, math.pi / 2)


def _buckling_cases(out: dict[str, Any]) -> None:
    def shape(p: Any) -> dict[str, Any]:
        figures = asdict(p)
        points = figures.pop("points")
        return {
            **figures,
            "top_m": list(p.top_m),
            "x": thin([x for x, _ in points]),
            "y": thin([y for _, y in points]),
        }

    out["buckling"] = {
        "constants": {
            name: getattr(buckling, name)
            for name in ("FEWEST_PIECES", "MOST_PIECES", "PIECES", "MOST_RATIO", "SHAPE_STEPS")
        },
        "complete": [[k, *buckling.complete(k)] for k in BUCKLING_MODULI],
        "incomplete": [[phi, k, *buckling.incomplete(phi, k)] for k in BUCKLING_MODULI for phi in BUCKLING_PHIS],
        "moduli": [[q, buckling.modulus_for(q)] for q in BUCKLING_RATIOS],
        "rulers": [
            {
                "ruler": asdict(r),
                "figures": asdict(buckling.figures(r)),
                "ends": [
                    {
                        "ends": e,
                        "grid": [
                            {
                                "pieces": n,
                                "eigenvalues": buckling.grid_eigenvalues(e, n, 2),
                                "loads_n": buckling.grid_loads_n(r, e, n, 2),
                            }
                            for n in BUCKLING_PIECES
                        ],
                        "postures": [
                            {
                                "ratio": q,
                                "side": 1 if i % 2 == 0 else -1,
                                "posture": shape(
                                    buckling.posture(r, e, q * buckling.critical_n(r, e), 1 if i % 2 == 0 else -1)
                                ),
                            }
                            for i, q in enumerate(BUCKLING_RATIOS)
                        ],
                    }
                    for e in buckling.ENDS
                ],
            }
            for r in BUCKLING_RULERS
        ],
    }


def _doppler_cases(out: dict[str, Any]) -> None:
    out["doppler"] = {
        "constants": {
            name: getattr(doppler, name)
            for name in ("SOUND_M_S", "ROAD_M", "LONGEST_HALF_S", "FRONT_EVERY_S", "NEAR_M", "EXHIBIT_SPEED_M_S")
        },
        "times": list(DOPPLER_TIMES),
        "sent": list(DOPPLER_SENT),
        "cosines": list(DOPPLER_COSINES),
        "fronts_at": list(DOPPLER_FRONTS_AT),
        "passes": [
            {
                "pass": asdict(p),
                "mach": doppler.mach(p),
                "figures": asdict(doppler.figures(p)),
                "window": list(doppler.window_s(p)),
                "emitted": [list(doppler.emitted_s(p, t)) for t in DOPPLER_TIMES],
                "heard": [[asdict(bit) for bit in doppler.heard(p, t)] for t in DOPPLER_TIMES],
                "arrival": [doppler.arrival_s(p, s) for s in DOPPLER_SENT],
                "position": [doppler.position_m(p, t) for t in DOPPLER_TIMES],
                "pitch": [doppler.pitch_hz(p, c) for c in DOPPLER_COSINES],
                "fronts": [[list(f) for f in doppler.fronts(p, t, doppler.ROAD_M * 2)] for t in DOPPLER_FRONTS_AT],
            }
            for p in DOPPLER_PASSES
        ],
    }


def _beats_cases(out: dict[str, Any]) -> None:
    out["beats"] = {
        "shape": [beats.mode_shape(k / 10) for k in range(11)],
        "forks": [
            {
                "fork": asdict(f),
                "riders": [
                    {"rider": asdict(r), "hz": beats.frequency_hz(f, r), "figures": asdict(beats.figures(f, r))}
                    for r in BEATS_RIDERS
                ],
                "loudness": thin(
                    [
                        beats.loudness(f.frequency_hz, beats.frequency_hz(f, BEATS_RIDERS[2]), f.decay_s, t)
                        for t in BEATS_TIMES
                    ]
                ),
                "sound": thin(
                    [
                        beats.sound(f.frequency_hz, beats.frequency_hz(f, BEATS_RIDERS[2]), f.decay_s, t)
                        for t in BEATS_TIMES
                    ]
                ),
            }
            for f in BEATS_FORKS
        ],
    }


#: Where the Chladni plate's polynomials and modes are evaluated, across its
#: width, and the tones its answer is asked at.
CHLADNI_POINTS = (-1.0, -0.6, 0.0, 0.35, 1.0)
CHLADNI_TONES_HZ = (101.0, 102.4, 180.0, 517.0)

#: How long the cradle, the well, the resonance rack and the gyroscope run.
CRADLE_S = 1.0
WELL_S = 20.0
RESONANCE_S = 10.0
GYROSCOPE_S = 5.0


#: The Wilberforce spring: pulled down tuned, twisted, the faster mode, the
#: slower detuned and damped, a hand's pull and twist at once with no coupling
#: at a coarse step, and the nuts far out with a mode so detuned its pull is
#: scaled back.
WS = spring.WilberforceSpring
SPRING_CASES: dict[str, dict[str, Any]] = {
    "pulled down, tuned": {"s": WS(), "start": spring.Start.DOWN},
    "twisted": {"s": WS(), "start": spring.Start.TWISTED},
    "the faster mode": {"s": WS(), "start": spring.Start.FAST},
    "the slower mode, detuned and damped": {
        "s": WS(nut_radius_m=0.035, damping_per_s=0.1),
        "start": spring.Start.SLOW,
    },
    "a hand, no coupling, a coarse step": {
        "s": WS(coupling_n=0.0, nut_radius_m=0.01),
        "pull_m": -0.04,
        "twist_rad": 2.5,
        "step_s": 5e-3,
    },
    "far detuned, the faster mode": {"s": WS(nut_radius_m=0.1, nut_kg=0.1), "start": spring.Start.FAST},
}


#: Kapitza's pendulum: standing on the page's drive, falling with the motor off,
#: too slow to hold, swinging itself up from hanging, and wide and slow at a
#: coarse step; the multipliers' answers (each a bisection of 40 periods and
#: more) only where the case is about them, so the writer stays quick.
KAPITZA_CASES: dict[str, dict[str, Any]] = {
    "the page's rod, standing": {"k": kapitza.KapitzaPendulum(), "start_deg": 177.0, "duration_s": 3.0},
    "the motor off, falling": {
        "k": kapitza.KapitzaPendulum(frequency_hz=0.0),
        "start_deg": 179.0,
        "duration_s": 1.5,
        "floquet": False,
    },
    "too slow to hold": {"k": kapitza.KapitzaPendulum(frequency_hz=25.0), "start_deg": 177.0, "duration_s": 2.0},
    "swinging itself up from hanging": {
        "k": kapitza.KapitzaPendulum(frequency_hz=2.23, damping_per_s=0.0),
        "start_deg": 5.0,
        "duration_s": 4.0,
    },
    "wide and slow, a coarse step": {
        "k": kapitza.KapitzaPendulum(amplitude_m=0.04, frequency_hz=9.0, damping_per_s=1.0),
        "start_deg": -160.0,
        "duration_s": 3.0,
        "step_s": 2e-3,
    },
}

#: Angles at which the cases write Kapitza's potential, degrees.
KAPITZA_ANGLES = (0.0, 45.0, 90.0, 135.0, 180.0)


def _kapitza_cases(out: dict[str, Any]) -> None:
    out["kapitza"] = []
    for name, case in KAPITZA_CASES.items():
        k = case["k"]
        step = case.get("step_s", kapitza.step_for(k))
        entry: dict[str, Any] = {
            "name": name,
            "k": asdict(k),
            "start_deg": case["start_deg"],
            "duration_s": case["duration_s"],
            "step_s": step,
            "step_for": kapitza.step_for(k),
            "kapitza_hz": kapitza.kapitza_frequency_hz(k),
            "own_hz": kapitza.own_frequency_hz(k),
            "slow_top": kapitza.slow_rate_top(k),
            "stable_top": kapitza.stable(k, "top"),
            "stable_bottom": kapitza.stable(k, "bottom"),
            "potential": [kapitza.effective_potential(k, math.radians(a)) for a in KAPITZA_ANGLES],
            "floquet": None,
            "run": thin(asdict(kapitza.run(k, case["start_deg"], case["duration_s"], step))),
        }
        if case.get("floquet", True):
            band = kapitza.swing_up_band_hz(k)
            entry["floquet"] = {
                "monodromy_top": [list(row) for row in kapitza.monodromy(k, "top")],
                "multipliers_top": list(kapitza.multipliers(k, "top")),
                "multipliers_bottom": list(kapitza.multipliers(k, "bottom")),
                "least_hz": kapitza.least_frequency_hz(k),
                "band_hz": None if band is None else list(band),
            }
        out["kapitza"].append(entry)


def _spring_cases(out: dict[str, Any]) -> None:
    out["spring"] = []
    for name, case in SPRING_CASES.items():
        s = case["s"]
        step = case.get("step_s", spring.STEP_S)
        start = case.get("start")
        if start is None:
            pull, twist = case["pull_m"], case["twist_rad"]
        else:
            pull, twist, _, _ = spring.start_state(s, start)
        out["spring"].append(
            {
                "name": name,
                "s": asdict(s),
                "start": None if start is None else str(start),
                "pull_m": pull,
                "twist_rad": twist,
                "step_s": step,
                "inertia_kg_m2": spring.inertia_kg_m2(s),
                "alone_rates": list(spring.alone_rates(s)),
                "mode_rates": list(spring.mode_rates(s)),
                "beat_s": spring.beat_s(s),
                "exchange_share": spring.exchange_share(s),
                "tuned_radius_m": spring.tuned_radius_m(s),
                "run": thin(asdict(spring.run(s, pull, twist, 4.0, step))),
            }
        )


#: The metronomes: the exhibit at its scattered start, two on Pantaleone's board
#: let go together, four on a held board nearly opposite, seven on a heavy board
#: from a small swing at a coarse step, one alone; each run for four seconds.
MT = metronomes.Metronomes
METRONOME_CASES: dict[str, dict[str, Any]] = {
    "the exhibit, scattered": {"mt": MT(), "start": metronomes.Start.SCATTERED},
    "two on his board, together": {"mt": MT(count=2, spread=0.005), "start": metronomes.Start.TOGETHER},
    "four on a held board, opposite": {"mt": MT(count=4, free=False), "start": metronomes.Start.OPPOSITE},
    "seven on a heavy board, small, a coarse step": {
        "mt": MT(count=7, board_kg=2.0, spread=0.02),
        "start": metronomes.Start.SMALL,
        "step_s": 0.01,
    },
    "one alone": {"mt": MT(count=1), "start": metronomes.Start.SMALL},
}


def _metronomes_cases(out: dict[str, Any]) -> None:
    out["metronomes"] = []
    for name, case in METRONOME_CASES.items():
        mt = case["mt"]
        step = case.get("step_s", metronomes.STEP_S)
        out["metronomes"].append(
            {
                "name": name,
                "mt": asdict(mt),
                "start": str(case["start"]),
                "step_s": step,
                "detunings": list(metronomes.detunings(mt)),
                "moving_kg": metronomes.moving_kg(mt),
                "board_scale_m": metronomes.board_scale_m(mt),
                "coupling": metronomes.coupling(mt),
                "start_state": list(metronomes.start_state(case["start"], mt.count)),
                "run": thin(asdict(metronomes.run(mt, case["start"], 4.0, step))),
            }
        )
    # The hand: three of the exhibit's five started, two held, stepped by the
    # equations as the page steps them, two seconds.
    mt, running = MT(), (True, False, True, False, True)
    f = metronomes.rhs(mt, running)
    y = tuple(
        v if running[i % mt.count] else 0.0 for i, v in enumerate(metronomes.start_state(metronomes.Start.SCATTERED, 5))
    )
    h = metronomes.STEP_S * metronomes.RATE_PER_S
    first = f(0.0, y)
    for k in range(round(2.0 / metronomes.STEP_S)):
        y = numerics.rk4(f, k * h, y, h)
    # The exhibit until it is in step, for the trick's chart.
    long = metronomes.run(mt, metronomes.Start.SCATTERED, 70.0)
    out["metronomes_hand"] = {
        "running": list(running),
        "first_rates": list(first),
        "last": list(y),
        "order": list(metronomes.order(y, running)),
        "board_m": metronomes.board_m(mt, y),
        "phase": [metronomes.phase(y[i], y[5 + i]) for i in range(5)],
        "in_step_s": metronomes.in_step_s(long),
        "in_step_95_s": metronomes.in_step_s(long, 0.95),
        "long_order": thin(list(long.order)),
    }


def _every(module: Any) -> int:
    """The steps between two samples of a module's `run`, as it takes them."""
    return max(1, round(1 / (module.SAMPLES_PER_S * module.STEP_S)))


def _inputs() -> dict[str, Any]:
    """What the cases were asked at, where a case holds only the answers: the
    port asks the same, from here, rather than from a copy of these lists in
    `simulate.test.ts` that could drift from them unnoticed."""
    return {
        "foucault_times": list(FOUCAULT_TIMES),
        "levitation_heights": list(LEVITATION_HEIGHTS),
        "circuit_times": list(CIRCUIT_TIMES),
        "vessel": {"levels": list(VESSEL_LEVELS), "times": list(VESSEL_TIMES), "samples_per_s": vessel.SAMPLES_PER_S},
        "plates": {
            "times": list(PLATE_TIMES),
            "depths": list(PLATE_DEPTHS),
            "points": [list(p) for p in PLATE_POINTS],
            "terms": PLATE_TERMS,
        },
        "bounce_times": list(BOUNCE_TIMES),
        "diver": {"squeezes": list(DIVER_SQUEEZES), "depths": list(DIVER_DEPTHS)},
        "ship": {"steps": SHIP_STEPS, "angles_deg": list(SHIP_ANGLES)},
        "colour_wavelengths": list(COLOUR_WAVELENGTHS),
        "rainbow": {"impacts": list(RAINBOW_IMPACTS), "wavelengths": list(RAINBOW_WAVELENGTHS)},
        "slits_nm": list(SLITS_NM),
        "jet": {"along": list(JET_ALONG), "cosines": list(JET_COSINES)},
        # 20 001 times, as their rule rather than written out.
        "beats_times": {"span_s": 5.0, "steps": 20000},
        "chladni": {"points": list(CHLADNI_POINTS), "tones_hz": list(CHLADNI_TONES_HZ)},
        "kapitza_angles": list(KAPITZA_ANGLES),
    }


def _chladni_cases(out: dict[str, Any]) -> None:
    """The polynomials, three driven modes on a 5 × 5 grid, and the plate's
    answer at its first tones and between them: the port evaluates what the
    route sends, and must agree on it."""
    points = CHLADNI_POINTS
    plate = chladni.Plate()
    driven = chladni.driven_modes()
    out["chladni"] = {
        "plate": asdict(plate),
        "degree": chladni.DEGREE,
        "legendre": [chladni.legendre(chladni.DEGREE, x)[0] for x in points],
        "modes": [{"lam": m.lam, "terms": [list(t) for t in m.terms]} for m in driven],
        "values": [[[chladni.value(m, x, y) for y in points] for x in points] for m in driven[:3]],
        "frequencies_hz": [chladni.frequency_hz(plate, m.lam) for m in driven],
        "responses": [[chladni.response(plate, driven, f, x, 0.2) for x in points] for f in CHLADNI_TONES_HZ],
    }


def _coriolis_cases(out: dict[str, Any]) -> None:
    for c, throw in CORIOLIS_CASES:
        out["coriolis"].append(
            {
                "c": asdict(c),
                "throw": asdict(throw),
                "lead_deg": coriolis.lead_deg(c, throw.speed_m_s, throw.body),
                "path": thin(asdict(coriolis.path(c, throw))),
            }
        )


def _foucault_cases(out: dict[str, Any]) -> None:
    for p in FOUCAULT_CASES:
        out["foucault"].append(
            {
                "p": asdict(p),
                "degrees_per_hour": foucault.degrees_per_hour(p),
                "full_turn_h": foucault.full_turn_h(p),
                "period_s": foucault.period_s(p),
                "positions": [list(foucault.position(p, t)) for t in FOUCAULT_TIMES],
                "planes": [foucault.plane_deg(p, t) for t in FOUCAULT_TIMES],
                "curve": [asdict(c) for c in foucault.latitude_curve(p)],
            }
        )


def _waterwheel_cases(out: dict[str, Any]) -> None:
    for name, case in WATERWHEEL_CASES.items():
        w = case["w"]
        step = case.get("step_tau", waterwheel.STEP_TAU)
        result = waterwheel.run(w, case["duration_s"], step)
        out["waterwheel"].append(
            {
                "name": name,
                "w": asdict(w),
                "duration_s": case["duration_s"],
                "step_tau": step,
                "regime": waterwheel.regime(w),
                "behaviour": waterwheel.behaviour(w, result),
                "hopf_rho": waterwheel.hopf_rho(w),
                "levels": [waterwheel.cup_level(w, 3.0, 20.0, k * 0.785) for k in range(8)],
                "run": {**thin(asdict(result)), "reversals_s": list(result.reversals_s)},
            }
        )


def _chaos_cases(out: dict[str, Any]) -> None:
    for name, case in CHAOS_CASES.items():
        dp, (a, b) = case["dp"], case["start"]
        step = case.get("step_s", chaos.step_for(dp, a, b))
        nudge = case.get("nudge_deg", 0.001)
        out["chaos"].append(
            {
                "name": name,
                "dp": asdict(dp),
                "start": [a, b],
                "duration_s": case["duration_s"],
                "step_s": step,
                "step_for": chaos.step_for(dp, a, b),
                "nudge_deg": nudge,
                "mode_rates": list(chaos.mode_rates(dp)),
                # A twin 10⁻⁴ away: at the measurement's 10⁻⁸ the gap's subtraction
                # loses eight digits, and the port could not be held to the last ones.
                "lyapunov_s": case.get("lyapunov_s", 3.0),
                "lyapunov": chaos.lyapunov(dp, a, b, case.get("lyapunov_s", 3.0), gap=1e-4, step_s=step),
                "run": thin(asdict(chaos.run(dp, a, b, case["duration_s"], nudge, step))),
            }
        )


def _maxwell_cases(out: dict[str, Any]) -> None:
    for name, case in MAXWELL_CASES.items():
        w = case["w"]
        out["maxwell"].append(
            {
                "name": name,
                "w": asdict(w),
                "duration_s": case["duration_s"],
                "samples": case["samples"],
                "bounces": [asdict(b) for b in maxwell.bounces(w, 4)],
                "run": thin(asdict(maxwell.run(w, case["duration_s"], case["samples"]))),
            }
        )


def _peg_cases(out: dict[str, Any]) -> None:
    for name, case in PEG_CASES.items():
        step = case.get("step_s", peg.STEP_S)
        result = peg.run(case["p"], case["duration_s"], step)
        out["peg"].append(
            {
                "name": name,
                "p": asdict(case["p"]),
                "duration_s": case["duration_s"],
                "step_s": step,
                "outcome": peg.outcome(case["p"]),
                "slack_height_m": peg.slack_height_m(case["p"]),
                "run": {**thin(asdict(result)), "events": [list(e) for e in result.events]},
            }
        )


def _coupled_cases(out: dict[str, Any]) -> None:
    for name, case in COUPLED_CASES.items():
        cp = case["cp"]
        step = case.get("step_s", coupled.STEP_S)
        out["coupled"].append(
            {
                "name": name,
                "cp": asdict(cp),
                "start": str(case["start"]),
                "amplitude_deg": case["amplitude_deg"],
                "step_s": step,
                "mode_rates": list(coupled.mode_rates(cp)),
                "beat_s": coupled.beat_s(cp),
                "exchange_share": coupled.exchange_share(cp),
                "run": thin(asdict(coupled.swing(cp, case["start"], case["amplitude_deg"], 4.0, step))),
            }
        )


def _parabola_cases(out: dict[str, Any]) -> None:
    for v in (parabola.Vessel(), parabola.Vessel(radius_m=0.08, height_m=0.12, fill_m=0.09)):
        out["parabola_surfaces"].append(
            {
                "v": asdict(v),
                "dry_rate": parabola.dry_rate(v),
                "spill_rate": parabola.spill_rate(v),
                "surfaces": [asdict(parabola.surface(v, r)) for r in PARABOLA_RATES],
                "profiles": [list(parabola.profile(v, r)) for r in PARABOLA_RATES],
                "spin_up_s": [parabola.spin_up_time_s(v, r) for r in PARABOLA_RATES],
            }
        )
    for name, case in PARABOLA_SPINS.items():
        run = parabola.spin(
            case["v"],
            case["vessel_rate"],
            case["duration_s"],
            case.get("start_rate", 0.0),
            case.get("step_s", parabola.SPIN_STEP_S),
        )
        out["parabola_spins"].append(
            {
                "name": name,
                "v": asdict(case["v"]),
                "vessel_rate": case["vessel_rate"],
                "duration_s": case["duration_s"],
                "start_rate": case.get("start_rate", 0.0),
                "step_s": case.get("step_s", parabola.SPIN_STEP_S),
                "run": thin(asdict(run)),
            }
        )


def _cone_cases(out: dict[str, Any]) -> None:
    for name, case in CONE_CASES.items():
        ex = case["ex"]
        start = case.get("start_x_m", cone.start_for(ex))
        step = case.get("step_s", cone.STEP_S)
        points = [p for p in CONE_POINTS if p <= ex.rails.length_m]
        out["cone"].append(
            {
                "name": name,
                "ex": asdict(ex),
                "duration_s": case["duration_s"],
                "start_x_m": start,
                "step_s": step,
                "slope": cone.axis_slope(ex),
                "contact_factor": cone.contact_factor(ex),
                "threshold_deg": cone.threshold_deg(ex),
                "points": [
                    {
                        "x_m": p,
                        "axis_m": cone.axis_height_m(ex, p),
                        "rail_m": cone.rail_height_m(ex, p),
                        "contact_radius_m": cone.contact_radius_m(ex, p),
                        "acceleration": cone.acceleration(ex, p, 0.4),
                    }
                    for p in points
                ],
                "run": thin(asdict(cone.roll(ex, start, case["duration_s"], step))),
            }
        )


#: The standing string, what the port has (not the peaks' and nodes' searches,
#: whose places a last bit can move further than a part in 10⁹; the checks
#: read those from the engine): the page's cord, a short taut light one barely damped,
#: and a long slack heavy one heavily damped; drives below the first tone, on
#: it, half-way to the second, on the third and between the fourth and fifth
#: (where two nodes stand clear of the pulley); a run from rest in frames of
#: uneven length, the drive turned up half-way, and the longest frame.
STRING_CORDS = (
    string.Cord(),
    string.Cord(length_m=0.8, tension_n=6.0, density_kg_m=0.002, damping_per_s=0.5, drive_m=0.001),
    string.Cord(length_m=2.5, tension_n=0.5, density_kg_m=0.02, damping_per_s=4.0, drive_m=0.005),
)
STRING_DRIVES = (0.3, 1.0, 1.5, 3.0, 4.6)
#: Shares of the cord's length, none on a node of the drives above, nor the
#: pulley, where the cord is still: a place near nought is compared against
#: the curve it is a point of, as every curve is (`_string_curve`).
STRING_POINTS = (0.0, 0.13, 0.29, 0.41, 0.58, 0.77, 0.9)
STRING_PHASE = 0.7
STRING_FRAMES = ((1.0, 1 / 60, 90), (1.0, 1 / 50, 40), (2.0, 1 / 60, 60), (2.0, string.MAX_STEP_S, 10))


def _string_curve(values: list[float]) -> dict[str, Any]:
    """A short curve in the thinned shape, every point kept, so the port's
    test compares each point against the curve's largest (a cord's place
    passes through nought twice a swing)."""
    return {"length": len(values), "at": list(range(len(values))), "values": [float(v) for v in values]}


def _string_run(cord: Any) -> dict[str, Any]:
    f1 = string.mode_hz(cord, 1)
    s = string.start()
    frames: list[dict[str, Any]] = []
    for share, dt, count in STRING_FRAMES:
        drive = share * f1
        for _ in range(count):
            s = string.step(cord, s, drive, dt)
        xs = [cord.length_m * p for p in STRING_POINTS]
        frames.append(
            {
                "drive_hz": drive,
                "dt": dt,
                "count": count,
                "t": s.t,
                "theta": s.theta,
                "q": _string_curve(list(s.q)),
                "v": _string_curve(list(s.v)),
                "place_m": _string_curve([string.place_m(cord, s, x) for x in xs]),
                "rate_m_s": _string_curve([string.rate_m_s(cord, s, drive, x) for x in xs]),
                "swing_m": _string_curve([string.swing_m(cord, s, drive, x) for x in xs]),
                "strobe_m": _string_curve([string.strobe_m(cord, s, drive, x, STRING_PHASE) for x in xs]),
            }
        )
    return {"frames": frames}


def _string_cases(out: dict[str, Any]) -> None:
    out["string"] = {
        "constants": {
            "MODES": string.MODES,
            "VIBRATOR_HZ": string.VIBRATOR_HZ,
            "MAX_DRIVE_HZ": string.MAX_DRIVE_HZ,
            "MAX_STEP_S": string.MAX_STEP_S,
        },
        "points": list(STRING_POINTS),
        "phase": STRING_PHASE,
        "cords": [],
    }
    for cord in STRING_CORDS:
        f1 = string.mode_hz(cord, 1)
        drives = [share * f1 for share in STRING_DRIVES]
        out["string"]["cords"].append(
            {
                "cord": asdict(cord),
                "wave_speed_m_s": string.wave_speed_m_s(cord),
                "modes_hz": [string.mode_hz(cord, n) for n in range(1, 7)],
                "drives_hz": drives,
                "half_waves": [string.half_waves(cord, f) for f in drives],
                "pulls_n": [string.pull_n(cord, string.VIBRATOR_HZ, n) for n in (0.5, 1, 2.5, 3)],
                "wavenumber": [[string.wavenumber(cord, f).real, string.wavenumber(cord, f).imag] for f in drives],
                "widest_m": [string.widest_m(cord, f) for f in drives],
                "run": _string_run(cord),
            }
        )


#: Rubens' flame tube: the page's pipe, turned loud enough that its flames turn
#: over, filled with methane and with air (no flames), short and lossy, long and
#: nearly lossless; each at the page's start, its first, third and sixth tones,
#: between two tones, and at the slider's ends.
RUBENS_TUBES = (
    rubens.Tube(),
    rubens.Tube(drive_pa=300.0),
    rubens.Tube(gas="methane", drive_pa=12.0),
    rubens.Tube(gas="air"),
    rubens.Tube(length_m=0.6, damping_per_s=250.0, gas_pa=40.0),
    rubens.Tube(length_m=4.0, damping_per_s=2.0, drive_pa=1.0, gas_pa=1000.0),
)
#: Where along the pipe, as shares of its length; the strobe's phase.
RUBENS_PLACES = (0.0, 0.13, 0.5, 0.77, 1.0)
RUBENS_PHASE = 1.0
#: Swings as shares of the gas pressure: none, small, a float's hair either
#: side of the gas pressure itself, the lowest flame, the turn, very loud.
RUBENS_RATIOS = (0.0, 0.1, 0.5, 1.0 - 1e-9, 1.0, 1.0 + 1e-9, 1.2, 1.53, 2.0, 4.33, 7.0, 16.4, 50.0)
RUBENS_PARAMETERS = (0.0, 0.3, 0.5, 0.9, 0.999999)


def _rubens_tones(tube: Any) -> list[float]:
    f1 = rubens.mode_hz(tube, 1)
    tones = [rubens.START_HZ, f1, 3 * f1, 6 * f1, 6.5 * f1, rubens.LOWEST_HZ, rubens.HIGHEST_HZ]
    return [hz for hz in tones if rubens.LOWEST_HZ <= hz <= rubens.HIGHEST_HZ]


def _rubens_cases(out: dict[str, Any]) -> None:
    out["rubens"] = {
        "constants": {
            "SOUND_M_S": dict(rubens.SOUND_M_S),
            "GASES": list(rubens.GASES),
            "BURNING": list(rubens.BURNING),
            **{
                name: getattr(rubens, name)
                for name in (
                    "HOLE_SPACING_M",
                    "LOWEST_HZ",
                    "HIGHEST_HZ",
                    "START_HZ",
                    "REFERENCE_PA",
                    "LOWEST_RATIO",
                    "LOWEST_FLOW",
                    "TURN_RATIO",
                )
            },
        },
        "places": list(RUBENS_PLACES),
        "phase": RUBENS_PHASE,
        "ratios": list(RUBENS_RATIOS),
        "flows": [rubens.flow(r) for r in RUBENS_RATIOS],
        "parameters": list(RUBENS_PARAMETERS),
        "elliptic": [list(rubens._elliptic(m)) for m in RUBENS_PARAMETERS],
        "tubes": [],
    }
    for tube in RUBENS_TUBES:
        tones = _rubens_tones(tube)
        xs = [share * tube.length_m for share in RUBENS_PLACES]
        burning = rubens.burns(tube)
        out["rubens"]["tubes"].append(
            {
                "tube": asdict(tube),
                "holes": thin(list(rubens.holes_m(tube))),
                "modes_hz": [rubens.mode_hz(tube, n) for n in range(1, 7)],
                "tones": [
                    {
                        "hz": hz,
                        "half_waves": rubens.half_waves(tube, hz),
                        "half_wave_m": rubens.half_wave_m(tube, hz),
                        "wavenumber": [rubens.wavenumber(tube, hz).real, rubens.wavenumber(tube, hz).imag],
                        "amplitude_pa": [rubens.amplitude_pa(tube, hz, x) for x in xs],
                        "pressure": [
                            [rubens.pressure(tube, hz, x).real, rubens.pressure(tube, hz, x).imag] for x in xs
                        ],
                        "strobe_pa": [rubens.pressure_pa(tube, hz, x, RUBENS_PHASE) for x in xs],
                        "flames": thin(list(rubens.flames(tube, hz))) if burning else None,
                        "tall": rubens.tall_flames(tube, hz) if burning else None,
                        "figures": asdict(rubens.figures(tube, hz)),
                    }
                    for hz in tones
                ],
            }
        )


#: Square wheels: the page's square, the triangle that cuts into its bumps, the
#: pentagon and hexagon it offers, and wheels of other sizes and sides; each
#: on both roads at places either side of the start, a bump's top and its
#: valley exactly, a float's hair before a valley, and a corner on flat ground.
WHEELS_WHEELS = (
    wheels.Wheel(),
    wheels.Wheel(sides=3),
    wheels.Wheel(sides=5),
    wheels.Wheel(sides=6),
    wheels.Wheel(sides=7, inradius_m=0.37),
    wheels.Wheel(sides=12, inradius_m=0.05),
    wheels.Wheel(sides=4, inradius_m=1.3),
)
WHEELS_SHARES = (-2.5, -1.3, -0.5, -0.25, 0.0, 0.1, 0.25, 0.3312, 0.5, 0.75, 1.0, 1.5, 2.37, 3.5)


def _wheels_curve(values: Any) -> dict[str, Any]:
    """Every point of a short curve, compared at the curve's own scale: a
    corner's height on the ground or a turn at the start is naught give or
    take 10⁻¹⁷, which no two libms round alike."""
    kept = [float(v) for v in values]
    return {"length": len(kept), "at": list(range(len(kept))), "values": kept}


def _wheels_road(w: Any, road: str) -> dict[str, Any]:
    bump = wheels.bump_m(w, road)
    places = [share * bump for share in WHEELS_SHARES] + [math.nextafter(1.5 * bump, 0.0)]
    poses = [wheels.pose(w, road, x) for x in places]
    corners = [c for p in poses for c in wheels.corners(w, p)]
    return {
        "bump_m": bump,
        "places": places,
        "road": _wheels_curve(wheels.road_m(w, road, x) for x in places),
        "slope": _wheels_curve(wheels.road_slope(w, road, x) for x in places),
        "axle_m": _wheels_curve(p.axle_m for p in poses),
        "turn_rad": _wheels_curve(p.turn_rad for p in poses),
        "contact_x_m": _wheels_curve(p.contact_x_m for p in poses),
        "contact_m": _wheels_curve(p.contact_m for p in poses),
        "corner_x": _wheels_curve(c[0] for c in corners),
        "corner_y": _wheels_curve(c[1] for c in corners),
        "reach": _wheels_curve(wheels.reach_m(w, p.turn_rad) for p in poses),
        # The cut, not the clearance: where a side lies on the road the
        # clearance is naught give or take 10⁻¹⁷.
        "cut": _wheels_curve(wheels.cut_m(w, road, x) for x in places),
    }


def _wheels_cases(out: dict[str, Any]) -> None:
    out["wheels"] = {
        "wheels": [
            {
                "wheel": asdict(w),
                "side_m": wheels.side_m(w),
                "corner_m": wheels.corner_m(w),
                "half_bump_m": wheels.half_bump_m(w),
                "figures": asdict(wheels.figures(w)),
                "cut": asdict(wheels.deepest_cut(w)),
                "roads": {road: _wheels_road(w, road) for road in wheels.ROADS},
            }
            for w in WHEELS_WHEELS
        ],
        "constants": {
            name: getattr(wheels, name)
            for name in ("ROADS", "FEWEST_SIDES", "MOST_SIDES", "TOUCH", "CUT_SCAN", "CUT_STEPS")
        },
    }


#: Rollers of constant width: the page's four rollers, and three of other
#: widths; each laid in step, half a corner on and anyhow, pushed back and on
#: by shares of a turn's 2π·w, through a corner straight down and an arc's
#: middle on the ground; and their support, outline and figures.
ROLLERS_ROLLERS = (
    rollers.Roller(),
    rollers.Roller(shape="pentagon"),
    rollers.Roller(shape="circle"),
    rollers.Roller(shape="oval"),
    rollers.Roller(shape="triangle", width_m=0.1),
    rollers.Roller(shape="pentagon", width_m=0.05),
    rollers.Roller(shape="oval", width_m=1.3),
)
ROLLERS_STARTS = (0.0, math.pi / 5, math.pi / 3, 1.234, -2.0)
ROLLERS_SHARES = (-1.3, -0.5, -0.1, 0.0, 0.05, 1 / 12, 1 / 6, 0.25, 1 / 3, 0.5, 0.77, 1.0, 2.6)
ROLLERS_DIRECTIONS = (-7.0, -math.pi / 2, -0.3, 0.0, 0.3, math.pi / 6, math.pi / 2, 2.0, math.pi, 4.5, 12.5)


def _rollers_curve(values: Any) -> dict[str, Any]:
    """Every point of a short curve, compared at the curve's own scale: a
    contact straight under the centre, or the oval's slope at a half turn, is
    naught give or take 10⁻¹⁷, which no two libms round alike."""
    kept = [float(v) for v in values]
    return {"length": len(kept), "at": list(range(len(kept))), "values": kept}


def _rollers_start(r: Any, start: float) -> dict[str, Any]:
    full = 2 * math.pi * r.width_m
    pushes = [share * full for share in ROLLERS_SHARES]
    poses = [rollers.pose(r, push, start, 0.4) for push in pushes]
    drawn = [point for p in poses[::4] for point in rollers.placed(p, rollers.outline(r, 30))]
    return {
        "start": start,
        "pushes": pushes,
        "turn": _rollers_curve(rollers.turn_rad(r, start, push) for push in pushes),
        "turn_rad": _rollers_curve(p.turn_rad for p in poses),
        "centre_x_m": _rollers_curve(p.centre_x_m for p in poses),
        "centre_m": _rollers_curve(p.centre_m for p in poses),
        "contact_x_m": _rollers_curve(p.contact_x_m for p in poses),
        "top_x_m": _rollers_curve(p.top_x_m for p in poses),
        "board_m": _rollers_curve(p.board_m for p in poses),
        "drawn_x": _rollers_curve(x for x, _ in drawn),
        "drawn_y": _rollers_curve(y for _, y in drawn),
    }


def _rollers_cases(out: dict[str, Any]) -> None:
    out["rollers"] = {
        "rollers": [
            {
                "roller": asdict(r),
                "directions": list(ROLLERS_DIRECTIONS),
                "h": _rollers_curve(rollers.support(r, t)[0] for t in ROLLERS_DIRECTIONS),
                "slope": _rollers_curve(rollers.support(r, t)[1] for t in ROLLERS_DIRECTIONS),
                "width": _rollers_curve(rollers.width_m(r, t) for t in ROLLERS_DIRECTIONS),
                "rolled": _rollers_curve(rollers.rolled_m(r, t) for t in ROLLERS_DIRECTIONS),
                "outline_x": _rollers_curve(x for x, _ in rollers.outline(r, 40)),
                "outline_y": _rollers_curve(y for _, y in rollers.outline(r, 40)),
                "area_m2": rollers.area_m2(r),
                "figures": asdict(rollers.figures(r)),
                "starts": [_rollers_start(r, start) for start in ROLLERS_STARTS],
            }
            for r in ROLLERS_ROLLERS
        ],
        "constants": {name: getattr(rollers, name) for name in ("SHAPES", "CORNERS", "OVAL_SPREAD", "NEWTON_STEPS")},
    }


#: Brownian motion: seeds at both ends of the 32 bits and the exhibit's; droplets
#: the smallest and the largest in the coldest and the warmest water, the
#: exhibit's, and one between; runs from the exhibit's to one droplet of one step.
BROWNIAN_SEEDS = (0, 1, brownian.EXHIBIT_SEED, 2**31 - 1, 2**32 - 1)
BROWNIAN_BUILDS = (
    (brownian.EXHIBIT_RADIUS_UM, brownian.EXHIBIT_CELSIUS),
    (brownian.SMALLEST_UM, brownian.COLDEST_C),
    (brownian.SMALLEST_UM, brownian.WARMEST_C),
    (brownian.LARGEST_UM, brownian.COLDEST_C),
    (brownian.LARGEST_UM, brownian.WARMEST_C),
    (1.234, 55.5),
)
BROWNIAN_RUNS = (
    (brownian.DROPLETS, brownian.STEPS, brownian.EXHIBIT_SEED),
    (brownian.DRAWN, 60, 2**32 - 1),
    (3, 25, 0),
    (1, 1, 7),
)
#: The droplets whose ways are written, and the starts.
BROWNIAN_FIRST = 3
BROWNIAN_STARTS = 8


def _brownian_cases(out: dict[str, Any]) -> None:
    out["brownian"] = {
        "constants": {
            name: getattr(brownian, name)
            for name in (
                "BOLTZMANN_J_K",
                "CELSIUS_ZERO_K",
                "WATER_A_MPA_S",
                "WATER_B_K",
                "WATER_C_K",
                "EXHIBIT_RADIUS_UM",
                "EXHIBIT_CELSIUS",
                "SMALLEST_UM",
                "LARGEST_UM",
                "COLDEST_C",
                "WARMEST_C",
                "STEP_S",
                "STEPS",
                "DROPLETS",
                "DRAWN",
                "FIELD_UM",
                "EXHIBIT_SEED",
                "MOST_DROPLETS",
                "MOST_STEPS",
            )
        },
        "uniforms": [{"seed": seed, "draws": list(brownian.uniforms(seed, 64))} for seed in BROWNIAN_SEEDS],
        "normals": [{"seed": seed, "pairs": [list(p) for p in brownian.normals(seed, 32)]} for seed in BROWNIAN_SEEDS],
        "builds": [
            {
                "radius_um": radius,
                "celsius": celsius,
                "figures": asdict(brownian.figures(radius, celsius)),
                "spread_um": [brownian.spread_um(radius, celsius, t) for t in (0.0, 1.0, 4.0, 16.0)],
            }
            for radius, celsius in BROWNIAN_BUILDS
        ],
        "runs": [
            {
                "droplets": droplets,
                "steps": steps,
                "seed": seed,
                "starts": [list(s) for s in w.starts[:BROWNIAN_STARTS]],
                "xs": [thin(list(x)) for x in w.xs[:BROWNIAN_FIRST]],
                "ys": [thin(list(y)) for y in w.ys[:BROWNIAN_FIRST]],
                "squares": thin(list(brownian.squares(w))),
                "measured_um2": thin(list(brownian.measured_um2(brownian.EXHIBIT_RADIUS_UM, 20.0, w))),
            }
            for droplets, steps, seed in BROWNIAN_RUNS
            for w in (brownian.walk(droplets, steps, seed),)
        ],
    }


#: Decay with dice: seeds at both ends of the 32 bits and the exhibit's; every
#: die the page offers, the exhibit's with one, two and five faces out, the
#: smallest and the largest box; runs of the exhibit's box, the largest from
#: the last seed, one die, a slow d20 and a quick d4.
DECAY_SEEDS = (0, 1, decay.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
DECAY_BOXES = (
    (decay.EXHIBIT_DICE, decay.EXHIBIT_SIDES, decay.EXHIBIT_MARKED),
    (100, 6, 2),
    (100, 6, 5),
    (10, 4, 1),
    (decay.MOST_DICE, 4, 3),
    (100, 8, 1),
    (100, 10, 1),
    (100, 12, 1),
    (decay.MOST_DICE, 20, 1),
    (1, 20, 19),
)
DECAY_RUNS = (
    (decay.EXHIBIT_DICE, decay.EXHIBIT_SIDES, decay.EXHIBIT_MARKED, decay.EXHIBIT_SEED),
    (decay.MOST_DICE, 6, 1, 2**32 - 1),
    (1, 6, 1, 0),
    (300, 20, 1, 7),
    (50, 4, 3, 1),
)
#: The throws each box's curve is written for, the times its decay law is
#: read at, the dice whose every face is written and those whose stay is.
DECAY_THROWS = 40
DECAY_TIMES = (0.0, 0.5, 1.0, 3.8, 10.0, 25.25)
DECAY_FACES = 5
DECAY_LIFETIMES = 100


def _decay_cases(out: dict[str, Any]) -> None:
    out["decay"] = {
        "constants": {
            name: getattr(decay, name)
            for name in (
                "EXHIBIT_DICE",
                "EXHIBIT_SIDES",
                "EXHIBIT_MARKED",
                "EXHIBIT_SEED",
                "DICE",
                "MOST_DICE",
                "MOST_THROWS",
            )
        },
        "uniforms": [{"seed": seed, "draws": list(decay.uniforms(seed, 64))} for seed in DECAY_SEEDS],
        "boxes": [
            {
                "dice": dice,
                "sides": sides,
                "marked": marked,
                "figures": asdict(decay.figures(dice, sides, marked)),
                "curve": asdict(decay.curve(dice, p, DECAY_THROWS)),
                "expected": [decay.expected(dice, p, t) for t in DECAY_TIMES],
                "continuous": [decay.continuous(dice, p, t) for t in DECAY_TIMES],
            }
            for dice, sides, marked in DECAY_BOXES
            for p in (decay.chance(sides, marked),)
        ],
        "runs": [
            {
                "dice": dice,
                "sides": sides,
                "marked": marked,
                "seed": seed,
                "counts": list(run.counts),
                "lifetimes": list(run.lifetimes[:DECAY_LIFETIMES]),
                "faces": [list(f) for f in run.faces[:DECAY_FACES]],
            }
            for dice, sides, marked, seed in DECAY_RUNS
            for run in (decay.throw(dice, sides, marked, seed),)
        ],
    }


#: The falling slinky: the page's slinky A; Cross and Wheatland's plastic
#: slinky B, which takes no pull to open (every turn apart, ξ₁ = 1); and the
#: sliders' heavy, soft corner, the longest slinky the page hangs.
SLINKY_BUILDS = (
    slinky.Slinky(),
    slinky.Slinky(mass_kg=0.0487, stiffness_n_m=0.22, closed_m=0.066, pretension_n=0.0),
    slinky.Slinky(mass_kg=0.3, stiffness_n_m=0.5),
)
#: Each run lasts this many collapse times: past the collapse, all falling.
SLINKY_RUN_COLLAPSES = 1.25


def _slinky_cases(out: dict[str, Any]) -> None:
    out["slinky"] = {
        "constants": {
            name: getattr(slinky, name)
            for name in (
                "TURNS",
                "PIECES",
                "CONTACT_RATIO",
                "CONTACT_DAMPING",
                "STEPS_PER_CONTACT",
                "MOVED_M",
                "SAMPLE_STEPS",
                "MAX_COLLAPSES",
                "LEAST_OPEN",
            )
        },
        "run_collapses": SLINKY_RUN_COLLAPSES,
        "builds": [
            {
                "s": asdict(s),
                "open_share": slinky.open_share(s),
                "hanging_length_m": slinky.hanging_length_m(s),
                "hanging_centre_m": slinky.hanging_centre_m(s),
                "collapse_s": slinky.collapse_s(s),
                "masses_kg": thin(slinky.masses_kg(s)),
                "contact": list(slinky.contact(s)),
                "step_s": slinky.step_s(s),
                "hanging": thin(slinky.hanging(s)),
                "centre_m": slinky.centre_m(s, slinky.hanging(s)),
                "bottom_leaves_s": slinky.bottom_leaves_s(s),
                "run": thin(asdict(slinky.run(s, SLINKY_RUN_COLLAPSES * slinky.collapse_s(s)))),
            }
            for s in SLINKY_BUILDS
        ],
    }


#: Newton's cannon: the page's shot, a ball let fall, the circle from the
#: page's mountain and the one from the ground (which skims it, the ground's
#: millimetre of slack), a shot just fast enough not to land, the energy
#: check's ellipse, one past the picture that would come back, one that
#: escapes, and the highest mountain.
ORBIT_SHOTS = (
    newton_cannon.Cannon(),
    newton_cannon.Cannon(speed_m_s=0.0),
    newton_cannon.Cannon(speed_m_s=newton_cannon.circular_speed_m_s(200e3)),
    newton_cannon.Cannon(height_m=0.0, speed_m_s=newton_cannon.circular_speed_m_s(0.0)),
    newton_cannon.Cannon(speed_m_s=7740.0),
    newton_cannon.Cannon(speed_m_s=10_000.0),
    newton_cannon.Cannon(speed_m_s=10_800.0),
    newton_cannon.Cannon(speed_m_s=11_100.0),
    newton_cannon.Cannon(height_m=2_000e3, speed_m_s=3_000.0),
)
#: Each shot's run: past the ellipse's first lap, 25 439 s.
ORBIT_RUN_S = 27_000.0
#: Where the closed forms are written: the ground, the page's mountain, the highest.
ORBIT_HEIGHTS_M = (0.0, 200e3, 2_000e3)


def _orbit_cases(out: dict[str, Any]) -> None:
    out["orbit"] = {
        "constants": {
            name: getattr(newton_cannon, name)
            for name in (
                "GM_M3_S2",
                "EARTH_RADIUS_M",
                "STEP_S",
                "SAMPLE_EVERY",
                "MAX_S",
                "FAR_M",
                "MAX_HEIGHT_M",
                "MAX_SPEED_M_S",
                "GROUND_SLACK_M",
                "LANDING_HALVINGS",
            )
        },
        "run_s": ORBIT_RUN_S,
        "heights": [
            {
                "height_m": h,
                "circular_m_s": newton_cannon.circular_speed_m_s(h),
                "escape_m_s": newton_cannon.escape_speed_m_s(h),
                "period_s": newton_cannon.circular_period_s(h),
                "grazing_m_s": newton_cannon.grazing_speed_m_s(h),
            }
            for h in ORBIT_HEIGHTS_M
        ],
        "shots": [
            {
                "c": asdict(c),
                "far_side_m": newton_cannon.far_side_m(c),
                "period_s": newton_cannon.period_s(c),
                "energy": newton_cannon.energy_per_kg(newton_cannon.start(c)),
                "angular": newton_cannon.angular_momentum_per_kg(newton_cannon.start(c)),
                "run": thin(asdict(newton_cannon.run(c, ORBIT_RUN_S))),
            }
            for c in ORBIT_SHOTS
        ],
    }


#: The pulsing reaction: the page's beaker; just inside the upper edge, turning
#: away; nearer still, not yet flashing in the page's run; past either edge,
#: resting red and blue; a faster organic step (a larger ε); and the organic
#: step a millionth as fast, the check's limit, which is never run.
REACTION_BUILDS = (
    reaction.Reaction(),
    reaction.Reaction(f=2.3),
    reaction.Reaction(f=2.39),
    reaction.Reaction(f=3.0),
    reaction.Reaction(f=0.3),
    reaction.Reaction(f=1.5, kc=3.0),
    reaction.Reaction(kc=1e-6),
)
#: The page's run, in τ (``SHOWN_TAU`` on the page).
REACTION_RUN_TAU = 30.0
#: Steps from states across the cycle, at the page's step and two others.
REACTION_STEPS = ((0.9, 0.3), (1e-4, 0.25), (0.012, 0.012), (1.0, 1.0), (2e-4, 5e-4))
#: A small layer: tapped in the middle, run, wiped beside it, run on.
REACTION_LAYER = {"cells": 16, "poke": (8.0, 8.0), "wipe": (8.0, 4.5), "steps": 25}


def _reaction_cases(out: dict[str, Any]) -> None:
    layer = reaction.Layer(cells=REACTION_LAYER["cells"])
    state = reaction.layer_start(layer)
    reaction.layer_poke(layer, state, *REACTION_LAYER["poke"])
    for _ in range(REACTION_LAYER["steps"]):
        reaction.layer_step(layer, state)
    poked = {"x": thin(list(state.x)), "z": thin(list(state.z))}
    reaction.layer_wipe(layer, state, *REACTION_LAYER["wipe"])
    for _ in range(REACTION_LAYER["steps"]):
        reaction.layer_step(layer, state)
    eps = reaction.epsilon(reaction.Reaction())
    out["reaction"] = {
        "constants": {
            name: getattr(reaction, name)
            for name in (
                "K1",
                "K2",
                "K3",
                "K4",
                "BROMATE_M",
                "MALONIC_M",
                "Q",
                "STEP_TAU",
                "SAMPLE_TAU",
                "NUDGE",
                "FLASH_X",
                "MAX_TAU",
                "F_LEAST",
                "F_MOST",
                "LAYER_EPSILON",
                "LAYER_Q",
                "LAYER_F",
                "LAYER_CELLS",
                "LAYER_CELL",
                "LAYER_STEP",
                "POKE_RADIUS",
                "POKE_X",
                "WIPE_RADIUS",
            )
        },
        "run_tau": REACTION_RUN_TAU,
        "builds": [
            {
                "r": asdict(r),
                "epsilon": reaction.epsilon(r),
                "tau_s": reaction.tau_s(r),
                "steady": reaction.steady_x(r.f, reaction.Q),
                "jacobian": list(reaction.jacobian(r.f, reaction.epsilon(r), reaction.Q)),
                "eigenvalues": [list(e) for e in reaction.eigenvalues(r.f, reaction.epsilon(r), reaction.Q)],
                "growth": reaction.growth(r),
                "onset": list(reaction.onset(r) or []),
                "run": None if r.kc < 0.01 else thin(asdict(reaction.run(r, REACTION_RUN_TAU))),
                "period_tau": None if r.kc < 0.01 else reaction.period_tau(reaction.run(r, REACTION_RUN_TAU)),
                "behaviour": None if r.kc < 0.01 else reaction.behaviour(r, reaction.run(r, REACTION_RUN_TAU)),
            }
            for r in REACTION_BUILDS
        ],
        "steps": [
            {"x0": x0, "z0": z0, "h": h, "step": list(reaction.implicit_step(1.0, eps, reaction.Q, x0, z0, h))}
            for x0, z0 in REACTION_STEPS
            for h in (1e-5, reaction.STEP_TAU, 1e-3)
        ],
        "shares": [[f, z, reaction.blue_share(f, z)] for f, z in ((1.0, 0.125), (1.0, 0.3), (3.0, 1e-4), (0.3, 0.7))],
        "layer": {
            **REACTION_LAYER,
            "inside": thin([int(c) for c in state.inside]),
            "poked": poked,
            "wiped": {"x": thin(list(state.x)), "z": thin(list(state.z))},
            "t": state.t,
        },
    }


def _second_series(out: dict[str, Any]) -> None:
    """The exhibits built from 2026-11-14 on, each its own writer."""
    _pendulum_cases(out)
    _cone_cases(out)
    _parabola_cases(out)
    _coupled_cases(out)
    _peg_cases(out)
    _maxwell_cases(out)
    _chaos_cases(out)
    _waterwheel_cases(out)
    _foucault_cases(out)
    _coriolis_cases(out)
    _cradle_cases(out)
    _well_cases(out)
    _resonance_cases(out)
    _gyroscope_cases(out)
    _arch_cases(out)
    _levitation_cases(out)
    _circuit_cases(out)
    _plates_cases(out)
    _vessel_cases(out)
    _bounce_cases(out)
    _overhang_cases(out)
    _galton_cases(out)
    _needle_cases(out)
    _brownian_cases(out)
    _decay_cases(out)
    _film_cases(out)
    _diver_cases(out)
    _ship_cases(out)
    _colour_cases(out)
    _rainbow_cases(out)
    _sky_cases(out)
    _slits_cases(out)
    _polarizer_cases(out)
    _contact_cases(out)
    _jet_cases(out)
    _beats_cases(out)
    _doppler_cases(out)
    _buckling_cases(out)
    _cage_cases(out)
    _stirling_cases(out)
    _strobe_cases(out)
    _moire_cases(out)
    _unstir_cases(out)
    _wheels_cases(out)
    _rollers_cases(out)
    _mirage_cases(out)
    _caustic_cases(out)
    _kelvin_cases(out)
    _chladni_cases(out)
    _string_cases(out)
    _rubens_cases(out)
    _slinky_cases(out)
    _orbit_cases(out)
    _reaction_cases(out)
    _spring_cases(out)
    _kapitza_cases(out)
    _metronomes_cases(out)


def cases() -> dict[str, Any]:
    out: dict[str, Any] = {
        "written_by": "cd backend && uv run python ../scripts/write-experiments-cases.py",
        "constants": {
            "sphere": {
                name: getattr(sphere, name)
                for name in ("G", "SOLID", "HOLLOW", "RESISTANCE_FADE_M_S", "STEP_S", "SAMPLES_PER_S", "MAX_DURATION_S")
            },
            "coil": {
                name: getattr(coil, name)
                for name in (
                    "G",
                    "MU0",
                    "RESISTANCE_FADE_M_S",
                    "STEP_S",
                    "SAMPLES_PER_S",
                    "MAX_DURATION_S",
                    "STEEPEST_RAD",
                    "STANDING_M_S",
                )
            },
        },
        "sphere": [],
        "coil": [],
        "timing": {},
        "platform": [],
        "inertia": [],
        "pit": [],
        "elephant": [],
        "elephant_points": [],
        "smoke": [],
        "cannon": [],
        "jacobi": [],
        "pendulum_angles": [],
        "swing": [],
        "wave": [],
        "harmonograph": [],
        "cone": [],
        "parabola_surfaces": [],
        "parabola_spins": [],
        "coupled": [],
        "peg": [],
        "maxwell": [],
        "chaos": [],
        "waterwheel": [],
        "foucault": [],
        "coriolis": [],
        "cradle": [],
        "well": [],
        "resonance": [],
        "gyroscope": [],
        "arch": [],
        "levitation": [],
        "circuit": [],
        "plates": [],
        "bounce": [],
        "diver": [],
        "rainbow": [],
        "sky": {"tubes": [], "sun": []},
        "slits": [],
    }
    _second_series(out)
    out["inputs"] = _inputs()
    for name, case in HARMONOGRAPH_CASES.items():
        h = case["h"]
        step = case.get("step_s", harmonograph.STEP_S)
        out["harmonograph"].append(
            {
                "name": name,
                "h": asdict(h),
                "duration_s": case["duration_s"],
                "step_s": step,
                "start": [list(harmonograph.start(h.pen)), list(harmonograph.start(h.board))],
                "figures": asdict(harmonograph.figures(h)),
                "run": thin(asdict(harmonograph.draw(h, case["duration_s"], step))),
            }
        )
    out["constants"]["platform"] = {name: getattr(platform, name) for name in ("SAMPLES_PER_S", "MAX_DURATION_S")}
    out["constants"]["elephant"] = {
        name: getattr(elephant, name)
        for name in (
            "G",
            "RHO",
            "NU",
            "DRAG",
            "DECAY",
            "SPREAD",
            "RINGS",
            "SPOKES",
            "STEP_S",
            "SAMPLES_PER_S",
            "MAX_DURATION_S",
            "MAX_TILT_DEG",
        )
    }
    for name, case in ELEPHANT_CASES.items():
        result = elephant.run(case["elephant"], case["moves"], case["duration_s"])
        out["elephant"].append(
            {
                "name": name,
                "elephant": asdict(case["elephant"]),
                "moves": [asdict(m) for m in case["moves"]],
                "duration_s": case["duration_s"],
                "run": thin(asdict(result)),
            }
        )
    out["constants"]["smoke"] = {
        name: getattr(smoke, name)
        for name in (
            "RHO",
            "NU",
            "FORMATION",
            "RING_SHARE",
            "CORE_SHARE",
            "TURBULENT_GROWTH",
            "STEP_S",
            "FLIGHT_STEP_S",
            "SAMPLES_PER_S",
            "MAX_FLIGHT_S",
            "CEILING_M",
        )
    }
    for name, case in SMOKE_PRESSES.items():
        times, depths = smoke.push_samples(case["push"])
        ring = smoke.ring_of(case["exhibit"], times, depths)
        entry: dict[str, Any] = {
            "name": name,
            "exhibit": asdict(case["exhibit"]),
            "times": list(times),
            "depths": list(depths),
            "ring": asdict(ring),
            "flight": None,
        }
        if name in SMOKE_FLIGHTS:
            entry["flight_s"] = SMOKE_FLIGHTS[name]
            entry["flight"] = thin(asdict(smoke.flight(case["exhibit"], ring, SMOKE_FLIGHTS[name])))
        out["smoke"].append(entry)
    hand = smoke.SmokeExhibit()
    out["smoke"].append(
        {
            "name": "a hand, uneven",
            "exhibit": asdict(hand),
            "times": list(SMOKE_HAND[0]),
            "depths": list(SMOKE_HAND[1]),
            "ring": asdict(smoke.ring_of(hand, *SMOKE_HAND)),
            "flight": None,
        }
    )
    out["constants"]["cannon"] = {
        name: getattr(cannon, name)
        for name in (
            "G",
            "RHO",
            "CD",
            "POISSON",
            "STEP_S",
            "SUBSTEPS",
            "CONTACT_STEP_S",
            "SAMPLES_PER_S",
            "MAX_S",
            "MIN_CLOSING_M_S",
            "RESTING_M_S",
            "RESTING_SWING",
            "IMPACT_EVERY",
            "IMPACT_WINDOW_S",
            "LAUNCH_WINDOW_S",
        )
    }
    for name, case in CANNON_CASES.items():
        stack = case["stack"]
        out["cannon"].append(
            {
                "name": name,
                "stack": asdict(stack),
                "duration_s": case["duration_s"],
                "drop": thin(asdict(cannon.drop(stack, case["duration_s"]))),
                "impact_m_s": cannon.impact_speed(stack),
                "launch": asdict(cannon.launch(stack)),
            }
        )
    for s_m, e_m, tilt in ELEPHANT_POINTS:
        el = elephant.Elephant()
        x_m = s_m * elephant.axes(tilt)[0][0] + e_m * elephant.axes(tilt)[1][0]
        y_m = s_m * elephant.axes(tilt)[0][1] + e_m * elephant.axes(tilt)[1][1]
        state = (x_m, y_m, 0.3, -0.2)
        cover = elephant.cover(el, s_m, e_m)
        out["elephant_points"].append(
            {
                "elephant": asdict(el),
                "s_m": s_m,
                "e_m": e_m,
                "tilt_deg": tilt,
                "state": list(state),
                "cover": asdict(cover),
                "acceleration": list(elephant.acceleration(el, tilt, state)),
                "step": list(elephant.step(el, tilt, state)),
            }
        )
    out["constants"]["pit"] = {
        name: getattr(pit, name)
        for name in (
            "G",
            "STIFFNESS",
            "LINING_RESTITUTION",
            "BALL_RESTITUTION",
            "FRICTION",
            "SLIP_DAMPING",
            "ROLLING",
            "DT",
            "EVERY",
            "STILL_M_S",
            "STILL_FOR_S",
            "LONGEST_AFTER_S",
        )
    }
    for name, spec in PIT_CASES.items():
        answer = race.race(spec)
        entries = race.entries(answer)
        result = pit.run(answer.basin, answer.ball_radius_m, answer.inertia, entries)
        out["pit"].append(
            {
                "name": name,
                "basin": asdict(answer.basin),
                "radius_m": answer.ball_radius_m,
                "inertia": answer.inertia,
                "entries": [asdict(e) for e in entries],
                "run": thin(asdict(result)),
            }
        )
    for name, case in SPHERE_CASES.items():
        start_angle = case.get("start_angle_deg", 0.0)
        start_speed = case.get("start_speed_m_s", 0.0)
        step_s = case.get("step_s", sphere.STEP_S)
        result = sphere.run(case["sphere"], case["drive"], start_angle, start_speed, step_s)
        out["sphere"].append(
            {
                "name": name,
                "sphere": asdict(case["sphere"]),
                "drive": asdict(case["drive"]),
                "start_angle_deg": start_angle,
                "start_speed_m_s": start_speed,
                "step_s": step_s,
                "run": thin(asdict(result)),
            }
        )
    for name, case in COIL_CASES.items():
        exhibit = case.get("exhibit", coil.CoilExhibit())
        start_x = case.get("start_x_m")
        start_speed = case.get("start_speed_m_s", 0.0)
        result = coil.run(exhibit, case["visitor"], case["duration_s"], start_x, start_speed)
        out["coil"].append(
            {
                "name": name,
                "exhibit": asdict(exhibit),
                "visitor": _visitor(case["visitor"]),
                "duration_s": case["duration_s"],
                "start_x_m": start_x,
                "start_speed_m_s": start_speed,
                "run": thin(asdict(result)),
            }
        )
    for name, case in PLATFORM_CASES.items():
        result = platform.run(
            case["body"], case["platform"], case["start"], case["momentum"], case["moves"], case["duration_s"]
        )
        out["platform"].append(
            {
                "name": name,
                "body": asdict(case["body"]),
                "platform": asdict(case["platform"]),
                "start": asdict(case["start"]),
                "momentum": case["momentum"],
                "moves": [asdict(m) for m in case["moves"]],
                "duration_s": case["duration_s"],
                "run": thin(asdict(result)),
            }
        )
    body = platform.Body(shoulder_m=0.22)
    plat = platform.Platform()
    for lean in POSTURES:
        posture = platform.Posture(lean_m=lean)
        out["inertia"].append(
            {
                "body": asdict(body),
                "platform": asdict(plat),
                "posture": asdict(posture),
                "inertia": asdict(platform.inertia(body, plat, posture)),
                "pull_n_at_2pi": platform.pull_n(body, posture, 2 * 3.141592653589793),
            }
        )
    exhibit = coil.CoilExhibit()
    out["timing"] = {
        "exhibit": asdict(exhibit),
        "speed_m_s": TIMING_SPEED_M_S,
        "lates_s": list(TIMING_LATES_S),
        "points": [asdict(p) for p in coil.timing_curve(exhibit, TIMING_SPEED_M_S, TIMING_LATES_S)],
    }
    return out


def serialised() -> str:
    return json.dumps(cases(), indent=1, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(serialised(), encoding="utf-8")
    sys.stdout.write(f"wrote {TARGET}\n")
