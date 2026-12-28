"""The Enigma, checked: Tony Sale's worked example from the key to the lamp; the double step of the rotors; the settings of the plugboard and
of the rotors; the clashes in Wikipedia's example of a guessed word; and the letter that never lights up for itself.

The expected values are the sources' own, typed in, or counted by their rule, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import enigma_machine as engine

_SALE = Source(
    cite="Tony Sale, “An example of the basic Enigma” (Codes and Ciphers)",
    url="https://www.codesandciphers.org.uk/enigma/example1.htm",
    quote="So finally we find that with the basic Enigma with this order and position of its rotors, Input key = G, Output lamp = P. … So this "
    "encipherment of letters actually arises if the input key is depressed while rotors are in the position preceding AAA (this would "
    "normally be position AAZ.)",
)
_STEPS = Source(
    cite="Wikipedia, “Enigma rotor details”, §Normalized Enigma sequences",
    url="https://en.wikipedia.org/wiki/Enigma_rotor_details",
    quote="Double step sequence: ADU — normal step of right rotor … ADV — right rotor (III) goes in V—notch position … AEW — right rotor steps, "
    "takes middle rotor (II) one step further, which is now in its own E—notch position … BFX — normal step of right rotor, double step of "
    "middle rotor, normal step of left rotor",
)
_PLUGS = Source(
    cite="Wikipedia, “Enigma machine”, §Mathematical analysis",
    url="https://en.wikipedia.org/wiki/Enigma_machine",
    quote="Plugboard = 26! / ( 6! x 10! x 2^10) = 150,738,274,937,250",
)
_ORDERS = Source(
    cite="Wikipedia, “Enigma machine”, §Mathematical analysis",
    url=_PLUGS.url,
    quote="Choose 3 rotors from a set of 5 rotors = 5 x 4 x 3 = 60 … 26 positions per rotor = 26 x 26 x 26 = 17,576",
)
_CRIB = Source(
    cite="Wikipedia, “Cryptanalysis of the Enigma”, §Security properties",
    url="https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma",
    quote="Positions 1 and 3 for the possible plaintext are impossible because of matching letters. The red cells represent these clashes. "
    "Position 2 is a possibility.",
)
_NEVER = Source(
    cite="Wikipedia, “Enigma machine”, §Reflector",
    url=_PLUGS.url,
    quote="it also gave Enigma the property that no letter ever encrypted to itself. This was a severe cryptological flaw that was "
    "subsequently exploited by codebreakers.",
)


def _setup(**values: float | str) -> engine.Setup:
    return engine.Setup(**values)  # type: ignore[arg-type]


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "rotors": "123",
        "start": "AAA",
        "cables": 10.0,
        "text": "AAAAA",
        "message": "own",
        "crib": "KEINEBESONDERENEREIGNISSE",
        "place": 0.0,
    }
    out.update(values)
    return out


def _windows() -> float:
    """The three windows' letters as their numbers in the alphabet, one after another, two digits each."""
    a, b, c = (engine.LETTERS.index(x) + 1 for x in engine.look(_setup(start="ADU", cables=0, text="AAA")).windows)
    return float(10_000 * a + 100 * b + c)


CASES: tuple[Case, ...] = (
    Case(
        key="lamp",
        unit="",
        # P is the 16th letter.
        expected=lambda: 16.0,
        measured=lambda: float(engine.LETTERS.index(engine.look(_setup(start="AAZ", cables=0, text="G")).cipher) + 1),
        # Whole numbers here and below: exact.
        tolerance=1e-12,
        sources=(_SALE,),
        setting=_setting(start="AAZ", cables=0.0, text="G"),
    ),
    Case(
        key="double",
        unit="",
        # BFX: the letters 2, 6 and 24.
        expected=lambda: 20_624.0,
        measured=_windows,
        tolerance=1e-12,
        sources=(_STEPS,),
        setting=_setting(start="ADU", cables=0.0, text="AAA"),
    ),
    Case(
        key="plugs",
        unit="",
        expected=lambda: 150_738_274_937_250.0,
        measured=lambda: engine.keys(10).plugs,
        tolerance=1e-12,
        sources=(_PLUGS,),
        setting=_setting(),
    ),
    Case(
        key="orders",
        unit="",
        # 60 · 17 576 = 1 054 560.
        expected=lambda: 5.0 * 4 * 3 * 26**3,
        measured=lambda: engine.keys(0).total,
        tolerance=1e-12,
        sources=(_ORDERS,),
        derived=True,
        setting=_setting(cables=0.0),
    ),
    Case(
        key="clashes",
        unit="",
        # The table's position 3: O, E and S are red.
        expected=lambda: 3.0,
        measured=lambda: float(engine.drag(_setup(message="textbook")).clashes[4]),
        tolerance=1e-12,
        sources=(_CRIB,),
        setting=_setting(message="textbook", place=4.0),
    ),
    Case(
        key="never",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: float(engine.tally(_setup(), "A")[0]),
        tolerance=1e-12,
        sources=(_NEVER,),
        setting=_setting(),
    ),
)
