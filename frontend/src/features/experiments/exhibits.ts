/**
 * The exhibits, in the order the lists show them (the oldest first), and
 * what the overview says about each besides its name: the physics it is about
 * (`topics`, the overview's filter), the course's lessons its computation
 * stands on (`lessons`, linked from the overview's card and from the page's
 * "How it is computed"), and the day it joins the experiment of the day
 * (`since`, `daily.ts`).
 *
 * Each has its page at the site's top level (`/cannon`): an exhibit is listed
 * once it is built, since `exhibit-modules.ts` wants a page for every one.
 */

export type Exhibit =
  | "chair"
  | "coil"
  | "sphere"
  | "platform"
  | "race"
  | "elephant"
  | "smoke"
  | "cannon"
  | "wave"
  | "harmonograph"
  | "cone"
  | "parabola"
  | "coupled"
  | "peg"
  | "maxwell"
  | "chaos"
  | "waterwheel"
  | "foucault"
  | "coriolis"
  | "cradle"
  | "well"
  | "resonance"
  | "gyroscope"
  | "arch"
  | "chladni"
  | "levitation"
  | "circuit"
  | "plates"
  | "vessel"
  | "bounce"
  | "overhang"
  | "diver"
  | "ship"
  | "rainbow"
  | "sky"
  | "slits"
  | "beats"
  | "spring"
  | "kapitza"
  | "galton"
  | "film"
  | "polarizer"
  | "jet"
  | "string"
  | "metronomes"
  | "contact"
  | "cage"
  | "doppler"
  | "buckling"
  | "stirling"
  | "strobe"
  | "needle"
  | "unstir"
  | "wheels"
  | "mirage"
  | "brownian"
  | "kelvin"
  | "rubens"
  | "slinky"
  | "decay"
  | "moire"
  | "caustic"
  | "orbit"
  | "rollers"
  | "reaction"
  | "glass"
  | "rijke"
  | "shepard"
  | "whisper"
  | "leidenfrost"
  | "convection"
  | "coffee"
  | "ring"
  | "beam"
  | "inductor"
  | "lasso"
  | "rocket"
  | "dice"
  | "snake"
  | "slot"
  | "kaleidoscope"
  | "oloid"
  | "pulfrich"
  | "bell"
  | "window"
  | "swivel"
  | "mill"
  | "disk"
  | "forks"
  | "leonardo"
  | "trapezoid"
  | "room"
  | "pi"
  | "mozart"
  | "siren"
  | "pluck"
  | "pipes"
  | "dance"
  | "moon"
  | "thermal"
  | "bicycle"
  | "theremin"
  | "ferrofluid"
  | "compass"
  | "front"
  | "egg"
  | "ice"
  | "chill"
  | "mask"
  | "blindspot"
  | "tiles"
  | "guess"
  | "doors"
  | "album"
  | "forest"
  | "ramp"
  | "launcher"
  | "hose"
  | "shadows"
  | "billiards"
  | "cartpole"
  | "depth"
  | "hermann"
  | "sinking"
  | "superconductor"
  | "terrella"
  | "coins"
  | "sundial"
  | "ink"
  | "wander"
  | "tornado"
  | "bird"
  | "echo"
  | "drum"
  | "teacup"
  | "rattleback"
  | "birthday"
  | "cloud"
  | "couette"
  | "vowels"
  | "penrose"
  | "tuningfork"
  | "xylophone"
  | "graphite"
  | "caesar"
  | "vortex"
  | "magdeburg"
  | "hover"
  | "pedal"
  | "tablecloth"
  | "pupil"
  | "hotspot"
  | "solar"
  | "conics"
  | "triangles"
  | "arcs"
  | "ballistic"
  | "chain"
  | "drain"
  | "whirl"
  | "stack"
  | "feel"
  | "shares"
  | "dilemma"
  | "piston"
  | "wire"
  | "bucket"
  | "bottles"
  | "rupert"
  | "bubbles"
  | "rings"
  | "faraday"
  | "cylinder"
  | "goggles"
  | "spark"
  | "pumping"
  | "loop"
  | "racket"
  | "tippe"
  | "blocks"
  | "jump"
  | "capstan"
  | "girder"
  | "runs"
  | "parrondo"
  | "heatpack"
  | "bimetal"
  | "vacuum"
  | "acoustic"
  | "catseye"
  | "escapement"
  | "curie"
  | "stone"
  | "bone"
  | "tensegrity"
  | "ram"
  | "photometer"
  | "homopolar"
  | "bungee"
  | "clutch"
  | "cat"
  | "scale"
  | "tension"
  | "spar"
  | "cloak"
  | "benford"
  | "secretary"
  | "rubber"
  | "stairs"
  | "table"
  | "predator"
  | "epidemic"
  | "compost"
  | "heart"
  | "nerve"
  | "ants"
  | "scaling"
  | "zebra"
  | "greenhouse"
  | "tides"
  | "seasons"
  | "phases"
  | "quake"
  | "mountain"
  | "sorting"
  | "hanoi"
  | "conway"
  | "lights"
  | "hamming"
  | "entropy"
  | "yeast"
  | "drift"
  | "sunflower"
  | "oxygen"
  | "dose"
  | "sleep"
  | "eye"
  | "eratosthenes"
  | "parallax"
  | "tsunami"
  | "glacier"
  | "iceberg"
  | "carbon"
  | "transit"
  | "keys"
  | "surfer"
  | "salesman"
  | "perceptron"
  | "adder"
  | "turing"
  | "enzyme"
  | "copies"
  | "peas"
  | "moth"
  | "flock"
  | "waggle"
  | "tree"
  | "bat"
  | "raindrop"
  | "thunder"
  | "lows"
  | "avalanche"
  | "geyser"
  | "core"
  | "cellar"
  | "hawaii"
  | "retrograde"
  | "hubble"
  | "primes"
  | "fourcolours"
  | "queue"
  | "jam"
  | "queens"
  | "halving"
  | "bridges"
  | "barcode"
  | "pixels"
  | "babble"
  | "matching"
  | "seats"
  | "titration"
  | "rust"
  | "voltaic"
  | "electrolysis"
  | "ammonia"
  | "glowstick"
  | "candle"
  | "packing"
  | "saltice"
  | "osmosis"
  | "chromatography"
  | "still"
  | "soap"
  | "polymer"
  | "molecules"
  | "breath"
  | "soda"
  | "limescale"
  | "isomers"
  | "touch"
  | "sugarlight"
  | "ozone"
  | "balmer"
  | "photoeffect"
  | "goldfoil"
  | "tunnel"
  | "quantumdot"
  | "electrons"
  | "spin"
  | "entangled"
  | "photonkey"
  | "laser"
  | "radon"
  | "shielding"
  | "reactor"
  | "binding"
  | "iontrap"
  | "orbitals"
  | "oilfilm"
  | "glow"
  | "bragg"
  | "press"
  | "planetary"
  | "differential"
  | "gears"
  | "damper"
  | "periodic"
  | "brakes"
  | "pulleys"
  | "washboard"
  | "resistance"
  | "sodium"
  | "atomclock"
  | "microwave"
  | "lock"
  | "truss"
  | "silence"
  | "buffer"
  | "gomboc"
  | "lung"
  | "mri"
  | "windturbine"
  | "wing"
  | "eclipse"
  | "camera"
  | "sandpile"
  | "gps"
  | "reservoir"
  | "honeycomb"
  | "engine"
  | "heatpump"
  | "governor"
  | "powerline"
  | "shower"
  | "strider"
  | "linkage"
  | "mains"
  | "airbag"
  | "sewing"
  | "staging"
  | "stroop"
  | "choice"
  | "reverb"
  | "slingshot"
  | "trebuchet"
  | "afterimage"
  | "boomerang"
  | "dominoes"
  | "hulahoop"
  | "temperament"
  | "moonbrake"
  | "lensing"
  | "waterfall"
  | "locate"
  | "masking"
  | "hologram"
  | "transistor"
  | "rotor"
  | "phi"
  | "worldmap"
  | "impossible"
  | "zip"
  | "maze"
  | "boom"
  | "golfball"
  | "weber"
  | "samegrey"
  | "timbre"
  | "areas"
  | "hourglass"
  | "decibel"
  | "flywheel"
  | "pulsar"
  | "sail"
  | "muscle"
  | "bow"
  | "lightsail"
  | "gyrocompass"
  | "precession"
  | "iceage"
  | "lithium"
  | "sweetspot"
  | "cruising"
  | "uncertainty"
  | "massspec"
  | "fusion"
  | "positron"
  | "roche"
  | "nim"
  | "codon"
  | "transformer"
  | "descent"
  | "quartz"
  | "oximeter"
  | "snowflake"
  | "siphon"
  | "regression"
  | "thermos"
  | "telescope"
  | "mobius"
  | "crater"
  | "darkmatter"
  | "blackhole"
  | "starlife"
  | "mars"
  | "meteor"
  | "libration"
  | "muon"
  | "millikan"
  | "mercury"
  | "ultrasound"
  | "nightdark"
  | "kirkwood"
  | "cepheid"
  | "lagrange"
  | "romer"
  | "ropewalk"
  | "twinkle"
  | "twist"
  | "mobile"
  | "weightless"
  | "tugofwar"
  | "wobble"
  | "fireflame"
  | "cherenkov"
  | "chirp"
  | "comet"
  | "aberration"
  | "helium"
  | "zircon"
  | "catalyst"
  | "fluorescence"
  | "lechatelier"
  | "disc"
  | "browning"
  | "cabbage"
  | "crystalgrow"
  | "flamecolour"
  | "consonance"
  | "polarwater"
  | "whalesong"
  | "rolling"
  | "radio"
  | "footbridge"
  | "soundlift"
  | "explorer"
  | "quicksand"
  | "yoyo"
  | "eyesteps"
  | "dam"
  | "hammer"
  | "cricket"
  | "vessels"
  | "hybrid"
  | "fuelcell"
  | "fovea"
  | "changeblind"
  | "twopoint"
  | "mirrormolecule"
  | "surface"
  | "dyecolour"
  | "misjudge"
  | "metamer"
  | "tapping"
  | "countersteer"
  | "whitering"
  | "jetengine"
  | "helicopter"
  | "concrete"
  | "spindryer"
  | "spiralpass"
  | "stm"
  | "electronmicroscope"
  | "daylength"
  | "geiger"
  | "spinner"
  | "shrew"
  | "twoways"
  | "lasercooling"
  | "straingauge"
  | "baseisolation"
  | "rfid"
  | "led"
  | "neutrino"
  | "lightningrod"
  | "loudspeaker"
  | "inrush"
  | "hall"
  | "maglev"
  | "copier"
  | "churchbell"
  | "islands"
  | "clarinet"
  | "noisewall"
  | "heliumvoice"
  | "firefly"
  | "gecko"
  | "bowedstring"
  | "leaf"
  | "epicycles"
  | "sampling"
  | "vote"
  | "qrcode"
  | "antibody"
  | "bandit"
  | "folding"
  | "padlock"
  | "parachute"
  | "sunspots"
  | "ticking"
  | "igloo"
  | "grover"
  | "eggcatch"
  | "asteroid"
  | "fundy"
  | "inductionhob"
  | "swell"
  | "wetbulb"
  | "heatpipe"
  | "forearm"
  | "foodenergy"
  | "suspension"
  | "towershape"
  | "wellwater"
  | "meander"
  | "reactionwheel"
  | "chimneyfall"
  | "shipgyro"
  | "mapleseed"
  | "freekick"
  | "souprace"
  | "magiceye"
  | "curling"
  | "frisbee"
  | "balloon"
  | "dunes"
  | "singingsand"
  | "treewind"
  | "crane"
  | "cueball"
  | "stoneskip"
  | "missingtone"
  | "soundbeam"
  | "sevendigits"
  | "darkadapt"
  | "darkroom"
  | "cocktail"
  | "colourblind"
  | "flashlag"
  | "flicker"
  | "standup"
  | "ladder"
  | "machbands"
  | "crown"
  | "fluteholes"
  | "dome"
  | "pistolshrimp"
  | "neckercube"
  | "boatlift"
  | "boatwalk"
  | "geostation"
  | "silo"
  | "cochlea"
  | "vinyl"
  | "nightsound"
  | "moonlanding"
  | "pisa"
  | "analemma"
  | "aurora"
  | "whipcrack"
  | "whitedwarf"
  | "spacejunk"
  | "heatshield"
  | "pianostretch"
  | "spaceelevator"
  | "redmoon"
  | "superglue"
  | "smokealarm"
  | "haircurl"
  | "softener"
  | "radiodish"
  | "diaper"
  | "oceanacid"
  | "solder"
  | "ketchup"
  | "firehose"
  | "steel"
  | "vulcanise"
  | "chocolate"
  | "forceplate"
  | "iondrive"
  | "pelton"
  | "thermalbridge"
  | "popcorn"
  | "pressurecooker"
  | "climbingrope"
  | "claycooler"
  | "rightangle"
  | "compton"
  | "penguins"
  | "chimneydraft"
  | "flutter"
  | "fogmirror"
  | "xraytube"
  | "betadecay"
  | "lakefreeze"
  | "condensate"
  | "oklo"
  | "quantumdice"
  | "gravitypendulum"
  | "domains"
  | "seismometer"
  | "coffeespill"
  | "shockabsorber"
  | "fmradio"
  | "defib"
  | "pagerank"
  | "vformation"
  | "rcd"
  | "editdistance"
  | "countercurrent"
  | "foehn"
  | "bayestest"
  | "ruin"
  | "knots"
  | "wheelie"
  | "despin"
  | "bowlinghook"
  | "spinlaunch"
  | "adaptivemirror"
  | "earthbulge"
  | "somersault"
  | "toast"
  | "contrastchart"
  | "einsteindehaas"
  | "electriceel"
  | "sunsync"
  | "findred"
  | "trackballs"
  | "sizeweight"
  | "chilli"
  | "thedress"
  | "tetherball"
  | "cycloidpendulum"
  | "fingerball"
  | "bikedynamo"
  | "recuperation"
  | "barberpole"
  | "falseclimb"
  | "illusorytriangle"
  | "rubblepile"
  | "soundflash"
  | "equalloud"
  | "solarstorm"
  | "birdwire"
  | "dram"
  | "dimmer"
  | "mentalrotation"
  | "tonethroughnoise"
  | "streetpainting"
  | "rulerdrop"
  | "flashcharge"
  | "guitarpickup"
  | "teslacoil"
  | "cableecho"
  | "piezolighter"
  | "aluminium"
  | "thermocouple"
  | "aeolian"
  | "ionwind"
  | "dtmf"
  | "lakeice"
  | "bloodflow"
  | "timpani"
  | "gong"
  | "implant"
  | "singersformant"
  | "stereo"
  | "chalksqueak"
  | "goldilocks"
  | "startrails"
  | "docking"
  | "io"
  | "megaphone"
  | "goldorigin"
  | "knucklecrack"
  | "leapyear"
  | "neptune"
  | "candlesync"
  | "weighearth"
  | "airless"
  | "seiche"
  | "jetlag"
  | "elnino"
  | "decaychain"
  | "teleportation"
  | "maxwelldemon"
  | "glugging"
  | "franckhertz"
  | "carbondioxide"
  | "mayonnaise"
  | "bubbleraft"
  | "melting"
  | "dryice"
  | "windowglass"
  | "matchstick"
  | "planeholes"
  | "banana"
  | "seawater"
  | "wineglass"
  | "jelly"
  | "carballoon"
  | "waterhammer"
  | "fanboat"
  | "silver"
  | "activecarbon"
  | "forecast"
  | "buswait"
  | "cardhouse"
  | "parking"
  | "fridgeopen"
  | "secretshare"
  | "tictactoe"
  | "picturenails"
  | "hattile"
  | "steppermotor"
  | "hurricane"
  | "hammerthrow"
  | "golfswing"
  | "gyrocar"
  | "spinhabitat"
  | "sprinkler"
  | "railwheel"
  | "superball"
  | "troxler"
  | "driftillusion"
  | "eggspin"
  | "moonillusion"
  | "dizzy"
  | "perihelion"
  | "attentionblink"
  | "ventriloquist"
  | "forgetting"
  | "pointwalker"
  | "twostreams"
  | "crowding"
  | "cyclotron"
  | "motionsilence"
  | "hearingage"
  | "fuse"
  | "peltier"
  | "followinggaze"
  | "glancecount"
  | "precedence"
  | "electroplating"
  | "staircaseswitch"
  | "threephase"
  | "stepvoltage"
  | "supercapacitor"
  | "microphone"
  | "wifihole"
  | "flashmemory"
  | "welding"
  | "doorbell"
  | "harddisk"
  | "ecg"
  | "tubelight"
  | "kettlesong"
  | "kettlewhistle"
  | "frets"
  | "echosounder"
  | "stethoscope"
  | "overtonesing"
  | "trumpet"
  | "pitchfinder"
  | "cupphone"
  | "gasspeeds"
  | "gasthermometer"
  | "glassbreak"
  | "drake"
  | "watchbalance"
  | "rulerbuzz"
  | "starcover"
  | "oberth"
  | "krakatoa"
  | "moonresonance"
  | "gravitytunnel"
  | "cosmicglow"
  | "moonmirror"
  | "easter"
  | "wavepower"
  | "flag"
  | "moseley"
  | "neutronstar"
  | "trampoline"
  | "fpu"
  | "zeeman"
  | "soliton"
  | "iodineclock"
  | "quantumzeno"
  | "bakingpowder"
  | "cicadas"
  | "hundredprisoners"
  | "diamond"
  | "heavywater"
  | "beerfoam"
  | "coffeering"
  | "handwarmer"
  | "condensing"
  | "juggling"
  | "indigo"
  | "supercooling"
  | "whichthread"
  | "lottery"
  | "clothesline"
  | "decaf"
  | "highjump"
  | "coastline"
  | "routefinder"
  | "zeroknowledge"
  | "simpson"
  | "twelvecoins"
  | "sofa"
  | "mirrorswap"
  | "shipwake"
  | "cellsize"
  | "plasticsort"
  | "bolas"
  | "tyrepressure"
  | "bicyclegears"
  | "antikythera"
  | "marsday"
  | "chandler"
  | "smallworld"
  | "bikecomputer"
  | "smokefilter"
  | "gasgenerator"
  | "karate"
  | "stutterbrake"
  | "tesseract"
  | "concerthall"
  | "electricfence"
  | "flamefridge"
  | "oceancurrent"
  | "sunoven"
  | "databump"
  | "greenflash"
  | "missingpiece"
  | "rollingshutter"
  | "taxinumbers"
  | "recommender"
  | "blinkers"
  | "sextant"
  | "rainwindow"
  | "conveyor"
  | "downjacket"
  | "dnathread"
  | "tentpeg"
  | "leanoff"
  | "landslide"
  | "liftweight"
  | "elephantcall"
  | "spacefill"
  | "squid"
  | "starspectrum"
  | "starcolour"
  | "stpetersburg"
  | "longrail"
  | "soapboat"
  | "ignition"
  | "cdrainbow"
  | "invisibleink"
  | "canedge"
  | "ropewave"
  | "stadiumwave"
  | "ebbinghaus"
  | "thirdtone"
  | "spacethrow"
  | "upwelling"
  | "chimneyspiral"
  | "wallrider"
  | "packets"
  | "migrationbird"
  | "chaosgame"
  | "bombtest"
  | "goldenratio"
  | "photochrom"
  | "flush"
  | "coolingtower"
  | "topspin"
  | "overshootdot"
  | "sunsetlate"
  | "cablestay"
  | "countatoms"
  | "faintsmell"
  | "fleajump"
  | "expandingspace"
  | "hummingbird"
  | "smog"
  | "vocalfolds"
  | "origami"
  | "submarine"
  | "tidalpower"
  | "mpemba"
  | "layerprint"
  | "randomplayer"
  | "oilwave"
  | "coolroof"
  | "antenna"
  | "fourdegrees"
  | "pluckpoint"
  | "weighsun"
  | "hailstone"
  | "snowball"
  | "vanishingdots"
  | "centrifuge"
  | "waterstrider"
  | "fastestslide"
  | "hydrogenstore"
  | "firstgirl"
  | "retainingwall"
  | "curvedtrack"
  | "gaslimits"
  | "honeycoil"
  | "fingerprint"
  | "permafrost"
  | "numberlock"
  | "knothold"
  | "heavywall"
  | "clingballoon"
  | "weighinorbit"
  | "gaussgun"
  | "headon"
  | "hibernate"
  | "halo"
  | "flettner"
  | "spraycan"
  | "splittune"
  | "eulersolid"
  | "smallvillages"
  | "friendsfriends"
  | "ballbearing"
  | "hiddenplanet"
  | "papertowel"
  | "rectifier"
  | "uraniumpellet"
  | "magicmug"
  | "bandgap"
  | "blockchain"
  | "picketfence"
  | "drawers"
  | "metaldetector"
  | "doorcloser"
  | "sugarcurve"
  | "eggwhite"
  | "doorviewer"
  | "flytrap"
  | "kochisland"
  | "herdimmunity"
  | "glory"
  | "saturnrings"
  | "discusthrow"
  | "edgedetect"
  | "longjump"
  | "warmrock"
  | "escalator"
  | "warmcity"
  | "wordlist"
  | "kitefly"
  | "stairclimb"
  | "bankedcurve"
  | "hydrogenline"
  | "ashcloud"
  | "phonebooks"
  | "earpop"
  | "distantthunder"
  | "halfmoon"
  | "archimedes"
  | "steamburn"
  | "lookback"
  | "dough"
  | "sauerkraut"
  | "fireworks"
  | "binarycards"
  | "groupwave"
  | "wirelesscharge"
  | "robotarm"
  | "autopilot"
  | "gammaspec"
  | "mousefall"
  | "screwthread"
  | "polling"
  | "deathspiral"
  | "batterycar"
  | "hundredflood"
  | "firstnumber"
  | "butterflyeffect"
  | "lotus"
  | "threeflips"
  | "mandelbrot"
  | "bicyclepump"
  | "earbones"
  | "upwardstem"
  | "cablereel"
  | "hammernail"
  | "pinhole"
  | "dustcyclone"
  | "lumens"
  | "wordvectors"
  | "tapbeads"
  | "atommilk"
  | "plumbline"
  | "boltstretch"
  | "turnedice"
  | "rulercompass"
  | "noglare"
  | "riverstones"
  | "doorhandle"
  | "twotasks"
  | "horsecart"
  | "creakingdoor"
  | "kidney"
  | "bonfire"
  | "speedyvoice"
  | "writingdoll"
  | "standbypower"
  | "crust"
  | "patina"
  | "sauna"
  | "risingland"
  | "ringingearth"
  | "poissonrain"
  | "baton"
  | "spinup"
  | "didgeridoo"
  | "fermisea"
  | "exitcrowd"
  | "roundabout"
  | "moonface"
  | "jumpoff"
  | "giantswing"
  | "motojump"
  | "leaningcoin"
  | "spamfilter"
  | "trickroping"
  | "wheelbarrow"
  | "loopingpendulum"
  | "spinningplate"
  | "diabolo"
  | "shortestnet"
  | "xrayvision"
  | "carpet"
  | "oneminute"
  | "applause"
  | "rowingboat"
  | "liftsafety"
  | "lightstring"
  | "emptyforce"
  | "fishbladder"
  | "graphene"
  | "neutronbrake"
  | "ollie"
  | "spacegyros"
  | "magicnuclei"
  | "bubblecolours"
  | "atomhop"
  | "buckywave"
  | "glasstear"
  | "craneload"
  | "pairmaking"
  | "fallinglight"
  | "fallingapple"
  | "nuclearbattery"
  | "rollingtyre"
  | "wrongpresent"
  | "collider"
  | "superheavy"
  | "giantatom"
  | "propeller"
  | "skijump"
  | "freereturn"
  | "stackedballs"
  | "wedge"
  | "seasalt"
  | "shunting"
  | "numbersound"
  | "woodpecker"
  | "backspinhoop"
  | "papersize"
  | "glassmaking"
  | "outfielder"
  | "deadball"
  | "freethrow"
  | "dropjet"
  | "spidersilk"
  | "silentchain"
  | "swingingmasses"
  | "magnetpendulum"
  | "lidar"
  | "greystrip"
  | "potlid"
  | "shakerfeed"
  | "buttress"
  | "protonmass"
  | "tanker"
  | "slipperyice"
  | "polevault"
  | "microscopelimit"
  | "winterrange"
  | "tumbledryer"
  | "randomparking"
  | "firewalk"
  | "blocktower"
  | "faradaywaves"
  | "eightrules"
  | "hollowwire"
  | "coolingfins"
  | "slipstream"
  | "lavalamp"
  | "tiredbattery"
  | "stallcurrent"
  | "chairoplane"
  | "contrail"
  | "nylonrope"
  | "hairraiser"
  | "rocketequation"
  | "voronoi"
  | "squidjet"
  | "magnetswitch"
  | "bullroarer"
  | "feedbackhowl"
  | "treerings"
  | "cloudcharge"
  | "corkpop"
  | "pianoanswers"
  | "seashell"
  | "eyejump"
  | "cardanjoint"
  | "granitefountain"
  | "glassfibre"
  | "cutdiamond"
  | "roast"
  | "wholewords"
  | "antimatter"
  | "brokenline"
  | "upsidedownface"
  | "causality"
  | "boubakiki"
  | "perioddoubling"
  | "newtonprism"
  | "hashing"
  | "lightmill"
  | "riverwave"
  | "rockpaper"
  | "candlepower"
  | "lightcogwheel"
  | "lighthouse"
  | "pythagoras"
  | "cloudform"
  | "airhockeyspin"
  | "percolate"
  | "badrandom"
  | "howmuchbet"
  | "pegboard"
  | "twentytests"
  | "electromagnet"
  | "galaxyspiral"
  | "shotput"
  | "spirograph"
  | "missingsquare"
  | "gunshot"
  | "bloodtype"
  | "ropeearth"
  | "shortestflight"
  | "liquefaction"
  | "snowshoe"
  | "zipper"
  | "morpho"
  | "valleyfog"
  | "ruby"
  | "vinegaregg"
  | "corridor"
  | "crackedglass"
  | "magnitude"
  | "basaltcolumns"
  | "quorum"
  | "brazilnut"
  | "capturefish"
  | "greenleaf"
  | "revolvingdoor"
  | "billionbeats"
  | "evensexes"
  | "delayedrover"
  | "password"
  | "dancingpair"
  | "meteorradiant"
  | "highestmountain"
  | "inkthread"
  | "firewheel"
  | "venusphases"
  | "dambreak"
  | "paperplane"
  | "paperclip"
  | "icecream"
  | "memorywire"
  | "impactodds"
  | "camouflage"
  | "liquidnitrogen"
  | "triplepoint"
  | "polereversal"
  | "stoutbubbles"
  | "birdduet"
  | "blackout"
  | "movingtrain"
  | "musicbox"
  | "chemgarden"
  | "levers"
  | "hydrometer"
  | "corrugated"
  | "eggstrength"
  | "fourweights"
  | "steamlocomotive"
  | "drone"
  | "sudoku"
  | "enigma";

