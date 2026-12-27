// Puzzle mode: small hand-made maps with a tight budget of track tiles and signals. The player lays
// track and signals while nothing moves, then starts the given trains; every train has to deliver a
// number of loads without the trains blocking each other. The free world is parked while a puzzle runs
// (puzzle.backup) and never overwritten by puzzle data.
const puzzleKey = "libre-transport-puzzles-v1";
const ownPuzzleId = /^(?:own|got)-[a-z0-9]{1,16}$/; // built in the editor or received by link
const puzzleStep = 0.04;      // fixed simulation step in seconds: the same layout always gives the same result
const puzzleJamSeconds = 6;   // no train moves at all: jam
const puzzleStarveSeconds = 75; // one train stands still this long while others run

const puzzle = {
  level: null, phase: "build", backup: null, fixed: new Set(), undo: [], trains: [], time: 0, rest: 0,
  result: null, trackUsed: 0, signalUsed: 0, signalType: "block", progress: null, hintShown: false,
};

// Terrain: . grass, f forest, , field, w water, I industry (with the industry of the nearest station), h house.
// Stations: tiles[0] is the far end where trains stop, the last tile is where the track continues.
// rails: given track as corner points; it cannot be removed. Player-made puzzles (editor.js) use given: [[x, y, links]].
// track/signals: budget. goal: loads every train has to deliver.
// path: path signals are offered. stars: the second star needs at most this much track and this many signals, the
// third at most this many seconds. tests/puzzles.cjs holds a three-star solution for every puzzle.
const PUZZLES = [
  { id: "see", title: "Um den See", track: 20, signals: 0, goal: 1, stars: { track: 17, signals: 0, time: 25 },
    text: "Verbinde die Zeche mit dem Kraftwerk. Ziehe das Gleis Feld für Feld mit dem Finger, Zurückziehen kürzt es wieder.",
    hint: "Westlich am See vorbei ist es am kürzesten.",
    map: ["II.........", "...........", "..f.....f..", ".....ww....", "...wwwwww..", "..wwwwwwww.", "..wwwwwwww.", "...wwwwwww.", ".f..wwwww..", "......w....", "..f......f.", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"] }, { name: "Kraftwerk", tiles: [[10, 11], [9, 11]], accepts: ["coal"] }],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }] },
  { id: "signale", title: "Gegenverkehr", track: 0, signals: 4, goal: 2, stars: { track: 0, signals: 3, time: 70 },
    text: "Zwei Züge, eine Strecke, ein Ausweichgleis. Gib mit Signalen jeder Richtung ihr eigenes Gleis, sonst stehen sich die Züge im Weg.",
    hint: "Ein Zug wartet nur dort, wo hinter ihm frei ist: Einwegsignale auf beide Gleise, am Anfang und am Ende. Links nach Süden, rechts nach Norden.",
    map: ["II.........", "...........", "........f..", ".f.........", "...........", "..ff.....f.", "...........", "........f..", ".f.........", "...........", "...f.......", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 11], [9, 11]], accepts: ["coal"], produces: ["goods"] }],
    rails: [[[1, 1], [5, 1], [5, 11], [9, 11]], [[5, 3], [6, 3], [6, 9], [5, 9]]],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }] },
  { id: "ausweiche", title: "Platz schaffen", track: 8, signals: 4, goal: 2, stars: { track: 4, signals: 4, time: 75 },
    text: "Jetzt fehlt das Ausweichgleis. Baue es selbst. Es muss lang genug sein, dass ein ganzer Zug darin steht.",
    hint: "Vom Streckengleis ein Feld zur Seite, parallel entlang und wieder zurück. Vier Einwegsignale zwischen die Weichen. Mit vier neuen Gleisen passt ein Zug gerade hinein.",
    map: ["II.........", "...........", "...f.......", ".......f...", ".f.........", "...........", "..f.....f..", "...........", ".........f.", ".f.........", "...........", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 11], [9, 11]], accepts: ["coal"], produces: ["goods"] }],
    rails: [[[1, 1], [5, 1], [5, 11], [9, 11]]],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }] },
  { id: "zechen", title: "Zwei Zubringer", track: 0, signals: 2, goal: 2, path: true, stars: { track: 0, signals: 1, time: 95 },
    text: "Zeche und Farm teilen sich ein Kraftwerk mit einem Gleis. Neu: Pfadsignale. Ein Zug faehrt erst los, wenn sein ganzer Weg bis zum nächsten Halt frei ist.",
    hint: "Ein Blocksignal prüft nur die Strecke, nicht den Bahnsteig dahinter. Setze Pfadsignale für beide Richtungen vor die Weiche, damit niemand auf dem gemeinsamen Stück wartet.",
    map: ["II.......II", "...........", "...........", "...........", "...........", "....www....", ".......ww..", "..ww..www..", "..www..ww..", "...ww......", "...........", "...........", "....III...."],
    stations: [{ name: "Zeche", tiles: [[0, 1], [0, 2]], produces: ["coal"] }, { name: "Farm", tiles: [[10, 1], [10, 2]], produces: ["grain"] }, { name: "Kraftwerk", tiles: [[5, 11], [5, 10]], accepts: ["coal", "grain"] }],
    rails: [[[0, 2], [0, 4], [10, 4], [10, 2]], [[3, 4], [3, 6], [5, 6], [5, 10]]],
    trains: [{ from: 0, to: 2, wagons: 2, cargo: "coal" }, { from: 1, to: 2, wagons: 2, cargo: "grain" }] },
  { id: "ring", title: "Im Kreis", track: 0, signals: 4, goal: 2, path: true, stars: { track: 0, signals: 2, time: 125 },
    text: "Drei Züge auf einem Ring, an beiden Enden nur ein Bahnsteig. Lege die Fahrtrichtung fest und lass die Züge an der richtigen Stelle warten.",
    hint: "Eine Seite hin, die andere zurück. Entscheidend ist das letzte Feld vor der Zusammenführung: Dort muss ein Pfadsignal prüfen, ob der Bahnsteig frei ist.",
    map: ["II.........", "...........", "......f....", "...........", ".f.........", ".....ww..f.", "....wwww...", "....wwww...", "....wwww...", ".....ww....", ".f.......f.", "...........", "...f.......", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"] }, { name: "Kraftwerk", tiles: [[10, 13], [9, 13]], accepts: ["coal"] }],
    rails: [[[1, 1], [3, 1], [3, 11], [7, 11], [7, 13], [9, 13]], [[3, 3], [8, 3], [8, 11], [7, 11]]],
    trains: [0, 1, 2].map(() => ({ from: 0, to: 1, wagons: 2, cargo: "coal" })) },
  { id: "drei", title: "Drei Züge", track: 12, signals: 8, goal: 2, path: true, stars: { track: 5, signals: 4, time: 125 },
    text: "Drei Züge, eine Strecke. Zwei Ausweichgleise sind der sichere Weg. Geht es auch mit einem?",
    hint: "Mit Blocksignalen braucht es zwei Ausweichgleise. Mit Pfadsignalen reicht eines: Der Zug wartet darin, bis der Bahnsteig am Ende frei ist.",
    map: ["II.........", "........f..", "...........", "..f........", "...........", "...........", ".f.......f.", "...........", "...........", "..f.....f..", "...........", "...........", ".f.........", "........f..", "..f........", "...........", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 16], [9, 16]], accepts: ["coal"], produces: ["goods"] }],
    rails: [[[1, 1], [5, 1], [5, 16], [9, 16]]],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }, { from: 0, to: 1, wagons: 2, cargo: "coal" }] },
  { id: "ecke", title: "Von Ecke zu Ecke", track: 28, signals: 4, goal: 2, path: true, stars: { track: 24, signals: 4, time: 80 },
    text: "Leeres Land, zwei lange Züge, knappes Gleis. Plane die Strecke so, dass zwischen den Seen Platz zum Ausweichen bleibt.",
    hint: "Die kürzeste Strecke braucht 19 Gleise. Zwischen den Seen liegen zwei freie Reihen: genau dort passt das Ausweichgleis hin. Drei Wagen brauchen ein Feld mehr.",
    map: ["II...f.....", ".......f...", "....ww.....", "...wwwww...", "f..wwwwww..", "....wwww...", "...........", ".f.......f.", "...........", ".wwwww.....", ".wwwwwww...", "..wwwww....", ".......f...", "...f.......", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 13], [9, 13]], accepts: ["coal"], produces: ["goods"] }],
    trains: [{ from: 0, to: 1, wagons: 3, cargo: "coal" }, { from: 1, to: 0, wagons: 3, cargo: "goods" }] },
  { id: "vier", title: "Vier Ecken", track: 40, signals: 8, goal: 2, path: true, stars: { track: 35, signals: 4, time: 122 },
    text: "Zwei Linien über Kreuz, vier Züge, eine Engstelle. Für getrennte Strecken reicht das Gleis nicht: Die Linien müssen sich etwas teilen.",
    hint: "Führe beide Linien in der Mitte zusammen und lege dort ein zweites Gleis daneben. Nach Süden das eine, nach Norden das andere, jeweils mit Pfadsignalen.",
    map: ["II.......II", "...........", "...........", "....f......", "...........", "ww.......ww", "www.....www", "wwww...wwww", "www.....www", "ww.......ww", "...........", "......f....", "...........", "...........", "II.......II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [0, 2]], produces: ["coal"] }, { name: "Farm", tiles: [[10, 1], [10, 2]], produces: ["grain"] },
      { name: "Mühle", tiles: [[0, 13], [0, 12]], accepts: ["grain"] }, { name: "Kraftwerk", tiles: [[10, 13], [10, 12]], accepts: ["coal"] }],
    trains: [{ from: 0, to: 3, wagons: 2, cargo: "coal" }, { from: 1, to: 2, wagons: 2, cargo: "grain" }, { from: 0, to: 3, wagons: 2, cargo: "coal" }, { from: 1, to: 2, wagons: 2, cargo: "grain" }] },
  { id: "kurz", title: "Zu kurz", track: 7, signals: 4, goal: 2, stars: { track: 5, signals: 4, time: 82 },
    text: "Das Ausweichgleis liegt schon, aber diese Züge haben drei Wagen. Nur Blocksignale. Wo passt ein ganzer Zug hinein?",
    hint: "Das alte Gleis ist eine Falle: Der letzte Wagen steht noch auf der Weiche. Lass es ohne Signale liegen und baue weiter südlich ein längeres mit fünf neuen Gleisen.",
    map: ["II.........", "...........", "........f..", "..f........", "...........", ".f......f..", "...........", ".........f.", "..f........", "...........", "........f..", ".f.........", "...........", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 13], [9, 13]], produces: ["goods"], accepts: ["coal"] }],
    rails: [[[1, 1], [5, 1], [5, 13], [9, 13]], [[5, 3], [6, 3], [6, 6], [5, 6]]],
    trains: [{ from: 0, to: 1, wagons: 3, cargo: "coal" }, { from: 1, to: 0, wagons: 3, cargo: "goods" }] },
  { id: "sammel", title: "Sammelgleis", track: 8, signals: 6, goal: 2, path: true, stars: { track: 4, signals: 4, time: 90 },
    text: "Drei Betriebe, ein Hafen, ein Gleis. Wer ankommt, steht dem im Weg, der wieder herauswill.",
    hint: "Lege das Ausweichgleis dicht vor den Hafen. Mit Pfadsignalen wartet der volle Zug darin, bis der Bahnsteig frei ist, und der leere fährt daneben hinaus.",
    map: ["I.........I", "...........", "...........", "...........", "..f.....f..", "........f..", "I..........", "...........", "I......f...", "..f........", "...........", "........f..", "...........", "....I.I...."],
    stations: [{ name: "Zeche", tiles: [[1, 0], [1, 1]], produces: ["coal"] }, { name: "Farm", tiles: [[9, 0], [9, 1]], produces: ["grain"] }, { name: "Sägewerk", tiles: [[0, 7], [1, 7]], produces: ["goods"] }, { name: "Hafen", tiles: [[5, 13], [5, 12]], accepts: ["coal", "grain", "goods"] }],
    rails: [[[1, 1], [1, 3], [9, 3], [9, 1]], [[5, 3], [5, 12]], [[1, 7], [5, 7]]],
    trains: [{ from: 0, to: 3, wagons: 2, cargo: "coal" }, { from: 1, to: 3, wagons: 2, cargo: "grain" }, { from: 2, to: 3, wagons: 2, cargo: "goods" }] },
  { id: "tausch", title: "Ringtausch", track: 8, signals: 6, goal: 2, path: true, stars: { track: 4, signals: 4, time: 87 },
    text: "Drei Bahnhöfe, drei Züge, und jeder will dorthin, wo gerade ein anderer steht. Einer muss Platz machen.",
    hint: "Ein einziges Ausweichgleis genügt, wenn dort Pfadsignale stehen. Unterhalb des Abzweigs können sich zwei Züge begegnen, während der dritte weiterfährt.",
    map: ["II.........", "...........", ".......f...", ".f.........", "...........", "...........", ".........II", ".f.........", ".......f...", "...........", ".f.....f...", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Farm", tiles: [[10, 5], [9, 5]], produces: ["grain"], accepts: ["coal"] }, { name: "Fabrik", tiles: [[10, 11], [9, 11]], produces: ["goods"], accepts: ["grain"] }],
    rails: [[[1, 1], [4, 1], [4, 11], [9, 11]], [[4, 5], [9, 5]]],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 2, wagons: 2, cargo: "grain" }, { from: 2, to: 0, wagons: 2, cargo: "goods" }] },
  { id: "kreuz", title: "Über Kreuz", track: 10, signals: 8, goal: 2, path: true, stars: { track: 8, signals: 4, time: 76 },
    text: "Zwei Linien kreuzen sich, auf jeder kommen sich zwei Züge entgegen. Auf der Kreuzung darf niemand stehen bleiben.",
    hint: "Jede Linie braucht ihr eigenes Ausweichgleis. Ein Pfadsignal lässt den Zug erst los, wenn er über die Kreuzung hinweg freie Bahn hat.",
    map: [".....I.......", "..........f..", "..f..........", ".........f...", "...f.........", "I............", ".............", "I...........I", "..f......f...", ".............", "...f......f..", ".............", ".......I....."],
    stations: [{ name: "Zeche", tiles: [[0, 6], [1, 6]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[12, 6], [11, 6]], produces: ["goods"], accepts: ["coal"] }, { name: "Farm", tiles: [[6, 0], [6, 1]], produces: ["grain"], accepts: ["passengers"] }, { name: "Mühle", tiles: [[6, 12], [6, 11]], produces: ["passengers"], accepts: ["grain"] }],
    rails: [[[1, 6], [11, 6]], [[6, 1], [6, 11]]],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }, { from: 2, to: 3, wagons: 2, cargo: "grain" }, { from: 3, to: 2, wagons: 2, cargo: "passengers" }] },
  { id: "pass", title: "Der Engpass", track: 34, signals: 8, goal: 2, path: true, stars: { track: 28, signals: 4, time: 126 },
    text: "Zwischen den Seen ist nur Platz für ein Gleis. Vier Züge müssen hindurch, je zwei in jede Richtung.",
    hint: "Ein Ausweichgleis reicht nicht: Baue eines vor und eines hinter dem Engpass, beide mit Pfadsignalen an der Ausfahrt.",
    map: ["II.........", "........f..", "...........", "..f.....f..", "...........", "www.....www", "wwww...wwww", "wwwww.wwwww", "wwwww.wwwww", "wwww...wwww", "www.....www", "..f........", "........f..", "...........", "..f........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 14], [9, 14]], produces: ["goods"], accepts: ["coal"] }],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }, { from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }] },
  { id: "rund", title: "Ringbahn", track: 40, signals: 6, goal: 2, path: true, stars: { track: 34, signals: 4, time: 101 },
    text: "Vier Züge und ein See in der Mitte. Viele Ausweichgleise kosten Zeit. Gibt es eine Strecke, auf der sich niemand begegnet?",
    hint: "Baue einen Ring: westlich am See nach Süden, östlich nach Norden. Pfadsignale vor beiden Zusammenführungen und je eines auf halber Strecke halten die Züge in Bewegung.",
    map: ["II.........", "...........", "...........", "....f......", "....www....", "...wwwww...", "...wwwww...", "...wwwww...", "...wwwww...", "....www....", "......f....", "...........", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 12], [9, 12]], produces: ["goods"], accepts: ["coal"] }],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }, { from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }] },
  { id: "finale", title: "Alle durch die Mitte", track: 40, signals: 8, goal: 2, path: true, stars: { track: 33, signals: 4, time: 87 },
    text: "Vier Bahnhöfe, vier Züge, jeder will auf den Platz seines Gegenübers. Alle müssen durch dieselbe Lücke zwischen den Seen.",
    hint: "Die Lücke ist zwei Felder breit: ein Gleis nach Süden, eines nach Norden, auf der ganzen Länge und noch ein Stück darüber hinaus. Vier Pfadsignale an den Enden genügen.",
    map: ["II.........", ".......f...", "...........", "..f......II", "...........", "www....wwww", "wwww..wwwww", "wwww..wwwww", "www....wwww", "...........", "hh.......f.", "...........", "h......f...", "...........", ".........II"],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]], produces: ["coal"], accepts: ["goods"] }, { name: "Fabrik", tiles: [[10, 13], [9, 13]], produces: ["goods"], accepts: ["coal"] }, { name: "Farm", tiles: [[10, 2], [9, 2]], produces: ["grain"], accepts: ["passengers"] }, { name: "Stadt", tiles: [[0, 11], [1, 11]], produces: ["passengers"], accepts: ["grain"] }],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }, { from: 2, to: 3, wagons: 2, cargo: "grain" }, { from: 3, to: 2, wagons: 2, cargo: "passengers" }] },
];

