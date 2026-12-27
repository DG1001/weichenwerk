const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');

// Puzzle mode: every puzzle has a solution within its budget that earns all three stars, obvious wrong
// layouts jam and name the waiting trains, budgets and given track are enforced, undo works, results do
// not depend on the frame rate, and the free world comes back untouched and is never overwritten.
const nodes = new Map(), storage = new Map();
const element = () => ({ value: 'avoid', checked: true, hidden: false, textContent: '', dataset: {}, style: {}, offsetWidth: 0, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, replaceChildren(...c) { this.children = c; }, append() {}, addEventListener() {}, showModal() {}, close() {}, getBoundingClientRect: () => ({ width: 390, height: 800 }) });
const get = id => { id = String(id).replace(/^#/, ''); if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); };
const source = ['vendor/pathfinding-0.4.18.min', 'vendor/simplex-noise-4.0.3.min', 'landscape', 'towns', 'railway', 'construction', 'physics', 'game', 'management', 'tasks', 'puzzles', 'editor']
  .map(n => readFileSync(join(__dirname, '../src/' + n + '.js'), 'utf8').replace(/\ninit(?:Management|Tasks|Puzzles|Editor)?\(\);\s*$/, '')).join('\n');

runInNewContext(source + `
const open=id=>{puzzleProgress().layouts={};assert.ok(openPuzzle(PUZZLES.findIndex(p=>p.id===id)));};
const draw=(...points)=>{const line=puzzleLine(points);beginConstruction(getTile(line[0].x,line[0].y),'rail');for(const p of line)previewConstruction(getTile(p.x,p.y));finishConstruction();};
// Taps like a player until the signal shows the wanted state.
const signal=(x,y,direction,type='block',oneWay=true)=>{
  puzzle.signalType=type;
  for(let i=0;i<4;i++){assert.ok(cyclePuzzleSignal(getTile(x,y)),'Signal '+x+','+y);const s=getTile(x,y).signal;if(s&&s.type===type&&s.oneWay===oneWay&&(!oneWay||s.direction===direction))return;}
  assert.fail('Signal state not reachable at '+x+','+y);
};
const loop=(x,side,a,b,type)=>{for(const y of [a+1,b-1]){signal(x,y,'south',type);signal(side,y,'north',type);}};
const across=(y,side,a,b,type)=>{for(const x of [a+1,b-1]){signal(x,y,'east',type);signal(x,side,'west',type);}};
const run=()=>{
  assert.ok(startPuzzleRun(),puzzleRouteError()||'Puzzle did not start');
  for(let i=0;puzzle.phase==='run';i++){stepPuzzle();if(i%20===0)assert.ok(trafficStateValid(game),'Trains must never share a block');}
  return puzzle.result;
};
const cross=()=>{draw([0,2],[0,4],[5,4],[5,10],[10,10],[10,12]);draw([10,2],[10,4],[5,4]);draw([0,12],[0,10],[5,10]);};
const pass=()=>{draw([1,1],[5,1],[5,14],[9,14]);};
const passLoop=y=>{draw([5,y],[6,y],[6,y+3],[5,y+3]);};
const corners=()=>{draw([1,1],[4,1],[4,11],[1,11]);draw([9,2],[5,2],[5,13],[9,13]);draw([4,3],[5,3]);draw([4,10],[5,10]);};
const solutions={
  see(){draw([1,1],[1,11],[9,11]);},
  signale(){signal(5,4,'south');signal(5,8,'south');signal(6,8,'north');},
  ausweiche(){draw([5,4],[6,4],[6,7],[5,7]);loop(5,6,4,7,'block');},
  zechen(){signal(4,4,'west','path',false);},
  ring(){signal(3,10,'south','path');signal(8,4,'north','path');},
  drei(){draw([5,6],[6,6],[6,10],[5,10]);loop(5,6,6,10,'path');},
  ecke(){draw([1,1],[1,8],[9,8],[9,13]);draw([3,8],[3,7],[7,7],[7,8]);for(const x of [4,6]){signal(x,8,'east');signal(x,7,'west');}},
  vier(){cross();draw([5,5],[6,5],[6,8],[5,8]);loop(5,6,5,8,'path');},
  kurz(){draw([5,7],[4,7],[4,11],[5,11]);loop(5,4,7,11,'block');},
  sammel(){draw([5,8],[6,8],[6,11],[5,11]);loop(5,6,8,11,'path');},
  tausch(){draw([4,6],[3,6],[3,9],[4,9]);loop(4,3,6,9,'path');},
  kreuz(){draw([2,6],[2,5],[5,5],[5,6]);draw([6,2],[7,2],[7,5],[6,5]);signal(4,6,'east','path');signal(3,5,'west','path');signal(6,4,'south','path');signal(7,3,'north','path');},
  pass(){pass();for(const y of [2,10]){passLoop(y);signal(5,y+2,'south','path');signal(6,y+1,'north','path');}},
  rund(){draw([1,1],[2,1],[2,12],[9,12]);draw([2,1],[8,1],[8,12]);for(const y of [6,11])signal(2,y,'south','path');for(const y of [2,7])signal(8,y,'north','path');},
  finale(){corners();loop(4,5,3,10,'path');},
};
const failures={
  signale:[()=>{},()=>{signal(5,8,'south');signal(6,4,'north');}],
  ausweiche:[()=>{},()=>{draw([5,4],[6,4],[6,6],[5,6]);signal(5,5,'south');signal(6,5,'north');}],
  zechen:[()=>{},()=>{signal(2,4,'east','block',false);signal(4,4,'west','block',false);}],
  ring:[()=>{},()=>{signal(3,4,'south');signal(3,10,'south');signal(8,10,'north');signal(8,4,'north');}],
  drei:[()=>{draw([5,6],[6,6],[6,10],[5,10]);loop(5,6,6,10,'block');}],
  ecke:[()=>{draw([1,1],[1,8],[9,8],[9,13]);}],
  vier:[()=>{cross();}],
  kurz:[()=>{loop(5,6,3,6,'block');},()=>{draw([5,7],[4,7],[4,10],[5,10]);loop(5,4,7,10,'block');}],
  sammel:[()=>{},()=>{signal(3,3,'east','path',false);signal(7,3,'east','path',false);signal(3,7,'east','path',false);},()=>{draw([5,8],[6,8],[6,11],[5,11]);loop(5,6,8,11,'block');}],
  tausch:[()=>{},()=>{draw([4,6],[3,6],[3,9],[4,9]);loop(4,3,6,9,'block');}],
  kreuz:[()=>{},()=>{draw([2,6],[2,5],[5,5],[5,6]);across(6,5,2,5,'path');},()=>{draw([2,6],[2,5],[5,5],[5,6]);across(6,5,2,5,'block');draw([6,2],[7,2],[7,5],[6,5]);loop(6,7,2,5,'block');}],
  pass:[()=>{pass();},()=>{pass();passLoop(2);loop(5,6,2,5,'path');},()=>{pass();for(const y of [2,10]){passLoop(y);loop(5,6,y,y+3,'block');}}],
  rund:[()=>{draw([1,1],[2,1],[2,12],[9,12]);draw([2,1],[8,1],[8,12]);},()=>{draw([1,1],[2,1],[2,12],[9,12]);draw([2,1],[8,1],[8,12]);for(const y of [6,11])signal(2,y,'south');for(const y of [2,7])signal(8,y,'north');}],
  finale:[()=>{corners();},()=>{corners();loop(4,5,3,10,'block');}],
};
const only=process.argv[2];

makeMap(createLandscapeSettings('PUZZLE','mixed'));
game.cash=12345;game.towns[0].population+=7;
saveGame(true);
const plain=()=>JSON.stringify({...createSave(),savedAt:0}),world=plain();

assert.equal(PUZZLES.length,15);assert.equal(new Set(PUZZLES.map(p=>p.id)).size,PUZZLES.length);
assert.ok(PUZZLES.every(p=>solutions[p.id]));
const report=[];
for(const level of PUZZLES) {
  if(only&&only!==level.id)continue;
  assert.ok(level.map.every(row=>row.length===level.map[0].length),level.id+': map must be rectangular');
  assert.ok(level.hint&&level.text);
  open(level.id);solutions[level.id]();
  assert.ok(puzzle.trackUsed<=level.track&&puzzle.signalUsed<=level.signals,level.id+': budget');
  const result=run();
  assert.ok(result.won,level.id+': '+JSON.stringify(result));
  assert.equal(result.stars,3,level.id+': reference solution must earn three stars '+JSON.stringify(result));
  report.push(level.id+' '+result.track+'/'+result.signals+'/'+result.time+'s');
  for(const [i,build] of (failures[level.id]||[]).entries()) {
    open(level.id);build();const failed=run();
    assert.equal(failed.won,false,level.id+': wrong layout '+i+' must fail');
    assert.ok(failed.waiting.length&&failed.waiting.every(text=>/^Zug \\d/.test(text)),'A jam names the waiting trains');
  }
}

// Two loops with block signals are the longer way to solve "drei".
open('drei');draw([5,4],[6,4],[6,8],[5,8]);loop(5,6,4,8,'block');draw([5,10],[6,10],[6,14],[5,14]);loop(5,6,10,14,'block');
const two=run();assert.ok(two.won&&two.stars<3,'Two loops solve it, but not with every star');

// The result does not depend on the frame rate or speed.
const timeWith=(ms,speed)=>{open('signale');solutions.signale();startPuzzleRun();game.speed=speed;while(puzzle.phase==='run')update(ms);return puzzle.result.time;};
assert.equal(timeWith(16,4),timeWith(333,1));

// Budget, given track, dead-end platforms, erase, undo.
open('ausweiche');
draw([5,3],[7,3],[7,9],[5,9]);assert.equal(puzzle.trackUsed,0,'Too long a line builds nothing');
draw([5,4],[6,4],[6,7],[5,7]);assert.equal(puzzle.trackUsed,4);
signal(5,5,'south');assert.equal(puzzle.signalUsed,1);
undoPuzzle();assert.equal(puzzle.signalUsed,0);
finishConstruction.call(null,beginConstruction(getTile(5,5),'bulldoze'));assert.equal(getTile(5,5).build,'rail','Given track stays');
beginConstruction(getTile(6,4),'bulldoze');previewConstruction(getTile(6,7));finishConstruction();assert.equal(puzzle.trackUsed,0,'Dragging erases a whole line');
assert.equal(getTile(5,4).links,12,'Erasing also removes the switch');
undoPuzzle();assert.equal(puzzle.trackUsed,4);clearPuzzle();assert.equal(puzzle.trackUsed,0);undoPuzzle();assert.equal(puzzle.trackUsed,4);
draw([0,1],[0,3]);assert.equal(puzzle.trackUsed,4,'The closed end of a platform cannot be connected');
for(const [x,y] of [[5,5],[6,5],[5,9],[5,8]])signal(x,y,'south');
assert.equal(cyclePuzzleSignal(getTile(5,3)),false,'No fifth signal');
// Going back with the finger shortens the line.
open('see');beginConstruction(getTile(1,1),'rail');for(const [x,y] of [[1,2],[1,3],[1,4],[1,3]])previewConstruction(getTile(x,y));
assert.equal(construction.path.length,3);finishConstruction();assert.equal(puzzle.trackUsed,2);
assert.equal(startPuzzleRun(),false,'Without a connection nothing starts');
const partial=JSON.stringify(puzzleLayout());

// The layout survives a restart; damaged data is ignored.
puzzle.progress=null;openPuzzle(0);assert.equal(JSON.stringify(puzzleLayout()),partial);
for(const bad of ['x',[[1,2]],[[99,1,0,'']],[[5,5,3,'']],[[1,2,16,'']],[[1,1,0,'z9q']]])assert.equal(applyPuzzleLayout(bad),false,JSON.stringify(bad));
storage.set(puzzleKey,'{"solved":{"see":{"stars":9},"nope":{"stars":1}},"layouts":7}');puzzle.progress=null;
assert.deepEqual(Object.keys(puzzleProgress().solved),[]);

// The free world is untouched, in memory and in storage.
assert.equal(saveGame(true),false);assert.ok(JSON.stringify({...JSON.parse(storage.get(saveKey)),savedAt:0})===world,'Puzzles must not write into the save');
leavePuzzle();
assert.ok(plain()===world,'Leaving restores the free world exactly');
assert.ok(saveGame(true));
console.log('Puzzles passed (track/signals/time): '+report.join(', ')+'; wrong layouts jam, budgets, undo, erase, stored layouts, frame-rate independence, free world untouched.');
`, { console, assert, process, storage, document: { querySelector: get, querySelectorAll: () => [], getElementById: get, createElement: element, addEventListener() {}, body: { dataset: {} } }, performance, requestAnimationFrame() {}, window: { devicePixelRatio: 1, confirm: () => true, addEventListener() {}, matchMedia: () => ({ matches: false }) }, getComputedStyle: () => ({ position: 'static' }), localStorage: { setItem: (k, v) => storage.set(k, v), getItem: k => storage.get(k) ?? null }, setTimeout, clearTimeout, Date, structuredClone });
