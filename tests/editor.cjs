const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');

// Puzzle editor and share links: terrain, stations, given track, trains and undo; only solved puzzles are
// shared and any change voids the proof; codes survive the round trip, and damaged, cut or invalid codes
// are refused; a received puzzle can be solved with three stars; the free world stays untouched.
const nodes = new Map(), storage = new Map();
const element = () => ({ value: 'avoid', checked: true, hidden: false, textContent: '', dataset: {}, style: {}, offsetWidth: 0, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, replaceChildren(...c) { this.children = c; }, append() {}, addEventListener() {}, showModal() { this.open = true; }, close() { this.open = false; }, querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 390, height: 800 }) });
const get = id => { id = String(id).replace(/^#/, ''); if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); };
const source = ['vendor/pathfinding-0.4.18.min', 'vendor/simplex-noise-4.0.3.min', 'landscape', 'towns', 'railway', 'construction', 'physics', 'game', 'management', 'tasks', 'puzzles', 'editor']
  .map(n => readFileSync(join(__dirname, '../src/' + n + '.js'), 'utf8').replace(/\ninit(?:Management|Tasks|Puzzles|Editor)?\(\);\s*$/, '')).join('\n');

runInNewContext(source + `
const same=(a,b,text)=>assert.equal(JSON.stringify(a),JSON.stringify(b),text);
const stroke=(tool,...points)=>{const line=puzzleLine(points);game.tool=tool;assert.ok(puzzleDrawingTool(),tool);beginConstruction(getTile(line[0].x,line[0].y),tool);for(const p of line)previewConstruction(getTile(p.x,p.y));finishConstruction();};
const signal=(x,y,direction,type='block')=>{puzzle.signalType=type;for(let i=0;i<4;i++){assert.ok(cyclePuzzleSignal(getTile(x,y)),'Signal '+x+','+y);const s=getTile(x,y).signal;if(s?.type===type&&s.oneWay&&s.direction===direction)return;}assert.fail('Signal '+x+','+y);};
const run=()=>{assert.ok(startPuzzleRun(),puzzleRouteError()||ui.toast.textContent);while(puzzle.phase==='run')stepPuzzle();return puzzle.result;};
const level=()=>puzzle.level,char=(x,y)=>level().map[y][x],toast=()=>ui.toast.textContent;

makeMap(createLandscapeSettings('EDITOR','mixed'));game.cash=4321;saveGame(true);
const plain=()=>JSON.stringify({...createSave(),savedAt:0}),world=plain();

// Built-in puzzles are untouched by the list of own ones; a new puzzle starts with something playable.
assert.ok(newPuzzle());assert.equal(level().id,'own-1');assert.ok(puzzleMaking()&&!puzzleEditing());
assert.equal(ownPuzzles().length,1);same([level().stations.length,level().trains.length,level().stars.time],[2,2,0]);
assert.equal(updatePuzzle(1000),undefined);assert.equal(saveGame(true),false,'The free world is not saved over while editing');

// Terrain, stations, given track, eraser, undo.
editor.brush='w';stroke('terrain',[4,5],[6,5]);same([char(4,5),char(5,5),char(6,5),char(7,5)],['w','w','w','.']);
stroke('terrain',[1,1],[1,2]);same([char(1,1),char(1,2)],['.','w'],'Stations are left alone');
undoEditor();undoEditor();assert.ok(!level().map.join('').includes('w'));
stroke('rail',[1,1],[5,1],[5,4]);assert.ok(level().given.some(([x,y,l])=>x===5&&y===1&&l===6),'A curve in the given track');
assert.equal(puzzle.trackUsed,0,'Given track does not count');
stroke('rail',[0,1],[0,4]);assert.ok(!level().given.some(([x,y])=>x===0&&y===2),'Closed platform end');
stroke('bulldoze',[5,2],[5,4]);assert.ok(!level().given.some(([x,y])=>x===5&&y>1));
same(level().given.find(([x,y])=>x===5&&y===1),[5,1,2],'Links to erased track are gone');
stroke('bulldoze',[2,1],[5,1]);same(level().given.map(([x,y])=>[x,y]),[[0,1],[1,1],[9,11],[10,11]]);
assert.ok(placeEditorStation(getTile(6,6)));same(level().stations[2].tiles,[[6,6],[5,6]]);assert.equal(level().stations[2].name,'Kraftwerk');
assert.ok(placeEditorStation(getTile(5,6)));same(level().stations[2].tiles,[[6,6],[6,5]],'Another tap turns it');
assert.equal(placeEditorStation(getTile(0,0)),false,'Not on buildings');
stroke('bulldoze',[6,6],[6,6]);assert.equal(level().stations.length,2);assert.equal(level().trains.length,2);
stroke('bulldoze',[0,1],[0,1]);same([level().stations.length,level().trains.length],[1,0],'Trains go with their station');
assert.equal(testPuzzle(),false);assert.match(toast(),/Bahnhöfe/);
undoEditor();same([level().stations.length,level().trains.length],[2,2]);

// Settings are checked; refused values change nothing.
const before=encodePuzzle(level());
assert.match(changePuzzle(l=>{l.trains[1].cargo='coal';}),/nicht zugleich/);
assert.match(changePuzzle(l=>{l.trains[0].to=0;}),/verschieden/);
assert.match(changePuzzle(l=>{l.title='';}),/Titel/);
assert.ok(changePuzzle(l=>{l.track=500;}));assert.equal(encodePuzzle(level()),before);
same([config.width,config.height],[11,13]);
assert.equal(changePuzzle(l=>resizePuzzle(l,9,13)),'');same([config.width,level().stations.length],[9,1],'Cropping drops what lies outside');
undoEditor();same([config.width,level().stations.length],[11,2]);
assert.equal(changePuzzle(l=>{l.title='Üben & "Spaß" <b>';l.text='Zwei Züge, ein Gleis 🚂';l.hint='Weiche aus.';}),'');

// Unsolved puzzles are not shared. Solving one sets the targets and allows it.
stroke('rail',[1,1],[5,1],[5,11],[9,11]);
assert.equal(sharePuzzle(level()),false);assert.match(toast(),/zuerst selbst/);
const unsolved=encodePuzzle(level());
assert.ok(testPuzzle());assert.ok(puzzleEditing());
const solve=()=>{const draw=(...points)=>stroke('rail',...points);draw([5,4],[6,4],[6,7],[5,7]);for(const y of [5,6]){signal(5,y,'south');signal(6,y,'north');}};
const jam=run();assert.equal(jam.won,false);assert.equal(level().stars.time,0);stopPuzzleRun();
solve();const won=run();assert.ok(won.won&&won.stars===3&&won.proof,JSON.stringify(won));
same(level().stars,{track:4,signals:4,time:won.time});assert.ok(sharePuzzle(level()));
const url=nodes.get('shareLink').value,code=puzzleCodeFrom(url);
assert.ok(url.startsWith('https://dg1001.github.io/weichenwerk/#r='),'A local file links to the public address');
assert.ok(url.length<900,'Link length '+url.length);
location.protocol='https:';location.origin='https://example.org';location.pathname='/spiel/';assert.ok(puzzleUrl(level()).startsWith('https://example.org/spiel/#r='));location.protocol='file:';

// Texts keep the proof and the test layout, new rules void it, undo brings it back.
openEditor('own-1');editor.undo=[];
assert.equal(changePuzzle(l=>{l.text='Neu';}),'');assert.ok(level().stars.time);assert.ok(puzzleProgress().solved['own-1']&&puzzleProgress().layouts['own-1']);
undoEditor();
assert.equal(changePuzzle(l=>{l.signals=3;}),'');assert.equal(level().stars.time,0);assert.equal(puzzleProgress().solved['own-1'],undefined);
undoEditor();assert.equal(encodePuzzle(level()),code);
stroke('rail',[5,8],[7,8]);assert.equal(puzzleProgress().layouts['own-1'],undefined,'Other given track drops the test layout');undoEditor();
leavePuzzle();assert.ok(plain()===world);

// The author gets the own puzzle back from the link; someone else gets a new entry, once.
assert.ok(importPuzzle(url));assert.equal(level().id,'own-1');assert.ok(level().mine);
leavePuzzle();deleteOwnPuzzle('own-1');assert.equal(ownPuzzles().length,0);
assert.ok(importPuzzle('  Schau mal: '+url+' '));assert.ok(importPuzzle(code));assert.equal(ownPuzzles().length,1);
assert.match(level().id,/^got-/);assert.equal(level().mine,false);
same([level().title,level().text,level().hint],['Üben & "Spaß" <b>','Zwei Züge, ein Gleis 🚂','Weiche aus.']);
assert.equal(openEditor(level().id),false,'Received puzzles are not edited');
solve();const theirs=run();same([theirs.won,theirs.stars,theirs.time],[true,3,won.time]);assert.equal(Boolean(theirs.proof),false);
puzzle.progress=null;assert.equal(puzzleProgress().solved[level().id].stars,3,'Stars of own and shared puzzles are kept');
assert.equal(importPuzzle(unsolved),false,'Unsolved codes are drafts, not shared puzzles');

// Damaged codes: every cut and every changed character is noticed; valid sums with bad content too.
const id=level().id;
for(let i=0;i<code.length;i+=7){assert.equal(decodePuzzle(code.slice(0,i)),null);assert.equal(decodePuzzle(code.slice(0,i)+(code[i]==='A'?'B':'A')+code.slice(i+1)),null);}
const pack=data=>{const body=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data)))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');return body+codeSum(body);};
const data=()=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.slice(0,-4).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
assert.ok(decodePuzzle(pack(data())));
for(const [name,spoil] of Object.entries({version:d=>{d[0]=2;},size:d=>{d[4]=500;},text:d=>{d[1]=' ';},runs:d=>{d[6]='.999';},terrain:d=>{d[6]=d[6].replace('I2','X2');},station:d=>{d[8][0][1]=99;},side:d=>{d[8][0][3]=7;},overlap:d=>{d[8][1]=[...d[8][0]];},train:d=>{d[9][0][1]=5;},cargo:d=>{d[9][0][3]='__proto__';},wagons:d=>{d[9][0][2]=50;},budget:d=>{d[10][0]=-1;},stars:d=>{d[11][0]=99;},list:d=>{d.length=5;},many:d=>{d[9]=Array(50).fill(d[9][0]);}})) {
  const d=data();spoil(d);assert.equal(decodePuzzle(pack(d)),null,name);
}
// Links that do not fit together are cleaned up instead of making a broken world.
const odd=data();odd[7]=packRuns('p'.repeat(143));const clean=decodePuzzle(pack(odd));
for(const [x,y,links] of clean.given)for(const d of Object.values(railDirections)){const there=clean.given.find(g=>g[0]===x+d.x&&g[1]===y+d.y),a={x,y},b={x:x+d.x,y:y+d.y};if(links&networkBit(a,b))assert.ok(there&&there[2]&networkBit(b,a));}
for(const bad of ['','#r=','hallo','https://example.org/',null])assert.equal(importPuzzle(bad),false);
assert.equal(level().id,id,'A bad link leaves the open puzzle alone');

// All built-in terrain and cargo kinds survive, and passenger trains run too.
leavePuzzle();assert.ok(newPuzzle());
for(const [i,brush] of [...editorTerrain].entries()){editor.brush=brush;stroke('terrain',[2+i,6],[2+i,6]);}
assert.equal(level().map[6],'...f,wIh...');
assert.equal(changePuzzle(l=>{l.trains=[{from:0,to:1,wagons:3,cargo:'passengers'},{from:1,to:0,wagons:1,cargo:'grain'}];}),'');
same(decodePuzzle(encodePuzzle(level())).trains,level().trains);
undoEditor();for(const _ of editorTerrain)undoEditor();
assert.equal(changePuzzle(l=>{l.trains=[{from:0,to:1,wagons:3,cargo:'passengers'}];l.goal=1;}),'');testPuzzle();
stroke('rail',[1,1],[1,11],[9,11]);assert.ok(run().won);
// A leaner run becomes the new target, a worse one does not.
const best={...level().stars};stopPuzzleRun();stroke('rail',[1,3],[3,3],[3,5],[1,5]);const more=run();assert.ok(more.won&&!more.proof&&more.stars<3);same(level().stars,best);

// Storage: damaged entries are skipped, another tab's puzzles are not lost.
storage.set(ownPuzzleKey,JSON.stringify([{id:'own-1',code:'x'},{id:'evil',code},{id:'got-abc',code},7]));
assert.equal(ownPuzzles().map(ownPuzzleLevel).filter(Boolean).length,1);
leavePuzzle();newPuzzle();assert.ok(ownPuzzles().some(e=>e.id==='got-abc'));
storage.set(ownPuzzleKey,'{kaputt');assert.ok(Array.isArray(ownPuzzles()));
leavePuzzle();assert.ok(plain()===world,'Leaving restores the free world exactly');
assert.ok(JSON.stringify({...JSON.parse(storage.get(saveKey)),savedAt:0})===world);
console.log('Editor passed: terrain, stations, given track, settings, undo, proof by own solution, link of '+url.length+' characters, damaged and hostile codes refused, received puzzle solved, storage, free world untouched.');
`, { console, assert, nodes, storage, btoa, atob, TextEncoder, TextDecoder, location: { protocol: 'file:', origin: 'null', pathname: '/x/index.html', hash: '', search: '' }, document: { querySelector: get, querySelectorAll: () => [], getElementById: get, createElement: element, addEventListener() {}, body: { dataset: {} } }, performance, requestAnimationFrame() {}, window: { devicePixelRatio: 1, confirm: () => true, addEventListener() {}, matchMedia: () => ({ matches: false }) }, getComputedStyle: () => ({ position: 'static' }), localStorage: { setItem: (k, v) => storage.set(k, v), getItem: k => storage.get(k) ?? null }, setTimeout, clearTimeout, Date, structuredClone });