function puzzleActive() { return puzzle.level !== null; }
function puzzleEditing() { return puzzleActive() && puzzle.phase === "build"; }
// The editor (editor.js) changes the level itself: terrain, stations and given track.
function puzzleMaking() { return puzzleActive() && puzzle.phase === "edit"; }
function puzzleDrawingTool() { return puzzleEditing() && ["rail", "bulldoze"].includes(game.tool) || puzzleMaking() && ["rail", "bulldoze", "terrain"].includes(game.tool); }
function puzzleOwnTrack(tile) { return Boolean(tile && tile.build === "rail" && !puzzle.fixed.has(tileKey(tile.x, tile.y))); }

function puzzleLink(a, b) {
  a.links = (a.links || 0) | networkBit(a, b);
  b.links = (b.links || 0) | networkBit(b, a);
}

// Tiles along corner points, e.g. [[1,1],[4,1],[4,3]].
function puzzleLine(points) {
  const path = [{ x: points[0][0], y: points[0][1] }];
  for (const [x, y] of points.slice(1)) {
    const p = { ...path.at(-1) };
    if (p.x !== x && p.y !== y) throw new Error("Puzzle track must run straight between corners.");
    while (p.x !== x || p.y !== y) { p.x += Math.sign(x - p.x); p.y += Math.sign(y - p.y); path.push({ ...p }); }
  }
  return path;
}

