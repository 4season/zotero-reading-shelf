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
const collection = { id: 17, libraryID: 1, key: "ABCDE" };
prefs.set(ctx.preferenceKey(collection), JSON.stringify({ order: ["A"], description: "Original" }));
// Regression: damaged or malformed saved order data must not break reading the collection.
{
  const broken = { id: 99, libraryID: 1, key: "BROKEN", getChildItems: () => [] };
  const originalLog = ctx.Zotero.logError;
  let logged = 0;
  ctx.Zotero.logError = () => { logged++; };
  prefs.set(ctx.preferenceKey(broken), "{not json");
  assert.equal(ctx.readingData(broken).order.length, 0);
  assert.equal(logged, 1);
  prefs.set(ctx.preferenceKey(broken), JSON.stringify({ description: "kept" }));
  assert.equal(ctx.readingData(broken).order.length, 0);
  assert.equal(ctx.readingData(broken).description, "kept");
  ctx.Zotero.logError = originalLog;
}
const selected = [];
let selectedRows = [];
const view = new Gallery({
  document: { createElementNS: () => new Element(), importNode: node => node },
  DOMParser: class { parseFromString(markup, type) {
    assert.equal(type, "text/html");
    const node = new Element(); node.innerHTML=markup;
    return {body:{childNodes:[node]}};
  } },
  ZoteroPane: { itemsView: {
    async selectItems(ids) { selected.push(ids[0]); selectedRows = ids; return ids.length; },
    getSelectedItems: () => selectedRows,
    selection: { clearSelection() { selectedRows = []; } }
  } }
});
view.collection = collection;
view.description = new Element();
view.renderDescription("Original");
assert.ok(!loadedScripts.includes("vendor/katex.min.js"));
view.description.firstChild.fire("dblclick");
const editor = view.description.firstChild;
editor.value = "## Updated\nSecond line with $x_i$";
editor.fire("input");
assert.equal(view.descriptionDraft.value, editor.value);
editor.fire("keydown", { key: "Enter", metaKey: true });
assert.match(view.description.firstChild.innerHTML, /<h2>Updated<\/h2>/);
assert.match(view.description.firstChild.innerHTML, /<math[\s>]/);
assert.ok(loadedScripts.includes("vendor/katex.min.js"));
assert.equal(ctx.readingData(collection).order.join(","), "A");
assert.equal(ctx.readingData(collection).description, "## Updated\nSecond line with $x_i$");
view.description.firstChild.fire("dblclick");
view.description.firstChild.value = "Discard";
view.description.firstChild.fire("keydown", { key: "Escape" });
assert.match(view.description.firstChild.innerHTML, /<h2>Updated<\/h2>/);
const render = ctx.renderDescriptionMarkup;
assert.match(render("- **Bold**\n- *Italic*"), /<ul>[\s\S]*<strong>Bold<\/strong>[\s\S]*<em>Italic<\/em>/);
assert.match(render("$$\n\\frac{1}{2}\n$$"), /display="block"[\s\S]*<mfrac>/);
assert.match(render(String.raw`\[ \frac{1}{2} \]`), /display="block"[\s\S]*<mfrac>/);
assert.match(render(String.raw`Inline \(x_i\)`), /<msub>/);
assert.match(render("[Source](https://example.org)"), /href="https:\/\/example.org"/);
assert.doesNotMatch(render("`$x$`\n\nPrices $5 and $10"), /<math/);
assert.doesNotMatch(render('<script>alert(1)</script> [unsafe](javascript:alert(1))'), /<script>|href=/);
assert.doesNotMatch(render(String.raw`$\includegraphics{https://example.org/image.png}$`), /<img|src=/);
assert.match(render(String.raw`$\unknownCommand{x}$`), /sl-math-source/);
const example = render("# Collection topic\n## Reading plan\n\nText before $V_m(t)$ text after.");
assert.match(example, /<h1>Collection topic<\/h1>\s*<h2>Reading plan<\/h2>/);
assert.match(example, /<p>Text before <span class="katex"><math [^>]*>.*<\/math><\/span> text after\.<\/p>/);
assert.doesNotMatch(example, /display="block"/);
// Long or empty-output Markdown retains an edit target and the full source.
const longDescription = "Long description ".repeat(8000);
view.renderDescription(longDescription);
assert.equal(view.description.firstChild.textContent, longDescription);
assert.equal(view.description.children.length, 1);
view.description.firstChild.fire("dblclick");
assert.equal(view.description.firstChild.value, longDescription);
view.description.firstChild.fire("keydown", {key:"Escape"});
view.renderDescription("<!-- invisible Markdown -->");
assert.equal(view.description.firstChild.textContent.trim(), "<!-- invisible Markdown -->");
const multiline = "### Mountsort5 기반 연구\n" + ".\n".repeat(30);
view.renderDescription(multiline);
assert.match(view.description.firstChild.innerHTML, /<h3>/);
assert.match(view.description.firstChild.innerHTML, /<br>/);
assert.match(view.description.firstChild.textContent, /Mountsort5/);
view.description.firstChild.fire("dblclick");
assert.equal(view.description.firstChild.value, multiline);
view.description.firstChild.fire("keydown", {key:"Escape"});
view.renderDescription("Original");
console.log("Description Markdown, LaTeX, safe links, source editing and cancel passed");

