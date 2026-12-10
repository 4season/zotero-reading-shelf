<p align="center">
  <img src="icons/reading-shelf.svg" width="96" height="96" alt="Reading Shelf icon">
</p>
<h1 align="center">Reading Shelf</h1>
<p align="center">
  <a href="https://github.com/4season/zotero-reading-shelf/releases/latest"><img src="https://img.shields.io/github/v/release/4season/zotero-reading-shelf?label=version&amp;color=287d76" alt="Latest release"></a>
  <a href="https://github.com/4season/zotero-reading-shelf/releases/tag/v1.5.2"><img src="https://img.shields.io/badge/released-2026--12--10-64748b" alt="Released on 2026-12-10"></a>
  <a href="https://www.zotero.org/"><img src="https://img.shields.io/badge/Zotero-10.x-bf3d47" alt="Zotero 10.x"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPLv3-385c8e" alt="AGPLv3 license"></a>
  <a href="https://github.com/4season/zotero-reading-shelf/actions/workflows/ci.yml"><img src="https://github.com/4season/zotero-reading-shelf/actions/workflows/ci.yml/badge.svg" alt="Portable checks"></a>
</p>
<p align="center"><strong>English</strong> · <a href="README.ko.md">한국어</a></p>

Reading Shelf turns a Zotero collection into a bookshelf. See each paper's preview, put papers in the order you plan to read them, track what you are reading, and sort them with an Eisenhower (urgent/important) layout. Everything stays inside Zotero.

### Why I made it

I study by reading papers, and as my library grew it became hard to see at a glance which papers I actually needed to study. Deciding which of them to focus on and plan around was an even bigger obstacle. A long table answered neither question. I built Reading Shelf to answer both, and it has helped me far more than I expected. I hope it helps you too.

## Install

