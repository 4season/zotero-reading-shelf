// SPDX-License-Identifier: AGPL-3.0-only
// Homepage: a top-level collection with subcollections opens on a dashboard of its subcollections.
// Below the dashboard, the usual modes (bookshelf / Eisenhower / presentation) arrange only the papers
// filed directly in the top-level collection. Subcollections keep their own, separately remembered modes.
function homepageKey(collection) { return PREF + "homepage." + collection.libraryID + "." + collection.key; }
function childCollections(collection) {
  try { return (collection?.getChildCollections?.(false) || []).filter(child => !child.deleted); }
  catch (_) { return []; }
}
// Only top-level collections that have at least one subcollection can be shown as a homepage.
function homepageEligible(collection) {
  return !!collection && !collection.parentID && getPref("homepageMode") !== false && childCollections(collection).length > 0;
}
// On by default for every eligible collection; the Homepage button turns it off (or on) per collection.
function homepageModeFor(collection) {
  return homepageEligible(collection) && readPref(homepageKey(collection)) !== false;
}
// Papers of a collection and all of its descendants, each counted once (the same paper may be filed twice).
function collectionPapers(collection) {
  const papers = new Map();
  const visit = (current, depth) => {
    if (depth > 32) return;
    let items = [];
    try { items = current.getChildItems(false) || []; } catch (_) { items = []; }
    for (const item of items) if (item && !item.deleted && item.isRegularItem?.()) papers.set(item.id, item);
    for (const child of childCollections(current)) visit(child, depth + 1);
  };
  visit(collection, 0);
  return [...papers.values()];
}
function collectionSummary(collection) {
  const papers = collectionPapers(collection);
  const summary = { total: papers.length, planned: 0, selected: 0, reading: 0, completed: 0, none: 0, important: 0, urgent: 0, presenting: [] };
  for (const item of papers) {
    const status = tableStatus(item);
    if (Object.hasOwn(summary, status) && status) summary[status]++;
    else summary.none++;
    if (status !== "completed" && importantOf(item)) summary.important++;
    if (status !== "completed" && urgentOf(item)) summary.urgent++;
    if (status === "selected") summary.presenting.push(item.getField?.("title") || tr("Untitled"));
  }
  summary.subcollections = childCollections(collection).length;
  summary.matrix = matrixModeFor(collection);
  summary.presentation = presentationModeFor(collection);
  return summary;
}
function papersLabel(count) {
  return getPref("language") === "ko" ? count + "편" : count + (count === 1 ? " paper" : " papers");
}