function buildPuzzleWorld(level) {
  const terrain = { ".": "grass", f: "forest", ",": "field", w: "water", I: "industry", h: "town" };
  config.width = level.map[0].length; config.height = level.map.length;
  const map = level.map.map((row, y) => [...row].map((char, x) => ({
    x, y, terrain: terrain[char], shade: landscapeHash(`${level.id}:${x}:${y}`) % 4,
    build: char === "I" ? "industry" : char === "h" ? "house" : null, town: null, industry: null, station: null,
  })));
  for (const tile of map.flat()) {
    if (tile.terrain !== "water" && Object.values(railDirections).some((d) => map[tile.y + d.y]?.[tile.x + d.x]?.terrain === "water")) tile.shore = true;
  }
  const stations = level.stations.map((s, id) => ({
    id, x: s.tiles[0][0], y: s.tiles[0][1], kind: "rail", name: s.name, tiles: s.tiles.map(([x, y]) => ({ x, y })),
    waiting: { passengers: 0, goods: 0, coal: 0, grain: 0 }, produces: [...(s.produces || [])], accepts: [...(s.accepts || [])], sources: [], delivered: 0,
  }));
  const industries = [];
  for (const tile of map.flat().filter((t) => t.build === "industry")) {
    // A puzzle under construction can have works before it has stations.
    const near = [...stations].sort((a, b) => Math.hypot(a.x - tile.x, a.y - tile.y) - Math.hypot(b.x - tile.x, b.y - tile.y))[0] || { id: -1, name: "Werk", produces: [] };
    let industry = industries.find((item) => item.stationId === near.id);
    if (!industry) {
      industry = { id: industries.length, stationId: near.id, name: near.name, x: tile.x, y: tile.y, produces: near.produces[0] || "goods", accepts: [], output: 0, stock: 0 };
      industries.push(industry);
    }
    tile.industry = industry.id;
  }
  Object.assign(game, { map, stations, industries, towns: [], landscape: null, vehicles: [], nextVehicleId: 0 });
  for (const station of stations) {
    station.tiles.forEach((p, i) => {
      const tile = getTile(p.x, p.y);
      Object.assign(tile, { build: "stationRail", station: station.id, terrain: "grass" }); tile.links ||= 0;
      if (i) puzzleLink(getTile(station.tiles[i - 1].x, station.tiles[i - 1].y), tile);
    });
  }
  for (const line of level.rails || []) {
    puzzleLine(line).forEach((p, i, path) => {
      const tile = getTile(p.x, p.y);
      tile.build ||= "rail"; tile.links ||= 0;
      if (i) puzzleLink(getTile(path[i - 1].x, path[i - 1].y), tile);
    });
  }
  for (const [x, y, links] of level.given || []) { const tile = getTile(x, y); tile.build ||= "rail"; tile.links = links; }
  puzzle.fixed = new Set(map.flat().filter((t) => passable(t, "rail")).map((t) => tileKey(t.x, t.y)));
  mark3dDirty();
}

