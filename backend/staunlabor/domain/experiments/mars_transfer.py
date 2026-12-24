"""The bus to Mars runs every 26 months (the page ``mars``): why a probe is not sent when
Mars is nearest, and why one that is late waits two years for the next chance.

**The planets** run evenly on two circles in one plane round the sun, at their mean distances
(NASA's fact sheets). Kepler's third law gives Mars its lap from the earth's year, and both
their speeds. Day naught is the day the earth passes Mars and the two stand closest.

**The flight** (:func:`figures`). One short push straight ahead, ``Δv`` on top of the earth's
own speed ``v_E``, and then only the sun pulls. The path is an ellipse that leaves the earth's
circle at its nearest point, ``e = (1 + Δv/v_E)² − 1``, ``a = r₁/(1 − e)``. The least push
that gets to Mars's circle just touches it on the far side: Hohmann's ellipse,
``a = (r₁ + r₂)/2``, half a lap long (Wikipedia, "Hohmann transfer orbit"; NASA's "From
Stargazers to Starships", 21b to 21d). A stronger push crosses the circle earlier, at the angle
where ``r₂ = r₁(1 + e)/(1 + e·cos θ)``; the time to it comes from Kepler's equation.

**The meeting.** While the probe is under way for ``t``, Mars moves on by ``ω_M·t``. So it has to
stand ``θ − ω_M·t`` ahead of the earth at the launch, which happens once in every
``1/(1/T_E − 1/T_M)``. On any other day Mars is somewhere else on its circle when the probe
crosses it. A day of Mars's way, two million kilometres, still counts as met: a small correction
on the way makes up for it (this page's choice).

**The way back** is taken as the mirror image of the way out (NASA's 21d does so for Hohmann's
ellipse, whose two halves are alike): the earth has to stand as far behind Mars at the start as it
stood ahead of it at the landing, ``2(θ − ω_E·t)`` round the circle, and until then one waits.

**Left out**: that both orbits are slightly oval, Mars's above all, and tilted by 1.85° to each
other, so that real launches are worked out one by one; the planets' own pull, but for the speed
it costs to get away from a low orbit round the earth (:func:`figures`, ``from_orbit_km_s``);
pushes that are not straight ahead; flights that meet Mars only after the ellipse's far point; how
the probe slows down at Mars.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.kepler_areas import DAY_S, helper_angle

#: The mean distances from the sun, million km, and the earth's lap, days (NASA's fact sheets).
EARTH_MKM = 149.598
MARS_MKM = 227.956
EARTH_LAP_D = 365.256
#: Kepler's third law: Mars's lap; the days from one passing to the next.
MARS_LAP_D = EARTH_LAP_D * math.sqrt((MARS_MKM / EARTH_MKM) * (MARS_MKM / EARTH_MKM) * (MARS_MKM / EARTH_MKM))
WINDOW_D = 1 / (1 / EARTH_LAP_D - 1 / MARS_LAP_D)
#: The planets' speeds on their circles, km/s, and the push of Hohmann's ellipse.
EARTH_KM_S = math.tau * EARTH_MKM * 1e6 / (EARTH_LAP_D * DAY_S)
MARS_KM_S = EARTH_KM_S * math.sqrt(EARTH_MKM / MARS_MKM)
LEAST_KM_S = EARTH_KM_S * (math.sqrt(2 * MARS_MKM / (EARTH_MKM + MARS_MKM)) - 1)
#: 300 km above the earth: the speed to get away from it, and the speed of a circle there
#: (Wikipedia, "Hohmann transfer orbit").
ESCAPE_KM_S = 10.93
LOW_ORBIT_KM_S = 7.73

#: What the visitor may set: the day of the launch, from the day Mars is closest, and the push.
DAYS = (-200.0, 800.0)
PUSHES_KM_S = (2.0, 6.0)
#: How many days of Mars's way beside it still count as met.
MET_D = 1.0
#: As near as this to Mars's circle, as a share, the ellipse touches it: below that, rounding
#: decides at what angle the two cross.
TOUCH = 1e-9


@dataclass(frozen=True)
class Launch:
    day: float = 0.0
    push_km_s: float = LEAST_KM_S

    def __post_init__(self) -> None:
        if not (math.isfinite(self.day) and DAYS[0] <= self.day <= DAYS[1]):
            raise ValueError(f"the launch is on day {DAYS[0]:g} to {DAYS[1]:g}")
        if not (math.isfinite(self.push_km_s) and PUSHES_KM_S[0] <= self.push_km_s <= PUSHES_KM_S[1]):
            raise ValueError(f"the push is {PUSHES_KM_S[0]:g} to {PUSHES_KM_S[1]:g} km/s")


@dataclass(frozen=True)
class Places:
    """Where all three stand: degrees round the sun from the earth's place at the launch, and
    the probe's distance from the sun, million km."""

    earth_deg: float
    mars_deg: float
    probe_deg: float
    probe_mkm: float


@dataclass(frozen=True)
class Flight:
    """The probe's first crossing of Mars's circle: after how many days, how far round the sun,
    and how much its velocity differs there from Mars's, km/s."""

    days: float
    round_deg: float
    differs_km_s: float


