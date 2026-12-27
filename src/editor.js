// Puzzle editor and share links. A player-made puzzle is a normal puzzle level (see PUZZLES in puzzles.js)
// with given track as [[x, y, links]]. It travels as a short text code in the part of the address behind
// "#", which browsers never send to a server. Only puzzles their author has solved can be shared: that
// run proves they can be done and sets the star targets.
const ownPuzzleKey = "libre-transport-own-puzzles-v1";
const puzzleHome = "https://dg1001.github.io/weichenwerk/"; // used in links when the game runs from a local file
const editorLimits = { minWidth: 7, maxWidth: 13, minHeight: 7, maxHeight: 18, stations: 6, trains: 4, wagons: 3, track: 99, signals: 30, goal: 5, title: 40, text: 240, name: 14, code: 6000, puzzles: 100 };
const editorTerrain = ".f,wIh";
const editorOpenGround = ".f,";
const editorCargo = ["coal", "grain", "goods", "passengers"];
const editorNames = ["Zeche", "Fabrik", "Kraftwerk", "Farm", "Mühle", "Hafen"];
const editorSides = ["east", "south", "west", "north"];
const editorHelp = "Male Gelände, setze Bahnhöfe, lege festes Gleis. Züge und Budget stehen unter Vorgaben. Dann Testen: Hast du dein Rätsel gelöst, kannst du es teilen.";

const editor = { id: null, undo: [], brush: "f", memory: null, share: null };

// ---- Level data ----

function blankPuzzle() {
  const map = Array.from({ length: 13 }, () => ".".repeat(11));
  map[0] = "II" + ".".repeat(9); map[12] = ".".repeat(9) + "II";
  return tidyPuzzleLevel({
    title: "Mein Rätsel", text: "", hint: "", map, given: [],
    stations: [{ name: "Zeche", tiles: [[0, 1], [1, 1]] }, { name: "Fabrik", tiles: [[10, 11], [9, 11]] }],
    trains: [{ from: 0, to: 1, wagons: 2, cargo: "coal" }, { from: 1, to: 0, wagons: 2, cargo: "goods" }],
    track: 24, signals: 4, goal: 2, path: true, stars: { track: 0, signals: 0, time: 0 },
  });
}