// The player's layout as plain data: used for undo, for the stored solution and by the tests.
function puzzleLayout() {
  return game.map.flat().filter((t) => passable(t, "rail")).map((t) => [t.x, t.y, t.links || 0,
    t.signal ? (t.signal.type === "path" ? "p" : "b") + (t.signal.oneWay ? "1" : "2") + t.signal.direction[0] : ""]);
}

function applyPuzzleLayout(layout) {
  buildPuzzleWorld(puzzle.level);
  const fail = () => { buildPuzzleWorld(puzzle.level); countPuzzleParts(); return false; };
  if (!Array.isArray(layout) || layout.length > config.width * config.height) return fail();
  for (const entry of layout) {
    if (!Array.isArray(entry)) return fail();
    const [x, y, links] = entry, tile = Number.isInteger(x) && Number.isInteger(y) ? getTile(x, y) : null;
    if (!tile || !Number.isInteger(links) || links < 0 || links > 15 || !(passable(tile, "rail") || constructionPointAllowed(tile, false, "rail"))) return fail();
    tile.build ||= "rail"; tile.links = links;
  }
  for (const [x, y, , code] of layout) {
    if (!code) continue;
    const match = /^([bp])([12])([ensw])$/.exec(code), tile = getTile(x, y), axis = signalTrackDirection(tile);
    const direction = match && Object.keys(railDirections).find((name) => name[0] === match[3]);
    if (!match || !axis || ![axis, railOpposites[axis]].includes(direction) || match[1] === "p" && !puzzle.level.path) return fail();
    tile.signal = { direction, oneWay: match[2] === "1", type: match[1] === "p" ? "path" : "block" };
  }
  countPuzzleParts();
  if (puzzle.trackUsed > puzzle.level.track || puzzle.signalUsed > puzzle.level.signals) return fail();
  mark3dDirty();
  return true;
}

function countPuzzleParts() {
  puzzle.trackUsed = game.map.flat().filter(puzzleOwnTrack).length;
  puzzle.signalUsed = game.map.flat().filter((t) => t.signal).length;
}

// Runs an edit, keeps the previous layout for undo and recounts the budget.
function editPuzzle(change) {
  const before = puzzleLayout(), result = change();
  if (result && JSON.stringify(before) !== JSON.stringify(puzzleLayout())) {
    puzzle.undo.push(before); puzzleUi.showText = false;
    if (puzzle.undo.length > 100) puzzle.undo.shift();
    countPuzzleParts(); mark3dDirty(); storePuzzleLayout();
  }
  return result;
}

function undoPuzzle() {
  if (!puzzleEditing() || !puzzle.undo.length) return false;
  cancelConstruction();
  applyPuzzleLayout(puzzle.undo.pop()); storePuzzleLayout();
  return true;
}

function clearPuzzle() {
  if (!puzzleEditing()) return false;
  cancelConstruction();
  return editPuzzle(() => { buildPuzzleWorld(puzzle.level); return true; });
}

// Platforms are dead ends: track joins only their last tile.
function closedPlatform(tile) {
  if (!tile || tile.station === null) return false;
  const open = game.stations[tile.station].tiles.at(-1);
  return open.x !== tile.x || open.y !== tile.y;
}

// Drawing follows the finger tile by tile (instead of a planned route), so every tile of the budget is
// a deliberate choice. Going back shortens the line; it ends on the first existing track it meets.
function tracePuzzle(tile) {
  if (!construction.start || !tile) return;
  const erase = construction.kind !== "rail", path = construction.path;
  if (!path.length) path.push({ ...construction.start });
  construction.end = { x: tile.x, y: tile.y }; construction.error = "";
  const at = (p) => getTile(p.x, p.y);
  for (let guard = 0; guard < 300; guard++) {
    const last = path.at(-1), dx = tile.x - last.x, dy = tile.y - last.y;
    if (!dx && !dy) break;
    const seen = path.findIndex((p) => p.x === tile.x && p.y === tile.y);
    if (!erase && seen >= 0) { path.length = seen + 1; break; }
    const next = Math.abs(dx) >= Math.abs(dy) ? { x: last.x + Math.sign(dx), y: last.y } : { x: last.x, y: last.y + Math.sign(dy) };
    if (erase) { path.push(next); continue; }
    if (path.length > 1 && passable(at(last), "rail")) break;
    const back = path.findIndex((p) => p.x === next.x && p.y === next.y);
    if (back >= 0) { path.length = back + 1; continue; }
    const nextTile = at(next);
    // Sliding along connected track before leaving it only moves the starting point.
    if (path.length === 1 && networkConnected(at(last), nextTile, "rail")) { path[0] = next; construction.start = { ...next }; continue; }
    if (closedPlatform(nextTile)) { construction.error = "Der Bahnsteig lässt sich nur am offenen Ende anschließen."; break; }
    if (!constructionPointAllowed(nextTile, true, "rail")) { construction.error = "Hier lässt sich kein Gleis bauen."; break; }
    path.push(next);
  }
  if (!erase) {
    const fresh = path.filter((p) => !at(p).build).length, left = puzzleMaking() ? Infinity : puzzle.level.track - puzzle.trackUsed;
    if (!constructionPointAllowed(at(path[0]), true, "rail")) construction.error = "Hier lässt sich kein Gleis bauen.";
    else if (path.length > 1 && closedPlatform(at(path[0]))) construction.error = "Der Bahnsteig lässt sich nur am offenen Ende anschließen.";
    else if (fresh > left) construction.error = `Dafür reichen die Gleise nicht: ${fresh} nötig, ${left} übrig.`;
  }
  construction.cost = 0; construction.revision++;
}