const sample = (id, title, dateAdded, year) => ({
  id, key: id === 1 ? "A" : "B", dateAdded, isRegularItem: () => true, itemTypeID: 12,
  getDisplayTitle: () => title, getField: () => year,
  getCreators: () => [{ firstName: "Kim", creatorTypeID: 1 }, { lastName: "Contributor", creatorTypeID: 5 }]
});
const a = sample(1, "Paper 12", "2026-10-03", "0000");
const b = sample(2, "Paper 2", "2026-10-05", "2015");
assert.equal(ctx.creatorLabel(a), "Kim");
assert.equal(ctx.creatorLabel({ ...a, firstCreator: "\u2068ACME\u2069" }), "ACME");
const authors = new Map([[a.id, "Kim"], [b.id, ""]]);
assert.equal(ctx.sortItems([a, b], "title:asc", authors).map(x => x.id).join(","), "2,1");
assert.equal(ctx.sortItems([a, b], "year:desc", authors).map(x => x.id).join(","), "2,1");
assert.equal(ctx.sortItems([a, b], "added:desc", authors).map(x => x.id).join(","), "2,1");
assert.equal(ctx.sortItems([a, b], "author:desc", authors).map(x => x.id).join(","), "1,2");

const opened = [];
view.open = async item => { opened.push(item.id); };
const first = view.makeCard(a, "Kim");
const second = view.makeCard(b, "");
// Byline: authors with the publication year, unless the year is unknown or switched off.
{
  const byline = card => {
    const node = card.node.children.find(child => child.className === "sl-author");
    // The visible parts (names, then the year) must say the same as the tooltip.
    assert.equal(node.children.map(part => part.textContent).join(" "), node.title);
    return node.title;
  };
  const etAl = { ...b, id: 31, key: "Y31", getField: field => field === "year" ? "2025" : "" };
  assert.equal(byline(view.makeCard(etAl, "Zhang et al.")), "Zhang et al. (2025)");
  assert.equal(byline(first), "Kim");                       // "0000" means no year
  assert.equal(byline(second), "No creator in Zotero (2015)");
  assert.equal(ctx.publicationYear({ isRegularItem: () => true, getField: () => "" }), "");
  assert.equal(ctx.publicationYear({ isRegularItem: () => true, getField: () => { throw new Error("no field"); } }), "");
  assert.equal(ctx.publicationYear({ isRegularItem: () => false, getField: () => "2020" }), "");
  prefs.set("extensions.reading-shelf.language", "ko");
  assert.equal(byline(view.makeCard({ ...etAl, id: 32 }, "")), "등록된 저자 없음 (2025)");
  // An author name that happens to match a UI string is shown as is, not translated.
  assert.equal(byline(view.makeCard({ ...etAl, id: 33 }, "Note")), "Note (2025)");
  prefs.set("extensions.reading-shelf.language", "en");
  prefs.set("extensions.reading-shelf.showYear", false);
  assert.equal(byline(view.makeCard({ ...etAl, id: 34 }, "Zhang et al.")), "Zhang et al.");
  prefs.delete("extensions.reading-shelf.showYear");
  for (const id of [31, 32, 33, 34]) view.cards.delete(id);
}
console.log("Byline publication year, missing years, language and the show-year option passed");
// The plugin's own animation setting overrides the system "reduce motion" flag.
{
  const key = "extensions.reading-shelf.motion";
  const reduced = { matchMedia: () => ({ matches: true }) }, normal = { matchMedia: () => ({ matches: false }) };
  prefs.delete(key);
  assert.equal(ctx.motionReduced(reduced), true);   // follows the system by default
  assert.equal(ctx.motionReduced(normal), false);
  prefs.set(key, "always");
  assert.equal(ctx.motionReduced(reduced), false);  // forced on, even if the system reduces motion
  prefs.set(key, "off");
  assert.equal(ctx.motionReduced(normal), true);    // forced off
  prefs.set(key, "nonsense");
  assert.equal(ctx.motionReduced(reduced), true);   // unknown values fall back to the system
  prefs.delete(key);
}
// Preview rendering waits while a card animation is running, then proceeds.
{
  const loaded = [], timers = [];
  const realLoad = view.loadCard, realTimeout = view.win.setTimeout;
  view.loadCard = card => loaded.push(card.item.id);
  view.win.setTimeout = (fn, ms) => { timers.push([fn, ms]); };
  const idleCard = { item: { id: 77 }, visible: true };
  view.cards.set(77, idleCard);
  view.animatingUntil = 0;
  view.loadCardWhenIdle(idleCard);
  assert.deepEqual(Array.from(loaded), [77]);
  loaded.length = 0;
  view.animatingUntil = Date.now() + 5000;
  view.loadCardWhenIdle(idleCard);
  view.loadCardWhenIdle(idleCard);
  assert.equal(loaded.length, 0);
  assert.equal(timers.length, 1);
  view.animatingUntil = 0;
  timers[0][0]();
  assert.deepEqual(Array.from(loaded), [77]);
  view.cards.delete(77);
  view.loadCard = realLoad; view.win.setTimeout = realTimeout;
}
// Standalone notes get importance and urgency buttons, but no reading status.
{
  const topNote = { id: 41, libraryID: 1, key: "TOPNOTE", isNote: () => true, isRegularItem: () => false,
    getNote: () => "<p>Idea</p>", getNoteTitle: () => "Idea" };
  const realParser = view.win.DOMParser;
  view.win.DOMParser = class { parseFromString() { return { body: { textContent: "Idea" } }; } };
  const noteCard = view.makeCard(topNote, "");
  view.win.DOMParser = realParser;
  assert.equal(noteCard.statusControl, undefined);
  assert.ok(noteCard.priorityControl && noteCard.urgentControl);
  noteCard.priorityControl.fire("click", { stopPropagation() {} });
  assert.equal(ctx.importantOf(topNote), true);
  assert.equal(ctx.urgentOf(topNote), false);
  view.refreshStatus(noteCard);
  assert.equal(noteCard.priorityControl.attrs.get("aria-pressed"), "true");
  assert.equal(noteCard.priorityControl.textContent, "★");
  assert.equal(noteCard.urgentControl.attrs.get("aria-pressed"), "false");
  view.cards.delete(topNote.id);
}
first.node.fire("click");
assert.equal(first.cover.attrs.get("aria-pressed"), "true");
assert.equal(opened.length, 0);
second.node.fire("click", { target: second.order });
assert.equal(second.cover.attrs.get("aria-pressed"), "false");
second.node.fire("click");
assert.equal(first.cover.attrs.get("aria-pressed"), "false");
assert.equal(second.cover.attrs.get("aria-pressed"), "true");
assert.deepEqual(selected, [1, 2]);
second.node.fire("dblclick", { target: second.cover });
assert.deepEqual(opened, [2]);
assert.equal(ctx.coverDimensions(1600, 900).join(","), "240,135");
assert.equal(ctx.coverDimensions(800, 1200).join(","), "240,360");
assert.equal(ctx.isBlank({ getImageData: () => ({ data: new Uint8Array(100).fill(255) }) }, 5, 5), true);

