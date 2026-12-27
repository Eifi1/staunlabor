"""The lift lifts itself, checked: the grip of the groove and the uneven pulls of a full lift that stops, against the paper whose
lift the page rides; the counterweight whose hardest ride is easiest, against a patent's rule; a measured lift that feeds back,
empty up and empty down (derived: scaled to the page's lift); and the ride with nothing but friction (derived).

Read on 2026-12-26: Kaczmarczyk and Andrew 2019, Barney's "Energy Models for Lifts", Mellor 2014 (all open at the Lift and
Escalator Library), US patent 8109369, Wikipedia's "Elevator" and "Counterweight" (wikitext).

The two measured figures fixed the engine's two losses, so they hold the fit, not a prediction. The expected values are the
sources' figures or worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import elevator_counterweight as engine

_PAPER = "S. Kaczmarczyk, P. Andrew, “The systems analysis and design of lifts (elevators): the models and assumptions "
_PAPER_URL = "https://liftescalatorlibrary.org/paper_indexing/papers/00000207.pdf"
_GRIP = Source(
    cite=_PAPER + "appraised”, 10th Symposium on Lift & Escalator Technologies (2019), §2, after equation 8",
    url=_PAPER_URL,
    quote="The critical traction ratios are then calculated as 2.04 and 1.91 for the loading condition and emergency braking "
    "condition, respectively.",
)
_STOP = Source(
    cite=_PAPER + "appraised”, 10th Symposium on Lift & Escalator Technologies (2019), §2, equation 10",
    url=_PAPER_URL,
    quote="The calculation in the case of emergency stop at the deceleration rate of ab = a = 1 m/s2 near the bottom landing "
    "whilst a full car is travelling downwards is given below. … The corresponding applied traction ratio is then determined as "
    "T1/T2 = 1.67 < 1.91",
)
_HALF = Source(
    cite="D. Fischer, “Method of optimizing the weight of a counterweight of an elevator system”, US patent 8109369 (2012)",
    url="https://patents.google.com/patent/US8109369B2/en",
    quote="the weight of this counterweight is usually so selected that it substantially corresponds with the sum of the empty "
    "weight and half the rated load of the car. The maximum traction force which the drive means has to apply for raising, "
    "holding or lowering the car is thus minimized.",
)
_EVEN = Source(
    cite="D. Fischer, US patent 8109369 (2012), on a car with half its rated load",
    url="https://patents.google.com/patent/US8109369B2/en",
    quote="At half rated load the elevator system is balanced, i.e. the drive means does not have to apply a holding force and only "
    "friction forces have to be overcome when raising or lowering.",
)
_MEASURED = Source(
    cite="G. Barney, “Energy Models for Lifts”, Symposium on Lift and Escalator Technologies, §6 and table 1: car load 0 kg, "
    "running down 23 kW, running up –9.0 kW",
    url="https://liftescalatorlibrary.org/paper_indexing/papers/00000014.pdf",
    quote="obtained data for a lift with a rated load of 1800 kg and a rated speed of 2.0 m/s with 42% counterbalancing. The "
    "lift had a regenerative drive.",
)

#: From the page's lift (800 kg, 1 m/s) to the measured one (1800 kg, 2 m/s): the same shares of the rated load.
_SCALE = 1800 * 2.0 / (800 * 1.0)

_PAGE = engine.Ride()
_FULL_DOWN = engine.Ride(load_kg=800.0, way="down")
#: 42 % of the page's rated load over the car.
_LIKE_UP = engine.Ride(weight_kg=1336.0)
_LIKE_DOWN = engine.Ride(weight_kg=1336.0, way="down")
_HALF_RIDE = engine.Ride(load_kg=800.0, weight_kg=1400.0)
_EVEN_RIDE = engine.Ride(load_kg=360.0)


def _setting(ride: engine.Ride) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"load_kg": ride.load_kg, "weight_kg": ride.weight_kg, "way": ride.way}


def _easiest_kg() -> float:
    """The counterweight whose hardest ride takes least, looked for in steps of 10 kg."""
    return float(min(range(0, 1801, 10), key=engine.worst_w))


CASES: tuple[Case, ...] = (
    Case(
        key="grip",
        unit="",
        expected=lambda: 2.04,
        measured=lambda: engine.GRIP,
        # The paper gives two decimals.
        tolerance=0.0025,
        sources=(_GRIP,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="stop",
        unit="",
        expected=lambda: 1.67,
        measured=lambda: engine.figures(_FULL_DOWN).ratio or 0.0,
        # The paper reckons an emergency stop, which it holds to 1.91 and not to 2.04; the page's stop is an ordinary one.
        # The paper counts 65 kg of rope on the car's side; it stops with 1 m/s², the page with 0.98: together 3.2 %.
        tolerance=0.035,
        sources=(_STOP,),
        setting=_setting(_FULL_DOWN),
    ),
    Case(
        key="half",
        unit="kg",
        # The car and half its rated load.
        expected=lambda: 1000 + 800 / 2,
        measured=_easiest_kg,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(_HALF_RIDE),
    ),
    Case(
        key="up",
        unit="W",
        expected=lambda: -9000.0,
        measured=lambda: _SCALE * (engine.figures(_LIKE_UP).power_w or 0.0),
        # The readings are rounded.
        tolerance=0.006,
        sources=(_MEASURED,),
        derived=True,
        setting=_setting(_LIKE_UP),
    ),
    Case(
        key="down",
        unit="W",
        expected=lambda: 23_000.0,
        measured=lambda: _SCALE * (engine.figures(_LIKE_DOWN).power_w or 0.0),
        tolerance=0.006,
        sources=(_MEASURED,),
        derived=True,
        setting=_setting(_LIKE_DOWN),
    ),
    Case(
        key="even",
        unit="W",
        # The weight of 80 kg at 1 m/s, through an efficiency of 0.8.
        expected=lambda: 80 * 9.80665 / 0.8,
        measured=lambda: engine.figures(_EVEN_RIDE).power_w or 0.0,
        tolerance=1e-9,
        sources=(_EVEN,),
        derived=True,
        setting=_setting(_EVEN_RIDE),
    ),
)