// Called when the finger or mouse button is lifted: puzzles build at once, undo replaces the confirmation.
function finishPuzzleDrawing() {
  if (puzzleMaking() && construction.kind !== "rail") return finishEditorStroke();
  const { kind, path, error } = construction;
  if (kind === "bulldoze") {
    const points = path.map((p) => ({ ...p }));
    cancelConstruction();
    return editPuzzle(() => erasePuzzleTiles(points));
  }
  if (path.length < 2) { cancelConstruction(); if (error) flash(error); else flash("Zum Bauen über die Felder ziehen."); return false; }
  // An obstacle only ends the line; too little track or a bad start cancels it.
  const allowed = constructionPointAllowed(getTile(path[0].x, path[0].y), true, "rail") && !closedPlatform(getTile(path[0].x, path[0].y));
  if (error && (!allowed || error.startsWith("Dafür"))) { cancelConstruction(); flash(error); return false; }
  construction.error = ""; construction.frozen = true;
  const built = puzzleMaking() ? confirmConstruction() && storeEditorTrack() : editPuzzle(() => confirmConstruction());
  if (!built) cancelConstruction(); else if (error) flash(error);
  return built;
}

function erasePuzzleTiles(points) {
  let changed = false;
  for (const p of points) {
    const tile = getTile(p.x, p.y);
    if (tile?.signal) { tile.signal = null; changed = true; if (points.length === 1) return true; }
    if (!puzzleOwnTrack(tile)) continue;
    tile.build = null; delete tile.links; changed = true;
    for (const d of Object.values(railDirections)) {
      const next = getTile(tile.x + d.x, tile.y + d.y);
      if (next?.links) next.links &= ~networkBit(next, tile);
    }
  }
  if (!changed) { if (points.length === 1) flash(puzzle.fixed.has(tileKey(points[0].x, points[0].y)) ? "Dieses Gleis gehört zum Rätsel und bleibt." : "Hier ist nichts zu entfernen."); return false; }
  // Signals need exactly two connections; one next to a removed tile goes with it.
  for (const tile of game.map.flat()) if (tile.signal && !signalTrackDirection(tile)) tile.signal = null;
  return true;
}

// Tapping a track tile cycles: one way, other way, both ways, none. A signal of the other type is converted first.
function cyclePuzzleSignal(tile) {
  const axis = signalTrackDirection(tile), type = puzzle.signalType;
  if (!axis) { flash(tile && passable(tile, "rail") ? "Signale brauchen ein gerades Gleis ohne Weiche." : "Signale stehen auf Gleisen."); return false; }
  const old = tile.signal;
  if (!old && puzzle.signalUsed >= puzzle.level.signals) { flash(puzzle.level.signals ? "Alle Signale sind verbaut." : "Dieses Rätsel geht ohne Signale."); return false; }
  return editPuzzle(() => {
    if (!old) tile.signal = { direction: axis, oneWay: true, type };
    else if ((old.type || "block") !== type) tile.signal = { ...old, type };
    else if (!old.oneWay) tile.signal = null;
    else if (old.direction === axis) tile.signal = { ...old, direction: railOpposites[axis] };
    else tile.signal = { ...old, direction: axis, oneWay: false };
    return true;
  });
}

function puzzleRouteError() {
  for (const [i, train] of puzzle.level.trains.entries()) {
    const from = game.stations[train.from], to = game.stations[train.to];
    if (!findPath(from, to, "rail")) return `Zug ${i + 1} findet keinen Weg von ${from.name} nach ${to.name}.`;
    if (!findPath(to, from, "rail")) return `Zug ${i + 1} findet keinen Rückweg von ${to.name} nach ${from.name}.`;
  }
  return "";
}

function startPuzzleRun() {
  if (!puzzleEditing()) return false;
  cancelConstruction();
  const error = puzzleRouteError();
  if (error) { flash(error); return false; }
  Object.assign(puzzle, { phase: "run", time: 0, rest: 0, result: null });
  game.vehicles = []; game.nextVehicleId = 0;
  puzzle.trains = puzzle.level.trains.map((train, i) => {
    const carCount = train.wagons + 1;
    const vehicle = {
      id: i, type: "train", from: train.from, to: train.to, path: findPath(game.stations[train.from], game.stations[train.to], "rail"),
      index: 0, dir: 1, progress: 0, cargo: train.cargo, carCount, purchaseCost: 0, stopped: false, loadMode: "available",
      reverseMode: "classic", load: 0, capacity: train.wagons * 20, speed: 0.82, profit: 0,
    };
    return { vehicle, placed: false, delivered: 0, load: 0, position: 0, idle: 0 };
  });
  game.nextVehicleId = puzzle.trains.length;
  placePuzzleTrains();
  return true;
}

// Trains sharing a home station leave the depot one after another as soon as their platform is free.
function placePuzzleTrains() {
  for (const train of puzzle.trains) {
    if (train.placed || !prepareRailPlacement(train.vehicle)) continue;
    train.placed = true; train.idle = 0;
    game.vehicles.push(train.vehicle);
    beginStationService(train.vehicle, true);
  }
}

function stopPuzzleRun() {
  if (!puzzleActive() || puzzleEditing() || puzzleMaking()) return false;
  game.vehicles = [];
  Object.assign(puzzle, { phase: "build", trains: [], time: 0, rest: 0, result: null });
  mark3dDirty();
  return true;
}

function updatePuzzle(deltaMs) {
  if (puzzle.phase !== "run" && puzzle.phase !== "won") return;
  puzzle.rest += deltaMs / 1000 * game.speed;
  while (puzzle.rest >= puzzleStep - 1e-9 && (puzzle.phase === "run" || puzzle.phase === "won")) { puzzle.rest -= puzzleStep; stepPuzzle(); }
}

function stepPuzzle() {
  for (const station of game.stations) for (const cargo of station.produces) station.waiting[cargo] = 420;
  if (puzzle.trains.some((train) => !train.placed)) placePuzzleTrains();
  updateVehicles(puzzleStep);
  puzzle.time += puzzleStep;
  for (const train of puzzle.trains) {
    const v = train.vehicle, position = trainPosition(v), working = train.placed && ["load", "unload"].includes(v.servicePhase);
    if (train.load > 0 && v.load === 0) train.delivered++;
    train.idle = working || Math.abs(position - train.position) > 1e-5 ? 0 : train.idle + puzzleStep;
    train.load = v.load; train.position = position;
  }
  if (puzzle.phase !== "run") return;
  if (puzzle.trains.every((train) => train.delivered >= puzzle.level.goal)) finishPuzzle(true);
  else if (puzzle.trains.every((train) => train.idle > puzzleJamSeconds)) finishPuzzle(false, "Blockade");
  else if (puzzle.trains.some((train) => train.idle > puzzleStarveSeconds)) finishPuzzle(false, "Ein Zug kommt nicht voran");
}

// Trains that hold what this train needs next.
function puzzleBlockers(train) {
  const v = train.vehicle, max = v.path.length - 1, position = trainPosition(v);
  const others = game.vehicles.filter((other) => other !== v);
  for (const reach of [0, 1, 2, 3, max]) {
    const end = clamp(position + v.dir * reach, 0, max);
    const claim = trainClaims(v, position, { end, direction: v.dir });
    const blockers = others.filter((other) => {
      const held = heldClaims(other);
      return [...claim.tiles].some((key) => held.tiles.has(key)) || [...claim.blocks].some((key) => held.usedBlocks.has(key)) || [...held.blocks].some((key) => claim.usedBlocks.has(key));
    });
    if (blockers.length) return blockers.map((other) => other.id + 1);
  }
  return [];
}