/** What an exhibit is about, as a reader would look for it: one word each,
 *  and an exhibit may be about two. */
export type Topic =
  | "momentum"
  | "angular_momentum"
  | "energy"
  | "oscillation"
  | "equilibrium"
  | "geometry"
  | "flow"
  | "heat"
  | "sound"
  | "electricity"
  | "chance"
  | "light"
  | "perception"
  | "life"
  | "earth"
  | "information"
  | "chemistry"
  | "atoms"
  | "technique"
  | "space";

/** The order the overview's chips stand in: the mechanics first, then the rest;
 *  chance, the Galton board's, before light and perception. "electricity" was
 *  "induction" until the fourth series brought electrostatics (2026-12-01).
 *  Life, the earth and the sky, and information came with the thirteenth
 *  series (Marcel, 2026-12-21: "Lieber 8+6+6"; `docs/plan.md`, "Areas not
 *  yet touched"): last, as fields of their own beyond physics. Chemistry and
 *  atoms came with the sixteenth (Marcel, 2026-12-23: "Zwei neue Themen"),
 *  mechanisms and technique with the seventeenth, the same evening, sky and
 *  space with the eighteenth (Marcel, 2026-12-24: "Neues Thema wenn es sich lohnt"). */
export const TOPICS: readonly Topic[] = [
  "momentum",
  "angular_momentum",
  "energy",
  "oscillation",
  "equilibrium",
  "geometry",
  "flow",
  "heat",
  "sound",
  "electricity",
  "chance",
  "light",
  "perception",
  "life",
  "earth",
  "information",
  "chemistry",
  "atoms",
  "technique",
  "space",
];

/** The course's lessons an exhibit's computation stands on: the basics, the
 *  course on differential equations whose lessons 0–6 moved here from
 *  Kurvenschmiede, where these exhibits were first built, and live under
 *  `/basics` (`docs/course.md`; `course/lessons.ts`'s `lessonEntry`). */
export type CourseLesson = "first_order" | "second_order" | "eigenvalues" | "laplace" | "numerics" | "two_mass";

export interface ExhibitEntry {
  exhibit: Exhibit;
  /** The page's address. */
  path: string;
  topics: readonly Topic[];
  /** Empty for an exhibit that is geometry, not a motion (the chair). */
  lessons: readonly CourseLesson[];
  /** The day it joins the experiment of the day: the day it ships, never one
   *  before. */
  since: string;
}

export const OVERVIEW_PATH = "/";

/** The page of every exhibit, the header's "Exhibits". */
export const EXHIBITS_PATH = "/exhibits";

/** Every exhibit's question, a way into each (`questions-page.tsx`). */
export const QUESTIONS_PATH = "/questions";

/** Where the list of every exhibit was until 2026-11-20, the front page's
 *  lower half: the front page sends a link to it on to `EXHIBITS_PATH`. */
export const EXHIBITS_ANCHOR = "all-exhibits";

/**
 * The day the second series shipped, the joint deploy (Marcel, 2026-11-15: the
 * next deploy after the last kit versions are released). It is before the
 * experiment of the week's first Monday (`weekly.ts`), so the whole series is
 * in its first round.
 */
export const SECOND_SERIES = "2026-11-16";

/**
 * The day the third series ships (`docs/plan.md`, "The third series"): its ten
 * join the experiment of the week's first round that starts on or after it.
 * Deployed on 2026-11-23 (Marcel: all ten in one series), but that is the
 * first round's own Monday (`WEEKLY_EPOCH`): on it, the ten would have joined
 * the round already showing and redrawn its weeks. So the day after: they
 * join the second round.
 */
export const THIRD_SERIES = "2026-11-24";

/**
 * The day the fourth series ships (`docs/plan.md`, "The fourth series"):
 * twenty exhibits, one release, deployed on Wednesday 2026-12-02 (no round's
 * Monday). A new exhibit joins the weekly pick's next round, so no week
 * already drawn moves.
 */
export const FOURTH_SERIES = "2026-12-02";

/**
 * The day the fifth series ships (`docs/plan.md`, "The fifth series"): twenty
 * exhibits chosen for the topics the 65 left thin, one release, deployed on
 * Friday 2026-12-04 (no round's Monday). A new exhibit joins the weekly pick's
 * next round, so no week already drawn moves.
 */
export const FIFTH_SERIES = "2026-12-04";

/**
 * The day the sixth series ships (`docs/plan.md`, "The sixth series"): fifteen
 * exhibits for the topics the 85 left thin, one release, deployed on Friday
 * 2026-12-11 (no round's Monday). A new exhibit joins the weekly pick's next
 * round, so no week already drawn moves.
 */
export const SIXTH_SERIES = "2026-12-11";

/**
 * The day the seventh series ships (`docs/plan.md`, "The seventh series"):
 * twenty exhibits that bring every topic but oscillation and energy to twelve
 * or thirteen, one release, deployed on Monday 2026-12-14. A Monday is when a
 * round of the weekly pick may begin, so the day after, as the third series
 * did: a new exhibit joins the weekly pick's next round, and no week already
 * drawn moves.
 */
export const SEVENTH_SERIES = "2026-12-15";

/**
 * The day the eighth series ships (`docs/plan.md`, "The eighth series"):
 * fifteen exhibits, the inverted pendulum among them, that bring every topic
 * but oscillation and energy to fourteen or fifteen, one release, deployed on
 * Wednesday 2026-12-16 (no round's Monday). A new exhibit joins the weekly
 * pick's next round, so no week already drawn moves.
 */
export const EIGHTH_SERIES = "2026-12-16";

/**
 * The day the ninth series ships (`docs/plan.md`, "The ninth series"):
 * twenty exhibits that bring every topic but oscillation to sixteen to
 * nineteen, and the ball cannon to five balls, one release, deployed on
 * Friday 2026-12-18 (no round's Monday). A new exhibit joins the weekly
 * pick's next round, so no week already drawn moves.
 */
export const NINTH_SERIES = "2026-12-18";

/**
 * The day the tenth series ships (`docs/plan.md`, "The tenth series"):
 * fifteen exhibits that bring every topic to nineteen, flow and oscillation to
 * twenty, one release, deployed on Saturday 2026-12-19 (no round's Monday). A
 * new exhibit joins the weekly pick's next round, so no week already drawn
 * moves.
 */
export const TENTH_SERIES = "2026-12-19";

/**
 * The day the eleventh series ships (`docs/plan.md`, "The eleventh series"):
 * twenty exhibits that bring every topic to twenty-one, one release, deployed
 * on Saturday 2026-12-19 (no round's Monday), the tenth's day too, so the
 * overview's "new" shows both. A new exhibit joins the weekly pick's next
 * round, so no week already drawn moves.
 */
export const ELEVENTH_SERIES = "2026-12-19";

/**
 * The day the twelfth series ships (`docs/plan.md`, "The twelfth series"):
 * twenty exhibits that bring every topic to twenty-three, one release.
 * Provisional until they ship: the deploy's day replaces it (or the day after,
 * if that is a Monday), so the week already shown does not move.
 */
export const TWELFTH_SERIES = "2026-12-24";

/**
 * The day the thirteenth series ships (`docs/plan.md`, "The thirteenth
 * series"): twenty exhibits that open three topics, life (8), the earth and
 * the sky (6) and information (6), in one release with the twelfth, so the
 * same day. Provisional until they ship.
 */
export const THIRTEENTH_SERIES = "2026-12-24";

/**
 * The day the fourteenth series ships (`docs/plan.md`, "The fourteenth
 * series"): twenty exhibits for the three youngest topics, life (7), the earth
 * and the sky (7) and information (6). Provisional until they ship.
 */
export const FOURTEENTH_SERIES = "2026-12-24";

/**
 * The day the fifteenth series ships (`docs/plan.md`, "The fifteenth series"):
 * thirty exhibits for the same three topics, life (8), the earth and the sky
 * (10) and information (12), which bring them level with the older ones.
 * Provisional until they ship.
 */
export const FIFTEENTH_SERIES = "2026-12-24";

/**
 * The day the sixteenth series ships (`docs/plan.md`, "The sixteenth
 * series"): forty exhibits that open two topics, chemistry (20) and atoms and
 * quanta (20). Provisional until they ship.
 */
export const SIXTEENTH_SERIES = "2026-12-24";

/**
 * The day the seventeenth series ships (`docs/plan.md`, "The seventeenth
 * series"): a hundred exhibits, twenty-four of them open the topic mechanisms and
 * technique, the others go to the older topics. Provisional until they ship.
 */
export const SEVENTEENTH_SERIES = "2026-12-24";

/**
 * The day the eighteenth series ships (`docs/plan.md`, "The eighteenth
 * series"): fifty exhibits, twenty of them open the topic sky and space, the
 * others go to the smaller of the older topics. Provisional until they ship.
 */
export const EIGHTEENTH_SERIES = "2026-12-24";

/**
 * The day the nineteenth series ships (`docs/plan.md`, "The nineteenth
 * series"): seventy-five exhibits for the smallest topics, no new topic, in one
 * release with the twelfth to the eighteenth. Provisional until they ship.
 */
export const NINETEENTH_SERIES = "2026-12-24";

/**
 * The day the twentieth series ships (`docs/plan.md`, "The twentieth
 * series"): a hundred exhibits, most for the smallest topics, no new topic. Provisional until they ship.
 */
export const TWENTIETH_SERIES = "2026-12-24";

/**
 * The day the twenty-first series ships (`docs/plan.md`, "The twenty-first
 * series"): a hundred exhibits, every topic to about ninety.
 */
export const TWENTYFIRST_SERIES = "2026-12-27";

/**
 * The day the twenty-second series ships (`docs/plan.md`, "The twenty-second
 * series"): a hundred exhibits, every topic to about ninety.
 */
export const TWENTYSECOND_SERIES = "2026-12-27";

/**
 * The day the twenty-third series ships (`docs/plan.md`, "The twenty-third
 * series"): two hundred exhibits, over all the topics.
 */
export const TWENTYTHIRD_SERIES = "2026-12-27";

/**
 * The day the twenty-fourth series ships (`docs/plan.md`, "The twenty-fourth
 * series"): two hundred exhibits, over all the topics. Provisional until they ship.
 */
export const TWENTYFOURTH_SERIES = "2026-12-31";