@dataclass(frozen=True)
class MarsFigures:
    """The ellipse's far point, million km, and its lap, days; how far Mars is ahead of the earth
    at the launch, degrees; the push from an orbit 300 km up, km/s. The rest only where the probe
    gets to Mars's circle: the flight; how far ahead Mars should be; by how many days Mars is there
    too early (or, below naught, too late) and how far off, million km; whether that is a meeting;
    the next day to launch after this one; the wait for the way back and the whole trip, days."""

    far_mkm: float
    lap_d: float
    ahead_deg: float
    from_orbit_km_s: float
    flight: Flight | None
    lead_deg: float | None
    gap_d: float | None
    gap_mkm: float | None
    met: bool
    next_day: float | None
    wait_d: float | None
    trip_d: float | None


def wrapped(deg: float) -> float:
    """The angle between −180° and 180°."""
    return deg - 360 * math.floor((deg + 180) / 360)


def ellipse(push_km_s: float) -> tuple[float, float]:
    """The path after the push: its eccentricity, and half its long axis, million km."""
    faster = 1 + push_km_s / EARTH_KM_S
    e = faster * faster - 1
    return e, EARTH_MKM / (1 - e)


def lap_d(a_mkm: float) -> float:
    share = a_mkm / EARTH_MKM
    return EARTH_LAP_D * math.sqrt(share * share * share)


def crossing(push_km_s: float) -> Flight | None:
    """The first crossing of Mars's circle; none where the probe turns round before it."""
    e, a = ellipse(push_km_s)
    far = a * (1 + e)
    if far < MARS_MKM * (1 - TOUCH):
        return None
    angle = math.pi
    if far > MARS_MKM * (1 + TOUCH):
        angle = math.acos((EARTH_MKM * (1 + e) / MARS_MKM - 1) / e)
    helper = 2 * math.atan2(math.sqrt(1 - e) * math.sin(angle / 2), math.sqrt(1 + e) * math.cos(angle / 2))
    # Across the line to the sun the speed falls with the distance; the rest of it points outwards.
    across = (EARTH_KM_S + push_km_s) * EARTH_MKM / MARS_MKM
    whole = EARTH_KM_S * EARTH_KM_S * (2 * EARTH_MKM / MARS_MKM - EARTH_MKM / a)
    outwards = max(0.0, whole - across * across)
    return Flight(
        days=lap_d(a) * (helper - e * math.sin(helper)) / math.tau,
        round_deg=math.degrees(angle),
        differs_km_s=math.sqrt(outwards + (across - MARS_KM_S) * (across - MARS_KM_S)),
    )


def places(launch: Launch, days: float) -> Places:
    """Everyone ``days`` after the launch, at most a lap of the probe's later."""
    e, a = ellipse(launch.push_km_s)
    helper = helper_angle(e, days / lap_d(a))
    turned = 2 * math.atan2(math.sqrt(1 + e) * math.sin(helper / 2), math.sqrt(1 - e) * math.cos(helper / 2))
    ahead = 0 - 360 * launch.day / WINDOW_D
    return Places(
        earth_deg=360 * days / EARTH_LAP_D,
        mars_deg=ahead + 360 * days / MARS_LAP_D,
        probe_deg=math.degrees(turned),
        probe_mkm=a * (1 - e * math.cos(helper)),
    )


def next_launch(day: float, lead_deg: float) -> float:
    """The first day after this one on which Mars is ``lead_deg`` ahead; a day that still meets
    Mars is passed over, so that it is never its own successor."""
    best = -lead_deg * WINDOW_D / 360
    # A day's delay of the launch costs less than a day at Mars.
    slack = MET_D * WINDOW_D / MARS_LAP_D
    return best + WINDOW_D * (math.floor((day + slack - best) / WINDOW_D) + 1)


def figures(launch: Launch) -> MarsFigures:
    e, a = ellipse(launch.push_km_s)
    ahead = wrapped(0 - 360 * launch.day / WINDOW_D)
    away = math.sqrt(launch.push_km_s * launch.push_km_s + ESCAPE_KM_S * ESCAPE_KM_S) - LOW_ORBIT_KM_S
    flight = crossing(launch.push_km_s)
    if flight is None:
        return MarsFigures(
            a * (1 + e), lap_d(a), ahead, away, None, None, None, None, False, None, None, None
        )  # fmt: skip
    lead = flight.round_deg - 360 * flight.days / MARS_LAP_D
    there = places(launch, flight.days)
    gap = wrapped(there.mars_deg - there.probe_deg)
    gap_d = gap * MARS_LAP_D / 360
    turn = 2 * (flight.round_deg - 360 * flight.days / EARTH_LAP_D)
    wait = (turn - 360 * math.floor(turn / 360)) * WINDOW_D / 360
    return MarsFigures(
        far_mkm=a * (1 + e),
        lap_d=lap_d(a),
        ahead_deg=ahead,
        from_orbit_km_s=away,
        flight=flight,
        lead_deg=lead,
        gap_d=gap_d,
        gap_mkm=2 * MARS_MKM * math.sin(math.radians(abs(gap)) / 2),
        met=abs(gap_d) <= MET_D,
        next_day=next_launch(launch.day, lead),
        wait_d=wait,
        trip_d=2 * flight.days + wait,
    )