function puzzleStars(level, track, signals, time) {
  return 1 + (track <= level.stars.track && signals <= level.stars.signals ? 1 : 0) + (time <= level.stars.time ? 1 : 0);
}

function finishPuzzle(won, reason = "") {
  puzzle.phase = won ? "won" : "failed";
  if (won) {
    const time = Math.round(puzzle.time), proof = puzzle.level.mine && adoptAuthorRun(puzzle.trackUsed, puzzle.signalUsed, time), stars = puzzleStars(puzzle.level, puzzle.trackUsed, puzzle.signalUsed, time);
    puzzle.result = { won, stars, track: puzzle.trackUsed, signals: puzzle.signalUsed, time, proof };
    storePuzzleResult(puzzle.result);
  } else {
    const waiting = puzzle.trains.filter((train) => train.idle > puzzleJamSeconds).map((train) => {
      const blockers = puzzleBlockers(train), name = `Zug ${train.vehicle.id + 1}`;
      return blockers.length ? `${name} ${train.placed ? "wartet auf" : "kommt nicht aus dem Depot wegen"} Zug ${blockers.join(" und ")}.` : `${name} findet keinen freien Weg.`;
    });
    puzzle.result = { won, reason, waiting };
  }
  // The result card is taller than the controls: keep the whole map, and with it the jam, in view.
  renderPuzzleUi(); fitPuzzleCamera();
}

function puzzleProgress() {
  if (puzzle.progress) return puzzle.progress;
  puzzle.progress = { solved: {}, layouts: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(puzzleKey) || "null"), ids = { has: (id) => PUZZLES.some((level) => level.id === id) || ownPuzzleId.test(id) };
    const count = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
    for (const [id, best] of Object.entries(saved?.solved || {})) if (ids.has(id) && best && count(best.stars, 3) && best.stars > 0 && count(best.track, 999) && count(best.time, 99999)) puzzle.progress.solved[id] = { stars: best.stars, track: best.track, time: best.time };
    for (const [id, layout] of Object.entries(saved?.layouts || {})) if (ids.has(id) && Array.isArray(layout)) puzzle.progress.layouts[id] = layout;
  } catch {}
  return puzzle.progress;
}

function storePuzzleProgress() { try { localStorage.setItem(puzzleKey, JSON.stringify(puzzleProgress())); } catch {} }

function storePuzzleLayout() { puzzleProgress().layouts[puzzle.level.id] = puzzleLayout(); storePuzzleProgress(); }

// ---- User interface ----

const puzzleColors = ["#b8392f", "#2864b4", "#9a5f00", "#7a3fa0"];
const puzzleUi = { labels: [], key: "", showText: true, free: null };

function openPuzzle(index) { return Boolean(PUZZLES[index]) && openPuzzleLevel(PUZZLES[index]); }

function openPuzzleLevel(level) {
  parkFreeWorld();
  Object.assign(game, { tool: level.track ? "rail" : "signal" });
  Object.assign(puzzle, { level, phase: "build" });
  if (!applyPuzzleLayout(puzzleProgress().layouts[level.id] || [])) flash("Der gespeicherte Bau passt nicht mehr, das Rätsel beginnt neu.");
  showPuzzle();
  return true;
}

// Clears the stage for a puzzle or the editor.
function parkFreeWorld() {
  exitCabView(); cancelConstruction();
  ui.toast.classList.remove("show"); // messages from the free world do not belong here
  if (!puzzleActive()) {
    // Store the free world first, then park it. saveGame does nothing while a puzzle is active.
    if (!management.invalidSave) saveGame(true);
    puzzle.backup = { game: { ...game }, width: config.width, height: config.height, orbit: { ...three.orbit } };
  }
  for (const vehicle of game.vehicles) invalidateVehicleMesh(vehicle);
  Object.assign(game, { cash: 1e9, loan: 0, speed: 2, selected: null, hover: null, log: [], stats: null, tasks: null, showBlocks: true });
  Object.assign(puzzle, { undo: [], trains: [], time: 0, rest: 0, result: null, signalType: "block", hintShown: false });
  mapCoordinates.last = null; mapCoordinates.target = null; three.inertia = null;
}

function showPuzzle() {
  puzzleUi.showText = true;
  document.body.dataset.mode = "puzzle";
  lastFrame = performance.now();
  buildPuzzleLabels(); renderPuzzleUi(); fitPuzzleCamera();
}

function leavePuzzle() {
  if (!puzzleActive()) return false;
  cancelConstruction();
  for (const vehicle of game.vehicles) invalidateVehicleMesh(vehicle);
  const { backup } = puzzle;
  Object.assign(puzzle, { level: null, phase: "build", backup: null, undo: [], trains: [], result: null });
  config.width = backup.width; config.height = backup.height;
  Object.assign(game, backup.game, { hover: null, tool: "inspect" });
  Object.assign(three.orbit, backup.orbit);
  document.querySelectorAll("[data-tool]").forEach((button) => button.classList.toggle("active", button.dataset.tool === "inspect"));
  delete document.body.dataset.mode;
  mapCoordinates.last = null; mapCoordinates.target = null;
  management.fleetKey = ""; management.editorKey = ""; management.depotKey = "";
  mark3dDirty(); renderLog(); buildPuzzleLabels(); renderPuzzleUi();
  if (typeof renderTaskUi === "function") renderTaskUi(true);
  lastFrame = performance.now();
  return true;
}

// Fits the whole map between the puzzle controls, looking almost straight down. On wide screens the
// (tall) maps are turned by a quarter so that they fill the screen in landscape too.
function fitPuzzleCamera() {
  if (!three.ready || !puzzleActive()) return;
  resize3d();
  const map = mapWrap.getBoundingClientRect(), free = { left: 6, top: 6, right: map.width - 6, bottom: map.height - 6 };
  for (const id of ["puzzleHead", "puzzleBar"]) {
    const box = document.getElementById(id).getBoundingClientRect();
    if (!box.width) continue;
    if (box.width > box.height) { if (box.top < map.height / 2) free.top = Math.max(free.top, box.bottom - map.top + 6); else free.bottom = Math.min(free.bottom, box.top - map.top - 6); }
    else if (box.left + box.width / 2 < map.width / 2) free.left = Math.max(free.left, box.right - map.left + 6);
    else free.right = Math.min(free.right, box.left - map.left - 6);
  }
  const wide = free.right - free.left > free.bottom - free.top, tall = config.height >= config.width, orbit = three.orbit;
  Object.assign(orbit, { targetX: 0, targetZ: 0, yaw: wide === tall ? -Math.PI / 2 : 0, pitch: 1.35 });
  three.inertia = null;
  const x = config.width * threeConfig.tileSize / 2, z = config.height * threeConfig.tileSize / 2;
  const box = () => {
    syncOrbitCamera();
    const points = [[-x, -z], [x, -z], [-x, z], [x, z]].map(([px, pz]) => new THREE.Vector3(px, 0, pz).project(three.camera));
    const xs = points.map((p) => (p.x + 1) / 2 * map.width), ys = points.map((p) => (1 - p.y) / 2 * map.height);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  };
  orbit.distance = 30;
  for (let i = 0; i < 8; i++) {
    const seen = box();
    orbit.distance = clamp(orbit.distance * Math.max((seen.right - seen.left) / (free.right - free.left), (seen.bottom - seen.top) / (free.bottom - free.top)), 8, mapZoomLimit());
    const now = box(), rect = three.renderer.domElement.getBoundingClientRect();
    const middle = groundPointAt(rect.left + (now.left + now.right) / 2, rect.top + (now.top + now.bottom) / 2);
    const wanted = groundPointAt(rect.left + (free.left + free.right) / 2, rect.top + (free.top + free.bottom) / 2);
    if (middle && wanted) { orbit.targetX += middle.x - wanted.x; orbit.targetZ += middle.z - wanted.z; }
  }
  syncOrbitCamera();
  puzzleUi.free = free;
}