// The list in two halves: TypeScript compares every entry of one with every other and
// gives up at a million pairs, so with 1045 in one ("union type that is too complex") it
// no longer said that an entry lacked its lessons. A half stays under a thousand.
const EARLIER_EXHIBITS: readonly ExhibitEntry[] = [
  { exhibit: "chair", path: "/chair", topics: ["perception"], lessons: [], since: "2026-11-12" },
  {
    exhibit: "coil",
    path: "/coil",
    topics: ["electricity", "energy"],
    lessons: ["first_order", "second_order", "numerics"],
    since: "2026-11-12",
  },
  {
    exhibit: "sphere",
    path: "/sphere",
    topics: ["oscillation"],
    lessons: ["second_order", "numerics"],
    since: "2026-11-12",
  },
  {
    exhibit: "platform",
    path: "/platform",
    topics: ["angular_momentum"],
    lessons: ["first_order"],
    since: "2026-11-12",
  },
  { exhibit: "race", path: "/race", topics: ["energy"], lessons: ["numerics"], since: "2026-11-12" },
  {
    exhibit: "elephant",
    path: "/elephant",
    topics: ["flow"],
    lessons: ["second_order", "numerics"],
    since: "2026-11-12",
  },
  {
    exhibit: "smoke",
    path: "/smoke",
    topics: ["flow"],
    lessons: ["first_order", "numerics"],
    since: "2026-11-12",
  },
  {
    exhibit: "cannon",
    path: "/cannon",
    topics: ["momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: "2026-11-12",
  },
  // The second series: from SECOND_SERIES on.
  { exhibit: "wave", path: "/wave", topics: ["oscillation"], lessons: ["second_order"], since: SECOND_SERIES },
  {
    exhibit: "harmonograph",
    path: "/harmonograph",
    topics: ["oscillation"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  { exhibit: "cone", path: "/cone", topics: ["energy"], lessons: ["numerics"], since: SECOND_SERIES },
  {
    exhibit: "parabola",
    path: "/parabola",
    topics: ["angular_momentum", "flow"],
    lessons: ["first_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "coupled",
    path: "/coupled",
    topics: ["oscillation", "energy"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  { exhibit: "peg", path: "/peg", topics: ["energy"], lessons: ["second_order", "numerics"], since: SECOND_SERIES },
  {
    exhibit: "maxwell",
    path: "/maxwell",
    topics: ["energy", "angular_momentum"],
    lessons: ["second_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "chaos",
    path: "/chaos",
    topics: ["oscillation", "energy"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "waterwheel",
    path: "/waterwheel",
    topics: ["flow", "angular_momentum"],
    lessons: ["first_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "foucault",
    path: "/foucault",
    topics: ["oscillation", "angular_momentum"],
    lessons: ["second_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "coriolis",
    path: "/coriolis",
    topics: ["momentum", "angular_momentum"],
    lessons: ["second_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "cradle",
    path: "/cradle",
    topics: ["momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "well",
    path: "/well",
    topics: ["angular_momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "resonance",
    path: "/resonance",
    topics: ["oscillation", "energy"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "gyroscope",
    path: "/gyroscope",
    topics: ["angular_momentum"],
    lessons: ["second_order", "numerics"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "arch",
    path: "/arch",
    topics: ["equilibrium"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "chladni",
    path: "/chladni",
    topics: ["oscillation"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "levitation",
    path: "/levitation",
    topics: ["equilibrium"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "circuit",
    path: "/circuit",
    topics: ["oscillation", "electricity"],
    lessons: ["second_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "plates",
    path: "/plates",
    topics: ["electricity"],
    lessons: ["first_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "bounce",
    path: "/bounce",
    topics: ["momentum"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "overhang",
    path: "/overhang",
    topics: ["equilibrium"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "diver",
    path: "/diver",
    topics: ["equilibrium"],
    lessons: ["second_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "rainbow",
    path: "/rainbow",
    topics: ["light"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "sky",
    path: "/sky",
    topics: ["light"],
    lessons: ["first_order"],
    since: SECOND_SERIES,
  },
  {
    exhibit: "slits",
    path: "/slits",
    topics: ["light"],
    lessons: [],
    since: SECOND_SERIES,
  },
  {
    exhibit: "beats",
    path: "/beats",
    topics: ["oscillation", "perception"],
    lessons: ["second_order"],
    since: SECOND_SERIES,
  },
  // The third series: from THIRD_SERIES on.
  {
    exhibit: "spring",
    path: "/spring",
    topics: ["oscillation", "energy"],
    lessons: ["eigenvalues", "two_mass"],
    since: THIRD_SERIES,
  },
  {
    exhibit: "metronomes",
    path: "/metronomes",
    topics: ["oscillation"],
    lessons: ["second_order", "numerics"],
    since: THIRD_SERIES,
  },
  {
    exhibit: "string",
    path: "/string",
    topics: ["oscillation"],
    lessons: ["eigenvalues", "laplace"],
    since: THIRD_SERIES,
  },
  {
    exhibit: "kapitza",
    path: "/kapitza",
    topics: ["equilibrium", "oscillation"],
    lessons: ["eigenvalues", "numerics"],
    since: THIRD_SERIES,
  },
  { exhibit: "ship", path: "/ship", topics: ["equilibrium"], lessons: ["second_order"], since: THIRD_SERIES },
  { exhibit: "film", path: "/film", topics: ["equilibrium"], lessons: [], since: THIRD_SERIES },
  { exhibit: "vessel", path: "/vessel", topics: ["flow"], lessons: ["first_order"], since: THIRD_SERIES },
  { exhibit: "galton", path: "/galton", topics: ["chance"], lessons: [], since: THIRD_SERIES },
  {
    exhibit: "polarizer",
    path: "/polarizer",
    topics: ["light"],
    lessons: [],
    since: THIRD_SERIES,
  },
  { exhibit: "jet", path: "/jet", topics: ["light"], lessons: [], since: THIRD_SERIES },
  // The fourth series: from FOURTH_SERIES on.
  { exhibit: "contact", path: "/contact", topics: ["heat"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "cage", path: "/cage", topics: ["electricity"], lessons: ["numerics"], since: FOURTH_SERIES },
  { exhibit: "doppler", path: "/doppler", topics: ["sound"], lessons: [], since: FOURTH_SERIES },
  {
    exhibit: "buckling",
    path: "/buckling",
    topics: ["equilibrium"],
    lessons: ["eigenvalues"],
    since: FOURTH_SERIES,
  },
  { exhibit: "stirling", path: "/stirling", topics: ["heat", "energy"], lessons: ["numerics"], since: FOURTH_SERIES },
  { exhibit: "strobe", path: "/strobe", topics: ["perception", "oscillation"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "needle", path: "/needle", topics: ["chance", "geometry"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "unstir", path: "/unstir", topics: ["flow"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "wheels", path: "/wheels", topics: ["geometry"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "mirage", path: "/mirage", topics: ["light"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "brownian", path: "/brownian", topics: ["heat", "chance"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "kelvin", path: "/kelvin", topics: ["electricity"], lessons: ["first_order"], since: FOURTH_SERIES },
  {
    exhibit: "rubens",
    path: "/rubens",
    topics: ["sound", "oscillation"],
    lessons: ["eigenvalues"],
    since: FOURTH_SERIES,
  },
  { exhibit: "slinky", path: "/slinky", topics: ["oscillation"], lessons: ["numerics"], since: FOURTH_SERIES },
  { exhibit: "decay", path: "/decay", topics: ["chance", "atoms"], lessons: ["first_order"], since: FOURTH_SERIES },
  { exhibit: "moire", path: "/moire", topics: ["perception", "light"], lessons: [], since: FOURTH_SERIES },
  { exhibit: "caustic", path: "/caustic", topics: ["light", "geometry"], lessons: [], since: FOURTH_SERIES },
  {
    exhibit: "orbit",
    path: "/orbit",
    topics: ["energy", "space"],
    lessons: ["second_order", "numerics"],
    since: FOURTH_SERIES,
  },
  { exhibit: "rollers", path: "/rollers", topics: ["geometry"], lessons: [], since: FOURTH_SERIES },
  {
    exhibit: "reaction",
    path: "/reaction",
    topics: ["oscillation", "chemistry"],
    lessons: ["eigenvalues", "numerics"],
    since: FOURTH_SERIES,
  },
  // The fifth series: from FIFTH_SERIES on.
  {
    exhibit: "glass",
    path: "/glass",
    topics: ["sound", "oscillation"],
    lessons: ["second_order"],
    since: FIFTH_SERIES,
  },
  { exhibit: "rijke", path: "/rijke", topics: ["sound", "heat"], lessons: ["eigenvalues"], since: FIFTH_SERIES },
  { exhibit: "shepard", path: "/shepard", topics: ["sound", "perception"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "whisper", path: "/whisper", topics: ["sound", "geometry"], lessons: [], since: FIFTH_SERIES },
  {
    exhibit: "leidenfrost",
    path: "/leidenfrost",
    topics: ["heat", "flow"],
    lessons: ["first_order", "numerics"],
    since: FIFTH_SERIES,
  },
  {
    exhibit: "convection",
    path: "/convection",
    topics: ["heat", "flow"],
    lessons: ["eigenvalues"],
    since: FIFTH_SERIES,
  },
  { exhibit: "coffee", path: "/coffee", topics: ["heat"], lessons: ["first_order"], since: FIFTH_SERIES },
  {
    exhibit: "ring",
    path: "/ring",
    topics: ["electricity", "momentum"],
    lessons: ["first_order", "numerics"],
    since: FIFTH_SERIES,
  },
  { exhibit: "beam", path: "/beam", topics: ["electricity"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "inductor", path: "/inductor", topics: ["electricity"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "lasso", path: "/lasso", topics: ["momentum"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "rocket", path: "/rocket", topics: ["momentum", "flow"], lessons: ["numerics"], since: FIFTH_SERIES },
  { exhibit: "dice", path: "/dice", topics: ["chance"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "snake", path: "/snake", topics: ["chance"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "slot", path: "/slot", topics: ["geometry"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "kaleidoscope", path: "/kaleidoscope", topics: ["geometry", "light"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "oloid", path: "/oloid", topics: ["geometry"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "pulfrich", path: "/pulfrich", topics: ["perception"], lessons: [], since: FIFTH_SERIES },
  { exhibit: "bell", path: "/bell", topics: ["flow"], lessons: ["numerics"], since: FIFTH_SERIES },
  { exhibit: "window", path: "/window", topics: ["light", "geometry"], lessons: [], since: FIFTH_SERIES },
  // The sixth series: from SIXTH_SERIES on.
  { exhibit: "swivel", path: "/swivel", topics: ["angular_momentum"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "mill", path: "/mill", topics: ["angular_momentum", "equilibrium"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "disk", path: "/disk", topics: ["angular_momentum"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "forks", path: "/forks", topics: ["equilibrium"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "leonardo", path: "/leonardo", topics: ["equilibrium", "geometry"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "trapezoid", path: "/trapezoid", topics: ["perception"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "room", path: "/room", topics: ["perception", "geometry"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "pi", path: "/pi", topics: ["chance"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "mozart", path: "/mozart", topics: ["chance", "sound"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "siren", path: "/siren", topics: ["sound"], lessons: [], since: SIXTH_SERIES },
  {
    exhibit: "pluck",
    path: "/pluck",
    topics: ["sound", "oscillation"],
    lessons: ["eigenvalues"],
    since: SIXTH_SERIES,
  },
  { exhibit: "pipes", path: "/pipes", topics: ["sound"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "dance", path: "/dance", topics: ["electricity", "momentum"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "moon", path: "/moon", topics: ["energy", "space"], lessons: [], since: SIXTH_SERIES },
  { exhibit: "thermal", path: "/thermal", topics: ["heat", "light"], lessons: [], since: SIXTH_SERIES },
  // The seventh series: from SEVENTH_SERIES on.
  {
    exhibit: "bicycle",
    path: "/bicycle",
    topics: ["equilibrium", "angular_momentum"],
    lessons: ["eigenvalues"],
    since: SEVENTH_SERIES,
  },
  { exhibit: "theremin", path: "/theremin", topics: ["electricity", "sound"], lessons: [], since: SEVENTH_SERIES },
  {
    exhibit: "ferrofluid",
    path: "/ferrofluid",
    topics: ["electricity", "equilibrium"],
    lessons: [],
    since: SEVENTH_SERIES,
  },
  { exhibit: "compass", path: "/compass", topics: ["electricity"], lessons: ["numerics"], since: SEVENTH_SERIES },
  { exhibit: "front", path: "/front", topics: ["heat", "flow"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "egg", path: "/egg", topics: ["heat"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "ice", path: "/ice", topics: ["heat"], lessons: ["first_order"], since: SEVENTH_SERIES },
  { exhibit: "chill", path: "/chill", topics: ["heat", "perception"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "mask", path: "/mask", topics: ["perception"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "blindspot", path: "/blindspot", topics: ["perception"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "tiles", path: "/tiles", topics: ["perception"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "guess", path: "/guess", topics: ["chance"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "doors", path: "/doors", topics: ["chance"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "album", path: "/album", topics: ["chance"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "forest", path: "/forest", topics: ["chance", "geometry"], lessons: [], since: SEVENTH_SERIES },
  { exhibit: "ramp", path: "/ramp", topics: ["sound", "momentum"], lessons: [], since: SEVENTH_SERIES },
  {
    exhibit: "launcher",
    path: "/launcher",
    topics: ["momentum", "flow"],
    lessons: ["numerics"],
    since: SEVENTH_SERIES,
  },
  { exhibit: "hose", path: "/hose", topics: ["momentum", "flow"], lessons: ["eigenvalues"], since: SEVENTH_SERIES },
  { exhibit: "shadows", path: "/shadows", topics: ["light"], lessons: [], since: SEVENTH_SERIES },
  {
    exhibit: "billiards",
    path: "/billiards",
    topics: ["momentum", "angular_momentum"],
    lessons: [],
    since: SEVENTH_SERIES,
  },
  // The eighth series: from EIGHTH_SERIES on.
  {
    exhibit: "cartpole",
    path: "/cartpole",
    topics: ["equilibrium"],
    lessons: ["eigenvalues", "numerics"],
    since: EIGHTH_SERIES,
  },
  { exhibit: "depth", path: "/depth", topics: ["perception", "light"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "hermann", path: "/hermann", topics: ["perception"], lessons: [], since: EIGHTH_SERIES },
  {
    exhibit: "sinking",
    path: "/sinking",
    topics: ["perception", "momentum"],
    lessons: ["first_order"],
    since: EIGHTH_SERIES,
  },
  {
    exhibit: "superconductor",
    path: "/superconductor",
    topics: ["electricity", "equilibrium"],
    lessons: ["second_order"],
    since: EIGHTH_SERIES,
  },
  {
    exhibit: "terrella",
    path: "/terrella",
    topics: ["electricity", "light"],
    lessons: ["numerics"],
    since: EIGHTH_SERIES,
  },
  { exhibit: "coins", path: "/coins", topics: ["electricity", "momentum"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "sundial", path: "/sundial", topics: ["geometry", "light"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "ink", path: "/ink", topics: ["chance", "geometry"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "wander", path: "/wander", topics: ["chance"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "tornado", path: "/tornado", topics: ["heat", "angular_momentum"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "bird", path: "/bird", topics: ["heat"], lessons: ["first_order"], since: EIGHTH_SERIES },
  { exhibit: "echo", path: "/echo", topics: ["sound"], lessons: [], since: EIGHTH_SERIES },
  { exhibit: "drum", path: "/drum", topics: ["sound", "geometry"], lessons: ["eigenvalues"], since: EIGHTH_SERIES },
  {
    exhibit: "teacup",
    path: "/teacup",
    topics: ["flow", "angular_momentum"],
    lessons: ["first_order"],
    since: EIGHTH_SERIES,
  },
  // The ninth series: from NINTH_SERIES on.
  { exhibit: "vortex", path: "/vortex", topics: ["flow"], lessons: [], since: NINTH_SERIES },
  {
    exhibit: "couette",
    path: "/couette",
    topics: ["flow", "angular_momentum"],
    lessons: ["eigenvalues", "numerics"],
    since: NINTH_SERIES,
  },
  {
    exhibit: "rattleback",
    path: "/rattleback",
    topics: ["angular_momentum", "equilibrium"],
    lessons: ["eigenvalues", "numerics"],
    since: NINTH_SERIES,
  },
  {
    exhibit: "graphite",
    path: "/graphite",
    topics: ["electricity", "equilibrium"],
    lessons: ["second_order"],
    since: NINTH_SERIES,
  },
  {
    exhibit: "pedal",
    path: "/pedal",
    topics: ["energy", "electricity"],
    lessons: ["first_order"],
    since: NINTH_SERIES,
  },
  { exhibit: "solar", path: "/solar", topics: ["energy", "light"], lessons: ["numerics"], since: NINTH_SERIES },
  { exhibit: "hover", path: "/hover", topics: ["momentum", "flow"], lessons: ["first_order"], since: NINTH_SERIES },
  { exhibit: "tablecloth", path: "/tablecloth", topics: ["momentum"], lessons: [], since: NINTH_SERIES },
  {
    exhibit: "cloud",
    path: "/cloud",
    topics: ["chance", "heat", "atoms"],
    lessons: ["first_order"],
    since: NINTH_SERIES,
  },
  { exhibit: "caesar", path: "/caesar", topics: ["chance"], lessons: [], since: NINTH_SERIES },
  { exhibit: "birthday", path: "/birthday", topics: ["chance"], lessons: [], since: NINTH_SERIES },
  {
    exhibit: "tuningfork",
    path: "/tuningfork",
    topics: ["sound"],
    lessons: ["eigenvalues", "second_order"],
    since: NINTH_SERIES,
  },
  { exhibit: "xylophone", path: "/xylophone", topics: ["sound"], lessons: ["eigenvalues"], since: NINTH_SERIES },
  {
    exhibit: "vowels",
    path: "/vowels",
    topics: ["sound", "perception"],
    lessons: ["eigenvalues"],
    since: NINTH_SERIES,
  },
  { exhibit: "pupil", path: "/pupil", topics: ["perception", "light"], lessons: [], since: NINTH_SERIES },
  {
    exhibit: "magdeburg",
    path: "/magdeburg",
    topics: ["heat", "equilibrium"],
    lessons: ["first_order"],
    since: NINTH_SERIES,
  },
  { exhibit: "hotspot", path: "/hotspot", topics: ["heat", "light"], lessons: [], since: NINTH_SERIES },
  { exhibit: "conics", path: "/conics", topics: ["geometry", "light"], lessons: ["eigenvalues"], since: NINTH_SERIES },
  { exhibit: "penrose", path: "/penrose", topics: ["geometry"], lessons: ["eigenvalues"], since: NINTH_SERIES },
  { exhibit: "triangles", path: "/triangles", topics: ["geometry"], lessons: [], since: NINTH_SERIES },
  // The tenth series: from TENTH_SERIES on.
  { exhibit: "arcs", path: "/arcs", topics: ["flow", "momentum"], lessons: ["first_order"], since: TENTH_SERIES },
  {
    exhibit: "ballistic",
    path: "/ballistic",
    topics: ["momentum", "energy"],
    lessons: ["second_order"],
    since: TENTH_SERIES,
  },
  { exhibit: "chain", path: "/chain", topics: ["momentum"], lessons: ["first_order", "numerics"], since: TENTH_SERIES },
  {
    exhibit: "drain",
    path: "/drain",
    topics: ["flow", "angular_momentum"],
    lessons: ["first_order"],
    since: TENTH_SERIES,
  },
  {
    exhibit: "whirl",
    path: "/whirl",
    topics: ["angular_momentum"],
    lessons: ["eigenvalues", "two_mass"],
    since: TENTH_SERIES,
  },
  { exhibit: "stack", path: "/stack", topics: ["electricity", "equilibrium"], lessons: [], since: TENTH_SERIES },
  { exhibit: "feel", path: "/feel", topics: ["electricity", "perception"], lessons: [], since: TENTH_SERIES },
  { exhibit: "shares", path: "/shares", topics: ["chance", "perception"], lessons: [], since: TENTH_SERIES },
  {
    exhibit: "dilemma",
    path: "/dilemma",
    topics: ["chance"],
    lessons: ["first_order", "numerics"],
    since: TENTH_SERIES,
  },
  {
    exhibit: "piston",
    path: "/piston",
    topics: ["heat", "energy"],
    lessons: ["first_order", "numerics"],
    since: TENTH_SERIES,
  },
  { exhibit: "wire", path: "/wire", topics: ["heat"], lessons: [], since: TENTH_SERIES },
  { exhibit: "bucket", path: "/bucket", topics: ["sound"], lessons: [], since: TENTH_SERIES },
  { exhibit: "bottles", path: "/bottles", topics: ["sound"], lessons: ["second_order"], since: TENTH_SERIES },
  { exhibit: "rupert", path: "/rupert", topics: ["geometry"], lessons: ["eigenvalues"], since: TENTH_SERIES },
  { exhibit: "bubbles", path: "/bubbles", topics: ["flow"], lessons: ["first_order"], since: TENTH_SERIES },
  // The eleventh series: from ELEVENTH_SERIES on.
  { exhibit: "rings", path: "/rings", topics: ["light"], lessons: [], since: ELEVENTH_SERIES },
  { exhibit: "faraday", path: "/faraday", topics: ["light", "electricity"], lessons: [], since: ELEVENTH_SERIES },
  {
    exhibit: "cylinder",
    path: "/cylinder",
    topics: ["perception", "geometry"],
    lessons: [],
    since: ELEVENTH_SERIES,
  },
  { exhibit: "goggles", path: "/goggles", topics: ["perception"], lessons: ["first_order"], since: ELEVENTH_SERIES },
  { exhibit: "spark", path: "/spark", topics: ["electricity"], lessons: ["first_order"], since: ELEVENTH_SERIES },
  {
    exhibit: "pumping",
    path: "/pumping",
    topics: ["oscillation", "energy"],
    lessons: ["second_order", "numerics"],
    since: ELEVENTH_SERIES,
  },
  {
    exhibit: "loop",
    path: "/loop",
    topics: ["energy"],
    lessons: ["second_order", "numerics"],
    since: ELEVENTH_SERIES,
  },
  {
    exhibit: "racket",
    path: "/racket",
    topics: ["angular_momentum"],
    lessons: ["eigenvalues", "numerics"],
    since: ELEVENTH_SERIES,
  },
  { exhibit: "tippe", path: "/tippe", topics: ["angular_momentum"], lessons: ["numerics"], since: ELEVENTH_SERIES },
  { exhibit: "blocks", path: "/blocks", topics: ["momentum"], lessons: ["eigenvalues"], since: ELEVENTH_SERIES },
  { exhibit: "jump", path: "/jump", topics: ["flow", "momentum"], lessons: ["first_order"], since: ELEVENTH_SERIES },
  {
    exhibit: "capstan",
    path: "/capstan",
    topics: ["equilibrium", "technique"],
    lessons: ["first_order", "numerics"],
    since: ELEVENTH_SERIES,
  },
  { exhibit: "girder", path: "/girder", topics: ["equilibrium"], lessons: ["second_order"], since: ELEVENTH_SERIES },
  { exhibit: "runs", path: "/runs", topics: ["chance"], lessons: [], since: ELEVENTH_SERIES },
  { exhibit: "parrondo", path: "/parrondo", topics: ["chance"], lessons: ["eigenvalues"], since: ELEVENTH_SERIES },
  {
    exhibit: "heatpack",
    path: "/heatpack",
    topics: ["heat", "chemistry"],
    lessons: ["first_order"],
    since: ELEVENTH_SERIES,
  },
  { exhibit: "bimetal", path: "/bimetal", topics: ["heat"], lessons: [], since: ELEVENTH_SERIES },
  { exhibit: "vacuum", path: "/vacuum", topics: ["sound"], lessons: [], since: ELEVENTH_SERIES },
  { exhibit: "acoustic", path: "/acoustic", topics: ["sound"], lessons: ["second_order"], since: ELEVENTH_SERIES },
  { exhibit: "catseye", path: "/catseye", topics: ["geometry"], lessons: [], since: ELEVENTH_SERIES },
  // The twelfth series: from TWELFTH_SERIES on.
  {
    exhibit: "escapement",
    path: "/escapement",
    topics: ["oscillation", "energy", "technique"],
    lessons: ["second_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "curie",
    path: "/curie",
    topics: ["heat", "electricity"],
    lessons: ["first_order"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "stone",
    path: "/stone",
    topics: ["flow", "angular_momentum"],
    lessons: ["first_order"],
    since: TWELFTH_SERIES,
  },
  { exhibit: "bone", path: "/bone", topics: ["sound", "perception"], lessons: [], since: TWELFTH_SERIES },
  {
    exhibit: "tensegrity",
    path: "/tensegrity",
    topics: ["equilibrium", "geometry"],
    lessons: ["eigenvalues", "numerics"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "ram",
    path: "/ram",
    topics: ["flow", "momentum", "technique"],
    lessons: ["first_order"],
    since: TWELFTH_SERIES,
  },
  { exhibit: "photometer", path: "/photometer", topics: ["perception"], lessons: [], since: TWELFTH_SERIES },
  {
    exhibit: "homopolar",
    path: "/homopolar",
    topics: ["electricity"],
    lessons: ["first_order"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "bungee",
    path: "/bungee",
    topics: ["energy"],
    lessons: ["first_order", "second_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "clutch",
    path: "/clutch",
    topics: ["oscillation"],
    lessons: ["second_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "cat",
    path: "/cat",
    topics: ["angular_momentum"],
    lessons: ["first_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "scale",
    path: "/scale",
    topics: ["momentum"],
    lessons: ["first_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  {
    exhibit: "tension",
    path: "/tension",
    topics: ["equilibrium"],
    lessons: ["second_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  { exhibit: "spar", path: "/spar", topics: ["light"], lessons: [], since: TWELFTH_SERIES },
  { exhibit: "cloak", path: "/cloak", topics: ["light"], lessons: [], since: TWELFTH_SERIES },
  { exhibit: "benford", path: "/benford", topics: ["chance"], lessons: [], since: TWELFTH_SERIES },
  { exhibit: "secretary", path: "/secretary", topics: ["chance"], lessons: [], since: TWELFTH_SERIES },
  {
    exhibit: "rubber",
    path: "/rubber",
    topics: ["heat"],
    lessons: ["first_order", "numerics"],
    since: TWELFTH_SERIES,
  },
  { exhibit: "stairs", path: "/stairs", topics: ["sound"], lessons: [], since: TWELFTH_SERIES },
  { exhibit: "table", path: "/table", topics: ["geometry"], lessons: [], since: TWELFTH_SERIES },
  // The thirteenth series: from THIRTEENTH_SERIES on.
  {
    exhibit: "predator",
    path: "/predator",
    topics: ["life", "oscillation"],
    lessons: ["first_order", "eigenvalues", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  {
    exhibit: "epidemic",
    path: "/epidemic",
    topics: ["life"],
    lessons: ["first_order", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  {
    exhibit: "compost",
    path: "/compost",
    topics: ["life", "heat"],
    lessons: ["first_order", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  {
    exhibit: "heart",
    path: "/heart",
    topics: ["life", "flow"],
    lessons: ["first_order"],
    since: THIRTEENTH_SERIES,
  },
  {
    exhibit: "nerve",
    path: "/nerve",
    topics: ["life", "electricity"],
    lessons: ["first_order", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  { exhibit: "ants", path: "/ants", topics: ["life", "chance"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "scaling", path: "/scaling", topics: ["life", "geometry"], lessons: [], since: THIRTEENTH_SERIES },
  {
    exhibit: "zebra",
    path: "/zebra",
    topics: ["life"],
    lessons: ["eigenvalues", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  {
    exhibit: "greenhouse",
    path: "/greenhouse",
    topics: ["earth", "heat"],
    lessons: ["first_order", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  { exhibit: "tides", path: "/tides", topics: ["earth", "space"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "seasons", path: "/seasons", topics: ["earth", "space"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "phases", path: "/phases", topics: ["earth", "space"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "quake", path: "/quake", topics: ["earth"], lessons: [], since: THIRTEENTH_SERIES },
  {
    exhibit: "mountain",
    path: "/mountain",
    topics: ["earth", "heat"],
    lessons: ["first_order", "numerics"],
    since: THIRTEENTH_SERIES,
  },
  { exhibit: "sorting", path: "/sorting", topics: ["information"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "hanoi", path: "/hanoi", topics: ["information"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "conway", path: "/conway", topics: ["information"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "lights", path: "/lights", topics: ["information"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "hamming", path: "/hamming", topics: ["information"], lessons: [], since: THIRTEENTH_SERIES },
  { exhibit: "entropy", path: "/entropy", topics: ["information"], lessons: [], since: THIRTEENTH_SERIES },
  // The fourteenth series: from FOURTEENTH_SERIES on.
  { exhibit: "yeast", path: "/yeast", topics: ["life"], lessons: ["first_order"], since: FOURTEENTH_SERIES },
  { exhibit: "drift", path: "/drift", topics: ["life", "chance"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "sunflower", path: "/sunflower", topics: ["life", "geometry"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "oxygen", path: "/oxygen", topics: ["life"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "dose", path: "/dose", topics: ["life"], lessons: ["first_order"], since: FOURTEENTH_SERIES },
  {
    exhibit: "sleep",
    path: "/sleep",
    topics: ["life", "oscillation"],
    lessons: ["first_order"],
    since: FOURTEENTH_SERIES,
  },
  { exhibit: "eye", path: "/eye", topics: ["life", "light"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "eratosthenes", path: "/eratosthenes", topics: ["earth", "space"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "parallax", path: "/parallax", topics: ["earth", "space"], lessons: [], since: FOURTEENTH_SERIES },
  {
    exhibit: "tsunami",
    path: "/tsunami",
    topics: ["earth", "flow"],
    lessons: ["numerics"],
    since: FOURTEENTH_SERIES,
  },
  {
    exhibit: "glacier",
    path: "/glacier",
    topics: ["earth", "flow"],
    lessons: [],
    since: FOURTEENTH_SERIES,
  },
  {
    exhibit: "iceberg",
    path: "/iceberg",
    topics: ["earth", "equilibrium"],
    lessons: ["first_order"],
    since: FOURTEENTH_SERIES,
  },
  {
    exhibit: "carbon",
    path: "/carbon",
    topics: ["earth", "chance", "atoms"],
    lessons: ["first_order"],
    since: FOURTEENTH_SERIES,
  },
  { exhibit: "transit", path: "/transit", topics: ["earth", "light", "space"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "keys", path: "/keys", topics: ["information"], lessons: [], since: FOURTEENTH_SERIES },
  {
    exhibit: "surfer",
    path: "/surfer",
    topics: ["information", "chance"],
    lessons: ["eigenvalues"],
    since: FOURTEENTH_SERIES,
  },
  {
    exhibit: "salesman",
    path: "/salesman",
    topics: ["information", "geometry"],
    lessons: [],
    since: FOURTEENTH_SERIES,
  },
  { exhibit: "perceptron", path: "/perceptron", topics: ["information"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "adder", path: "/adder", topics: ["information"], lessons: [], since: FOURTEENTH_SERIES },
  { exhibit: "turing", path: "/turing", topics: ["information"], lessons: [], since: FOURTEENTH_SERIES },
  // The fifteenth series: from FIFTEENTH_SERIES on.
  {
    exhibit: "enzyme",
    path: "/enzyme",
    topics: ["life", "chemistry"],
    lessons: ["first_order"],
    since: FIFTEENTH_SERIES,
  },
  { exhibit: "copies", path: "/copies", topics: ["life"], lessons: ["first_order"], since: FIFTEENTH_SERIES },
  { exhibit: "peas", path: "/peas", topics: ["life", "chance"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "moth", path: "/moth", topics: ["life"], lessons: ["first_order"], since: FIFTEENTH_SERIES },
  { exhibit: "flock", path: "/flock", topics: ["life"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "waggle", path: "/waggle", topics: ["life", "geometry"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "tree", path: "/tree", topics: ["life", "flow"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "bat", path: "/bat", topics: ["life", "sound"], lessons: [], since: FIFTEENTH_SERIES },
  {
    exhibit: "raindrop",
    path: "/raindrop",
    topics: ["earth", "flow"],
    lessons: ["first_order", "numerics"],
    since: FIFTEENTH_SERIES,
  },
  { exhibit: "thunder", path: "/thunder", topics: ["earth", "sound"], lessons: [], since: FIFTEENTH_SERIES },
  {
    exhibit: "lows",
    path: "/lows",
    topics: ["earth", "flow"],
    lessons: ["second_order", "numerics"],
    since: FIFTEENTH_SERIES,
  },
  {
    exhibit: "avalanche",
    path: "/avalanche",
    topics: ["earth"],
    lessons: ["first_order", "numerics"],
    since: FIFTEENTH_SERIES,
  },
  {
    exhibit: "geyser",
    path: "/geyser",
    topics: ["earth", "heat"],
    lessons: ["first_order", "numerics"],
    since: FIFTEENTH_SERIES,
  },
  { exhibit: "core", path: "/core", topics: ["earth"], lessons: [], since: FIFTEENTH_SERIES },
  {
    exhibit: "cellar",
    path: "/cellar",
    topics: ["earth", "heat"],
    lessons: [],
    since: FIFTEENTH_SERIES,
  },
  { exhibit: "hawaii", path: "/hawaii", topics: ["earth"], lessons: [], since: FIFTEENTH_SERIES },
  {
    exhibit: "retrograde",
    path: "/retrograde",
    topics: ["earth", "geometry", "space"],
    lessons: [],
    since: FIFTEENTH_SERIES,
  },
  { exhibit: "hubble", path: "/hubble", topics: ["earth", "space"], lessons: ["first_order"], since: FIFTEENTH_SERIES },
  { exhibit: "primes", path: "/primes", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  {
    exhibit: "fourcolours",
    path: "/fourcolours",
    topics: ["information", "geometry"],
    lessons: [],
    since: FIFTEENTH_SERIES,
  },
  {
    exhibit: "queue",
    path: "/queue",
    topics: ["information", "chance"],
    lessons: ["first_order"],
    since: FIFTEENTH_SERIES,
  },
  { exhibit: "jam", path: "/jam", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "queens", path: "/queens", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "halving", path: "/halving", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "bridges", path: "/bridges", topics: ["information", "geometry"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "barcode", path: "/barcode", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "pixels", path: "/pixels", topics: ["information", "perception"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "babble", path: "/babble", topics: ["information", "chance"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "matching", path: "/matching", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  { exhibit: "seats", path: "/seats", topics: ["information"], lessons: [], since: FIFTEENTH_SERIES },
  // The sixteenth series: from SIXTEENTH_SERIES on.
  { exhibit: "titration", path: "/titration", topics: ["chemistry"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "voltaic", path: "/voltaic", topics: ["chemistry", "electricity"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "electrolysis",
    path: "/electrolysis",
    topics: ["chemistry", "electricity"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "ammonia",
    path: "/ammonia",
    topics: ["chemistry", "equilibrium"],
    lessons: ["first_order"],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "glowstick",
    path: "/glowstick",
    topics: ["chemistry", "heat"],
    lessons: ["first_order"],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "candle", path: "/candle", topics: ["chemistry", "heat"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "packing", path: "/packing", topics: ["chemistry", "geometry"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "saltice", path: "/saltice", topics: ["chemistry", "heat"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "osmosis",
    path: "/osmosis",
    topics: ["chemistry", "life"],
    lessons: ["first_order", "numerics"],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "chromatography",
    path: "/chromatography",
    topics: ["chemistry", "chance"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "still", path: "/still", topics: ["chemistry", "heat"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "soap", path: "/soap", topics: ["chemistry"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "polymer", path: "/polymer", topics: ["chemistry", "chance"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "molecules",
    path: "/molecules",
    topics: ["chemistry", "geometry"],
    lessons: ["numerics"],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "breath", path: "/breath", topics: ["chemistry", "chance"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "soda",
    path: "/soda",
    topics: ["chemistry"],
    lessons: ["first_order"],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "limescale",
    path: "/limescale",
    topics: ["chemistry", "earth"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "isomers",
    path: "/isomers",
    topics: ["chemistry", "information"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "sugarlight", path: "/sugarlight", topics: ["chemistry", "light"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "ozone",
    path: "/ozone",
    topics: ["chemistry", "earth"],
    lessons: ["first_order", "numerics"],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "balmer", path: "/balmer", topics: ["atoms", "light"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "photoeffect",
    path: "/photoeffect",
    topics: ["atoms", "electricity"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "goldfoil",
    path: "/goldfoil",
    topics: ["atoms"],
    lessons: ["second_order", "numerics"],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "tunnel", path: "/tunnel", topics: ["atoms"], lessons: ["numerics"], since: SIXTEENTH_SERIES },
  { exhibit: "quantumdot", path: "/quantumdot", topics: ["atoms", "light"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "electrons", path: "/electrons", topics: ["atoms", "chance"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "spin", path: "/spin", topics: ["atoms", "chance"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "entangled",
    path: "/entangled",
    topics: ["atoms", "chance", "information"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "photonkey",
    path: "/photonkey",
    topics: ["atoms", "information"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "laser",
    path: "/laser",
    topics: ["atoms", "light"],
    lessons: ["first_order", "numerics"],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "radon",
    path: "/radon",
    topics: ["atoms", "earth"],
    lessons: ["first_order", "eigenvalues"],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "shielding", path: "/shielding", topics: ["atoms", "chance"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "reactor",
    path: "/reactor",
    topics: ["atoms", "equilibrium"],
    lessons: ["first_order", "eigenvalues", "numerics"],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "binding",
    path: "/binding",
    topics: ["atoms", "energy"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  {
    exhibit: "iontrap",
    path: "/iontrap",
    topics: ["atoms", "oscillation"],
    lessons: ["second_order", "eigenvalues", "numerics"],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "orbitals", path: "/orbitals", topics: ["atoms", "chance"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "oilfilm", path: "/oilfilm", topics: ["atoms", "chemistry"], lessons: [], since: SIXTEENTH_SERIES },
  { exhibit: "glow", path: "/glow", topics: ["atoms", "light", "heat"], lessons: [], since: SIXTEENTH_SERIES },
  {
    exhibit: "bragg",
    path: "/bragg",
    topics: ["atoms", "light", "geometry"],
    lessons: [],
    since: SIXTEENTH_SERIES,
  },
  { exhibit: "periodic", path: "/periodic", topics: ["atoms", "chemistry"], lessons: [], since: SIXTEENTH_SERIES },
  // The seventeenth series: from SEVENTEENTH_SERIES on.
  { exhibit: "gears", path: "/gears", topics: ["technique", "geometry"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "planetary",
    path: "/planetary",
    topics: ["technique", "angular_momentum"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "differential",
    path: "/differential",
    topics: ["technique", "momentum"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "pulleys",
    path: "/pulleys",
    topics: ["technique", "equilibrium"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "lock", path: "/lock", topics: ["technique", "information"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "wing",
    path: "/wing",
    topics: ["technique", "flow"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "gps",
    path: "/gps",
    topics: ["technique", "earth", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "windturbine",
    path: "/windturbine",
    topics: ["technique", "energy", "flow"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "heatpump",
    path: "/heatpump",
    topics: ["technique", "heat", "energy"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "governor",
    path: "/governor",
    topics: ["technique", "oscillation"],
    lessons: ["second_order", "eigenvalues"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "shower",
    path: "/shower",
    topics: ["technique", "oscillation"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "linkage",
    path: "/linkage",
    topics: ["technique", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "strider", path: "/strider", topics: ["technique", "geometry"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "engine",
    path: "/engine",
    topics: ["technique", "heat", "energy"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "brakes",
    path: "/brakes",
    topics: ["technique", "momentum"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "truss",
    path: "/truss",
    topics: ["technique", "equilibrium"],
    lessons: ["numerics"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "press", path: "/press", topics: ["technique", "equilibrium"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "silence", path: "/silence", topics: ["technique", "sound"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "microwave",
    path: "/microwave",
    topics: ["technique", "heat", "light"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "touch", path: "/touch", topics: ["technique", "electricity"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "camera",
    path: "/camera",
    topics: ["technique", "light"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "powerline",
    path: "/powerline",
    topics: ["technique", "electricity", "energy"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "mains",
    path: "/mains",
    topics: ["technique", "electricity", "energy"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "sewing", path: "/sewing", topics: ["technique", "geometry"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "staging",
    path: "/staging",
    topics: ["momentum", "energy", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "slingshot",
    path: "/slingshot",
    topics: ["momentum", "energy", "earth", "space"],
    lessons: ["second_order"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "airbag", path: "/airbag", topics: ["momentum", "technique"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "hulahoop",
    path: "/hulahoop",
    topics: ["angular_momentum", "oscillation"],
    lessons: ["second_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "boomerang",
    path: "/boomerang",
    topics: ["angular_momentum", "flow"],
    lessons: ["numerics"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "moonbrake",
    path: "/moonbrake",
    topics: ["angular_momentum", "earth", "space"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "sodium",
    path: "/sodium",
    topics: ["atoms", "light", "perception"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "atomclock",
    path: "/atomclock",
    topics: ["atoms", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "mri",
    path: "/mri",
    topics: ["atoms", "life", "technique"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "lung", path: "/lung", topics: ["life", "geometry"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "resistance",
    path: "/resistance",
    topics: ["life", "chance"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "honeycomb",
    path: "/honeycomb",
    topics: ["life", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "reservoir",
    path: "/reservoir",
    topics: ["energy", "flow"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "trebuchet",
    path: "/trebuchet",
    topics: ["energy", "technique"],
    lessons: ["numerics", "second_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "dominoes",
    path: "/dominoes",
    topics: ["energy", "momentum"],
    lessons: ["second_order", "numerics"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "waterfall",
    path: "/waterfall",
    topics: ["perception"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "stroop", path: "/stroop", topics: ["perception", "information"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "afterimage",
    path: "/afterimage",
    topics: ["perception", "light"],
    lessons: ["first_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "locate",
    path: "/locate",
    topics: ["sound", "perception", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "temperament",
    path: "/temperament",
    topics: ["sound", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "masking",
    path: "/masking",
    topics: ["sound", "information", "perception"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "buffer", path: "/buffer", topics: ["chemistry", "life"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "rust", path: "/rust", topics: ["chemistry", "electricity"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "damper",
    path: "/damper",
    topics: ["oscillation", "technique"],
    lessons: ["second_order", "two_mass"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "washboard",
    path: "/washboard",
    topics: ["oscillation", "momentum"],
    lessons: ["second_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "gomboc",
    path: "/gomboc",
    topics: ["equilibrium", "geometry"],
    lessons: ["numerics"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "sandpile", path: "/sandpile", topics: ["equilibrium", "chance"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "eclipse",
    path: "/eclipse",
    topics: ["earth", "geometry", "light", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "lensing", path: "/lensing", topics: ["earth", "light", "space"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "transistor",
    path: "/transistor",
    topics: ["electricity", "technique", "information"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "rotor",
    path: "/rotor",
    topics: ["electricity", "technique", "angular_momentum"],
    lessons: ["first_order", "numerics"],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "zip", path: "/zip", topics: ["information"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "maze",
    path: "/maze",
    topics: ["information", "geometry", "chance"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "golfball",
    path: "/golfball",
    topics: ["flow", "momentum"],
    lessons: ["numerics"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "hologram",
    path: "/hologram",
    topics: ["light", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "worldmap",
    path: "/worldmap",
    topics: ["geometry", "earth"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "phi",
    path: "/phi",
    topics: ["perception"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "weber", path: "/weber", topics: ["perception", "information"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "samegrey", path: "/samegrey", topics: ["perception", "light"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "impossible",
    path: "/impossible",
    topics: ["perception", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "choice", path: "/choice", topics: ["perception", "information"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "timbre", path: "/timbre", topics: ["sound", "oscillation"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "boom", path: "/boom", topics: ["sound", "flow"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "decibel", path: "/decibel", topics: ["sound", "perception"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "reverb", path: "/reverb", topics: ["sound", "geometry"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "areas",
    path: "/areas",
    topics: ["angular_momentum", "earth", "space"],
    lessons: ["second_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "pulsar",
    path: "/pulsar",
    topics: ["angular_momentum", "earth", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "flywheel",
    path: "/flywheel",
    topics: ["energy", "technique", "angular_momentum"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "gyrocompass",
    path: "/gyrocompass",
    topics: ["angular_momentum", "earth", "technique"],
    lessons: ["second_order", "numerics"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "precession",
    path: "/precession",
    topics: ["angular_momentum", "earth", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "sail",
    path: "/sail",
    topics: ["momentum", "flow", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "lightsail",
    path: "/lightsail",
    topics: ["momentum", "light", "space"],
    lessons: ["numerics", "second_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "hourglass",
    path: "/hourglass",
    topics: ["momentum", "equilibrium"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "sweetspot",
    path: "/sweetspot",
    topics: ["momentum", "angular_momentum"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "bow",
    path: "/bow",
    topics: ["energy", "technique"],
    lessons: ["numerics"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "cruising",
    path: "/cruising",
    topics: ["energy", "flow", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "massspec",
    path: "/massspec",
    topics: ["atoms", "chemistry", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "uncertainty",
    path: "/uncertainty",
    topics: ["atoms", "light"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "positron",
    path: "/positron",
    topics: ["atoms", "life", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "fusion",
    path: "/fusion",
    topics: ["atoms", "earth", "energy", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "iceage",
    path: "/iceage",
    topics: ["earth", "oscillation", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "roche",
    path: "/roche",
    topics: ["earth", "equilibrium", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "snowflake",
    path: "/snowflake",
    topics: ["chemistry", "earth", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "lithium",
    path: "/lithium",
    topics: ["chemistry", "electricity", "energy"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "muscle",
    path: "/muscle",
    topics: ["life", "energy"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "codon", path: "/codon", topics: ["life", "information"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "oximeter",
    path: "/oximeter",
    topics: ["life", "light", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "nim", path: "/nim", topics: ["information"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "descent",
    path: "/descent",
    topics: ["information", "geometry"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "transformer",
    path: "/transformer",
    topics: ["electricity", "technique"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "quartz",
    path: "/quartz",
    topics: ["electricity", "oscillation", "technique"],
    lessons: ["second_order"],
    since: SEVENTEENTH_SERIES,
  },
  {
    exhibit: "siphon",
    path: "/siphon",
    topics: ["flow", "equilibrium"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "thermos", path: "/thermos", topics: ["heat", "technique"], lessons: [], since: SEVENTEENTH_SERIES },
  {
    exhibit: "telescope",
    path: "/telescope",
    topics: ["light", "technique", "space"],
    lessons: [],
    since: SEVENTEENTH_SERIES,
  },
  { exhibit: "regression", path: "/regression", topics: ["chance", "life"], lessons: [], since: SEVENTEENTH_SERIES },
  { exhibit: "mobius", path: "/mobius", topics: ["geometry"], lessons: [], since: SEVENTEENTH_SERIES },
];

const LATER_EXHIBITS: readonly ExhibitEntry[] = [
  // The eighteenth series: from EIGHTEENTH_SERIES on.
  {
    exhibit: "blackhole",
    path: "/blackhole",
    topics: ["space", "light"],
    lessons: ["second_order", "numerics"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "meteor",
    path: "/meteor",
    topics: ["space", "heat", "flow"],
    lessons: ["numerics"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "starlife",
    path: "/starlife",
    topics: ["space", "atoms", "energy"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "wobble",
    path: "/wobble",
    topics: ["space", "light", "momentum"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "lagrange",
    path: "/lagrange",
    topics: ["space", "equilibrium"],
    lessons: ["eigenvalues", "numerics"],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "mars", path: "/mars", topics: ["space", "energy"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "muon", path: "/muon", topics: ["space", "atoms"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "darkmatter", path: "/darkmatter", topics: ["space"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "cepheid",
    path: "/cepheid",
    topics: ["space", "light", "oscillation"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "kirkwood",
    path: "/kirkwood",
    topics: ["space", "oscillation", "chance"],
    lessons: ["numerics"],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "comet", path: "/comet", topics: ["space", "light", "flow"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "libration", path: "/libration", topics: ["space", "perception"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "mercury",
    path: "/mercury",
    topics: ["space", "angular_momentum"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "weightless",
    path: "/weightless",
    topics: ["space", "momentum"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "crater",
    path: "/crater",
    topics: ["space", "energy", "earth"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "aberration", path: "/aberration", topics: ["space", "light"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "nightdark", path: "/nightdark", topics: ["space", "light"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "chirp",
    path: "/chirp",
    topics: ["space", "sound", "oscillation"],
    lessons: ["first_order"],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "romer", path: "/romer", topics: ["space", "light"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "twinkle", path: "/twinkle", topics: ["space", "light", "chance"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "cherenkov", path: "/cherenkov", topics: ["atoms", "light"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "millikan", path: "/millikan", topics: ["atoms", "electricity"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "helium", path: "/helium", topics: ["atoms", "flow"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "fluorescence",
    path: "/fluorescence",
    topics: ["atoms", "chemistry", "light"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "zircon", path: "/zircon", topics: ["atoms", "earth"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "flamecolour",
    path: "/flamecolour",
    topics: ["chemistry", "atoms", "light"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "catalyst", path: "/catalyst", topics: ["chemistry", "technique"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "polarwater",
    path: "/polarwater",
    topics: ["chemistry", "electricity"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "lechatelier",
    path: "/lechatelier",
    topics: ["chemistry", "equilibrium"],
    lessons: ["first_order", "numerics"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "crystalgrow",
    path: "/crystalgrow",
    topics: ["chemistry", "earth"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "fireflame",
    path: "/fireflame",
    topics: ["chemistry", "heat", "flow"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "consonance",
    path: "/consonance",
    topics: ["sound", "perception"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "ultrasound",
    path: "/ultrasound",
    topics: ["sound", "life", "technique"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "soundlift", path: "/soundlift", topics: ["sound", "equilibrium"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "whalesong", path: "/whalesong", topics: ["sound", "earth"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "radio",
    path: "/radio",
    topics: ["oscillation", "electricity"],
    lessons: ["second_order"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "footbridge",
    path: "/footbridge",
    topics: ["oscillation", "technique", "chance"],
    lessons: ["second_order", "numerics"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "rolling",
    path: "/rolling",
    topics: ["oscillation", "flow"],
    lessons: ["second_order", "eigenvalues", "numerics"],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "twist", path: "/twist", topics: ["angular_momentum", "energy"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "yoyo",
    path: "/yoyo",
    topics: ["angular_momentum", "energy", "momentum"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "explorer",
    path: "/explorer",
    topics: ["angular_momentum", "technique"],
    lessons: ["first_order"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "ropewalk",
    path: "/ropewalk",
    topics: ["equilibrium", "life"],
    lessons: ["second_order"],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "dam",
    path: "/dam",
    topics: ["equilibrium", "flow", "technique"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "quicksand",
    path: "/quicksand",
    topics: ["equilibrium", "earth", "flow"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  { exhibit: "mobile", path: "/mobile", topics: ["equilibrium", "geometry"], lessons: [], since: EIGHTEENTH_SERIES },
  { exhibit: "cricket", path: "/cricket", topics: ["life", "heat", "sound"], lessons: [], since: EIGHTEENTH_SERIES },
  {
    exhibit: "eyesteps",
    path: "/eyesteps",
    topics: ["life", "information", "chance"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "vessels",
    path: "/vessels",
    topics: ["life", "flow"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "hammer",
    path: "/hammer",
    topics: ["momentum", "technique"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  {
    exhibit: "tugofwar",
    path: "/tugofwar",
    topics: ["momentum", "energy"],
    lessons: [],
    since: EIGHTEENTH_SERIES,
  },
  // The nineteenth series: from NINETEENTH_SERIES on.
  {
    exhibit: "dyecolour",
    path: "/dyecolour",
    topics: ["chemistry", "light", "atoms"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "browning",
    path: "/browning",
    topics: ["chemistry", "life"],
    lessons: ["first_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "whitering",
    path: "/whitering",
    topics: ["chemistry", "heat", "chance"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "cabbage", path: "/cabbage", topics: ["chemistry", "light"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "fuelcell",
    path: "/fuelcell",
    topics: ["chemistry", "electricity", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "concrete",
    path: "/concrete",
    topics: ["chemistry", "heat", "technique"],
    lessons: ["numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "surface",
    path: "/surface",
    topics: ["chemistry", "energy"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "mirrormolecule",
    path: "/mirrormolecule",
    topics: ["chemistry", "life", "geometry"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "hybrid",
    path: "/hybrid",
    topics: ["perception", "light"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "changeblind",
    path: "/changeblind",
    topics: ["perception", "information"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "twopoint",
    path: "/twopoint",
    topics: ["perception", "life"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "misjudge",
    path: "/misjudge",
    topics: ["perception", "geometry"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "fovea",
    path: "/fovea",
    topics: ["perception", "information"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "tapping", path: "/tapping", topics: ["perception", "sound"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "metamer",
    path: "/metamer",
    topics: ["perception", "light", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "daylength",
    path: "/daylength",
    topics: ["angular_momentum", "earth"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "helicopter",
    path: "/helicopter",
    topics: ["angular_momentum", "technique", "flow"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "disc",
    path: "/disc",
    topics: ["angular_momentum", "space"],
    lessons: ["numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "countersteer",
    path: "/countersteer",
    topics: ["angular_momentum", "momentum", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "spiralpass",
    path: "/spiralpass",
    topics: ["angular_momentum", "flow", "momentum"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "spindryer",
    path: "/spindryer",
    topics: ["angular_momentum", "technique"],
    lessons: ["second_order", "numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "spinner",
    path: "/spinner",
    topics: ["angular_momentum", "energy"],
    lessons: ["first_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "electronmicroscope",
    path: "/electronmicroscope",
    topics: ["atoms", "light", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "stm",
    path: "/stm",
    topics: ["atoms", "technique", "electricity"],
    lessons: ["numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "twoways",
    path: "/twoways",
    topics: ["atoms", "light", "information"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "lasercooling",
    path: "/lasercooling",
    topics: ["atoms", "light", "momentum"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "geiger", path: "/geiger", topics: ["atoms", "chance"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "neutrino",
    path: "/neutrino",
    topics: ["atoms", "space", "chance"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "led",
    path: "/led",
    topics: ["atoms", "electricity", "light"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "loudspeaker",
    path: "/loudspeaker",
    topics: ["electricity", "sound", "oscillation"],
    lessons: ["second_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "inrush",
    path: "/inrush",
    topics: ["electricity", "heat", "light"],
    lessons: ["first_order", "numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "straingauge",
    path: "/straingauge",
    topics: ["electricity", "technique", "equilibrium"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "rfid",
    path: "/rfid",
    topics: ["electricity", "information", "technique"],
    lessons: ["second_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "lightningrod",
    path: "/lightningrod",
    topics: ["electricity", "earth"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "maglev",
    path: "/maglev",
    topics: ["electricity", "momentum", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "hall",
    path: "/hall",
    topics: ["electricity", "atoms", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "copier",
    path: "/copier",
    topics: ["electricity", "technique", "chance"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "heliumvoice",
    path: "/heliumvoice",
    topics: ["sound", "life"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "clarinet", path: "/clarinet", topics: ["sound", "oscillation"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "bowedstring",
    path: "/bowedstring",
    topics: ["sound", "oscillation"],
    lessons: ["numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "churchbell",
    path: "/churchbell",
    topics: ["sound", "perception"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "noisewall",
    path: "/noisewall",
    topics: ["sound", "light", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "leaf",
    path: "/leaf",
    topics: ["life", "light", "chemistry"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "shrew",
    path: "/shrew",
    topics: ["life", "heat", "energy"],
    lessons: ["first_order"],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "gecko", path: "/gecko", topics: ["life", "atoms", "equilibrium"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "islands",
    path: "/islands",
    topics: ["life", "chance", "earth"],
    lessons: ["first_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "antibody",
    path: "/antibody",
    topics: ["life", "chance", "information"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "firefly",
    path: "/firefly",
    topics: ["life", "oscillation", "light"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "folding",
    path: "/folding",
    topics: ["life", "chemistry", "chance"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "epicycles",
    path: "/epicycles",
    topics: ["information", "geometry", "oscillation"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "qrcode",
    path: "/qrcode",
    topics: ["information", "geometry", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "padlock", path: "/padlock", topics: ["information"], lessons: [], since: NINETEENTH_SERIES },
  { exhibit: "vote", path: "/vote", topics: ["information", "chance"], lessons: [], since: NINETEENTH_SERIES },
  { exhibit: "sampling", path: "/sampling", topics: ["information", "sound"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "grover",
    path: "/grover",
    topics: ["information", "atoms"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "bandit", path: "/bandit", topics: ["information", "chance"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "fundy",
    path: "/fundy",
    topics: ["oscillation", "earth", "flow"],
    lessons: ["second_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "baseisolation",
    path: "/baseisolation",
    topics: ["oscillation", "technique", "earth"],
    lessons: ["second_order", "two_mass"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "ticking",
    path: "/ticking",
    topics: ["oscillation", "electricity", "life"],
    lessons: ["first_order", "second_order", "numerics"],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "swell", path: "/swell", topics: ["oscillation", "flow"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "parachute",
    path: "/parachute",
    topics: ["momentum", "flow"],
    lessons: ["first_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "jetengine",
    path: "/jetengine",
    topics: ["momentum", "technique", "flow"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "eggcatch",
    path: "/eggcatch",
    topics: ["momentum", "energy"],
    lessons: ["second_order"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "asteroid",
    path: "/asteroid",
    topics: ["momentum", "space"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "igloo",
    path: "/igloo",
    topics: ["heat", "technique", "earth"],
    lessons: ["first_order"],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "wetbulb", path: "/wetbulb", topics: ["heat", "life"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "inductionhob",
    path: "/inductionhob",
    topics: ["heat", "electricity", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "heatpipe",
    path: "/heatpipe",
    topics: ["heat", "flow", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "towershape",
    path: "/towershape",
    topics: ["equilibrium", "geometry", "technique"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "suspension",
    path: "/suspension",
    topics: ["equilibrium", "geometry"],
    lessons: ["second_order"],
    since: NINETEENTH_SERIES,
  },
  { exhibit: "forearm", path: "/forearm", topics: ["equilibrium", "life"], lessons: [], since: NINETEENTH_SERIES },
  {
    exhibit: "sunspots",
    path: "/sunspots",
    topics: ["space", "electricity", "oscillation"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "meander",
    path: "/meander",
    topics: ["earth", "flow", "geometry"],
    lessons: ["numerics"],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "wellwater",
    path: "/wellwater",
    topics: ["earth", "flow", "equilibrium"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  {
    exhibit: "foodenergy",
    path: "/foodenergy",
    topics: ["energy", "life", "heat"],
    lessons: [],
    since: NINETEENTH_SERIES,
  },
  // The twentieth series: from TWENTIETH_SERIES on.
  {
    exhibit: "frisbee",
    path: "/frisbee",
    topics: ["angular_momentum", "flow", "equilibrium"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "reactionwheel",
    path: "/reactionwheel",
    topics: ["angular_momentum", "space", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "stoneskip",
    path: "/stoneskip",
    topics: ["momentum", "angular_momentum", "flow"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "curling",
    path: "/curling",
    topics: ["angular_momentum", "momentum", "heat"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "cueball",
    path: "/cueball",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "freekick",
    path: "/freekick",
    topics: ["flow", "angular_momentum", "momentum"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "mapleseed",
    path: "/mapleseed",
    topics: ["life", "flow", "angular_momentum"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "souprace",
    path: "/souprace",
    topics: ["angular_momentum", "energy"],
    lessons: ["laplace"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "chimneyfall",
    path: "/chimneyfall",
    topics: ["angular_momentum", "equilibrium", "technique"],
    lessons: ["second_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "shipgyro",
    path: "/shipgyro",
    topics: ["angular_momentum", "oscillation", "technique"],
    lessons: ["second_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "colourblind",
    path: "/colourblind",
    topics: ["perception", "life", "light"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "darkadapt",
    path: "/darkadapt",
    topics: ["perception", "light", "chemistry"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "flashlag",
    path: "/flashlag",
    topics: ["perception", "chance"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "missingtone",
    path: "/missingtone",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "magiceye",
    path: "/magiceye",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "neckercube",
    path: "/neckercube",
    topics: ["perception", "chance"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "sevendigits",
    path: "/sevendigits",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "flicker",
    path: "/flicker",
    topics: ["perception", "light", "technique"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "machbands",
    path: "/machbands",
    topics: ["perception", "life", "light"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "cocktail",
    path: "/cocktail",
    topics: ["sound", "perception", "life"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "ladder",
    path: "/ladder",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "crane",
    path: "/crane",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "dome",
    path: "/dome",
    topics: ["equilibrium", "geometry", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "balloon",
    path: "/balloon",
    topics: ["equilibrium", "heat", "flow"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "crown",
    path: "/crown",
    topics: ["equilibrium", "flow", "chemistry"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "boatlift",
    path: "/boatlift",
    topics: ["equilibrium", "technique", "flow"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "treewind",
    path: "/treewind",
    topics: ["equilibrium", "life", "flow"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "standup",
    path: "/standup",
    topics: ["equilibrium", "life"],
    lessons: ["second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "silo",
    path: "/silo",
    topics: ["equilibrium", "technique", "earth"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "pisa",
    path: "/pisa",
    topics: ["equilibrium", "earth"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "cochlea",
    path: "/cochlea",
    topics: ["sound", "life", "perception"],
    lessons: ["second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "fluteholes",
    path: "/fluteholes",
    topics: ["sound", "technique"],
    lessons: ["second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "pistolshrimp",
    path: "/pistolshrimp",
    topics: ["sound", "flow", "life"],
    lessons: ["second_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "vinyl",
    path: "/vinyl",
    topics: ["sound", "technique", "information"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "soundbeam",
    path: "/soundbeam",
    topics: ["sound", "technique", "oscillation"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "nightsound",
    path: "/nightsound",
    topics: ["sound", "heat", "earth"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "singingsand",
    path: "/singingsand",
    topics: ["sound", "earth", "oscillation"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "pianostretch",
    path: "/pianostretch",
    topics: ["sound", "oscillation", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "whipcrack",
    path: "/whipcrack",
    topics: ["sound", "momentum", "energy"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "analemma",
    path: "/analemma",
    topics: ["space", "geometry", "earth"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "moonlanding",
    path: "/moonlanding",
    topics: ["space", "momentum", "energy"],
    lessons: ["first_order", "second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "heatshield",
    path: "/heatshield",
    topics: ["space", "heat", "flow"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "geostation",
    path: "/geostation",
    topics: ["space", "technique", "information"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "spaceelevator",
    path: "/spaceelevator",
    topics: ["space", "equilibrium", "technique"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "spacejunk",
    path: "/spacejunk",
    topics: ["space", "chance"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "aurora",
    path: "/aurora",
    topics: ["space", "atoms", "light"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "whitedwarf",
    path: "/whitedwarf",
    topics: ["space", "atoms", "equilibrium"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "redmoon",
    path: "/redmoon",
    topics: ["space", "light", "earth"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "radiodish",
    path: "/radiodish",
    topics: ["space", "technique", "light"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "diaper",
    path: "/diaper",
    topics: ["chemistry", "life"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "superglue",
    path: "/superglue",
    topics: ["chemistry", "atoms"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "darkroom",
    path: "/darkroom",
    topics: ["chemistry", "light", "information"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "steel",
    path: "/steel",
    topics: ["chemistry", "technique", "heat"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "chocolate",
    path: "/chocolate",
    topics: ["chemistry", "heat"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "oceanacid",
    path: "/oceanacid",
    topics: ["chemistry", "earth", "life"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "softener",
    path: "/softener",
    topics: ["chemistry", "technique", "life"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "solder",
    path: "/solder",
    topics: ["chemistry", "heat", "technique"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "haircurl",
    path: "/haircurl",
    topics: ["chemistry", "life"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "vulcanise",
    path: "/vulcanise",
    topics: ["chemistry", "technique", "energy"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "boatwalk",
    path: "/boatwalk",
    topics: ["momentum", "equilibrium"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "firehose",
    path: "/firehose",
    topics: ["momentum", "flow", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "pelton",
    path: "/pelton",
    topics: ["momentum", "technique", "energy"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "forceplate",
    path: "/forceplate",
    topics: ["momentum", "life"],
    lessons: ["numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "climbingrope",
    path: "/climbingrope",
    topics: ["momentum", "energy", "technique"],
    lessons: ["second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "iondrive",
    path: "/iondrive",
    topics: ["space", "momentum", "electricity"],
    lessons: ["first_order", "second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "rightangle",
    path: "/rightangle",
    topics: ["momentum", "geometry"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "popcorn",
    path: "/popcorn",
    topics: ["heat", "energy", "life"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "fogmirror",
    path: "/fogmirror",
    topics: ["heat", "life", "earth"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "thermalbridge",
    path: "/thermalbridge",
    topics: ["heat", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "pressurecooker",
    path: "/pressurecooker",
    topics: ["heat", "chemistry", "technique"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "penguins",
    path: "/penguins",
    topics: ["heat", "life", "equilibrium"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "claycooler",
    path: "/claycooler",
    topics: ["heat", "technique", "life"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "chimneydraft",
    path: "/chimneydraft",
    topics: ["heat", "flow", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "lakefreeze",
    path: "/lakefreeze",
    topics: ["heat", "earth", "life"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "smokealarm",
    path: "/smokealarm",
    topics: ["atoms", "technique", "light"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "xraytube",
    path: "/xraytube",
    topics: ["atoms", "light", "technique"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "condensate",
    path: "/condensate",
    topics: ["atoms", "heat", "chance"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "compton",
    path: "/compton",
    topics: ["atoms", "light", "momentum"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "betadecay",
    path: "/betadecay",
    topics: ["atoms", "energy", "chance"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "oklo",
    path: "/oklo",
    topics: ["atoms", "earth", "chance"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "domains",
    path: "/domains",
    topics: ["atoms", "electricity", "chance"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "quantumdice",
    path: "/quantumdice",
    topics: ["atoms", "chance", "information"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "seismometer",
    path: "/seismometer",
    topics: ["oscillation", "earth", "technique"],
    lessons: ["second_order", "laplace"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "flutter",
    path: "/flutter",
    topics: ["oscillation", "flow", "technique"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "shockabsorber",
    path: "/shockabsorber",
    topics: ["oscillation", "technique"],
    lessons: ["second_order", "two_mass"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "coffeespill",
    path: "/coffeespill",
    topics: ["oscillation", "flow"],
    lessons: ["second_order", "laplace"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "gravitypendulum",
    path: "/gravitypendulum",
    topics: ["oscillation", "earth"],
    lessons: ["second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "fmradio",
    path: "/fmradio",
    topics: ["oscillation", "information", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "pagerank",
    path: "/pagerank",
    topics: ["information", "chance"],
    lessons: ["eigenvalues"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "editdistance",
    path: "/editdistance",
    topics: ["information", "life"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "rcd",
    path: "/rcd",
    topics: ["electricity", "technique", "life"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "defib",
    path: "/defib",
    topics: ["electricity", "life", "energy"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "countercurrent",
    path: "/countercurrent",
    topics: ["life", "heat", "flow"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "vformation",
    path: "/vformation",
    topics: ["life", "flow", "energy"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "dunes",
    path: "/dunes",
    topics: ["earth", "flow"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "foehn",
    path: "/foehn",
    topics: ["earth", "heat", "energy"],
    lessons: ["first_order", "numerics"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "bayestest",
    path: "/bayestest",
    topics: ["chance", "life", "information"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "ruin",
    path: "/ruin",
    topics: ["chance", "information"],
    lessons: ["second_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "ketchup",
    path: "/ketchup",
    topics: ["flow", "chemistry"],
    lessons: ["first_order"],
    since: TWENTIETH_SERIES,
  },
  {
    exhibit: "knots",
    path: "/knots",
    topics: ["geometry", "equilibrium", "technique"],
    lessons: [],
    since: TWENTIETH_SERIES,
  },
  // The twenty-first series: from TWENTYFIRST_SERIES on.
  {
    exhibit: "fingerball",
    path: "/fingerball",
    topics: ["angular_momentum", "equilibrium"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "somersault",
    path: "/somersault",
    topics: ["angular_momentum", "energy"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "wheelie",
    path: "/wheelie",
    topics: ["angular_momentum", "momentum", "technique"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "earthbulge",
    path: "/earthbulge",
    topics: ["angular_momentum", "earth", "space"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "einsteindehaas",
    path: "/einsteindehaas",
    topics: ["angular_momentum", "atoms", "electricity"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "bowlinghook",
    path: "/bowlinghook",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "tetherball",
    path: "/tetherball",
    topics: ["angular_momentum", "energy"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "spinlaunch",
    path: "/spinlaunch",
    topics: ["space", "energy", "angular_momentum"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "despin",
    path: "/despin",
    topics: ["angular_momentum", "space", "momentum"],
    lessons: ["numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "toast",
    path: "/toast",
    topics: ["angular_momentum", "chance"],
    lessons: ["numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "bikedynamo",
    path: "/bikedynamo",
    topics: ["electricity", "angular_momentum", "energy"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "rubblepile",
    path: "/rubblepile",
    topics: ["space", "angular_momentum"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "sunsync",
    path: "/sunsync",
    topics: ["space", "angular_momentum", "earth"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "falseclimb",
    path: "/falseclimb",
    topics: ["perception", "momentum", "equilibrium"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "soundflash",
    path: "/soundflash",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "sizeweight",
    path: "/sizeweight",
    topics: ["perception", "equilibrium"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "findred",
    path: "/findred",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "contrastchart",
    path: "/contrastchart",
    topics: ["perception", "light"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "barberpole",
    path: "/barberpole",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "illusorytriangle",
    path: "/illusorytriangle",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "mentalrotation",
    path: "/mentalrotation",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "tonethroughnoise",
    path: "/tonethroughnoise",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "thedress",
    path: "/thedress",
    topics: ["perception", "light"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "trackballs",
    path: "/trackballs",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "rulerdrop",
    path: "/rulerdrop",
    topics: ["perception", "momentum"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "equalloud",
    path: "/equalloud",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "chilli",
    path: "/chilli",
    topics: ["chemistry", "perception", "heat"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "streetpainting",
    path: "/streetpainting",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "dimmer",
    path: "/dimmer",
    topics: ["electricity", "light", "oscillation"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "birdwire",
    path: "/birdwire",
    topics: ["electricity", "life"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "electriceel",
    path: "/electriceel",
    topics: ["electricity", "life"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "aluminium",
    path: "/aluminium",
    topics: ["chemistry", "electricity", "energy"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "flashcharge",
    path: "/flashcharge",
    topics: ["electricity", "energy", "light"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "teslacoil",
    path: "/teslacoil",
    topics: ["electricity", "oscillation"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "guitarpickup",
    path: "/guitarpickup",
    topics: ["sound", "electricity"],
    lessons: ["eigenvalues"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "cableecho",
    path: "/cableecho",
    topics: ["electricity", "oscillation", "technique"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "recuperation",
    path: "/recuperation",
    topics: ["energy", "electricity", "momentum"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "thermocouple",
    path: "/thermocouple",
    topics: ["heat", "electricity"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "piezolighter",
    path: "/piezolighter",
    topics: ["electricity", "technique", "energy"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "dram",
    path: "/dram",
    topics: ["information", "electricity"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "solarstorm",
    path: "/solarstorm",
    topics: ["space", "electricity", "earth"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "ionwind",
    path: "/ionwind",
    topics: ["electricity", "flow", "momentum"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "implant",
    path: "/implant",
    topics: ["sound", "electricity", "perception"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "timpani",
    path: "/timpani",
    topics: ["sound", "oscillation", "flow"],
    lessons: ["eigenvalues"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "gong",
    path: "/gong",
    topics: ["sound", "oscillation", "energy"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "aeolian",
    path: "/aeolian",
    topics: ["sound", "flow", "oscillation"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "lakeice",
    path: "/lakeice",
    topics: ["sound", "earth", "oscillation"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "bloodflow",
    path: "/bloodflow",
    topics: ["sound", "life", "flow"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "singersformant",
    path: "/singersformant",
    topics: ["sound", "perception"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "dtmf",
    path: "/dtmf",
    topics: ["information", "sound"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "stereo",
    path: "/stereo",
    topics: ["sound", "perception", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "megaphone",
    path: "/megaphone",
    topics: ["sound", "technique", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "knucklecrack",
    path: "/knucklecrack",
    topics: ["sound", "life", "flow"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "chalksqueak",
    path: "/chalksqueak",
    topics: ["sound", "oscillation", "equilibrium"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "goldilocks",
    path: "/goldilocks",
    topics: ["space", "heat", "earth"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "goldorigin",
    path: "/goldorigin",
    topics: ["atoms", "space", "chemistry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "io",
    path: "/io",
    topics: ["space", "heat", "earth"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "docking",
    path: "/docking",
    topics: ["space", "momentum", "energy"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "adaptivemirror",
    path: "/adaptivemirror",
    topics: ["space", "light", "technique"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "startrails",
    path: "/startrails",
    topics: ["space", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "leapyear",
    path: "/leapyear",
    topics: ["space", "information"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "neptune",
    path: "/neptune",
    topics: ["space", "angular_momentum", "information"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "airless",
    path: "/airless",
    topics: ["space", "heat", "chance"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "seiche",
    path: "/seiche",
    topics: ["oscillation", "flow", "earth"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "cycloidpendulum",
    path: "/cycloidpendulum",
    topics: ["oscillation", "geometry", "technique"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "weighearth",
    path: "/weighearth",
    topics: ["oscillation", "earth", "equilibrium"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "glugging",
    path: "/glugging",
    topics: ["flow", "oscillation", "sound"],
    lessons: ["second_order", "first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "candlesync",
    path: "/candlesync",
    topics: ["heat", "oscillation", "flow"],
    lessons: ["numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "carbondioxide",
    path: "/carbondioxide",
    topics: ["atoms", "oscillation", "heat"],
    lessons: ["second_order", "two_mass"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "jetlag",
    path: "/jetlag",
    topics: ["life", "oscillation", "light"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "elnino",
    path: "/elnino",
    topics: ["earth", "oscillation", "heat"],
    lessons: ["numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "franckhertz",
    path: "/franckhertz",
    topics: ["atoms", "electricity", "energy"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "decaychain",
    path: "/decaychain",
    topics: ["atoms", "chance", "earth"],
    lessons: ["first_order", "eigenvalues"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "teleportation",
    path: "/teleportation",
    topics: ["atoms", "information"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "melting",
    path: "/melting",
    topics: ["atoms", "heat", "geometry"],
    lessons: ["numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "bubbleraft",
    path: "/bubbleraft",
    topics: ["atoms", "geometry", "technique"],
    lessons: ["numerics", "first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "windowglass",
    path: "/windowglass",
    topics: ["atoms", "heat", "chemistry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "maxwelldemon",
    path: "/maxwelldemon",
    topics: ["information", "heat", "energy"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "banana",
    path: "/banana",
    topics: ["atoms", "life", "chance"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "mayonnaise",
    path: "/mayonnaise",
    topics: ["chemistry", "geometry", "flow"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "jelly",
    path: "/jelly",
    topics: ["chemistry", "heat", "atoms"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "matchstick",
    path: "/matchstick",
    topics: ["chemistry", "heat", "technique"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "seawater",
    path: "/seawater",
    topics: ["chemistry", "energy", "flow"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "wineglass",
    path: "/wineglass",
    topics: ["flow", "chemistry", "heat"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "silver",
    path: "/silver",
    topics: ["chemistry", "electricity"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "activecarbon",
    path: "/activecarbon",
    topics: ["chemistry", "geometry", "atoms"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "dryice",
    path: "/dryice",
    topics: ["chemistry", "heat", "atoms"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "carballoon",
    path: "/carballoon",
    topics: ["momentum", "flow", "equilibrium"],
    lessons: ["second_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "fanboat",
    path: "/fanboat",
    topics: ["momentum", "flow"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "waterhammer",
    path: "/waterhammer",
    topics: ["flow", "momentum", "technique"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "buswait",
    path: "/buswait",
    topics: ["chance"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "planeholes",
    path: "/planeholes",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "forecast",
    path: "/forecast",
    topics: ["earth", "chance", "information"],
    lessons: ["numerics"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "cardhouse",
    path: "/cardhouse",
    topics: ["equilibrium", "geometry"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "picturenails",
    path: "/picturenails",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "parking",
    path: "/parking",
    topics: ["geometry", "technique"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "hattile",
    path: "/hattile",
    topics: ["geometry", "information"],
    lessons: ["eigenvalues"],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "secretshare",
    path: "/secretshare",
    topics: ["information", "geometry", "chance"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "tictactoe",
    path: "/tictactoe",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYFIRST_SERIES,
  },
  {
    exhibit: "fridgeopen",
    path: "/fridgeopen",
    topics: ["heat", "energy"],
    lessons: ["first_order"],
    since: TWENTYFIRST_SERIES,
  },
  // The twenty-second series: from TWENTYSECOND_SERIES on.
  {
    exhibit: "hammerthrow",
    path: "/hammerthrow",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "gyrocar",
    path: "/gyrocar",
    topics: ["angular_momentum", "technique", "equilibrium"],
    lessons: ["second_order", "eigenvalues", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "railwheel",
    path: "/railwheel",
    topics: ["geometry", "technique", "oscillation"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "hurricane",
    path: "/hurricane",
    topics: ["angular_momentum", "earth", "heat"],
    lessons: ["second_order", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "golfswing",
    path: "/golfswing",
    topics: ["angular_momentum", "momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "superball",
    path: "/superball",
    topics: ["momentum", "angular_momentum"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "sprinkler",
    path: "/sprinkler",
    topics: ["flow", "momentum", "angular_momentum"],
    lessons: ["first_order", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "spinhabitat",
    path: "/spinhabitat",
    topics: ["angular_momentum", "space", "perception"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "eggspin",
    path: "/eggspin",
    topics: ["angular_momentum", "energy", "flow"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "steppermotor",
    path: "/steppermotor",
    topics: ["electricity", "technique", "angular_momentum"],
    lessons: ["second_order", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "cyclotron",
    path: "/cyclotron",
    topics: ["atoms", "electricity", "angular_momentum"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "perihelion",
    path: "/perihelion",
    topics: ["space", "angular_momentum", "geometry"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "dizzy",
    path: "/dizzy",
    topics: ["perception", "angular_momentum", "flow"],
    lessons: ["first_order", "second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "moonillusion",
    path: "/moonillusion",
    topics: ["perception", "space"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "ventriloquist",
    path: "/ventriloquist",
    topics: ["perception", "sound", "chance"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "attentionblink",
    path: "/attentionblink",
    topics: ["perception", "information"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "crowding",
    path: "/crowding",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "pointwalker",
    path: "/pointwalker",
    topics: ["perception", "life"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "driftillusion",
    path: "/driftillusion",
    topics: ["perception", "light"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "troxler",
    path: "/troxler",
    topics: ["perception", "light"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "forgetting",
    path: "/forgetting",
    topics: ["perception", "information", "life"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "twostreams",
    path: "/twostreams",
    topics: ["perception", "sound", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "motionsilence",
    path: "/motionsilence",
    topics: ["perception", "light"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "glancecount",
    path: "/glancecount",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "hearingage",
    path: "/hearingage",
    topics: ["perception", "sound", "life"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "precedence",
    path: "/precedence",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "followinggaze",
    path: "/followinggaze",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "staircaseswitch",
    path: "/staircaseswitch",
    topics: ["electricity", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "fuse",
    path: "/fuse",
    topics: ["electricity", "heat"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "stepvoltage",
    path: "/stepvoltage",
    topics: ["electricity", "earth", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "electroplating",
    path: "/electroplating",
    topics: ["chemistry", "electricity"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "supercapacitor",
    path: "/supercapacitor",
    topics: ["electricity", "energy", "chemistry"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "tubelight",
    path: "/tubelight",
    topics: ["electricity", "atoms", "light"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "microphone",
    path: "/microphone",
    topics: ["sound", "electricity"],
    lessons: ["second_order", "first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "wifihole",
    path: "/wifihole",
    topics: ["electricity", "oscillation", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "doorbell",
    path: "/doorbell",
    topics: ["electricity", "sound", "oscillation"],
    lessons: ["first_order", "second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "threephase",
    path: "/threephase",
    topics: ["electricity", "oscillation", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "peltier",
    path: "/peltier",
    topics: ["heat", "electricity", "energy"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "flashmemory",
    path: "/flashmemory",
    topics: ["information", "atoms", "electricity"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "harddisk",
    path: "/harddisk",
    topics: ["information", "electricity", "technique"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "welding",
    path: "/welding",
    topics: ["heat", "electricity", "technique"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "ecg",
    path: "/ecg",
    topics: ["life", "electricity", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "frets",
    path: "/frets",
    topics: ["sound", "geometry"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "trumpet",
    path: "/trumpet",
    topics: ["sound", "oscillation"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "kettlewhistle",
    path: "/kettlewhistle",
    topics: ["sound", "flow", "oscillation"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "kettlesong",
    path: "/kettlesong",
    topics: ["sound", "heat", "flow"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "stethoscope",
    path: "/stethoscope",
    topics: ["sound", "life", "technique"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "echosounder",
    path: "/echosounder",
    topics: ["sound", "earth", "technique"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "overtonesing",
    path: "/overtonesing",
    topics: ["sound", "oscillation"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "pitchfinder",
    path: "/pitchfinder",
    topics: ["sound", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "glassbreak",
    path: "/glassbreak",
    topics: ["sound", "oscillation", "energy"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "cupphone",
    path: "/cupphone",
    topics: ["sound", "oscillation"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "krakatoa",
    path: "/krakatoa",
    topics: ["sound", "earth", "space"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "rulerbuzz",
    path: "/rulerbuzz",
    topics: ["oscillation", "sound"],
    lessons: ["eigenvalues", "second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "drake",
    path: "/drake",
    topics: ["space", "chance", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "cosmicglow",
    path: "/cosmicglow",
    topics: ["space", "light", "heat"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "moonresonance",
    path: "/moonresonance",
    topics: ["space", "oscillation", "angular_momentum"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "oberth",
    path: "/oberth",
    topics: ["space", "energy", "momentum"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "starcover",
    path: "/starcover",
    topics: ["space", "geometry", "light"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  { exhibit: "easter", path: "/easter", topics: ["information", "space"], lessons: [], since: TWENTYSECOND_SERIES },
  {
    exhibit: "moonmirror",
    path: "/moonmirror",
    topics: ["space", "light", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "gravitytunnel",
    path: "/gravitytunnel",
    topics: ["oscillation", "earth", "space"],
    lessons: ["second_order", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "neutronstar",
    path: "/neutronstar",
    topics: ["space", "atoms", "equilibrium"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "wavepower",
    path: "/wavepower",
    topics: ["energy", "oscillation", "earth"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "trampoline",
    path: "/trampoline",
    topics: ["energy", "oscillation", "momentum"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "watchbalance",
    path: "/watchbalance",
    topics: ["oscillation", "technique", "angular_momentum"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "flag",
    path: "/flag",
    topics: ["flow", "oscillation"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "fpu",
    path: "/fpu",
    topics: ["oscillation", "energy", "information"],
    lessons: ["two_mass", "eigenvalues", "numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "soliton",
    path: "/soliton",
    topics: ["flow", "oscillation"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "cicadas",
    path: "/cicadas",
    topics: ["life", "chance", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "moseley",
    path: "/moseley",
    topics: ["atoms", "light", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "zeeman",
    path: "/zeeman",
    topics: ["atoms", "space", "light"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "quantumzeno",
    path: "/quantumzeno",
    topics: ["atoms", "chance"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "condensing",
    path: "/condensing",
    topics: ["atoms", "heat", "chemistry"],
    lessons: ["numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "gasthermometer",
    path: "/gasthermometer",
    topics: ["heat", "atoms", "momentum"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "diamond",
    path: "/diamond",
    topics: ["atoms", "chemistry", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "gasspeeds",
    path: "/gasspeeds",
    topics: ["atoms", "heat", "chance"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "heavywater",
    path: "/heavywater",
    topics: ["atoms", "chemistry", "equilibrium"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "iodineclock",
    path: "/iodineclock",
    topics: ["chemistry", "oscillation"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "bakingpowder",
    path: "/bakingpowder",
    topics: ["chemistry", "heat", "flow"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "indigo",
    path: "/indigo",
    topics: ["chemistry", "light"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "handwarmer",
    path: "/handwarmer",
    topics: ["chemistry", "heat"],
    lessons: ["numerics", "first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "beerfoam",
    path: "/beerfoam",
    topics: ["chemistry", "chance", "flow"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "coffeering",
    path: "/coffeering",
    topics: ["flow", "chemistry", "geometry"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "decaf",
    path: "/decaf",
    topics: ["chemistry", "heat", "flow"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "supercooling",
    path: "/supercooling",
    topics: ["heat", "chemistry", "atoms"],
    lessons: ["first_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "whichthread",
    path: "/whichthread",
    topics: ["momentum", "equilibrium"],
    lessons: ["second_order"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "highjump",
    path: "/highjump",
    topics: ["equilibrium", "geometry", "momentum"],
    lessons: ["numerics"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "juggling",
    path: "/juggling",
    topics: ["momentum", "information", "oscillation"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "hundredprisoners",
    path: "/hundredprisoners",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  { exhibit: "simpson", path: "/simpson", topics: ["chance", "information"], lessons: [], since: TWENTYSECOND_SERIES },
  {
    exhibit: "lottery",
    path: "/lottery",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "twelvecoins",
    path: "/twelvecoins",
    topics: ["information", "equilibrium"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "clothesline",
    path: "/clothesline",
    topics: ["equilibrium", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "sofa",
    path: "/sofa",
    topics: ["geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  { exhibit: "coastline", path: "/coastline", topics: ["geometry", "earth"], lessons: [], since: TWENTYSECOND_SERIES },
  {
    exhibit: "routefinder",
    path: "/routefinder",
    topics: ["information", "geometry"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "zeroknowledge",
    path: "/zeroknowledge",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "mirrorswap",
    path: "/mirrorswap",
    topics: ["light", "geometry", "perception"],
    lessons: ["eigenvalues"],
    since: TWENTYSECOND_SERIES,
  },
  {
    exhibit: "shipwake",
    path: "/shipwake",
    topics: ["flow", "geometry", "oscillation"],
    lessons: [],
    since: TWENTYSECOND_SERIES,
  },
  // The twenty-third series: from TWENTYTHIRD_SERIES on.
  {
    exhibit: "gasgenerator",
    path: "/gasgenerator",
    topics: ["chemistry", "momentum"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "tyrepressure",
    path: "/tyrepressure",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bicyclegears",
    path: "/bicyclegears",
    topics: ["technique", "energy", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "electricfence",
    path: "/electricfence",
    topics: ["electricity", "life"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "cellsize",
    path: "/cellsize",
    topics: ["life", "chemistry", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "karate",
    path: "/karate",
    topics: ["momentum", "equilibrium"],
    lessons: ["second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "concerthall",
    path: "/concerthall",
    topics: ["sound", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bolas",
    path: "/bolas",
    topics: ["angular_momentum", "energy"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "oceancurrent",
    path: "/oceancurrent",
    topics: ["earth", "flow", "heat"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "tesseract",
    path: "/tesseract",
    topics: ["geometry", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "sextant",
    path: "/sextant",
    topics: ["space", "geometry", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "databump",
    path: "/databump",
    topics: ["atoms", "chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "taxinumbers",
    path: "/taxinumbers",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "sunoven",
    path: "/sunoven",
    topics: ["energy", "heat", "light"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "rainwindow",
    path: "/rainwindow",
    topics: ["flow", "equilibrium"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "rollingshutter",
    path: "/rollingshutter",
    topics: ["information", "perception", "light"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "downjacket",
    path: "/downjacket",
    topics: ["heat", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "greenflash",
    path: "/greenflash",
    topics: ["light", "earth"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "blinkers",
    path: "/blinkers",
    topics: ["oscillation", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "missingpiece",
    path: "/missingpiece",
    topics: ["perception", "sound", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "plasticsort",
    path: "/plasticsort",
    topics: ["chemistry", "flow"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "tentpeg",
    path: "/tentpeg",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "stutterbrake",
    path: "/stutterbrake",
    topics: ["technique", "momentum"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bikecomputer",
    path: "/bikecomputer",
    topics: ["electricity", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "dnathread",
    path: "/dnathread",
    topics: ["life", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "conveyor",
    path: "/conveyor",
    topics: ["momentum", "energy"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "elephantcall",
    path: "/elephantcall",
    topics: ["sound", "life", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "leanoff",
    path: "/leanoff",
    topics: ["angular_momentum", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "landslide",
    path: "/landslide",
    topics: ["earth", "equilibrium"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "spacefill",
    path: "/spacefill",
    topics: ["geometry", "chemistry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "starspectrum",
    path: "/starspectrum",
    topics: ["space", "light", "atoms"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "squid",
    path: "/squid",
    topics: ["atoms", "electricity"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  { exhibit: "stpetersburg", path: "/stpetersburg", topics: ["chance"], lessons: [], since: TWENTYTHIRD_SERIES },
  {
    exhibit: "liftweight",
    path: "/liftweight",
    topics: ["energy", "equilibrium"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "soapboat",
    path: "/soapboat",
    topics: ["flow", "chemistry", "momentum"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "recommender",
    path: "/recommender",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "longrail",
    path: "/longrail",
    topics: ["heat", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "cdrainbow",
    path: "/cdrainbow",
    topics: ["light", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "ropewave",
    path: "/ropewave",
    topics: ["oscillation", "sound"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "invisibleink",
    path: "/invisibleink",
    topics: ["chemistry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  { exhibit: "ebbinghaus", path: "/ebbinghaus", topics: ["perception"], lessons: [], since: TWENTYTHIRD_SERIES },
  {
    exhibit: "canedge",
    path: "/canedge",
    topics: ["equilibrium", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "antikythera",
    path: "/antikythera",
    topics: ["technique", "information", "space"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "ignition",
    path: "/ignition",
    topics: ["electricity", "energy"],
    lessons: ["first_order", "second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "migrationbird",
    path: "/migrationbird",
    topics: ["life", "earth", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "spacethrow",
    path: "/spacethrow",
    topics: ["momentum", "space"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "thirdtone",
    path: "/thirdtone",
    topics: ["sound", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "wallrider",
    path: "/wallrider",
    topics: ["angular_momentum", "equilibrium"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "upwelling",
    path: "/upwelling",
    topics: ["earth", "flow"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "goldenratio",
    path: "/goldenratio",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "marsday",
    path: "/marsday",
    topics: ["space", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "photochrom",
    path: "/photochrom",
    topics: ["chemistry", "light"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bombtest",
    path: "/bombtest",
    topics: ["atoms", "light", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "chaosgame",
    path: "/chaosgame",
    topics: ["chance", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "coolingtower",
    path: "/coolingtower",
    topics: ["energy", "heat"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "topspin",
    path: "/topspin",
    topics: ["flow", "momentum", "angular_momentum"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "packets",
    path: "/packets",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "flamefridge",
    path: "/flamefridge",
    topics: ["heat", "energy"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "sunsetlate",
    path: "/sunsetlate",
    topics: ["light", "earth", "space"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "chimneyspiral",
    path: "/chimneyspiral",
    topics: ["oscillation", "technique"],
    lessons: ["second_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "cablestay",
    path: "/cablestay",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "flush",
    path: "/flush",
    topics: ["technique", "flow"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "overshootdot",
    path: "/overshootdot",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "smokefilter",
    path: "/smokefilter",
    topics: ["electricity", "chemistry"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hummingbird",
    path: "/hummingbird",
    topics: ["life", "flow", "energy"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "fleajump",
    path: "/fleajump",
    topics: ["life", "energy", "momentum"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "vocalfolds",
    path: "/vocalfolds",
    topics: ["sound", "life", "flow"],
    lessons: ["two_mass", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "faintsmell",
    path: "/faintsmell",
    topics: ["chemistry", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "chandler",
    path: "/chandler",
    topics: ["angular_momentum", "space", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "smog",
    path: "/smog",
    topics: ["earth", "chemistry", "light"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "origami",
    path: "/origami",
    topics: ["geometry", "space"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "expandingspace",
    path: "/expandingspace",
    topics: ["space", "light", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "countatoms",
    path: "/countatoms",
    topics: ["atoms", "chance", "chemistry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "smallworld",
    path: "/smallworld",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "tidalpower",
    path: "/tidalpower",
    topics: ["energy", "earth", "flow"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "submarine",
    path: "/submarine",
    topics: ["equilibrium", "flow"],
    lessons: ["second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "oilwave",
    path: "/oilwave",
    topics: ["flow", "chemistry", "oscillation"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "randomplayer",
    path: "/randomplayer",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "layerprint",
    path: "/layerprint",
    topics: ["technique", "geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "mpemba",
    path: "/mpemba",
    topics: ["heat", "chance"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "coolroof",
    path: "/coolroof",
    topics: ["light", "heat"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "stadiumwave",
    path: "/stadiumwave",
    topics: ["oscillation", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "fourdegrees",
    path: "/fourdegrees",
    topics: ["chemistry", "heat"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "antenna",
    path: "/antenna",
    topics: ["electricity", "light"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "waterstrider",
    path: "/waterstrider",
    topics: ["life", "equilibrium", "flow"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hailstone",
    path: "/hailstone",
    topics: ["momentum", "earth"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "pluckpoint",
    path: "/pluckpoint",
    topics: ["sound", "oscillation"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "vanishingdots",
    path: "/vanishingdots",
    topics: ["perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "centrifuge",
    path: "/centrifuge",
    topics: ["angular_momentum", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "snowball",
    path: "/snowball",
    topics: ["earth", "heat", "space"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "fastestslide",
    path: "/fastestslide",
    topics: ["geometry", "energy", "momentum"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "weighsun",
    path: "/weighsun",
    topics: ["space", "geometry"],
    lessons: ["second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "retainingwall",
    path: "/retainingwall",
    topics: ["equilibrium", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "curvedtrack",
    path: "/curvedtrack",
    topics: ["atoms", "momentum"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  { exhibit: "firstgirl", path: "/firstgirl", topics: ["chance", "life"], lessons: [], since: TWENTYTHIRD_SERIES },
  {
    exhibit: "hydrogenstore",
    path: "/hydrogenstore",
    topics: ["energy", "chemistry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "honeycoil",
    path: "/honeycoil",
    topics: ["flow", "oscillation"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "fingerprint",
    path: "/fingerprint",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "numberlock",
    path: "/numberlock",
    topics: ["technique", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "gaslimits",
    path: "/gaslimits",
    topics: ["chemistry", "technique"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "clingballoon",
    path: "/clingballoon",
    topics: ["electricity", "equilibrium"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hibernate",
    path: "/hibernate",
    topics: ["life", "heat", "energy"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "gaussgun",
    path: "/gaussgun",
    topics: ["momentum", "energy", "electricity"],
    lessons: ["second_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "heavywall",
    path: "/heavywall",
    topics: ["sound", "technique"],
    lessons: ["first_order", "two_mass"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "spraycan",
    path: "/spraycan",
    topics: ["heat", "chemistry"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "halo",
    path: "/halo",
    topics: ["light", "earth", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "weighinorbit",
    path: "/weighinorbit",
    topics: ["oscillation", "space"],
    lessons: ["second_order", "two_mass"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "knothold",
    path: "/knothold",
    topics: ["equilibrium", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "flettner",
    path: "/flettner",
    topics: ["angular_momentum", "flow"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "permafrost",
    path: "/permafrost",
    topics: ["earth", "heat"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "eulersolid",
    path: "/eulersolid",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hiddenplanet",
    path: "/hiddenplanet",
    topics: ["space", "light"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "magicmug",
    path: "/magicmug",
    topics: ["chemistry", "light", "heat"],
    lessons: ["first_order", "eigenvalues"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "splittune",
    path: "/splittune",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "ballbearing",
    path: "/ballbearing",
    topics: ["technique", "angular_momentum", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bandgap",
    path: "/bandgap",
    topics: ["atoms", "electricity", "light"],
    lessons: ["eigenvalues"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "friendsfriends",
    path: "/friendsfriends",
    topics: ["chance", "information", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "uraniumpellet",
    path: "/uraniumpellet",
    topics: ["energy", "atoms"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "papertowel",
    path: "/papertowel",
    topics: ["flow", "life"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "blockchain",
    path: "/blockchain",
    topics: ["information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "rectifier",
    path: "/rectifier",
    topics: ["electricity", "technique"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "herdimmunity",
    path: "/herdimmunity",
    topics: ["life", "chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "headon",
    path: "/headon",
    topics: ["momentum", "energy"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "picketfence",
    path: "/picketfence",
    topics: ["sound", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "drawers",
    path: "/drawers",
    topics: ["equilibrium", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "warmcity",
    path: "/warmcity",
    topics: ["heat", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "glory",
    path: "/glory",
    topics: ["light", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "doorcloser",
    path: "/doorcloser",
    topics: ["oscillation", "technique"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "crust",
    path: "/crust",
    topics: ["heat", "chemistry"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "discusthrow",
    path: "/discusthrow",
    topics: ["angular_momentum", "flow"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "warmrock",
    path: "/warmrock",
    topics: ["earth", "heat", "energy"],
    lessons: ["second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "kochisland",
    path: "/kochisland",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "saturnrings",
    path: "/saturnrings",
    topics: ["space", "momentum", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "escalator",
    path: "/escalator",
    topics: ["technique", "energy"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "wordlist",
    path: "/wordlist",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hydrogenline",
    path: "/hydrogenline",
    topics: ["atoms", "space"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "smallvillages",
    path: "/smallvillages",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "stairclimb",
    path: "/stairclimb",
    topics: ["energy", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "kitefly",
    path: "/kitefly",
    topics: ["flow", "equilibrium"],
    lessons: ["second_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "edgedetect",
    path: "/edgedetect",
    topics: ["information", "light", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "metaldetector",
    path: "/metaldetector",
    topics: ["electricity", "technique"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "flytrap",
    path: "/flytrap",
    topics: ["life", "information", "equilibrium"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "longjump",
    path: "/longjump",
    topics: ["momentum", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "earpop",
    path: "/earpop",
    topics: ["sound", "life", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "phonebooks",
    path: "/phonebooks",
    topics: ["equilibrium", "momentum"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "dough",
    path: "/dough",
    topics: ["chemistry", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bankedcurve",
    path: "/bankedcurve",
    topics: ["angular_momentum", "equilibrium"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "ashcloud",
    path: "/ashcloud",
    topics: ["earth", "flow", "heat"],
    lessons: ["numerics", "first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "archimedes",
    path: "/archimedes",
    topics: ["geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "steamburn",
    path: "/steamburn",
    topics: ["heat", "chemistry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "doorviewer",
    path: "/doorviewer",
    topics: ["light", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "groupwave",
    path: "/groupwave",
    topics: ["oscillation", "flow"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "lookback",
    path: "/lookback",
    topics: ["space", "atoms"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "autopilot",
    path: "/autopilot",
    topics: ["technique", "equilibrium", "oscillation"],
    lessons: ["second_order", "eigenvalues", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "fireworks",
    path: "/fireworks",
    topics: ["momentum", "chemistry", "light"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "screwthread",
    path: "/screwthread",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "wirelesscharge",
    path: "/wirelesscharge",
    topics: ["electricity", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "sugarcurve",
    path: "/sugarcurve",
    topics: ["life", "equilibrium"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "mousefall",
    path: "/mousefall",
    topics: ["momentum", "energy", "life"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "distantthunder",
    path: "/distantthunder",
    topics: ["sound", "earth"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "gammaspec",
    path: "/gammaspec",
    topics: ["atoms", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "polling",
    path: "/polling",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "batterycar",
    path: "/batterycar",
    topics: ["energy", "chemistry"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "lotus",
    path: "/lotus",
    topics: ["flow", "life", "chemistry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "binarycards",
    path: "/binarycards",
    topics: ["information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "firstnumber",
    path: "/firstnumber",
    topics: ["perception", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "robotarm",
    path: "/robotarm",
    topics: ["technique", "geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "deathspiral",
    path: "/deathspiral",
    topics: ["angular_momentum", "equilibrium"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hundredflood",
    path: "/hundredflood",
    topics: ["earth", "chance"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "mandelbrot",
    path: "/mandelbrot",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "halfmoon",
    path: "/halfmoon",
    topics: ["space", "light"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "eggwhite",
    path: "/eggwhite",
    topics: ["chemistry", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bicyclepump",
    path: "/bicyclepump",
    topics: ["heat", "energy"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "pinhole",
    path: "/pinhole",
    topics: ["light", "geometry"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "butterflyeffect",
    path: "/butterflyeffect",
    topics: ["oscillation", "earth", "chance"],
    lessons: ["numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "plumbline",
    path: "/plumbline",
    topics: ["equilibrium", "earth"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "cablereel",
    path: "/cablereel",
    topics: ["electricity", "heat"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "upwardstem",
    path: "/upwardstem",
    topics: ["life", "equilibrium"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "hammernail",
    path: "/hammernail",
    topics: ["momentum", "technique"],
    lessons: ["second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "earbones",
    path: "/earbones",
    topics: ["sound", "life"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "atommilk",
    path: "/atommilk",
    topics: ["atoms", "chance"],
    lessons: ["first_order", "eigenvalues"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "threeflips",
    path: "/threeflips",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "lumens",
    path: "/lumens",
    topics: ["energy", "light", "perception"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "tapbeads",
    path: "/tapbeads",
    topics: ["flow", "oscillation"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "wordvectors",
    path: "/wordvectors",
    topics: ["information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "boltstretch",
    path: "/boltstretch",
    topics: ["technique", "equilibrium"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "sauerkraut",
    path: "/sauerkraut",
    topics: ["chemistry", "life"],
    lessons: ["first_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "twotasks",
    path: "/twotasks",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "dustcyclone",
    path: "/dustcyclone",
    topics: ["angular_momentum", "flow"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "riverstones",
    path: "/riverstones",
    topics: ["earth", "flow"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "rulercompass",
    path: "/rulercompass",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "starcolour",
    path: "/starcolour",
    topics: ["space", "light", "heat"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "turnedice",
    path: "/turnedice",
    topics: ["equilibrium", "flow"],
    lessons: ["second_order", "numerics"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "bonfire",
    path: "/bonfire",
    topics: ["heat", "light"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "noglare",
    path: "/noglare",
    topics: ["light", "technique"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "creakingdoor",
    path: "/creakingdoor",
    topics: ["oscillation", "earth"],
    lessons: ["second_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "doorhandle",
    path: "/doorhandle",
    topics: ["electricity", "technique"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "kidney",
    path: "/kidney",
    topics: ["life", "chemistry", "flow"],
    lessons: ["first_order"],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "horsecart",
    path: "/horsecart",
    topics: ["momentum", "equilibrium"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  {
    exhibit: "speedyvoice",
    path: "/speedyvoice",
    topics: ["sound", "information"],
    lessons: [],
    since: TWENTYTHIRD_SERIES,
  },
  // The twenty-fourth series: from TWENTYFOURTH_SERIES on.
  { exhibit: "bloodtype", path: "/bloodtype", topics: ["life", "chance"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "shortestflight",
    path: "/shortestflight",
    topics: ["geometry", "earth"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "shotput",
    path: "/shotput",
    topics: ["momentum", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "ropeearth", path: "/ropeearth", topics: ["geometry"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "gunshot",
    path: "/gunshot",
    topics: ["sound", "earth", "momentum"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "valleyfog",
    path: "/valleyfog",
    topics: ["earth", "heat"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "zipper",
    path: "/zipper",
    topics: ["technique", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "liquefaction",
    path: "/liquefaction",
    topics: ["earth", "oscillation"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "snowshoe",
    path: "/snowshoe",
    topics: ["equilibrium", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "basaltcolumns",
    path: "/basaltcolumns",
    topics: ["earth", "geometry", "heat"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "vinegaregg",
    path: "/vinegaregg",
    topics: ["chemistry", "life"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "magnitude",
    path: "/magnitude",
    topics: ["earth", "energy"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "corridor",
    path: "/corridor",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "quorum",
    path: "/quorum",
    topics: ["life", "information"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "crackedglass",
    path: "/crackedglass",
    topics: ["heat", "technique"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "greenleaf",
    path: "/greenleaf",
    topics: ["life", "light"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "morpho",
    path: "/morpho",
    topics: ["light", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "billionbeats",
    path: "/billionbeats",
    topics: ["life", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "brazilnut",
    path: "/brazilnut",
    topics: ["oscillation", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "evensexes",
    path: "/evensexes",
    topics: ["life", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "ruby",
    path: "/ruby",
    topics: ["atoms", "light", "chemistry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "meteorradiant",
    path: "/meteorradiant",
    topics: ["space", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "capturefish",
    path: "/capturefish",
    topics: ["chance", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "delayedrover",
    path: "/delayedrover",
    topics: ["space", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "revolvingdoor",
    path: "/revolvingdoor",
    topics: ["heat", "energy", "flow"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "venusphases",
    path: "/venusphases",
    topics: ["space", "light"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "inkthread",
    path: "/inkthread",
    topics: ["flow", "energy"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "highestmountain",
    path: "/highestmountain",
    topics: ["space", "earth", "equilibrium"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "password",
    path: "/password",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "dancingpair",
    path: "/dancingpair",
    topics: ["space", "angular_momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "firewheel",
    path: "/firewheel",
    topics: ["angular_momentum", "momentum", "energy"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "paperplane",
    path: "/paperplane",
    topics: ["flow", "equilibrium"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "polereversal",
    path: "/polereversal",
    topics: ["earth", "electricity", "chance"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "dambreak",
    path: "/dambreak",
    topics: ["flow", "earth"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "impactodds",
    path: "/impactodds",
    topics: ["space", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "stoutbubbles",
    path: "/stoutbubbles",
    topics: ["flow", "chemistry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "blackout",
    path: "/blackout",
    topics: ["electricity", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "triplepoint",
    path: "/triplepoint",
    topics: ["chemistry", "heat"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "camouflage",
    path: "/camouflage",
    topics: ["life", "light", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "icecream",
    path: "/icecream",
    topics: ["chemistry", "heat"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "movingtrain",
    path: "/movingtrain",
    topics: ["momentum", "space"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "chemgarden",
    path: "/chemgarden",
    topics: ["chemistry", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "birdduet", path: "/birdduet", topics: ["sound", "life"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "memorywire",
    path: "/memorywire",
    topics: ["chemistry", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "musicbox", path: "/musicbox", topics: ["technique", "sound"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "corrugated",
    path: "/corrugated",
    topics: ["equilibrium", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "levers",
    path: "/levers",
    topics: ["equilibrium", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "eggstrength",
    path: "/eggstrength",
    topics: ["equilibrium", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "liquidnitrogen",
    path: "/liquidnitrogen",
    topics: ["chemistry", "heat"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "hydrometer",
    path: "/hydrometer",
    topics: ["equilibrium", "chemistry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "paperclip",
    path: "/paperclip",
    topics: ["technique", "atoms"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "drone",
    path: "/drone",
    topics: ["technique", "angular_momentum"],
    lessons: ["second_order", "eigenvalues"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "steamlocomotive",
    path: "/steamlocomotive",
    topics: ["technique", "heat"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "sudoku",
    path: "/sudoku",
    topics: ["information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "fourweights",
    path: "/fourweights",
    topics: ["information", "equilibrium"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "enigma",
    path: "/enigma",
    topics: ["information", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "patina",
    path: "/patina",
    topics: ["chemistry", "electricity"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "roundabout",
    path: "/roundabout",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "writingdoll",
    path: "/writingdoll",
    topics: ["technique", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "baton",
    path: "/baton",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "fermisea", path: "/fermisea", topics: ["atoms", "heat"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "giantswing",
    path: "/giantswing",
    topics: ["angular_momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "poissonrain",
    path: "/poissonrain",
    topics: ["chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "spinup",
    path: "/spinup",
    topics: ["angular_momentum", "energy"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "standbypower",
    path: "/standbypower",
    topics: ["energy", "electricity"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "moonface",
    path: "/moonface",
    topics: ["angular_momentum", "space"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "exitcrowd",
    path: "/exitcrowd",
    topics: ["flow", "information"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "leaningcoin",
    path: "/leaningcoin",
    topics: ["angular_momentum", "geometry"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "spamfilter",
    path: "/spamfilter",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "trickroping",
    path: "/trickroping",
    topics: ["angular_momentum", "oscillation"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "wheelbarrow",
    path: "/wheelbarrow",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "motojump",
    path: "/motojump",
    topics: ["angular_momentum", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "diabolo",
    path: "/diabolo",
    topics: ["angular_momentum", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "spinningplate",
    path: "/spinningplate",
    topics: ["angular_momentum", "equilibrium"],
    lessons: ["second_order", "eigenvalues", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "risingland",
    path: "/risingland",
    topics: ["earth", "equilibrium"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "loopingpendulum",
    path: "/loopingpendulum",
    topics: ["angular_momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "shortestnet",
    path: "/shortestnet",
    topics: ["geometry", "information"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "carpet",
    path: "/carpet",
    topics: ["angular_momentum", "energy"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "jumpoff",
    path: "/jumpoff",
    topics: ["space", "energy"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "spacegyros",
    path: "/spacegyros",
    topics: ["angular_momentum", "space"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "oneminute",
    path: "/oneminute",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "xrayvision",
    path: "/xrayvision",
    topics: ["atoms", "life"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "lightstring",
    path: "/lightstring",
    topics: ["electricity", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "neutronbrake",
    path: "/neutronbrake",
    topics: ["atoms", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "fishbladder",
    path: "/fishbladder",
    topics: ["life", "equilibrium", "flow"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "atomhop", path: "/atomhop", topics: ["atoms", "heat"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "rowingboat",
    path: "/rowingboat",
    topics: ["momentum", "flow"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "emptyforce", path: "/emptyforce", topics: ["atoms", "light"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "applause",
    path: "/applause",
    topics: ["sound", "chance"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "buckywave", path: "/buckywave", topics: ["atoms", "light"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "glasstear",
    path: "/glasstear",
    topics: ["chemistry", "equilibrium"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "graphene",
    path: "/graphene",
    topics: ["atoms", "light"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "sauna", path: "/sauna", topics: ["heat", "life"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "fallinglight",
    path: "/fallinglight",
    topics: ["atoms", "space"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "bubblecolours",
    path: "/bubblecolours",
    topics: ["light", "chemistry", "flow"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "magicnuclei", path: "/magicnuclei", topics: ["atoms"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "craneload",
    path: "/craneload",
    topics: ["oscillation", "technique"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "superheavy",
    path: "/superheavy",
    topics: ["atoms", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "liftsafety",
    path: "/liftsafety",
    topics: ["technique", "equilibrium"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "pairmaking", path: "/pairmaking", topics: ["atoms", "energy"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "giantatom",
    path: "/giantatom",
    topics: ["atoms", "space", "light"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "collider", path: "/collider", topics: ["atoms", "momentum"], lessons: [], since: TWENTYFOURTH_SERIES },
  { exhibit: "wrongpresent", path: "/wrongpresent", topics: ["chance"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "nuclearbattery",
    path: "/nuclearbattery",
    topics: ["atoms", "energy", "space"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "rollingtyre",
    path: "/rollingtyre",
    topics: ["energy", "technique"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "ollie",
    path: "/ollie",
    topics: ["momentum", "angular_momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "wedge",
    path: "/wedge",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "stackedballs",
    path: "/stackedballs",
    topics: ["momentum", "energy"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "propeller",
    path: "/propeller",
    topics: ["flow", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "woodpecker",
    path: "/woodpecker",
    topics: ["momentum", "life"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "backspinhoop",
    path: "/backspinhoop",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "skijump",
    path: "/skijump",
    topics: ["momentum", "flow"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "seasalt",
    path: "/seasalt",
    topics: ["earth", "chemistry"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "outfielder",
    path: "/outfielder",
    topics: ["momentum", "perception"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "papersize",
    path: "/papersize",
    topics: ["geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "deadball",
    path: "/deadball",
    topics: ["momentum", "energy"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "freereturn",
    path: "/freereturn",
    topics: ["space", "momentum"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "fallingapple",
    path: "/fallingapple",
    topics: ["momentum", "geometry"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "glassmaking",
    path: "/glassmaking",
    topics: ["chemistry", "heat"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "shunting", path: "/shunting", topics: ["momentum", "energy"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "numbersound",
    path: "/numbersound",
    topics: ["electricity", "information", "sound"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "freethrow",
    path: "/freethrow",
    topics: ["momentum", "geometry", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "spidersilk",
    path: "/spidersilk",
    topics: ["life", "equilibrium", "energy"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "swingingmasses",
    path: "/swingingmasses",
    topics: ["oscillation", "momentum"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "dropjet",
    path: "/dropjet",
    topics: ["momentum", "energy"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "magnetpendulum",
    path: "/magnetpendulum",
    topics: ["oscillation", "chance"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "didgeridoo",
    path: "/didgeridoo",
    topics: ["sound", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "silentchain",
    path: "/silentchain",
    topics: ["oscillation", "sound"],
    lessons: ["two_mass"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "greystrip",
    path: "/greystrip",
    topics: ["perception", "light"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "shakerfeed",
    path: "/shakerfeed",
    topics: ["oscillation", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "lidar",
    path: "/lidar",
    topics: ["technique", "light", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "tanker",
    path: "/tanker",
    topics: ["oscillation", "technique"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "buttress",
    path: "/buttress",
    topics: ["equilibrium", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "ringingearth",
    path: "/ringingearth",
    topics: ["oscillation", "earth"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "potlid", path: "/potlid", topics: ["heat", "energy"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "polevault",
    path: "/polevault",
    topics: ["energy", "momentum"],
    lessons: ["numerics", "second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "microscopelimit",
    path: "/microscopelimit",
    topics: ["light", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "tumbledryer",
    path: "/tumbledryer",
    topics: ["energy", "heat"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "faradaywaves",
    path: "/faradaywaves",
    topics: ["oscillation", "energy"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "winterrange",
    path: "/winterrange",
    topics: ["energy", "technique"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "protonmass", path: "/protonmass", topics: ["atoms", "energy"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "slipperyice",
    path: "/slipperyice",
    topics: ["heat", "atoms"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "randomparking",
    path: "/randomparking",
    topics: ["chance", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "firewalk", path: "/firewalk", topics: ["heat", "life"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "blocktower",
    path: "/blocktower",
    topics: ["energy", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "coolingfins",
    path: "/coolingfins",
    topics: ["heat", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "slipstream",
    path: "/slipstream",
    topics: ["flow", "technique"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "lavalamp",
    path: "/lavalamp",
    topics: ["heat", "flow"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "eightrules",
    path: "/eightrules",
    topics: ["information", "chance"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "tiredbattery",
    path: "/tiredbattery",
    topics: ["electricity", "chemistry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "nylonrope",
    path: "/nylonrope",
    topics: ["chemistry", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "stallcurrent",
    path: "/stallcurrent",
    topics: ["electricity", "technique"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "chairoplane",
    path: "/chairoplane",
    topics: ["angular_momentum", "equilibrium"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "hairraiser",
    path: "/hairraiser",
    topics: ["electricity"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "contrail",
    path: "/contrail",
    topics: ["earth", "heat", "chemistry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "hollowwire",
    path: "/hollowwire",
    topics: ["electricity", "technique"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "voronoi",
    path: "/voronoi",
    topics: ["geometry", "life", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "cloudcharge",
    path: "/cloudcharge",
    topics: ["electricity", "earth"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "rocketequation",
    path: "/rocketequation",
    topics: ["space", "momentum", "energy"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "bullroarer",
    path: "/bullroarer",
    topics: ["sound", "angular_momentum"],
    lessons: ["second_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "magnetswitch",
    path: "/magnetswitch",
    topics: ["electricity", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "corkpop",
    path: "/corkpop",
    topics: ["sound", "momentum"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "treerings",
    path: "/treerings",
    topics: ["life", "earth", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "feedbackhowl",
    path: "/feedbackhowl",
    topics: ["sound", "electricity"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "squidjet",
    path: "/squidjet",
    topics: ["momentum", "life"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "seashell",
    path: "/seashell",
    topics: ["sound", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "pianoanswers",
    path: "/pianoanswers",
    topics: ["sound", "oscillation"],
    lessons: ["second_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "causality",
    path: "/causality",
    topics: ["perception", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "cardanjoint",
    path: "/cardanjoint",
    topics: ["technique", "geometry", "angular_momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "brokenline",
    path: "/brokenline",
    topics: ["perception", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "granitefountain",
    path: "/granitefountain",
    topics: ["equilibrium", "flow", "angular_momentum"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "eyejump",
    path: "/eyejump",
    topics: ["perception", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "wholewords",
    path: "/wholewords",
    topics: ["perception", "information"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "upsidedownface",
    path: "/upsidedownface",
    topics: ["perception"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "roast",
    path: "/roast",
    topics: ["heat", "life"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "boubakiki",
    path: "/boubakiki",
    topics: ["perception", "sound"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "glassfibre",
    path: "/glassfibre",
    topics: ["light", "information"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "lighthouse",
    path: "/lighthouse",
    topics: ["light", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "perioddoubling",
    path: "/perioddoubling",
    topics: ["oscillation", "chance"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "newtonprism",
    path: "/newtonprism",
    topics: ["light"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "antimatter",
    path: "/antimatter",
    topics: ["atoms", "energy", "space"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "lightmill",
    path: "/lightmill",
    topics: ["light", "heat"],
    lessons: ["first_order"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "rockpaper",
    path: "/rockpaper",
    topics: ["chance", "information", "life"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "lightcogwheel",
    path: "/lightcogwheel",
    topics: ["light", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "candlepower", path: "/candlepower", topics: ["energy", "life"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "cutdiamond",
    path: "/cutdiamond",
    topics: ["light", "geometry"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "riverwave",
    path: "/riverwave",
    topics: ["flow", "earth"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "howmuchbet",
    path: "/howmuchbet",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "hashing",
    path: "/hashing",
    topics: ["information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "badrandom",
    path: "/badrandom",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "airhockeyspin",
    path: "/airhockeyspin",
    topics: ["angular_momentum", "momentum"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  { exhibit: "percolate", path: "/percolate", topics: ["chance", "flow"], lessons: [], since: TWENTYFOURTH_SERIES },
  {
    exhibit: "cloudform",
    path: "/cloudform",
    topics: ["earth", "heat"],
    lessons: ["first_order", "numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "twentytests",
    path: "/twentytests",
    topics: ["chance", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "pythagoras",
    path: "/pythagoras",
    topics: ["geometry"],
    lessons: ["numerics"],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "pegboard",
    path: "/pegboard",
    topics: ["geometry", "information"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "galaxyspiral",
    path: "/galaxyspiral",
    topics: ["space", "angular_momentum", "flow"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "missingsquare",
    path: "/missingsquare",
    topics: ["geometry", "perception"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "electromagnet",
    path: "/electromagnet",
    topics: ["electricity", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
  {
    exhibit: "spirograph",
    path: "/spirograph",
    topics: ["geometry", "technique"],
    lessons: [],
    since: TWENTYFOURTH_SERIES,
  },
];

/** Every exhibit, in the order they came. */
export const EXHIBITS: readonly ExhibitEntry[] = [...EARLIER_EXHIBITS, ...LATER_EXHIBITS];

export function exhibitEntry(exhibit: Exhibit): ExhibitEntry {
  return EXHIBITS.find((entry) => entry.exhibit === exhibit) ?? EXHIBITS[0];
}

/** `count` of `entries` drawn at random, each as likely as any other, in the
 *  list's order: the front page's selection, new on every visit, so an exhibit
 *  added last is as likely to be shown as the first (Marcel, 2026-11-22: "random
 *  sechs Exponate"). Neither the first six, which would never show a new one,
 *  nor the newest, which would never show the old. */
export function sampled<T>(entries: readonly T[], count: number, random: () => number = Math.random): T[] {
  const indices = entries.map((_, i) => i);
  // The first `count` steps of a Fisher–Yates shuffle.
  for (let i = 0; i < Math.min(count, indices.length); i++) {
    const j = i + Math.floor(random() * (indices.length - i));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices
    .slice(0, count)
    .sort((a, b) => a - b)
    .map((i) => entries[i]);
}

/** The topics some exhibit has: a chip, or a figure, for a topic with none
 *  would promise what the page cannot show. */
export const TOPICS_SHOWN: readonly Topic[] = TOPICS.filter((topic) =>
  EXHIBITS.some((entry) => entry.topics.includes(topic)),
);

/**
 * How deep an exhibit's "How it is computed" goes, for the filter on the page
 * of every exhibit (Marcel, 2026-12-05; `docs/plan.md`, "More ways in"):
 * derived from the course's lessons it stands on, never given by hand. Trying
 * an exhibit is the same for every reader, so this says nothing of how hard
 * the exhibit is. Every page writes out formulas (three at least), so there is
 * no level without them:
 *
 * - `formulas`: formulas, no lesson of the course;
 * - `odes`: differential equations, of the first or second order, and their
 *   numerical solution;
 * - `advanced`: eigenvalues, Laplace and Bode, or the two-mass oscillator.
 */
export type Level = "formulas" | "odes" | "advanced";

export const LEVELS: readonly Level[] = ["formulas", "odes", "advanced"];

const ADVANCED: readonly CourseLesson[] = ["eigenvalues", "laplace", "two_mass"];

export function levelOf(entry: ExhibitEntry): Level {
  if (entry.lessons.some((lesson) => ADVANCED.includes(lesson))) return "advanced";
  return entry.lessons.length > 0 ? "odes" : "formulas";
}

/** The day the latest series shipped: the newest `since` of all (Marcel,
 *  2026-12-05: "Neu" in the sidebar, from the data, nothing kept by hand). */
export const LATEST_SERIES: string = EXHIBITS.reduce(
  (latest, entry) => (entry.since > latest ? entry.since : latest),
  "",
);

/** Whether the exhibit came with the latest series. */
export function isNew(entry: ExhibitEntry): boolean {
  return entry.since === LATEST_SERIES;
}