view.win.DOMParser = class { parseFromString(text) { return { body: { textContent: text.replace(/<[^>]*>/g, "") } }; } };
view.win.getComputedStyle = () => ({ direction: "ltr" });
view.win.matchMedia = () => ({ matches: false });
let animationFrame;
view.win.requestAnimationFrame = callback => { animationFrame = callback; return 1; };
view.gallery = new Element();
prefs.set("extensions.reading-shelf.matrixBorders", false);
view.applyVisibilitySettings();
assert.equal(view.gallery.dataset.matrixBorders, "false");
prefs.set("extensions.reading-shelf.matrixBorders", true);
view.applyVisibilitySettings();
assert.equal(view.gallery.dataset.matrixBorders, "true");
assert.equal(view.gallery.style["--sl-title-size"], "1em");
assert.equal(view.gallery.style["--sl-byline-size"], "1em");
for (const [size, value] of [["small", ".88em"], ["large", "1.12em"], ["xlarge", "1.25em"], ["bogus", "1em"]]) {
  prefs.set("extensions.reading-shelf.bylineSize", size);
  view.applyVisibilitySettings();
  assert.equal(view.gallery.style["--sl-byline-size"], value);
  assert.equal(view.gallery.style["--sl-title-size"], "1em");   // independent of each other
  prefs.set("extensions.reading-shelf.titleSize", size);
  view.applyVisibilitySettings();
  assert.equal(view.gallery.style["--sl-title-size"], value);
  prefs.delete("extensions.reading-shelf.titleSize");
}
prefs.delete("extensions.reading-shelf.bylineSize");
console.log("Title and byline text size options, independence and fallback passed");
// Reading progress bar: hiding the bar or only its percentage.
for (const [key, className] of [["hideProgress", "sl-hide-progress"], ["hideProgressPercent", "sl-hide-progress-percent"]]) {
  prefs.set("extensions.reading-shelf." + key, true);
  view.applyVisibilitySettings();
  assert.ok(view.gallery.classes.has(className));
  prefs.delete("extensions.reading-shelf." + key);
  view.applyVisibilitySettings();
  assert.ok(!view.gallery.classes.has(className));
}
console.log("Progress bar hide and percentage options passed");
for (const [key, className] of [
  ["hideCardButtons", "sl-hide-card-buttons"],
  ["hideChildIndicator", "sl-hide-child-indicator"],
  ["hideSizeControl", "sl-hide-size"],
  ["hideSortControl", "sl-hide-sort"]
]) {
  prefs.set("extensions.reading-shelf." + key, true);
  view.applyVisibilitySettings();
  assert.ok(view.gallery.classes.has(className));
  prefs.set("extensions.reading-shelf." + key, false);
  view.applyVisibilitySettings();
  assert.ok(!view.gallery.classes.has(className));
}
const sortControl = view.sortMenu("table");
assert.equal(sortControl.firstChild.textContent, "Sort ▾");
assert.match(sortControl.title, /Table order/);
assert.equal(view.sortControl.children.length, 9);
const size = view.sizeControl().firstChild;
assert.equal(view.gallery.style["--sl-card-width"], "176px");
assert.equal(view.gallery.style["--sl-card-scale"], "1");
view.updateColumns(1000);
assert.equal(view.gallery.style["--sl-column-width"], "calc((100% - 68px) / 5)");
size.value = 75;
size.fire("input");
assert.equal(view.gallery.style["--sl-card-width"], "176px");
animationFrame();
assert.equal(view.gallery.style["--sl-card-width"], "132px");
assert.equal(view.gallery.style["--sl-card-scale"], "0.75");
assert.equal(view.gallery.style["--sl-column-width"], "calc((100% - 85px) / 6)");
assert.equal(prefs.has("extensions.reading-shelf.cardScale"), false);
size.fire("change");
assert.equal(prefs.get("extensions.reading-shelf.cardScale"), 75);
view.sizeControl();
assert.equal(view.gallery.style["--sl-card-width"], "132px");
view.visibility = { observe() {} };
const orderedGroup = view.section("Reading order", true, "Empty");
const unorderedGroup = view.section("Unordered", false, "Empty");
view.sections = { ordered: orderedGroup, unordered: unorderedGroup };
view.unorderedCards = [first, second];
view.layoutCards(["A"]);
first.visible = second.visible = true;
const firstRect = first.node.getBoundingClientRect.bind(first.node);
first.node.getBoundingClientRect = () => ({ ...firstRect(), width: parseInt(view.gallery.style["--sl-card-width"], 10) });
size.value = 90;
size.fire("input");
animationFrame();
assert.equal(first.node.lastAnimation.options.duration, 120);
assert.match(first.node.lastAnimation.frames[0].transform, /scale\(0\./);
first.node.getBoundingClientRect = firstRect;

const dataTransfer = { setData() {} };
second.node.fire("dragstart", { dataTransfer });
const point = { target: { closest: () => first.node }, dataTransfer, clientX: 20, clientY: 90 };
orderedGroup.section.fire("dragover", point);
assert.equal(orderedGroup.line.hidden, false);
assert.equal(orderedGroup.line.style.left, "-10px");
assert.equal(view.dropTarget(orderedGroup, point).before, "A");
assert.equal(view.dropTarget(orderedGroup, { ...point, clientX: 140 }).before, undefined);
orderedGroup.section.fire("drop", point);
assert.equal(orderedGroup.line.hidden, true);
assert.equal(view.drag, null);
assert.equal(ctx.readingData(collection).order.join(","), "B,A");
assert.equal(orderedGroup.grid.children[1], second.node);
assert.equal(orderedGroup.grid.children[2], first.node);
assert.equal(first.node.lastAnimation.options.duration, 280);
assert.equal(second.order.textContent, "−");

second.node.fire("dragstart", { dataTransfer });
unorderedGroup.section.fire("dragover", point);
assert.ok(unorderedGroup.section.classes.has("sl-drop-remove"));
unorderedGroup.section.fire("drop", point);
assert.equal(ctx.readingData(collection).order.join(","), "A");
assert.equal(unorderedGroup.grid.children[1], second.node);
assert.equal(second.order.textContent, "+");
assert.ok(!unorderedGroup.section.classes.has("sl-drop-remove"));
console.log("Drop indicators, in-place reordering, animation and unpinning passed");

// Status is local, shared between views, and explicit clearing overrides inferred queue membership.
ctx.Zotero.Collections = { get: () => collection };
const queued = { ...a, libraryID: 1, getCollections: () => [collection.id] };
prefs.set(ctx.preferenceKey(collection), JSON.stringify({ order: [queued.key] }));
assert.equal(ctx.tableStatus(queued), "planned");
ctx.setItemStatus([queued], "reading");
assert.equal(ctx.tableStatus(queued), "reading");
ctx.setItemStatus([queued], "");
assert.equal(ctx.tableStatus(queued), "");
assert.equal(ctx.readingData(collection).order.includes(queued.key),false);
ctx.setItemStatus([queued], "invalid");
assert.equal(ctx.tableStatus(queued), "");
view.layoutCards([]);
second.node.fire("dragstart", { dataTransfer });
orderedGroup.section.fire("dragover", point);
assert.ok(orderedGroup.placeholder);
assert.equal(orderedGroup.line.hidden, true);
assert.equal(orderedGroup.empty.hidden, true);
view.endDrag();
assert.equal(orderedGroup.placeholder, null);
assert.equal(orderedGroup.empty.hidden, false);
assert.ok(!orderedGroup.grid.classes?.has?.("sl-drop-fill"));
// An empty Eisenhower box: the drop box takes the box's inner height and its whole width.
{
  const box = { clientHeight: 300 };
  const getStyle = view.win.getComputedStyle;
  orderedGroup.grid.closest = selector => selector === ".sl-lane-body" ? box : null;
  view.win.getComputedStyle = node => node === box ? { paddingTop: "12px", paddingBottom: "12px" } : getStyle(node);
  second.node.fire("dragstart", { dataTransfer });
  orderedGroup.section.fire("dragover", point);
  assert.ok(orderedGroup.placeholder.classes.has("sl-drop-fill"));
  assert.equal(orderedGroup.placeholder.style.minHeight, "276px");
  view.endDrag();
  // A box that already holds papers keeps the usual line marker and no drop box.
  orderedGroup.cards = [first];
  second.node.fire("dragstart", { dataTransfer });
  orderedGroup.section.fire("dragover", point);
  assert.ok(!orderedGroup.placeholder);
  assert.equal(orderedGroup.line.hidden, false);
  view.endDrag();
  orderedGroup.cards = [];
  delete orderedGroup.grid.closest;
  view.win.getComputedStyle = getStyle;
}
console.log("Local status persistence, queue fallback and empty-list drop reservation passed");

// Matrix lanes are independent of the queue and urgency; moving a card updates both classification and order.
view.matrix = true;
const later = view.section("Important, not urgent", true, "Drop here");
later.lane = "later";
orderedGroup.lane = "urgent";
view.sections.later = later;
const queue = view.section("Reading queue", true, "Drop here");
view.sections.completed = view.section("Completed", false, "Empty");
view.sections.completed.lane="completed";
queue.lane = "queue";
view.sections.queue = queue;
ctx.setPriority([a], "important", true);
ctx.setPriority([a], "urgent", true);
ctx.setPriority([b], "important", true);
ctx.setPriority([b], "urgent", false);
view.layoutCards(["A"]);
assert.equal(orderedGroup.cards[0].item.key, "A");
assert.equal(later.cards[0].item.key, "B");
assert.equal(second.ordered, false);
second.node.fire("dragstart", {dataTransfer});
orderedGroup.section.fire("drop", point);
assert.equal(ctx.urgentOf(b), true);
assert.equal(ctx.importantOf(b), true);
view.layoutCards(["A", "B"]);
assert.equal(later.cards.length, 0);
assert.equal(orderedGroup.cards.length, 2);
first.node.fire("dragstart", {dataTransfer});
queue.section.fire("drop", { ...point, target: {closest:()=>null} });
view.layoutCards(["A", "B"]);
assert.equal(ctx.importantOf(a), false);
assert.equal(queue.cards[0].item.key, "A");
assert.equal(orderedGroup.cards.length, 1);
assert.equal(unorderedGroup.cards.length, 0);
// Regression: queue-only cards must be draggable back out without a priority detour.
first.node.fire("dragstart", {dataTransfer});
assert.deepEqual(Object.keys(view.dropTarget(unorderedGroup, point)), ["remove"]);
unorderedGroup.section.fire("drop", point);
assert.equal(ctx.readingData(collection).order.includes("A"), false);
assert.equal(unorderedGroup.cards[0].item.key, "A");
assert.equal(queue.cards.length, 0);
assert.equal(ctx.importantOf(a), false);
view.matrix = false;
view.layoutCards(["A"]);
// An item explicitly cleared before a drag must become To read in the queue.
view.matrix = true;
ctx.setItemStatus([a], "");
first.node.fire("dragstart", {dataTransfer});
queue.section.fire("drop", {...point,target:{closest:()=>null}});
assert.equal(ctx.tableStatus(a),"planned");
assert.equal(ctx.importantOf(a),false);
assert.equal(ctx.urgentOf(a),false);
assert.doesNotMatch(first.order.title, /Stays in this lane/); // a queue card leaves when removed
ctx.setItemStatus([a],"reading");
first.node.fire("dragstart",{dataTransfer});
later.section.fire("drop",{...point,target:{closest:()=>null}});
assert.equal(ctx.tableStatus(a),"reading");
assert.equal(ctx.importantOf(a),true);
assert.equal(ctx.urgentOf(a),false);
// A marked paper in a lane keeps its place when taken off the reading order; the button explains why.
assert.equal(first.order.textContent, "−");
assert.match(first.order.title, /Stays in this lane while marked/);
first.node.fire("dragstart",{dataTransfer});
unorderedGroup.section.fire("drop",point);
assert.equal(ctx.tableStatus(a),"");
assert.equal(ctx.importantOf(a),false);
assert.equal(ctx.urgentOf(a),false);
view.matrix=false;
view.layoutCards(["A"]);
ctx.setPriority([a],"important",true);
ctx.setPriority([a],"urgent",true);
ctx.setItemStatus([a],"completed");
view.layoutCards(["A"]);
assert.equal(view.sections.completed.cards[0].item.key,"A");
assert.equal(view.orderedCards.includes(first),false);
assert.equal(ctx.importantOf(a),true);
assert.equal(ctx.urgentOf(a),true);
view.move("A",undefined,true);
assert.equal(ctx.tableStatus(a),"planned");
assert.equal(view.sections.completed.section.hidden,true);
ctx.setPriority([a],"important",false);ctx.setPriority([a],"urgent",false);
console.log("Completed grouping, priority preservation and returning completed items to the reading queue passed");

// Presentation mode: a "Selected" status, a lane for it, and no effect while the mode is off.
{
  const jkey = "extensions.reading-shelf.journalClubMode";
  ctx.setItemStatus([a], "planned");
  prefs.set(ctx.itemPref(a, "status"), "selected");
  assert.equal(ctx.tableStatus(a), "planned", "selected is shown as To read while the mode is off");
  prefs.set(jkey, true);
  assert.equal(ctx.tableStatus(a), "selected");
  assert.ok(ctx.statusEntries().some(([value]) => value === "selected"));
  view.sections.journal = view.section("Presentation", false, "Empty");
  view.sections.journal.lane = "journal";
  view.matrix = false;
  view.layoutCards(["A", "B"]);
  assert.equal(view.sections.journal.cards.map(card => card.item.key).join(), "A");
  assert.equal(view.orderedCards.some(card => card.item.key === "A"), false);
  ctx.markReading(a);
  assert.equal(ctx.tableStatus(a), "selected", "opening a selected paper keeps it in the lane");
  view.matrix = true;
  view.layoutCards(["A", "B"]);
  assert.equal(view.sections.journal.cards[0].item.key, "A");
  assert.equal(view.sections.ordered.cards.some(card => card.item.key === "A"), false);
  // Dropping another paper into the lane selects it; dropping it elsewhere returns it to the queue.
  const second = view.unorderedCards.find(card => card.item.key === "B");
  second.node.fire("dragstart", {dataTransfer});
  view.sections.journal.section.fire("drop", {...point, target: {closest: () => null}});
  assert.equal(ctx.tableStatus(b), "selected");
  assert.equal(view.sections.journal.cards.length, 2);
  second.node.fire("dragstart", {dataTransfer});
  view.sections.queue.section.fire("drop", {...point, target: {closest: () => null}});
  assert.equal(ctx.tableStatus(b), "planned");
  prefs.delete(jkey);
  prefs.delete(ctx.itemPref(a, "status"));
  ctx.setItemStatus([a], "");
  ctx.setItemStatus([b], "");
  delete view.sections.journal;
  view.matrix = false;
  // Lane layout: widths follow contents; lanes stack when side by side would pile papers up.
  {
    const saved = [view.lanes, view.layoutWidth, view.targetCardWidth, view.sections.later.cards, view.sections.ordered.cards];
    const lanes = view.lanes = { style: { setProperty() {} }, dataset: {} };
    const columns = (width, card, ordered, later, journal) => {
      view.layoutWidth = width; view.targetCardWidth = card;
      view.sections.ordered.cards = Array(ordered).fill({});
      view.sections.later.cards = Array(later).fill({});
      if (journal) view.sections.journal = { cards: Array(journal).fill({}) }; else delete view.sections.journal;
      view.applyLaneColumns();
      return lanes.style.gridTemplateColumns;
    };
    assert.equal(columns(1200, 176, 3, 0), "minmax(206px, 1fr) minmax(206px, 1fr)");
    assert.equal(columns(1200, 176, 3, 0, 1), "minmax(0, min(206px, 45%)) minmax(206px, 592fr) minmax(206px, 378fr)");
    assert.equal(columns(1200, 176, 2, 0, 2), "minmax(0, min(399px, 45%)) minmax(206px, 399fr) minmax(206px, 378fr)");
    assert.equal(columns(400, 176, 1, 0, 1), "minmax(0, 1fr)");
    assert.equal(lanes.dataset.stacked, "true");
    // Three papers that cannot share a row beside the other lanes, but could across the full width.
    assert.equal(columns(620, 114, 1, 3, 1), "minmax(0, 1fr)");
    assert.equal(columns(620, 114, 1, 1, 1), "minmax(0, min(144px, 45%)) minmax(144px, 1fr) minmax(144px, 1fr)", "1:1 by default, with or without the presentation lane");
    assert.equal(columns(1000, 114, 1, 3), "minmax(144px, 1fr) minmax(144px, 1fr)", "three papers fit in half the width: still 1:1");
    assert.equal(lanes.dataset.stacked, "false");
    delete view.sections.journal;
    [view.lanes, view.layoutWidth, view.targetCardWidth, view.sections.later.cards, view.sections.ordered.cards] = saved;
  }
  console.log("Presentation lane, Selected status and mode-off fallback passed");

// Presentation lane order is manual and remembered; a lane-wide sort is display-only and reversible.
{
  const jkey = "extensions.reading-shelf.journalClubMode", skey = "extensions.reading-shelf.sortReadingOrder";
  prefs.set(jkey, true);
  view.sections.journal = view.section("Presentation", false, "Empty");
  view.sections.journal.lane = "journal";
  view.matrix = false;
  ctx.setItemStatus([a], "selected");
  ctx.setItemStatus([b], "selected");
  view.layoutCards(["A", "B"]);
  const keys = () => view.sections.journal.cards.map(card => card.item.key).join("");
  assert.equal(keys(), "AB");
  view.moveInJournal("B", "A");
  view.layoutCards(["A", "B"]);
  assert.equal(keys(), "BA", "manual order inside the presentation lane");
  view.moveInJournal("B", undefined);
  view.layoutCards(["A", "B"]);
  assert.equal(keys(), "AB");
  view.moveInJournal("B", "A");
  // Sorting the lanes only changes what is shown; the saved order comes back when it is turned off.
  prefs.set(skey, true);
  view.sortOption = "title:asc";
  view.layoutCards(["A", "B"]);
  assert.equal(keys(), "AB");
  const secondCard = view.unorderedCards.find(card => card.item.key === "B");
  secondCard.node.fire("dragstart", {dataTransfer});
  assert.equal(view.dropTarget(view.sections.journal, point), null, "no manual placement while sorted");
  view.endDrag();
  prefs.delete(skey);
  view.layoutCards(["A", "B"]);
  assert.equal(keys(), "BA", "manual order restored after sorting is turned off");
  view.sortOption = "table";
  prefs.delete(jkey);
  ctx.setItemStatus([a], "");
  ctx.setItemStatus([b], "");
  delete view.sections.journal;
  console.log("Presentation lane ordering and reversible lane sorting passed");
}

// Presentation mode is a global default, remembered per collection when that option is on.
{
  const global = "extensions.reading-shelf.journalClubMode", remember = "extensions.reading-shelf.rememberCollectionMode";
  assert.equal(ctx.presentationModeFor(collection), false);
  assert.equal(ctx.journalMode(), false);
  prefs.set(global, true);
  assert.equal(ctx.presentationModeFor(collection), true);
  prefs.set(remember, true);
  assert.equal(ctx.presentationModeFor(collection), true, "no saved value yet: falls back to the default");
  prefs.set(ctx.presentationKey(collection), false);
  assert.equal(ctx.presentationModeFor(collection), false, "remembered for this collection");
  prefs.delete(global);
  assert.equal(ctx.journalMode(), true, "Selected stays available while collections remember their own mode");
  prefs.set(ctx.presentationKey(collection), true);
  assert.equal(ctx.presentationModeFor(collection), true);
  prefs.delete(remember); prefs.delete(ctx.presentationKey(collection));
  assert.equal(ctx.presentationModeFor(collection), false);
  console.log("Per-collection presentation mode memory passed");
}

// A paper that becomes Selected joins the end of the presentation order, even if it had an old position.
{
  const raw = prefs.get(ctx.preferenceKey(collection));
  const withCollection = item => ({ ...item, libraryID: 1, getCollections: () => [collection.id] });
  const [qa, qb] = [withCollection(a), withCollection(b)];
  prefs.set(ctx.preferenceKey(collection), JSON.stringify({ order: [], description: "", journal: ["B", "OLD"] }));
  ctx.setItemStatus([qa], "selected");
  assert.equal(ctx.readingData(collection).journal.join(), "B,OLD,A");
  ctx.setItemStatus([qb], "");
  ctx.setItemStatus([qb], "selected");
  assert.equal(ctx.readingData(collection).journal.join(), "OLD,A,B", "re-selected paper moves to the end");
  ctx.setItemStatus([qa], "");
  ctx.setItemStatus([qb], "");
  prefs.set(ctx.preferenceKey(collection), raw);
  console.log("New presentation papers join at the end passed");
}

// Options: Selected implies important and urgent (display only), previous statuses are remembered, and
// child expansion can be turned off.
{
  const implies = "extensions.reading-shelf.selectedImpliesUrgent", jmode = "extensions.reading-shelf.journalClubMode";
  ctx.setPriority([a], "important", false); ctx.setPriority([a], "urgent", false);
  ctx.setItemStatus([a], "planned");
  prefs.set(jmode, true);
  ctx.setItemStatus([a], "selected");
  assert.equal(prefs.get(ctx.itemPref(a, "statusBeforeSelected")), "planned");
  assert.equal(ctx.importantOf(a) || ctx.urgentOf(a), false, "off by default");
  prefs.set(implies, true);
  assert.equal(ctx.importantOf(a) && ctx.urgentOf(a), true, "selected counts as important and urgent");
  ctx.setItemStatus([a], "planned");
  assert.equal(ctx.importantOf(a) || ctx.urgentOf(a), false, "its own marks are untouched, so they come back");
  ctx.setItemStatus([a], "reading");
  assert.equal(prefs.get(ctx.itemPref(a, "statusBeforeReading")), "planned");
  prefs.delete(implies); prefs.delete(jmode);
  ctx.setItemStatus([a], "");
  const expand = "extensions.reading-shelf.expandChildren";
  const withChildren = { ...a, id: 91, getNotes: () => [5], getAttachments: () => [] };
  const expandable = () => view.makeCard(withChildren, "x").canExpand;
  assert.equal(expandable(), true);
  prefs.set(expand, false);
  assert.equal(expandable(), false);
  prefs.delete(expand);
  view.cards.delete(91);
  console.log("Selected-implies option, remembered statuses and optional child expansion passed");
}
}

const attachment = (type, available) => ({
  attachmentContentType: type,
  isAttachment: () => true,
  isFileAttachment: () => true,
  isPDFAttachment: () => type === "application/pdf",
  isEPUBAttachment: () => type === "application/epub+zip",
  getFilePathAsync: async () => available ? "/file" : false
});
(async () => {
  const pdf = attachment("application/pdf", false);
  const epub = attachment("application/epub+zip", true);
  const snapshot = attachment("text/html", true);
  const note = {
    id: 31, key: "NOTE", isNote: () => true, isRegularItem: () => false,
    getNote: () => "<p>Reading notes</p><p>Review the learning rule.</p>",
    getNoteTitle: () => "Reading notes"
  };
  const file = { ...epub, id: 32, key: "FILE", isRegularItem: () => false, getDisplayTitle: () => "Appendix" };
  const coverPDF = { ...pdf, id: 34, getFilePathAsync: async () => "/file.pdf" };
  const book = {
    ...a, id: 33, key: "BOOK", isAttachment: () => false,
    getNotes: () => [note.id], getAttachments: () => [file.id, coverPDF.id],
    getBestAttachments: async () => [file, coverPDF]
  };
  ctx.Zotero.Items = { get: ids => Array.from(ids, id => [note, file, coverPDF].find(item => item.id === id)) };
  view.visibility.unobserve = () => {};
  const parentCard = view.makeCard(book, "Kim");
  view.unorderedCards.push(parentCard);
  view.layoutCards(["A", "BOOK"]);
  await view.selectCard(book.id);
  assert.equal(parentCard.cover.attrs.get("aria-expanded"), "true");
  assert.equal(orderedGroup.grid.children[3], view.cards.get(note.id).node);
  assert.equal(orderedGroup.grid.children[4], view.cards.get(file.id).node);
  assert.equal(view.cards.has(coverPDF.id), false);
  assert.equal(view.cards.get(note.id).node.firstChild.textContent, "Child note");
  const onlyPrimary = view.makeCard({
    ...book, id: 35, key: "ONLY", getNotes: () => [], getAttachments: () => [coverPDF.id]
  }, "Kim");
  assert.equal(onlyPrimary.cover.attrs.has("aria-expanded"), false);
  assert.equal(view.cards.get(note.id).node.lastAnimation.options.duration, 240);
  const menus = [];
  view.pane.onItemsContextMenuOpen = async (_event, x, y) => menus.push([selectedRows[0], x, y]);
  await view.openContextMenu(view.cards.get(note.id), { screenX: 80, screenY: 90 });
  assert.deepEqual(menus, [[note.id, 80, 90]]);
  assert.equal(parentCard.cover.attrs.get("aria-expanded"), "true");
  assert.equal(view.cards.get(note.id).cover.attrs.get("aria-pressed"), "true");
  let openedNote;
  view.pane.viewItems = async items => { openedNote = items[0]; };
  await Gallery.prototype.open.call(view, note);
  assert.equal(openedNote, note);
  view.cards.get(note.id).visible = true;
  view.clearSelection();
  const exiting = view.gallery.children.find(node => node.classes.has("sl-child-exit"));
  assert.equal(exiting.inert, true);
  assert.equal(exiting.lastAnimation.options.duration, 240);
  await Promise.resolve();
  assert.ok(!view.gallery.children.includes(exiting));
  assert.equal(view.selection, null);
  assert.equal(selectedRows.length, 0);
  assert.equal(parentCard.cover.attrs.get("aria-expanded"), "false");
  assert.equal(view.cards.has(note.id), false);
  console.log("Child note and attachment expansion, native context menu routing and note opening passed");
  const parent = { isAttachment: () => false, getBestAttachments: async () => [snapshot, pdf, epub] };
  assert.equal(await ctx.primaryAttachment(parent), epub);
  assert.equal(await ctx.primaryAttachment(snapshot), snapshot);
  assert.equal(ctx.attachmentLabel(snapshot), "Web snapshot");
  assert.equal(ctx.attachmentLabel(epub), "EPUB");
  let openedItem;
  epub.id = 30;
  view.pane.viewAttachment = async id => { openedItem = id; };
  await Gallery.prototype.open.call(view, parent);
  assert.equal(openedItem, 30);
  console.log("Gallery actions, preview geometry, blank detection and attachment routing passed");

  ctx.PathUtils = { join: (...parts) => parts.join("/") };
  ctx.Zotero.DataDirectory = { dir: "/data" };
  ctx.Zotero.File = { pathToFileURI: path => "file://" + path };
  ctx.IOUtils = {
    stat: async () => ({ size: 42, lastModified: 123 }),
    exists: async path => path.includes("-CACHED-"),
    readJSON: async () => ({ pages: null })
  };
  let startRender;
  const renderStarted = new Promise(resolve => { startRender = resolve; });
  let finishRender;
  const renderPending = new Promise(resolve => { finishRender = resolve; });
  ctx.generateCover = async () => {
    startRender();
    return renderPending;
  };
  view.win.AbortController = AbortController;
  const displayed = [];
  view.showCover = (card, request, type, cover) => {
    if (!request.signal.aborted) displayed.push([card.attachment.key, cover?.uri]);
  };
  const card = key => ({
    attachment: { ...epub, key, libraryID: 1 }, placeholder: {},
    cover: { querySelector: () => null }
  });
  const slow = card("SLOW");
  view.loadCard(slow);
  await renderStarted;
  // Simulate leaving a collection while its slow thumbnail is still being released.
  view.release(slow);
  const returning = card("CACHED");
  view.loadCard(returning);
  await new Promise(setImmediate);
  assert.deepEqual(displayed, [["CACHED", "file:///data/reading-shelf-thumbnails/1-CACHED-42-123.jpg"]]);
  finishRender(null);
  await new Promise(setImmediate);
  assert.equal(displayed.length, 1);
  console.log("Returning to cached thumbnails bypassed a still-busy renderer");
  // Reopening a paper's attachments reuses the thumbnail that was already produced: no file lookups.
  {
    const memo = vm.runInContext("coverMemo", ctx);
    let ioCalls = 0;
    const realIO = ctx.IOUtils;
    ctx.IOUtils = { stat: async () => { ioCalls++; return { size: 1, lastModified: 1 }; }, exists: async () => { ioCalls++; return false; }, readJSON: async () => { ioCalls++; return {}; } };
    memo.set(901, { uri: "file:///memo.jpg", pages: null });
    const reopened = { ...card("MEMO"), attachment: { ...epub, id: 901, key: "MEMO", libraryID: 1 } };
    displayed.length = 0;
    await view.prepareCover(reopened, { signal: { aborted: false } });
    assert.deepEqual(displayed, [["MEMO", "file:///memo.jpg"]]);
    assert.equal(ioCalls, 0);
    // A rebuilt card shows a known preview immediately, with its proportions, before any lookup.
    memo.set(902, { uri: "file:///known.jpg", pages: null, ratio: "4 / 3" });
    const known = view.makeCard({ ...epub, id: 902, key: "KNOWN", libraryID: 1, getDisplayTitle: () => "Known" }, "", true);
    assert.equal(known.knownCover, true);
    assert.equal(known.preview.style["--sl-cover-ratio"], "4 / 3");
    assert.equal(ioCalls, 0);
    view.cards.delete(902);
    memo.delete(902);
    memo.delete(901);
    ctx.IOUtils = realIO;
    displayed.length = 0;
  }
  // The table and the gallery share the opened paper when you switch between them.
  {
    const rows = { 5: 0, 6: 1, 7: 2 }, open = new Set();
    const expanded = [], collapsed = [];
    let selected = [];
    const realItems = ctx.Zotero.Items, realTree = view.pane.itemsView;
    ctx.Zotero.Items = { get: id => id === 61 ? { id: 61, parentItemID: 6 } : { id, parentItemID: 0 } };
    view.pane.itemsView = {
      rowProvider: { rowCount: 3, getLevel: () => 0, isContainerOpen: i => open.has(i), getRow: i => ({ ref: { id: 5 + i } }), expandRows: i => { expanded.push(...i); i.forEach(x => open.add(x)); }, collapseRows: i => { collapsed.push(...i); i.forEach(x => open.delete(x)); } },
      getRowIndexByID: id => id in rows ? rows[id] : false,
      isContainerOpen: i => open.has(i),
      getSelectedItems: () => selected
    };
    const savedExpanded = view.expanded, savedOpened = view.tableOpened;
    // gallery -> table: the open card's row is opened, and the one opened before is closed again
    view.expanded = { collectionID: view.collection.id, itemID: 5 };
    view.mirrorExpansionToTable();
    assert.deepEqual(Array.from(expanded), [0]);
    view.expanded = { collectionID: view.collection.id, itemID: 6 };
    view.mirrorExpansionToTable();
    assert.deepEqual(Array.from(collapsed), [0]);
    assert.deepEqual(Array.from(expanded), [0, 1]);
    view.expanded = null;
    view.mirrorExpansionToTable();
    assert.deepEqual(Array.from(collapsed), [0, 1]);
    // table -> gallery: the table decides what is open
    selected = [7];
    assert.equal(view.openTableRow(), null); // nothing is open
    open.add(2);
    assert.equal(view.openTableRow(), 7); // the selected paper, open
    selected = [61]; // a child row of paper 6, which is closed: fall back to the open row
    assert.equal(view.openTableRow(), 7);
    open.add(1);
    assert.equal(view.openTableRow(), 6); // the selected child's parent is open
    selected = [];
    open.clear(); open.add(0); // opened with the twisty, nothing selected
    assert.equal(view.openTableRow(), 5);
    selected = [5, 6]; open.clear(); open.add(1); // several selected: first open row
    assert.equal(view.openTableRow(), 6);
    open.clear();
    assert.equal(view.openTableRow(), null); // closed in the table: nothing to open here
    view.expanded = savedExpanded; view.tableOpened = savedOpened;
    ctx.Zotero.Items = realItems; view.pane.itemsView = realTree;
  }
  const pending = [];
  const lookupsStarted = [];
  view.prepareCover = (card, request) => {
    lookupsStarted.push(card.attachment.key);
    return new Promise(resolve => pending.push(resolve));
  };
  const queued = Array.from({ length: 6 }, (_, index) => card("QUEUED" + index));
  queued.forEach(entry => view.loadCard(entry));
  assert.equal(lookupsStarted.length, 4);
  view.release(queued[4]);
  pending.shift()();
  await new Promise(setImmediate);
  assert.deepEqual(lookupsStarted, ["QUEUED0", "QUEUED1", "QUEUED2", "QUEUED3", "QUEUED5"]);
  pending.forEach(resolve => resolve());
  await new Promise(setImmediate);
  assert.equal(vm.runInContext("activeLookups", ctx), 0);
  console.log("Thumbnail lookup concurrency and pending cancellation passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