// Finger taps are imprecise: use the closest track tile that can carry a signal.
function puzzleSignalTile(tile, event) {
  if (signalTrackDirection(tile) || !three.ready) return tile;
  const point = groundPointAt(event.clientX, event.clientY);
  if (!point) return tile;
  let best = tile, distance = threeConfig.tileSize;
  for (let y = tile.y - 1; y <= tile.y + 1; y++) for (let x = tile.x - 1; x <= tile.x + 1; x++) {
    const near = getTile(x, y), world = tileToWorld3d(x, y), d = Math.hypot(world.x - point.x, world.z - point.z);
    if (near && d < distance && signalTrackDirection(near)) { best = near; distance = d; }
  }
  return best;
}

function buildPuzzleLabels() {
  const layer = document.getElementById("puzzleLabels"), items = [];
  const badge = (i) => { const b = document.createElement("b"); b.textContent = String(i + 1); b.style.background = puzzleColors[i]; return b; };
  if (puzzleActive()) {
    for (const station of game.stations) {
      const node = document.createElement("span"), name = document.createElement("span"), industry = game.map.flat().filter((t) => t.industry !== null && game.industries[t.industry].stationId === station.id);
      const spot = industry.length ? industry : station.tiles;
      node.className = "puzzle-label"; name.textContent = station.name;
      node.append(name, ...puzzle.level.trains.flatMap((train, i) => train.from === station.id || train.to === station.id ? [badge(i)] : []));
      items.push({ node, at: () => ({ x: spot.reduce((n, t) => n + t.x, 0) / spot.length, y: spot.reduce((n, t) => n + t.y, 0) / spot.length }) });
    }
    puzzle.level.trains.forEach((_, i) => {
      const node = badge(i); node.className = "puzzle-train";
      items.push({ node, at: () => { const train = puzzle.trains[i]; return train?.placed ? sampleVehiclePath(train.vehicle, 0).tile : null; } });
    });
  }
  puzzleUi.labels = items;
  layer.replaceChildren(...items.map((item) => item.node));
}

function updatePuzzleLabels() {
  if (!three.ready || !puzzleUi.labels.length) return;
  three.camera.updateMatrixWorld();
  const width = threeViewport.clientWidth, height = threeViewport.clientHeight, left = puzzleUi.free?.left ?? 0, right = puzzleUi.free?.right ?? width;
  for (const { node, at } of puzzleUi.labels) {
    const point = at();
    node.hidden = !point;
    if (!point) continue;
    const world = tileToWorld3d(point.x, point.y), v = new THREE.Vector3(world.x, 0.3, world.z).project(three.camera);
    const half = node.offsetWidth / 2;
    node.style.transform = `translate(-50%, -50%) translate(${clamp((v.x + 1) / 2 * width, left + half, Math.max(left + half, right - half)).toFixed(1)}px, ${((1 - v.y) / 2 * height).toFixed(1)}px)`;
  }
}

