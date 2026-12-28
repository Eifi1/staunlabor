"""The pins that are music (the page ``musicbox``), checked: the air brake's speed in a modern 18-note movement; the high C's pitch; the
length of a tooth an octave higher; that a drum of 17 s needs no spare tooth for the page's tune where one of 15 s needs six; and that one
note in all 16 places of the fastest drum takes four teeth.

The task named only Wikipedia's "Music box", which has the pins and the comb but no number of a movement. The numbers are Bill Hammack's,
from the English subtitles of his film, a seller's of Sankyo's movements and the Encyclopædia Britannica's of 1911. The seller's "about
one second" is a rule for arranging, no measurement of a tooth; the page's slider starts there. That a shared-out note needs the fewest
teeth is worked out here by counting how many pins one tooth can take at most, not by the engine's search.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import music_box as engine

_HAMMACK_URL = "https://commons.wikimedia.org/wiki/TimedText:How_a_Wind_Up_Music_Box_Works_engineerguy.webm.en.srt"
_HAMMACK = "B. Hammack (engineerguy), “How a Wind Up Music Box Works”, English subtitles, Wikimedia Commons"
_SELLER_URL = "https://www.musichouseshop.com/store/sankyo-custom-18-note-musical-mechanism.html"
_SELLER = "The Music House, “Movements - Custom 18 Note Mechanisms (1.18)”, 18 note movement information"

_DRUM = Source(
    cite=_HAMMACK,
    url=_HAMMACK_URL,
    quote="It starts with the bevel gear driven by a spring, which engages a smaller gear on the drum. This multiples the rotational "
    "rate by the ratio of the number of teeth on the larger gear to the number of teeth of the smaller gear -- here 2.75 times. The drum "
    "is also affixed to a larger gear, which engages another smaller gear — this time multiplying the rotational speed by 5.75 times. "
    "The larger gear on this piece engages the smaller end of another spur gear, further multiplying the rate by 6.3 times.",
)
_FLY = Source(
    cite=_HAMMACK,
    url=_HAMMACK_URL,
    quote="The worm screw turns once for every tooth on the gear, and, since there are twenty-four teeth, it multiplies the rotational "
    "rate by twenty-four times. This means that for every single revolution of the first bevel gear, the governor rotates 2,400 times. "
    "Since the first gear rotates roughly one and a half times a minute, the governor spins at 3,600 revolutions per minute.",
)
_PIANO = Source(
    cite="Wikipedia, “Piano key frequencies”, §List (key 64, C6)",
    url="https://en.wikipedia.org/wiki/Piano_key_frequencies",
    quote="1046.502",
)
_BEAM = Source(
    cite="Wikipedia, “Euler–Bernoulli beam theory”, §Example: Cantilevered beam",
    url="https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory",
    quote="The corresponding natural frequencies of vibration are ω₁ = β₁²√(EI/μ) = (3.5160/L²)√(EI/μ), …",
)
_TURN = Source(
    cite=_SELLER,
    url=_SELLER_URL,
    quote="Each revolution of the cylinder is approximately 14 - 18 seconds. Some movements are adjustable (slower/faster) between "
    "these figures. It is good practice to arrange the music for a target 8 bars and 17 seconds (the music repeats after the full "
    "revolution).",
)
_AGAIN = Source(
    cite=_SELLER,
    url=_SELLER_URL,
    quote="Duplicate pitches (teeth) are necessary whenever a note plays again in less than about one second (which happens rather "
    "often). Most movement combs have between 4 and 10 duplicated teeth, limiting the overall number of different pitches to about 14 "
    "or less.",
)
_BRITANNICA = Source(
    cite="K. Schlesinger, “Musical-box”, Encyclopædia Britannica, 11th ed. (1911), vol. 19, Wikisource",
    url="https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Musical-box",
    quote="Each tone and semitone in the scale is represented by three or four separate teeth in the comb, to permit of successive "
    "repetitions of the same note when required by the music.",
)

#: Hammack's drum: 1.5 turns a minute of the spring's wheel, geared up 2.75 times.
_HAMMACK_TURN_S = 60 / (1.5 * 2.75)
#: The seller's rule and his turn.
_REST_S = 1.0
_SELLER_TURN_S = 17.0
#: "Twinkle, twinkle" in sixteen places, a letter for each note, a dot for a rest: written out again, not the engine's.
_TWINKLE = "CCGGAAG.FFEEDDC."


def _seldom() -> float:
    """Between neighbours on the seller's drum: the tune's shortest wait for the same note, since six of its notes come in pairs."""
    pairs = [n for n in range(16) if _TWINKLE[n] == _TWINKLE[(n + 1) % 16] != "."]
    assert len(pairs) == 6
    return _SELLER_TURN_S / 16


def _pairs() -> float:
    """On a drum of 15 s only neighbours come within a second, and every note that has a neighbour needs one tooth more."""
    return float(len({_TWINKLE[n] for n in range(16) if _TWINKLE[n] == _TWINKLE[(n + 1) % 16] != "."}))


def _crowd() -> float:
    """A place is half a second, so a pin needs the next two places free: one tooth takes 16/3, five pins, and 16 pins four teeth."""
    apart = math.ceil(1.5 / (8 / 16))
    return float(math.ceil(16 / (16 // apart)))


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start and what the case changes."""
    return {"tune": "twinkle", "turn_s": 15.0, "rest_s": _REST_S, "spare": "yes", **values}


