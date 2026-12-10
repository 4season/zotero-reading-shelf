const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class Element {
  children = [];
  dataset = {};
  attrs = new Map();
  classes = new Set();
  handlers = new Map();
  classList = {
    toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name),
    add: name => this.classes.add(name),
    remove: name => this.classes.delete(name)
  };
  scrollLeft = 0;
  scrollTop = 0;
  style = { setProperty: (key, value) => { this.style[key] = value; } };
  addEventListener(event, listener) { this.handlers.set(event, listener); }
  append(...children) { children.forEach(child => this.insertBefore(child, null)); }
  insertBefore(child, next) {
    if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
    this.children.splice(next ? this.children.indexOf(next) : this.children.length, 0, child);
    child.parent = this;
  }
  get isConnected() { return !!this.parent; }
  remove() {
    if (!this.parent) return;
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
  querySelector() { return null; }
  closest() { return null; }
  get nextElementSibling() { return this.parent?.children[this.parent.children.indexOf(this) + 1] ?? null; }
  getBoundingClientRect() {
    const left = Math.max(0, (this.parent?.children.indexOf(this) ?? 1) - 1) * 177;
    return { left, right: left + 160, width: 160, top: 0, bottom: 200, height: 200 };
  }
  animate(frames, options) {
    this.lastAnimation = { frames, options };
    return { cancel() {}, finished: Promise.resolve() };
  }
  rawText = "";
  get textContent() { return this.children.length ? this.children.map(x=>x.textContent).join("") : this.rawText; }
  set textContent(value) { this.rawText=value; this.children=[]; this.html=undefined; }
  get innerHTML() { return this.html ?? (this.children.length ? this.children.map(x=>x.innerHTML ?? x.textContent).join("") : this.rawText); }
  set innerHTML(value) { this.html=value; this.rawText=value.replace(/<[^>]*>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&"); this.children=[]; }
  replaceChildren(...nodes) { this.children = []; this.rawText=""; this.html=undefined; this.append(...nodes); }
  get firstChild() { return this.children[0]; }
  get selectedOptions() { return this.children.filter(child => child.value === this.value); }
  cloneNode() { return new Element(); }
  setAttribute(name, value) { this.attrs.set(name, value); }
  contains(node) { return this === node || this.children.some(child => child.contains(node)); }
  focus() { this.focused = true; }
  fire(name, event = {}) {
    this.handlers.get(name)({ target: this, preventDefault() {}, stopPropagation() {}, ...event });
  }
}
const project = path.resolve(__dirname, "..");
const prefs = new Map([["extensions.reading-shelf.language", "en"]]);
const loadedScripts = [];
const ctx = vm.createContext({
  Components: { utils: { Sandbox: () => vm.createContext({}) } },
  Services: {
    scriptSecurityManager: { getSystemPrincipal: () => ({}) },
    scriptloader: {
      loadSubScript: (file, scope) => {
        loadedScripts.push(file);
        vm.runInContext(fs.readFileSync(path.join(project, file), "utf8"), scope);
      }
    }
  },
  Zotero: {
  ItemTreeManager: { refreshColumns() {} },
  Prefs: { get: key => prefs.get(key), set: (key, value) => prefs.set(key, value) },
  CreatorTypes: { getPrimaryIDForType: () => 1 },
  logError: error => { throw error; }
} });
vm.runInContext(fs.readFileSync(path.join(project, "bootstrap.js"), "utf8"), ctx);
vm.runInContext('root = ""', ctx);
const Gallery = vm.runInContext("Gallery", ctx);
(async () => {
// Homepage: top-level collections with subcollections get a dashboard; subcollections keep their own modes.
const P = "extensions.reading-shelf.";
const paper = (id, key, title) => ({ id, key, libraryID: 1, deleted: false, isRegularItem: () => true, getField: () => title });
const p1 = paper(1, "P1", "Spike paper"), p2 = paper(2, "P2", "Shared paper"), p3 = paper(3, "P3", "Nested paper"), p4 = paper(4, "P4", "Journal paper");
const make = (id, key, name, parentID, items, children = []) => ({ id, key, name, libraryID: 1, parentID, deleted: false,
  getChildItems: () => items, getChildCollections: () => children, hasItem: id => items.some(item => item.id === id) });
const nested = make(23, "NEST", "Deep", 21, [p3, p2]);
const spike = make(21, "SPIKE", "Reading", 20, [p1, p2], [nested]);
const journal = make(22, "JOURN", "Journal Club", 20, [p4]);
const ownPaper = paper(5, "OWN", "Top-level only");
const top = make(20, "TOP", "Lab", false, [ownPaper], [spike, journal]);
const lonely = make(30, "BOOKS", "Books", false, [ownPaper]);

assert.equal(ctx.homepageEligible(top), true);
assert.equal(ctx.homepageEligible(spike), false, "subcollections are never homepages");
assert.equal(ctx.homepageEligible(lonely), false, "a top-level collection needs subcollections");
assert.equal(ctx.homepageModeFor(top), true, "on by default");
prefs.set(ctx.homepageKey(top), false);
assert.equal(ctx.homepageModeFor(top), false, "turned off for this collection");
prefs.delete(ctx.homepageKey(top));
prefs.set(P + "homepageMode", false);
assert.equal(ctx.homepageModeFor(top), false, "global setting off");
prefs.delete(P + "homepageMode");

prefs.set(P + "rememberCollectionMode", true); // "Selected" exists while modes are remembered
prefs.set(P + "status.1.P1", "completed");
prefs.set(P + "status.1.P2", "reading");
prefs.set(P + "status.1.P3", "selected");
prefs.set(P + "urgent.1.P2", true);
const summary = ctx.collectionSummary(spike);
assert.equal(summary.total, 3, "nested and duplicate papers are counted once");
assert.equal(summary.completed, 1);
assert.equal(summary.reading, 1);
assert.equal(summary.selected, 1);
assert.equal(summary.urgent, 1);
assert.deepEqual([...summary.presenting], ["Nested paper"]);
assert.equal(summary.subcollections, 1);

// Subcollection modes stay independent of the top-level collection's own mode.
prefs.set(P + "matrixMode", true);
prefs.set(P + "rememberCollectionMode", true);
prefs.set(ctx.collectionModeKey(spike), false);
prefs.set(ctx.collectionModeKey(top), true);
prefs.set(ctx.presentationKey(journal), true);
assert.equal(ctx.matrixModeFor(spike), false);
prefs.set(ctx.collectionModeKey(top), false);
assert.equal(ctx.matrixModeFor(journal), true, "no saved value: follows the default, not the top-level collection");

prefs.set(P + "language", "ko");
let opened = null;
const frames = [];
const view = new Gallery({
  document: { createElementNS: () => new Element() },
  requestAnimationFrame: callback => frames.push(callback),
  cancelAnimationFrame: () => {},
  ZoteroPane: { collectionsView: { selectCollection: async id => { opened = id; } } }
});
view.collection = top;
view.homeSection = new Element();
view.home = true;
view.renderHome();
const grid = view.homeSection.children[1];
assert.equal(view.homeSection.children[0].textContent, "하위 컬렉션");
assert.equal(grid.children.length, 2);
const [spikeCard, journalCard] = grid.children;
assert.match(spikeCard.textContent, /^Reading\+1/, "collection names are not translated");
assert.match(spikeCard.textContent, /일반 서재/);
assert.match(spikeCard.textContent, /3편33%/);
assert.match(spikeCard.textContent, /Nested paper/);
assert.match(journalCard.textContent, /아이젠하워발표/);
// Every status in the bar is counted below it, completed papers included, in the bar's order.
{
  const facts = spikeCard.children.find(child => child.className === "sl-home-facts");
  assert.deepEqual(facts.children.map(fact => fact.textContent), ["완료됨 1", "읽는 중 1", "선정됨 1", "긴급 1"]);
  assert.equal(facts.children[0].style["--sl-fact-color"], "#6750a4");
}
assert.equal(spikeCard.attrs.get("role"), "button");
assert.equal(spikeCard.tabIndex, 0, "cards are keyboard focusable");
spikeCard.fire("click");
await new Promise(setImmediate);
assert.equal(opened, 21);
opened = null;
journalCard.fire("keydown", { key: "Enter" });
await new Promise(setImmediate);
assert.equal(opened, 22, "Enter opens the subcollection");
// Status changes elsewhere refresh the dashboard.
vm.runInContext('windows.set("home", homeView)', Object.assign(ctx, { homeView: Object.assign(view, { cards: new Map(), pane: { ...view.pane, itemsView: null } }) }));
prefs.set(P + "status.1.P2", "completed");
ctx.refreshWorkflow(false);
ctx.refreshWorkflow(false);
assert.equal(frames.length, 1, "a burst of changes redraws the dashboard once");
frames.shift()();
assert.match(view.homeSection.children[1].children[0].textContent, /67%/);
console.log("Homepage dashboard, subcollection summaries and independent subcollection modes passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