function editorText(value, max) { return String(value ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").trim().slice(0, max).trim(); }

// Brings a level into its one valid form: links only between neighbours that both have them, closed
// platform ends, no track in water or buildings, and what stations supply and accept follows from the trains.
function tidyPuzzleLevel(level) {
  const height = level.map.length, width = level.map[0].length, key = (x, y) => y * width + x, links = new Map(), closed = new Map();
  for (const [x, y, value] of level.given) if (x >= 0 && y >= 0 && x < width && y < height && editorOpenGround.includes(level.map[y][x])) links.set(key(x, y), { x, y, value });
  for (const { tiles: [end, open] } of level.stations) {
    const a = { x: end[0], y: end[1] }, b = { x: open[0], y: open[1] };
    links.set(key(a.x, a.y), { ...a, value: networkBit(a, b) });
    links.set(key(b.x, b.y), { ...b, value: (links.get(key(b.x, b.y))?.value || 0) | networkBit(b, a) });
    closed.set(key(a.x, a.y), key(b.x, b.y));
  }
  const stationTiles = new Set([...closed].flat());
  level.given = [...links.values()].map((tile) => {
    let value = 0;
    for (const d of Object.values(railDirections)) {
      const next = { x: tile.x + d.x, y: tile.y + d.y }, there = next.x >= 0 && next.x < width ? links.get(key(next.x, next.y)) : null;
      if (!there || !(tile.value & networkBit(tile, next)) || !(there.value & networkBit(next, tile))) continue;
      const from = key(tile.x, tile.y), to = key(next.x, next.y);
      if (closed.has(from) && closed.get(from) !== to || closed.has(to) && closed.get(to) !== from) continue;
      value |= networkBit(tile, next);
    }
    return [tile.x, tile.y, value];
  }).filter(([x, y, value]) => value || stationTiles.has(key(x, y))).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  level.stations.forEach((station, i) => {
    station.produces = [...new Set(level.trains.filter((t) => t.from === i).map((t) => t.cargo))];
    station.accepts = [...new Set(level.trains.filter((t) => t.to === i).map((t) => t.cargo))];
  });
  return level;
}

// Throws with a message for the player when a level is not allowed. Links from others pass through here too.
function checkPuzzleLevel(level) {
  const limits = editorLimits, fail = (message) => { throw new Error(message); };
  const count = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const height = level.map.length, width = level.map[0]?.length;
  if (!count(width, limits.minWidth, limits.maxWidth) || !count(height, limits.minHeight, limits.maxHeight)) fail("Diese Kartengröße geht nicht.");
  if (!level.map.every((row) => row.length === width && [...row].every((char) => editorTerrain.includes(char)))) fail("Die Karte ist beschädigt.");
  if (!level.title) fail("Das Rätsel braucht einen Titel.");
  if (level.stations.length > limits.stations) fail(`Mehr als ${limits.stations} Bahnhöfe gehen nicht.`);
  const used = new Set();
  for (const { name, tiles } of level.stations) {
    if (!name) fail("Jeder Bahnhof braucht einen Namen.");
    for (const [x, y] of tiles) {
      if (!count(x, 0, width - 1) || !count(y, 0, height - 1) || !editorOpenGround.includes(level.map[y][x]) || used.has(`${x},${y}`)) fail("Hier passt kein Bahnhof hin: Er braucht zwei freie Felder.");
      used.add(`${x},${y}`);
    }
  }
  if (level.trains.length > limits.trains) fail(`Mehr als ${limits.trains} Züge gehen nicht.`);
  for (const [i, train] of level.trains.entries()) {
    if (!count(train.from, 0, level.stations.length - 1) || !count(train.to, 0, level.stations.length - 1)) fail(`Zug ${i + 1} braucht zwei Bahnhöfe.`);
    if (train.from === train.to) fail(`Zug ${i + 1}: Start und Ziel müssen verschieden sein.`);
    if (!count(train.wagons, 1, limits.wagons) || !editorCargo.includes(train.cargo)) fail(`Zug ${i + 1} ist ungültig.`);
  }
  for (const station of level.stations) {
    const both = station.produces.find((cargo) => station.accepts.includes(cargo));
    if (both) fail(`${station.name} kann ${cargoMeta[both].label} nicht zugleich liefern und annehmen. Gib einem der Züge andere Fracht.`);
  }
  if (!count(level.track, 0, limits.track) || !count(level.signals, 0, limits.signals) || !count(level.goal, 1, limits.goal)) fail("Das Budget ist ungültig.");
  if (!count(level.stars.time, 0, 3600) || !count(level.stars.track, 0, level.track) || !count(level.stars.signals, 0, level.signals)) fail("Die Sterne sind ungültig.");
  return level;
}

function puzzleGap(level) {
  if (level.stations.length < 2) return "Es fehlen noch Bahnhöfe: mindestens zwei.";
  if (!level.trains.length) return "Es fehlt noch ein Zug (unter Vorgaben).";
  return "";
}

// ---- Code: JSON list, run lengths for the map, base64url, and a check sum that notices cut-off links ----

const packRuns = (text) => text.replace(/(.)\1+/g, (run, char) => char + run.length);
function unpackRuns(text, size) {
  let out = "";
  if (typeof text !== "string" || !/^(?:[a-zA-Z.,]\d{0,3})+$/.test(text)) throw new Error("Code");
  for (const [, char, times] of text.matchAll(/([a-zA-Z.,])(\d*)/g)) { out += char.repeat(Number(times || 1)); if (out.length > size) throw new Error("Code"); }
  if (out.length !== size) throw new Error("Code");
  return out;
}
const codeSum = (body) => (landscapeHash(body) % 1679616).toString(36).padStart(4, "0");

function encodePuzzle(level) {
  const width = level.map[0].length, rail = Array(width * level.map.length).fill("a");
  for (const [x, y, links] of level.given) rail[y * width + x] = String.fromCharCode(97 + links);
  const side = ([[ax, ay], [bx, by]]) => editorSides.findIndex((name) => railDirections[name].x === bx - ax && railDirections[name].y === by - ay);
  const data = [1, level.title, level.text, level.hint, width, level.map.length, packRuns(level.map.join("")), packRuns(rail.join("")),
    level.stations.map((s) => [s.name, ...s.tiles[0], side(s.tiles)]), level.trains.map((t) => [t.from, t.to, t.wagons, editorCargo.indexOf(t.cargo)]),
    [level.track, level.signals, level.goal, level.path ? 1 : 0], [level.stars.track, level.stars.signals, level.stars.time]];
  const bytes = new TextEncoder().encode(JSON.stringify(data)), body = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return body + codeSum(body);
}

// Returns null for anything that is not a complete, valid puzzle.
function decodePuzzle(code) {
  try {
    if (typeof code !== "string" || code.length > editorLimits.code || !/^[A-Za-z0-9_-]{20,}$/.test(code)) return null;
    const body = code.slice(0, -4);
    if (codeSum(body) !== code.slice(-4)) return null;
    const bytes = Uint8Array.from(atob(body.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
    const [version, title, text, hint, width, height, map, rail, stations, trains, [track, signals, goal, path], [starTrack, starSignals, time]] = JSON.parse(new TextDecoder().decode(bytes));
    if (version !== 1 || !(width <= editorLimits.maxWidth && height <= editorLimits.maxHeight) || stations.length > editorLimits.stations || trains.length > editorLimits.trains) return null;
    const terrain = unpackRuns(map, width * height), links = unpackRuns(rail, width * height);
    if (!/^[a-p]*$/.test(links)) return null;
    const level = {
      title: editorText(title, editorLimits.title), text: editorText(text, editorLimits.text), hint: editorText(hint, editorLimits.text),
      map: Array.from({ length: height }, (_, y) => terrain.slice(y * width, (y + 1) * width)),
      given: [...links].flatMap((char, i) => char === "a" ? [] : [[i % width, Math.floor(i / width), char.charCodeAt(0) - 97]]),
      stations: stations.map(([name, x, y, side]) => ({ name: editorText(name, editorLimits.name), tiles: [[x, y], [x + railDirections[editorSides[side]].x, y + railDirections[editorSides[side]].y]] })),
      trains: trains.map(([from, to, wagons, cargo]) => ({ from, to, wagons, cargo: editorCargo[cargo] })),
      track, signals, goal, path: path === 1, stars: { track: starTrack, signals: starSignals, time },
    };
    return checkPuzzleLevel(tidyPuzzleLevel(level));
  } catch { return null; }
}

function puzzleUrl(level) {
  const base = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : puzzleHome;
  return `${base}#r=${encodePuzzle(level)}`;
}

function puzzleCodeFrom(text) {
  const value = String(text || "").trim();
  return /#r=([A-Za-z0-9_-]+)/.exec(value)?.[1] || (/^[A-Za-z0-9_-]+$/.test(value) ? value : "");
}

// ---- Storage. It is read again for every change: a link opens a second tab with the same storage. ----

function ownPuzzles() {
  let saved = editor.memory;
  try { saved = JSON.parse(localStorage.getItem(ownPuzzleKey) || "null") || saved; } catch {}
  return (Array.isArray(saved) ? saved : []).filter((entry) => entry && ownPuzzleId.test(entry.id) && typeof entry.code === "string");
}

function writeOwnPuzzles(list) {
  editor.memory = list;
  try { localStorage.setItem(ownPuzzleKey, JSON.stringify(list)); return true; } catch { return false; }
}

function ownPuzzleLevel(entry) {
  const level = decodePuzzle(entry?.code);
  return level && Object.assign(level, { id: entry.id, mine: entry.id.startsWith("own-") });
}

function storeOwnPuzzle(id, level) {
  const list = ownPuzzles(), entry = { id, code: encodePuzzle(level) }, at = list.findIndex((item) => item.id === id);
  if (at < 0) list.push(entry); else list[at] = entry;
  if (!writeOwnPuzzles(list)) flash("Der Browser konnte das Rätsel nicht speichern.");
}

function deleteOwnPuzzle(id) {
  if (puzzle.level?.id === id) leavePuzzle();
  writeOwnPuzzles(ownPuzzles().filter((entry) => entry.id !== id));
  delete puzzleProgress().solved[id]; delete puzzleProgress().layouts[id];
  storePuzzleProgress();
}

// Opens a puzzle from a link or code and keeps it in the list. Opening it twice does not double it.
function importPuzzle(text) {
  const level = decodePuzzle(puzzleCodeFrom(text));
  if (!level || !level.stars.time || puzzleGap(level)) return false;
  const code = encodePuzzle(level), list = ownPuzzles(), known = list.find((entry) => entry.code === code);
  if (!known && list.length >= editorLimits.puzzles) { flash("Deine Liste ist voll. Lösche zuerst ein Rätsel."); return false; }
  const id = known?.id || `got-${landscapeHash(code).toString(36)}${codeSum(code.slice(0, -4))}`;
  if (!known) storeOwnPuzzle(id, level);
  return openPuzzleLevel(Object.assign(level, { id, mine: id.startsWith("own-") }));
}

// ---- Editing ----

function newPuzzle() {
  const list = ownPuzzles();
  if (list.length >= editorLimits.puzzles) { flash("Deine Liste ist voll. Lösche zuerst ein Rätsel."); return false; }
  let number = 1;
  while (list.some((entry) => entry.id === `own-${number}`)) number++;
  const level = blankPuzzle();
  if (number > 1) level.title += ` ${number}`;
  storeOwnPuzzle(`own-${number}`, level);
  return openEditor(`own-${number}`);
}

function openEditor(id) {
  const level = ownPuzzleLevel(ownPuzzles().find((entry) => entry.id === id));
  if (!level?.mine) return false;
  parkFreeWorld();
  if (editor.id !== id) editor.undo = [];
  editor.id = id;
  Object.assign(game, { tool: "terrain", showBlocks: false });
  Object.assign(puzzle, { level, phase: "edit" });
  buildPuzzleWorld(level); countPuzzleParts();
  showPuzzle();
  return true;
}

// Everything the player can notice while solving. Changing it makes the old proof worthless.
function puzzleRules(level) { return JSON.stringify([level.map, level.given, level.stations.map((s) => s.tiles), level.trains, level.track, level.signals, level.goal, level.path]); }

// Applies a change to a copy, checks it and only then takes it over. Returns the message if it is refused.
function changePuzzle(change, undoable = true) {
  const old = puzzle.level, next = JSON.parse(JSON.stringify(old));
  try {
    change(next); tidyPuzzleLevel(next);
    if (puzzleRules(old) !== puzzleRules(next)) next.stars = { track: 0, signals: 0, time: 0 };
    checkPuzzleLevel(next);
  } catch (error) { rebuildEditorWorld(); return error.message; }
  if (encodePuzzle(old) === encodePuzzle(next)) { rebuildEditorWorld(); return ""; }
  if (undoable) { editor.undo.push(encodePuzzle(old)); if (editor.undo.length > 100) editor.undo.shift(); }
  takePuzzle(next, old);
  return "";
}

function takePuzzle(next, old) {
  const progress = puzzleProgress(), resized = old.map.length !== next.map.length || old.map[0].length !== next.map[0].length;
  if (puzzleRules(old) !== puzzleRules(next)) delete progress.solved[old.id];
  // The author's test layout contains the given track, so it only survives changes that leave that alone.
  if (resized || JSON.stringify(old.given) !== JSON.stringify(next.given)) delete progress.layouts[old.id];
  storePuzzleProgress();
  puzzle.level = next;
  storeOwnPuzzle(next.id, next);
  rebuildEditorWorld();
  if (resized) { renderPuzzleUi(); fitPuzzleCamera(); }
}

function rebuildEditorWorld() { buildPuzzleWorld(puzzle.level); countPuzzleParts(); buildPuzzleLabels(); }

function undoEditor() {
  const level = puzzleMaking() && decodePuzzle(editor.undo.pop());
  if (!level) return false;
  cancelConstruction();
  takePuzzle(Object.assign(level, { id: puzzle.level.id, mine: true }), puzzle.level);
  return true;
}

function reportEditor(message) { if (message) flash(message); else puzzleUi.showText = false; return !message; }

const setMapChar = (level, x, y, char) => { level.map[y] = level.map[y].slice(0, x) + char + level.map[y].slice(x + 1); };

// A finished stroke with the terrain brush or the eraser.
function finishEditorStroke() {
  const { kind } = construction, points = construction.path.map((p) => ({ ...p }));
  cancelConstruction();
  if (kind === "terrain") return reportEditor(changePuzzle((level) => {
    const taken = new Set([...level.given, ...level.stations.flatMap((s) => s.tiles)].map(([x, y]) => `${x},${y}`));
    const free = points.filter((p) => editorOpenGround.includes(editor.brush) || !taken.has(`${p.x},${p.y}`));
    if (!free.length) throw new Error("Hier liegt schon Gleis.");
    for (const p of free) setMapChar(level, p.x, p.y, editor.brush);
  }));
  return reportEditor(changePuzzle((level) => {
    const hit = new Set(points.map((p) => `${p.x},${p.y}`)), on = ([x, y]) => hit.has(`${x},${y}`);
    const stations = level.stations.map((s, i) => s.tiles.some(on) ? i : -1).filter((i) => i >= 0), rails = level.given.filter(on);
    if (stations.length || rails.length) {
      level.given = level.given.filter((entry) => !on(entry));
      dropStations(level, stations);
    } else for (const p of points) setMapChar(level, p.x, p.y, ".");
  }));
}

function dropStations(level, indexes) {
  const gone = new Set(indexes), place = new Map();
  level.stations.forEach((_, i) => { if (!gone.has(i)) place.set(i, place.size); });
  // The platform goes with its station; track that joined it stays.
  const tiles = new Set(indexes.flatMap((i) => level.stations[i].tiles.map(([x, y]) => `${x},${y}`)));
  level.given = level.given.filter(([x, y]) => !tiles.has(`${x},${y}`));
  level.stations = level.stations.filter((_, i) => !gone.has(i));
  level.trains = level.trains.filter((t) => place.has(t.from) && place.has(t.to)).map((t) => ({ ...t, from: place.get(t.from), to: place.get(t.to) }));
}

// Given track is drawn with the player's own track tool; the result is read back from the world.
function storeEditorTrack() {
  const given = puzzleLayout().map(([x, y, links]) => [x, y, links]);
  return reportEditor(changePuzzle((level) => { level.given = given; }));
}

// Tap on free ground: new station, open end towards the middle. Tap on a station: turn it.
function placeEditorStation(tile) {
  const { level } = puzzle, index = tile.station ?? -1, [x, y] = index >= 0 ? level.stations[index].tiles[0] : [tile.x, tile.y];
  const step = (name) => [x + railDirections[name].x, y + railDirections[name].y];
  const old = index >= 0 ? editorSides.findIndex((name) => String(step(name)) === String(level.stations[index].tiles[1])) : -1;
  const inward = x * 2 < config.width ? "east" : "west", order = old >= 0 ? [1, 2, 3].map((n) => editorSides[(old + n) % 4]) : [inward, "south", "north", railOpposites[inward]];
  const free = ([tx, ty]) => { const t = getTile(tx, ty); return t && editorOpenGround.includes(level.map[ty][tx]) && !passable(t, "rail"); };
  const side = (index >= 0 || free([x, y])) && order.find((name) => free(step(name)));
  if (!side) { flash(index >= 0 ? "Hier ist kein Platz zum Drehen." : "Hier passt kein Bahnhof hin: Er braucht zwei freie Felder."); return false; }
  return reportEditor(changePuzzle((next) => {
    if (index >= 0) {
      const own = new Set(level.stations[index].tiles.map(String));
      next.given = next.given.filter(([gx, gy]) => !own.has(`${gx},${gy}`));
      next.stations[index].tiles = [[x, y], step(side)];
      return;
    }
    const name = editorNames.find((item) => !next.stations.some((s) => s.name === item)) || `Halt ${next.stations.length + 1}`;
    next.stations.push({ name, tiles: [[x, y], step(side)] });
    if (next.stations.length === 2 && !next.trains.length) next.trains.push({ from: 0, to: 1, wagons: 2, cargo: "coal" });
  }));
}

function resizePuzzle(level, width, height) {
  level.map = Array.from({ length: height }, (_, y) => (level.map[y] || "").padEnd(width, ".").slice(0, width));
  dropStations(level, level.stations.map((s, i) => s.tiles.some(([x, y]) => x >= width || y >= height) ? i : -1).filter((i) => i >= 0));
}

function testPuzzle() {
  if (!puzzleMaking()) return false;
  const gap = puzzleGap(puzzle.level);
  if (gap) { flash(gap); return false; }
  return openPuzzleLevel(puzzle.level);
}

// The author solved the puzzle. The targets always come from one single run, so three stars are possible.
function adoptAuthorRun(track, signals, time) {
  const { level } = puzzle, { stars } = level, better = track + signals - stars.track - stars.signals || time - stars.time;
  if (stars.time && better >= 0) return false;
  level.stars = { track, signals, time: Math.max(1, time) };
  storeOwnPuzzle(level.id, level);
  return true;
}

// ---- User interface ----

function editorUiKey() { return [editor.brush, editor.undo.length, encodePuzzle(puzzle.level)]; }

function renderEditorUi(making) {
  const node = (id) => document.getElementById(id);
  for (const id of ["editorBuild", "editorMeter", "editorSettings"]) node(id).hidden = !making;
  node("editorBrushes").hidden = !making || game.tool !== "terrain";
  if (!making) return;
  const { level } = puzzle;
  setText(node("editorMeter"), `${level.trains.length} ${level.trains.length === 1 ? "Zug" : "Züge"} | ${level.track} Gleise, ${level.signals} Signale | ${level.stars.time ? "gelöst, teilbar" : "noch ungelöst"}`);
  document.querySelectorAll("[data-editor-tool]").forEach((button) => button.classList.toggle("active", game.tool === button.dataset.editorTool));
  document.querySelectorAll("[data-brush]").forEach((button) => button.classList.toggle("active", editor.brush === button.dataset.brush));
  node("editorUndo").disabled = !editor.undo.length;
}

function editorButton(text, action, label = text) {
  const button = document.createElement("button");
  button.type = "button"; button.textContent = text; button.setAttribute("aria-label", label);
  button.addEventListener("click", action);
  return button;
}

function renderOwnPuzzles() {
  const levels = ownPuzzles().map(ownPuzzleLevel).filter(Boolean), close = () => document.getElementById("puzzleDialog").close();
  document.getElementById("ownPuzzleList").replaceChildren(...levels.map((level) => {
    const item = document.createElement("li"), actions = document.createElement("div"), ready = level.stars.time > 0;
    const play = puzzleGap(level) ? () => openEditor(level.id) : () => openPuzzleLevel(level);
    item.append(puzzleListButton(level, level.title, play, level.mine ? ready ? "Eigenes | " : "Eigenes, noch ungelöst | " : "Geteilt | "));
    actions.className = "puzzle-actions";
    if (level.mine) actions.append(editorButton("Bearbeiten", () => { close(); openEditor(level.id); }, `${level.title} bearbeiten`));
    if (ready) actions.append(editorButton("Teilen", () => sharePuzzle(level), `${level.title} teilen`));
    actions.append(editorButton("Löschen", () => {
      if (!window.confirm(`"${level.title}" löschen?`)) return;
      deleteOwnPuzzle(level.id); renderPuzzleDialog();
    }, `${level.title} löschen`));
    item.append(actions);
    return item;
  }));
}

function sharePuzzle(level) {
  const node = (id) => document.getElementById(id);
  if (!level?.stars.time) { flash("Löse dein Rätsel zuerst selbst. Dann lässt es sich teilen."); return false; }
  editor.share = { title: `Weichenwerk: ${level.title}`, text: `Schaffst du mein Gleisrätsel "${level.title}"?`, url: puzzleUrl(level) };
  if (!level.mine) editor.share.text = `Schaffst du das Gleisrätsel "${level.title}"?`;
  node("shareLink").value = editor.share.url;
  setText(node("shareStatus"), "");
  node("shareSend").hidden = typeof navigator === "undefined" || !navigator.share;
  node("shareDialog").showModal();
  return true;
}

async function copyShareLink() {
  const field = document.getElementById("shareLink"), done = (ok) => setText(document.getElementById("shareStatus"), ok ? "Link kopiert." : "Bitte den Link markieren und von Hand kopieren.");
  try { await navigator.clipboard.writeText(field.value); done(true); } catch {
    // No clipboard access, e.g. when the game runs from a local file.
    field.focus(); field.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    done(ok);
  }
}

// ---- Settings dialog. Every field applies at once; refused values jump back and say why. ----

function editorSelect(options, value, label, action) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", label);
  select.append(...options.map(([id, text]) => { const option = document.createElement("option"); option.value = String(id); option.textContent = text; return option; }));
  select.value = String(value);
  select.addEventListener("change", () => action(select.value));
  return select;
}

function applySetting(change) {
  const error = changePuzzle(change);
  setText(document.getElementById("editorError"), error);
  return !error;
}

function renderEditorTrains() {
  const { level } = puzzle, stations = level.stations.map((s, i) => [i, s.name]);
  const set = (i, field, value) => { applySetting((next) => { next.trains[i][field] = value; }); renderEditorTrains(); };
  document.getElementById("editorTrains").replaceChildren(...level.trains.map((train, i) => {
    const row = document.createElement("li"), badge = document.createElement("b"), name = `Zug ${i + 1}`;
    badge.textContent = String(i + 1); badge.style.background = puzzleColors[i];
    row.append(badge,
      editorSelect(stations, train.from, `${name} Start`, (value) => {
        // Choosing the target as start swaps both ends.
        applySetting((next) => { const t = next.trains[i]; if (t.to === Number(value)) t.to = t.from; t.from = Number(value); }); renderEditorTrains();
      }),
      editorSelect(stations, train.to, `${name} Ziel`, (value) => {
        applySetting((next) => { const t = next.trains[i]; if (t.from === Number(value)) t.from = t.to; t.to = Number(value); }); renderEditorTrains();
      }),
      editorSelect(editorCargo.map((id) => [id, cargoMeta[id].label]), train.cargo, `${name} Fracht`, (value) => set(i, "cargo", value)),
      editorSelect([1, 2, 3].map((n) => [n, `${n} Wagen`]), train.wagons, `${name} Wagen`, (value) => set(i, "wagons", Number(value))),
      editorButton("\u00d7", () => { applySetting((next) => { next.trains.splice(i, 1); }); renderEditorTrains(); }, `${name} entfernen`));
    return row;
  }));
  document.getElementById("editorAddTrain").disabled = level.trains.length >= editorLimits.trains || level.stations.length < 2;
}

function renderEditorDialog() {
  const node = (id) => document.getElementById(id), { level } = puzzle;
  setText(node("editorError"), "");
  node("editorTitle").value = level.title; node("editorText").value = level.text; node("editorHint").value = level.hint;
  node("editorWidth").value = String(level.map[0].length); node("editorHeight").value = String(level.map.length);
  node("editorTrack").value = String(level.track); node("editorSignals").value = String(level.signals); node("editorGoal").value = String(level.goal);
  node("editorPath").checked = level.path;
  node("editorStations").replaceChildren(...level.stations.map((station, i) => {
    const input = document.createElement("input");
    input.type = "text"; input.maxLength = editorLimits.name; input.value = station.name; input.setAttribute("aria-label", `Name von Bahnhof ${i + 1}`);
    input.addEventListener("change", () => {
      applySetting((next) => { next.stations[i].name = editorText(input.value, editorLimits.name); });
      input.value = puzzle.level.stations[i].name;
      // Only the texts change: rebuilding the rows would swallow the click that ended the input.
      for (const option of node("editorTrains").querySelectorAll(`select:nth-of-type(-n+2) option[value="${i}"]`)) option.textContent = input.value;
    });
    return input;
  }));
  renderEditorTrains();
}

function addEditorTrain() {
  const error = "Alle Frachtarten sind zwischen diesen Bahnhöfen schon in Gegenrichtung unterwegs.";
  const { trains } = puzzle.level, last = trains.at(-1), from = last ? last.to : 0, to = last ? last.from : 1;
  // Take the first cargo that does not clash with the trains already there.
  const cargo = ["goods", "coal", "grain", "passengers"].find((id) => !trains.some((t) => t.cargo === id && (t.to === from || t.from === to)));
  if (cargo) applySetting((next) => { next.trains.push({ from, to, wagons: 2, cargo }); });
  else setText(document.getElementById("editorError"), error);
  renderEditorTrains();
}

function openSharedLink() {
  if (!/^#r=/.test(location.hash)) return false;
  const text = location.hash;
  // Otherwise a reload would open the puzzle again instead of the free world.
  try { history.replaceState(null, "", location.pathname + location.search); } catch {}
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  const opened = importPuzzle(text);
  if (!opened) flash("Der Rätsel-Link ist unvollständig oder beschädigt.");
  return opened;
}

function initEditor() {
  const node = (id) => document.getElementById(id);
  const on = (id, action) => node(id).addEventListener("click", () => { action(); renderPuzzleUi(); });
  const field = (id, change) => node(id).addEventListener("change", () => { applySetting(change); renderEditorField(id); renderPuzzleUi(); });
  const renderEditorField = (id) => {
    const { level } = puzzle, value = { editorTitle: level.title, editorText: level.text, editorHint: level.hint, editorWidth: level.map[0].length, editorHeight: level.map.length, editorTrack: level.track, editorSignals: level.signals, editorGoal: level.goal }[id];
    if (value !== undefined) node(id).value = String(value);
    if (["editorWidth", "editorHeight"].includes(id)) renderEditorDialog();
  };
  const number = (id, min, max) => clamp(Math.round(Number(node(id).value) || 0), min, max);
  for (const [id, min, max] of [["editorWidth", editorLimits.minWidth, editorLimits.maxWidth], ["editorHeight", editorLimits.minHeight, editorLimits.maxHeight]]) {
    node(id).replaceChildren(...Array.from({ length: max - min + 1 }, (_, i) => { const option = document.createElement("option"); option.value = option.textContent = String(min + i); return option; }));
  }
  on("newPuzzle", () => { node("puzzleDialog").close(); newPuzzle(); });
  node("importForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (importPuzzle(node("importLink").value)) { node("importLink").value = ""; setText(node("importStatus"), ""); node("puzzleDialog").close(); }
    else setText(node("importStatus"), "Das ist kein vollständiger Rätsel-Link.");
  });
  on("editorUndo", undoEditor); on("editorTest", testPuzzle);
  on("editorSettings", () => { cancelConstruction(); renderEditorDialog(); node("editorDialog").showModal(); });
  on("closeEditor", () => node("editorDialog").close()); on("editorDone", () => node("editorDialog").close());
  on("editorAddTrain", addEditorTrain);
  document.querySelectorAll("[data-editor-tool]").forEach((button) => button.addEventListener("click", () => { cancelConstruction(); game.tool = button.dataset.editorTool; renderPuzzleUi(); }));
  document.querySelectorAll("[data-brush]").forEach((button) => button.addEventListener("click", () => { editor.brush = button.dataset.brush; renderPuzzleUi(); }));
  field("editorTitle", (level) => { level.title = editorText(node("editorTitle").value, editorLimits.title); });
  field("editorText", (level) => { level.text = editorText(node("editorText").value, editorLimits.text); });
  field("editorHint", (level) => { level.hint = editorText(node("editorHint").value, editorLimits.text); });
  field("editorWidth", (level) => resizePuzzle(level, number("editorWidth", editorLimits.minWidth, editorLimits.maxWidth), level.map.length));
  field("editorHeight", (level) => resizePuzzle(level, level.map[0].length, number("editorHeight", editorLimits.minHeight, editorLimits.maxHeight)));
  field("editorTrack", (level) => { level.track = number("editorTrack", 0, editorLimits.track); });
  field("editorSignals", (level) => { level.signals = number("editorSignals", 0, editorLimits.signals); });
  field("editorGoal", (level) => { level.goal = number("editorGoal", 1, editorLimits.goal); });
  field("editorPath", (level) => { level.path = node("editorPath").checked; });
  on("closeShare", () => node("shareDialog").close()); on("shareCopy", copyShareLink);
  on("shareSend", () => navigator.share(editor.share).catch(() => {}));
  window.addEventListener("hashchange", openSharedLink);
  openSharedLink();
}

initEditor();