CASES: tuple[Case, ...] = (
    Case(
        key="fly",
        unit="1/min",
        expected=lambda: 3600.0,
        measured=lambda: engine.figures(engine.Box(turn_s=_HAMMACK_TURN_S), engine.TUNES["twinkle"]).fly_rpm,
        # The source rounds 2391 turns up to 2,400 and takes "roughly" one and a half.
        tolerance=0.005,
        sources=(_DRUM, _FLY),
        setting=_setting(turn_s=_HAMMACK_TURN_S),
    ),
    Case(
        key="high_c",
        unit="Hz",
        expected=lambda: 1046.502,
        measured=lambda: engine.figures(engine.Box(), engine.TUNES["scale"]).tones_hz[-1],
        # The list gives seven digits.
        tolerance=1e-6,
        sources=(_PIANO,),
        setting=_setting(tune="scale"),
    ),
    Case(
        key="octave",
        unit="",
        expected=lambda: 1 / math.sqrt(2),
        measured=lambda: (lambda mm: mm[-1] / mm[0])(engine.figures(engine.Box(), engine.TUNES["scale"]).lengths_mm),
        tolerance=1e-9,
        sources=(_BEAM,),
        setting=_setting(tune="scale"),
        derived=True,
    ),
    Case(
        key="slow",
        unit="s",
        expected=_seldom,
        measured=lambda: engine.figures(engine.Box(turn_s=_SELLER_TURN_S), engine.TUNES["twinkle"]).soonest_s or 0.0,
        tolerance=1e-9,
        sources=(_TURN, _AGAIN),
        setting=_setting(turn_s=_SELLER_TURN_S),
        derived=True,
    ),
    Case(
        key="spare",
        unit="",
        expected=_pairs,
        measured=lambda: float(engine.figures(engine.Box(), engine.TUNES["twinkle"]).spare),
        tolerance=1e-9,
        sources=(_AGAIN, _TURN),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="four",
        unit="",
        expected=_crowd,
        measured=lambda: float(max(engine.comb(engine.Box(turn_s=8.0, rest_s=1.5), engine.TUNES["roll"]).teeth)),
        tolerance=1e-9,
        sources=(_BRITANNICA,),
        setting=_setting(tune="roll", turn_s=8.0, rest_s=1.5),
        derived=True,
    ),
)