1. Download `zotero-reading-shelf-1.5.2.xpi` from the [latest release](https://github.com/4season/zotero-reading-shelf/releases/latest).
2. In Zotero, choose **Tools → Plugins → ⚙ → Install Plugin From File…** and select the file.
3. Select a collection and click **Gallery**. Click **Table** to go back to the normal list.

Requires Zotero 10.x. Your settings from earlier versions are kept.

**Updating:** Zotero can update the plugin automatically if automatic plugin updates are turned on. **Coming from 1.2.x?** Version 1.3.0 has a new add-on ID, so it is not offered as an automatic update. Remove the old Reading Shelf in **Tools → Plugins**, then install 1.3.0 as above. Your settings, statuses, reading order and notes are carried over.

**Language:** The plugin starts in English. For Korean (한국어), open Zotero's settings, choose **Reading Shelf**, and set **Language** to 한국어.

If another gallery plugin is installed and the two overlap, turn one of them off.

## What you can do

### Arrange your reading list

<p align="center"><img src="docs/images/core-article-bookshelf.gif" width="100%" alt="Dragging a paper into the reading list on the bookshelf in Zotero"></p>

- **Bookshelf:** papers you plan to read or are reading appear first, in your order. Other papers appear under *Unordered items*, and finished ones under *Completed*.
- **Reorder:** drag a card, or use the + / − button on the card. With the − button focused (Tab to it), Alt + ←/→ moves the card.
- **Reading progress:** PDF cards show a progress bar based on the last page you read.
- **Reading status:** *No status*, *To read*, *Reading* or *Completed*. Change it from the card or from the status column in the table. Clearing the status removes the paper from your reading list.
- **Importance and urgency:** ★ marks importance and ◷ marks urgency. They are separate from status, so they stay as they are when you change a paper's status. A ★ or ◷ that is off appears only when you hover over the card (or focus it with the keyboard); one that is on always stays visible. You can turn this off in the settings. Standalone notes and files in a collection get ★ and ◷ too (but no reading status), so they can be placed in the Eisenhower lanes like papers.
- Putting a paper in the reading list sets it to *To read* (a paper already marked *Reading* stays that way). Moving it to *Unordered items* clears its status. Moving a *Completed* paper back to the reading list sets it to *To read*.
- Opening a paper in Zotero's own reader marks it *Reading*. Optionally, the status can be cleared when you close its last reader tab (off by default; PDF readers outside Zotero are not detected).

### Eisenhower layout

Use the mode button next to **Sort** to switch the bookshelf to an Eisenhower layout: *Urgent & important* and *Important, not urgent* sit side by side, with the *Reading queue* below. Drag papers between them. Switch the same button back to return to the bookshelf.

<p align="center"><img src="docs/images/core-article-eisenhower.gif" width="100%" alt="Switching to the Eisenhower layout and moving papers between lanes in Zotero"></p>

A paper marked ★ (and ◷) sits in its lane because of those marks. The **−** button takes it off the reading order and clears its status, but it stays in the lane until you turn ★/◷ off or drag it to *Other items*; the button's tooltip says so.

By default the layout you pick applies to all collections. To remember a separate layout for each collection, turn on **Remember Eisenhower / bookshelf mode per collection** in the settings. The **Eisenhower mode** checkbox in the settings always shows the same mode as the mode button; with per-collection memory on, it applies to the collection selected in Zotero.

### Presentation mode

<p align="center"><img src="docs/images/presentation-mode.gif" width="100%" alt="Turning on presentation mode and dragging a paper into the presentation lane in Zotero"></p>

For journal clubs, lab meetings and seminars: turn on **Presentation mode** in the settings (or with the button next to the mode switch) to add a lane for the paper you will present, at the far left (above the shelf in bookshelf mode). Drop one or more papers there, or set their status to *Selected*. Opening a selected paper keeps it in the lane. Optional settings treat *Selected* papers as important and urgent, and return them to their previous status when the mode is turned off. Like the Eisenhower layout, it can be remembered per collection.

### Homepage for a collection with subcollections

<p align="center"><img src="docs/images/homepage-en.jpg" width="100%" alt="A top-level collection shown as a homepage: one card per subcollection with its mode and reading progress, then the papers filed directly in the collection"></p>

A top-level collection that has subcollections opens on a dashboard. Each subcollection gets a card with its layout (Eisenhower, presentation), the number of papers, a progress bar and counts per reading status, plus the papers selected for presentation. Click a card, or press Enter, to open that subcollection. Below the dashboard, the usual layouts arrange only the papers filed directly in the top-level collection. The **Homepage** button turns it off for one collection; the setting turns it off everywhere.

### See notes and attachments at a glance

<p align="center"><img src="docs/images/core-article-attachments.gif" width="100%" alt="Opening a paper&#39;s notes and attachments right under it, then right-clicking one in Zotero"></p>

Click a paper that has notes or more than one attachment and they fan out as cards right beside it, with previews, so you can see what is attached without opening anything. Right-click any card, including these child cards, for Zotero's usual context menu (open in a new tab or window, show in Finder or in the library, and more). Double-click to open an attachment or note. Click an empty area to fold them away again. The opened paper follows you when you switch between **Gallery** and **Table**: open in one, and it is open in the other too, and closing it in one closes it in the other.

### Collection notes

Double-click the note at the top of a collection to edit it. Markdown and LaTeX are supported:

- Inline math: `$…$` or `\(…\)`
- Equations on their own lines: `$$…$$` or `\[…\]`
- Save with Ctrl/Cmd + Enter; cancel with Esc.

Notes longer than 100,000 characters are shown as plain text so Zotero stays responsive; the text itself is never changed.

### Customize

Open Zotero's settings and choose **Reading Shelf** to:

- change card size, sorting, and which buttons and controls are shown (including the mode button);
- show the publication year next to the authors, e.g. *Raetzn et al. (2026)* (on by default), and set the text size of titles and of the author line separately (small, medium, large, extra large). These sizes apply on top of the card size slider;
- hide the reading progress bar under a paper, or only its percentage;
- choose whether animations follow your system's "reduce motion" setting (the default), are always on, or are off. This helps on Windows, where animations are often switched off by the system;
- set colors for *To read*, *Reading* and *Completed*, the ★ and ◷ buttons, and the Eisenhower borders, by color picker or `#RRGGBB` code, and reset one group or all colors;
- adjust preview shadows (off, soft, medium, strong; dark mode optional).

Settings that depend on another option are greyed out but keep their values.

## Your data and privacy

- Reading order, collection notes, modes and statuses are saved on your computer in Zotero's preferences. This plugin does not sync them to other computers.
- Preview images are cached in a `reading-shelf-thumbnails` folder inside your Zotero data folder. They can be deleted at any time and are regenerated as needed. Earlier versions used a folder named `syllabus-lite-thumbnails`, which is no longer used and can be deleted.
- Your files are never uploaded anywhere.

## Known limits

- Tested on macOS with Zotero 10.0.8 and on Windows 11 (over Remote Desktop). Linux has not been tried with the installed Zotero app.
- On Windows, animations can look switched off because the system has them off, which is common over Remote Desktop and in virtual machines. Set **Appearance → Animations** to *Always on* in the settings to use them anyway.
- Previews work for PDFs, EPUBs and images. Encrypted or unsupported files may show no preview. On macOS, Quick Look (and Poppler, if you have installed it) is used as a fallback.

## Feedback and language

Questions, bug reports and ideas are welcome in [Issues](https://github.com/4season/zotero-reading-shelf/issues) and [Discussions](https://github.com/4season/zotero-reading-shelf/discussions).

I'm Korean and English is not my first language, so a few things may come across differently from what I mean:

- **Replies can take longer.** I'm in Korea (UTC+9), so my daytime may be your night, and writing in English takes me extra time.
- **My wording may sound blunt, too formal or a little odd.** I may use a translation tool. No rudeness or coldness is intended, and if a sentence of mine is unclear, please ask and I will rephrase it.
- **Korean is welcome** in issues and discussions. I'm happy to answer in Korean or in English, whichever you prefer.

## License and credits

Reading Shelf is free software under **AGPL-3.0-only**. It builds on [Zotero Syllabus](https://github.com/janbaykara/zotero-syllabus) by Jan Baykara and contributors, and was inspired by [ZoteroThumbLibrary](https://github.com/gchapron/ZoteroThumbLibrary) by Guillaume Chapron; both are AGPLv3. Bundled markdown-it and KaTeX are MIT-licensed. See [NOTICE.md](NOTICE.md) for details.

Reading Shelf is an independent plugin and is not affiliated with Zotero. Zotero is a registered trademark of the Corporation for Digital Scholarship.

Developers: see [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing and releasing.