function puzzleClock(seconds) { return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`; }
function starText(stars) { return "\u2605".repeat(stars) + "\u2606".repeat(3 - stars); }

function puzzleTrainState(train) {
  if (train.delivered >= puzzle.level.goal) return "fertig";
  if (!train.placed) return "im Depot";
  if (train.vehicle.servicePhase) return "am Bahnsteig";
  return train.idle > 1 ? "wartet" : "faehrt";
}

function renderPuzzleUi() {
  const node = (id) => document.getElementById(id), active = puzzleActive();
  for (const id of ["puzzleHead", "puzzleBar", "puzzleLabels"]) node(id).hidden = !active;
  if (!active) { puzzleUi.key = ""; return; }
  const { level, phase, result } = puzzle, index = PUZZLES.indexOf(level), build = phase === "build", making = phase === "edit";
  const left = construction.start && construction.kind === "rail" ? construction.path.filter((p) => !getTile(p.x, p.y).build).length : 0;
  const states = puzzle.trains.map((train) => [train.delivered, puzzleTrainState(train)]);
  const key = JSON.stringify([level.id, phase, puzzle.trackUsed, puzzle.signalUsed, left, states, Math.floor(puzzle.time), game.tool, game.speed, game.showBlocks, puzzle.signalType, puzzle.undo.length, puzzle.hintShown, puzzleUi.showText, result, making && editorUiKey()]);
  if (key === puzzleUi.key) return;
  puzzleUi.key = key;
  renderEditorUi(making);
  setText(node("puzzleName"), index < 0 ? level.title : `${index + 1}. ${level.title}`);
  setText(node("puzzleGoal"), making ? "Editor" : `${level.trains.length === 1 ? "Der Zug liefert" : "Jeder Zug liefert"} ${level.goal}x`);
  node("puzzleText").hidden = !build && !making || !puzzleUi.showText && !puzzle.hintShown;
  setText(node("puzzleText"), puzzle.hintShown ? `Tipp: ${level.hint}` : making ? editorHelp : level.text || "Bringe alle Züge ans Ziel, ohne dass sie sich blockieren.");
  node("puzzleHint").setAttribute("aria-pressed", String(puzzle.hintShown));
  node("puzzleHint").hidden = !build || !level.hint || Boolean(level.mine);
  node("puzzleEdit").hidden = !build || !level.mine;
  node("puzzleBlocks").hidden = making;
  node("puzzleBlocks").setAttribute("aria-pressed", String(game.showBlocks));
  node("puzzleMeter").hidden = !build; node("puzzleTrains").hidden = build || making;
  setText(node("puzzleTrack"), `Gleise ${puzzle.trackUsed + left}/${level.track}${level.track && level.stars.time ? ` (\u2605${level.stars.track})` : ""}`);
  node("puzzleTrack").classList.toggle("over", puzzle.trackUsed + left > level.track);
  setText(node("puzzleSignals"), `Signale ${puzzle.signalUsed}/${level.signals}${level.signals && level.stars.time ? ` (\u2605${level.stars.signals})` : ""}`);
  setText(node("puzzleBest"), puzzleProgress().solved[level.id] ? starText(puzzleProgress().solved[level.id].stars) : "");
  if (!build && !making) node("puzzleTrains").replaceChildren(...puzzle.trains.map((train, i) => {
    const chip = document.createElement("span"), number = document.createElement("b"), text = document.createElement("span");
    number.textContent = String(i + 1); number.style.background = puzzleColors[i];
    text.textContent = `${Math.min(train.delivered, level.goal)}/${level.goal} ${states[i][1]}`;
    chip.className = states[i][1] === "wartet" || states[i][1] === "im Depot" ? "waiting" : ""; chip.append(number, text);
    return chip;
  }));
  node("puzzleBuild").hidden = !build; node("puzzleRun").hidden = phase !== "run"; node("puzzleResult").hidden = !result;
  document.querySelectorAll("[data-puzzle-tool]").forEach((button) => {
    const tool = button.dataset.puzzleTool;
    button.classList.toggle("active", game.tool === tool);
    button.disabled = tool === "rail" && !level.track || tool === "signal" && !level.signals;
  });
  node("puzzleSignalType").hidden = !build || !level.path || game.tool !== "signal";
  document.querySelectorAll("[data-signal-type]").forEach((button) => button.classList.toggle("active", button.dataset.signalType === puzzle.signalType));
  node("puzzleUndo").disabled = !puzzle.undo.length;
  document.querySelectorAll("[data-puzzle-speed]").forEach((button) => button.classList.toggle("active", Number(button.dataset.puzzleSpeed) === game.speed));
  setText(node("puzzleTime"), puzzleClock(puzzle.time));
  if (result) {
    node("puzzleResult").classList.toggle("failed", !result.won);
    setText(node("puzzleResultTitle"), result.won ? "Geschafft" : result.reason);
    const lines = !result.won ? result.waiting : [
      `\u2605 Alle Ladungen geliefert`,
      `${result.track <= level.stars.track && result.signals <= level.stars.signals ? "\u2605" : "\u2606"} Sparsam: ${result.track} Gleise, ${result.signals} Signale (Ziel ${level.stars.track} und ${level.stars.signals})`,
      `${result.time <= level.stars.time ? "\u2605" : "\u2606"} Schnell: ${puzzleClock(result.time)} (Ziel ${puzzleClock(level.stars.time)})`,
    ];
    if (result.proof) lines.push("Dein bester Bau ist jetzt das Ziel für die Sterne. Du kannst das Rätsel teilen.");
    node("puzzleResultText").replaceChildren(...lines.map((line) => { const row = document.createElement("span"); row.textContent = line; return row; }));
    node("puzzleNext").hidden = !result.won || index < 0 || index + 1 >= PUZZLES.length;
    node("puzzleShare").hidden = !result.won || index >= 0;
  }
}

// Called every frame from updateUi.
function updatePuzzleUi() { renderPuzzleUi(); updatePuzzleLabels(); }

function renderPuzzleDialog() {
  const solved = puzzleProgress().solved, total = PUZZLES.reduce((sum, level) => sum + (solved[level.id]?.stars || 0), 0);
  setText(document.getElementById("puzzleTotal"), `${total} von ${PUZZLES.length * 3} Sternen`);
  document.getElementById("puzzleLeave").hidden = !puzzleActive();
  renderOwnPuzzles();
  document.getElementById("puzzleList").replaceChildren(...PUZZLES.map((level, i) => {
    const item = document.createElement("li");
    item.append(puzzleListButton(level, `${i + 1}. ${level.title}`, () => openPuzzle(i)));
    return item;
  }));
}

function puzzleListButton(level, name, open, note = "") {
  const button = document.createElement("button"), title = document.createElement("strong"), stars = document.createElement("span"), info = document.createElement("small");
  const best = puzzleProgress().solved[level.id];
  title.textContent = name;
  stars.className = "puzzle-stars"; stars.textContent = starText(best?.stars || 0); stars.setAttribute("aria-label", `${best?.stars || 0} von 3 Sternen`);
  info.textContent = `${note}${level.trains.length} ${level.trains.length === 1 ? "Zug" : "Züge"} | ${level.track ? `${level.track} Gleise` : "Gleis liegt schon"} | ${level.signals ? `${level.signals} Signale` : "ohne Signale"}`;
  button.type = "button"; button.className = puzzle.level?.id === level.id ? "current" : ""; button.append(title, stars, info);
  button.addEventListener("click", () => { document.getElementById("puzzleDialog").close(); open(); });
  return button;
}

function storePuzzleResult({ stars, track, time }) {
  const best = puzzleProgress().solved[puzzle.level.id];
  // Stars are collected across attempts of one layout only; keep the better attempt.
  if (!best || stars > best.stars || stars === best.stars && (track < best.track || track === best.track && time < best.time)) puzzleProgress().solved[puzzle.level.id] = { stars, track, time };
  storePuzzleProgress();
}

function initPuzzles() {
  const node = (id) => document.getElementById(id), dialog = node("puzzleDialog");
  const on = (id, action) => node(id).addEventListener("click", () => { action(); renderPuzzleUi(); });
  const open = () => { cancelConstruction(); renderPuzzleDialog(); dialog.showModal(); };
  on("puzzleButton", open); on("puzzleMenu", open);
  on("closePuzzles", () => dialog.close());
  on("puzzleLeave", () => { dialog.close(); leavePuzzle(); });
  on("puzzleTitle", () => { puzzleUi.showText = puzzle.hintShown || !puzzleUi.showText; puzzle.hintShown = false; });
  on("puzzleHint", () => { puzzle.hintShown = !puzzle.hintShown; });
  on("puzzleBlocks", () => { game.showBlocks = !game.showBlocks; mark3dDirty(); });
  on("puzzleFit", fitPuzzleCamera);
  on("puzzleUndo", undoPuzzle);
  on("puzzleClear", () => { if (clearPuzzle()) flash("Alles entfernt. Rückgängig holt es zurück."); });
  on("puzzleEdit", () => openEditor(puzzle.level.id));
  on("puzzleShare", () => sharePuzzle(puzzle.level));
  on("puzzleStart", () => { puzzleUi.showText = false; startPuzzleRun(); });
  on("puzzleStop", stopPuzzleRun);
  on("puzzleRebuild", () => { stopPuzzleRun(); renderPuzzleUi(); fitPuzzleCamera(); });
  on("puzzleNext", () => openPuzzle(PUZZLES.indexOf(puzzle.level) + 1));
  document.querySelectorAll("[data-puzzle-tool]").forEach((button) => button.addEventListener("click", () => { cancelConstruction(); game.tool = button.dataset.puzzleTool; renderPuzzleUi(); }));
  document.querySelectorAll("[data-signal-type]").forEach((button) => button.addEventListener("click", () => { puzzle.signalType = button.dataset.signalType; renderPuzzleUi(); }));
  document.querySelectorAll("[data-puzzle-speed]").forEach((button) => button.addEventListener("click", () => { game.speed = Number(button.dataset.puzzleSpeed); renderPuzzleUi(); }));
  window.addEventListener("resize", () => { if (puzzleActive()) requestAnimationFrame(fitPuzzleCamera); });
  renderPuzzleUi();
}

initPuzzles();
