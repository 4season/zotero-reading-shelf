<p align="center">
  <img src="icons/reading-shelf.svg" width="96" height="96" alt="Reading Shelf icon">
</p>
<h1 align="center">Reading Shelf</h1>
<p align="center">
  <a href="https://github.com/4season/zotero-reading-shelf/releases/latest"><img src="https://img.shields.io/github/v/release/4season/zotero-reading-shelf?label=version&amp;color=287d76" alt="Latest release"></a>
  <a href="https://github.com/4season/zotero-reading-shelf/releases/tag/v1.5.3"><img src="https://img.shields.io/badge/released-2026--12--10-64748b" alt="Released on 2026-12-10"></a>
  <a href="https://www.zotero.org/"><img src="https://img.shields.io/badge/Zotero-10.x-bf3d47" alt="Zotero 10.x"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPLv3-385c8e" alt="AGPLv3 license"></a>
  <a href="https://github.com/4season/zotero-reading-shelf/actions/workflows/ci.yml"><img src="https://github.com/4season/zotero-reading-shelf/actions/workflows/ci.yml/badge.svg" alt="Portable checks"></a>
</p>
<p align="center"><strong>English</strong> · <a href="README.ko.md">한국어</a></p>

Reading Shelf is a visual reading planner for Zotero that turns your collections into interactive bookshelves. Preview papers, organize your reading list, track your reading progress, and prioritize papers by importance and urgency with the Eisenhower method — all within Zotero.

### Why I made it

I often study by reading research papers. As my library grew, it became harder to see which papers I needed to read, decide which ones deserved more attention, and plan my reading around them.

The standard table view didn't fit the way I study, so I built Reading Shelf to make this easier. It has helped me more than I expected, and I hope it helps others with the same problem.

## Installation

1. Download `zotero-reading-shelf-1.5.3.xpi` from the [latest release](https://github.com/4season/zotero-reading-shelf/releases/latest).
2. In Zotero, choose **Tools → Plugins → ⚙ → Install Plugin From File…** and select the file.
3. Select a collection and click **Gallery**. To return to the standard list, click **Table**.

Reading Shelf requires Zotero 10.x.

**Updates:** If automatic plugin updates are turned on in Zotero, new versions are installed automatically. Your settings are kept.

**Upgrading from 1.2.x:** Version 1.3.0 introduced a new add-on ID, so Zotero does not offer it as an update to 1.2.x. Remove the old Reading Shelf in **Tools → Plugins**, then install the latest version as described above. On first start, it carries over your settings, reading statuses, importance and urgency, reading order, per-collection modes and collection notes.

**Language:** The interface is in English by default. To switch to Korean, open Zotero's settings, choose **Reading Shelf**, and set **Language** to 한국어.

If you use another gallery plugin and the two overlap, turn one of them off.

## Features

### Organize your reading list

<p align="center"><img src="docs/images/core-article-bookshelf.gif" width="100%" alt="Dragging a paper into the reading list on the bookshelf in Zotero"></p>

- **Bookshelf:** Papers you plan to read or are reading appear first, under *Reading order*, in the order you set. Other items appear under *Unordered items*, and finished papers under *Completed*.
- **Reorder:** Drag a card, or use the + / − button on the card. You can also focus the − button with Tab and press Alt + ←/→ to move the card.
- **Reading progress:** PDF cards show a progress bar based on the last page you read.
- **Reading status:** Each paper is *No status*, *To read*, *Reading* or *Completed*. Change it on the card or in the status column of the table. Clearing the status removes the paper from your reading list.
- **Importance and urgency:** ★ marks importance and ◷ marks urgency. They are stored separately from the reading status, so changing a paper's status does not change them. Unset ★ and ◷ buttons appear only when you hover over a card or focus it with the keyboard; set ones are always visible. You can turn this off in the settings. Standalone notes and files in a collection can also be marked with ★ and ◷ (but have no reading status), so they can be placed in the Eisenhower sections like papers.
- **Status changes when you move a paper:** Adding a paper to the reading list sets it to *To read*, unless it is already *Reading*. Moving it to *Unordered items* clears its status. Moving a *Completed* paper back to the reading list sets it to *To read*.
- **Status changes when you read:** Opening a paper in Zotero's built-in reader sets it to *Reading*. An optional setting returns it to its previous status when you close its last reader tab (off by default). Reading in PDF viewers outside Zotero is not detected.

### Eisenhower mode

Prioritize papers by importance and urgency. The **Eisenhower** button next to **Sort** switches the bookshelf to the Eisenhower layout: *Urgent & important* and *Important, not urgent* side by side, with the *Reading queue* and *Other items* below. Drag papers between sections to reclassify them. Click the button again to return to the bookshelf.

<p align="center"><img src="docs/images/core-article-eisenhower.gif" width="100%" alt="Switching to the Eisenhower layout and moving papers between lanes in Zotero"></p>

Papers are placed in their sections based on their importance (★) and urgency (◷). The **−** button removes a paper from the reading order and clears its status, but the paper stays in its section until you turn off ★/◷ or drag it to *Other items*. The button's tooltip explains this.

By default, the mode you choose applies to all collections. To keep a separate mode for each collection, turn on **Remember Eisenhower / bookshelf / presentation mode per collection** in the settings. The **Eisenhower mode** checkbox in the settings always matches the **Eisenhower** button; with per-collection settings on, it applies to the collection selected in Zotero.

### Presentation mode

<p align="center"><img src="docs/images/presentation-mode.gif" width="100%" alt="Turning on presentation mode and dragging a paper into the presentation lane in Zotero"></p>

Prepare for journal clubs, lab meetings and seminars. Turn on **Presentation mode** in the settings, or click the **Presentation** button in the gallery, to add a section for the papers you will present. It appears at the far left in Eisenhower mode and above the shelf in the bookshelf.

Drag one or more papers into it, or set their status to *Selected*. Opening a selected paper keeps it in the section. Additional options can treat *Selected* papers as important and urgent, and return them to their previous status when presentation mode is turned off. Like Eisenhower mode, presentation mode can be remembered per collection.

### Collection overview

<p align="center"><img src="docs/images/homepage-en.jpg" width="100%" alt="A top-level collection shown as a homepage: one card per subcollection with its mode and reading progress, then the papers filed directly in the collection"></p>

See every subcollection's progress at a glance. A top-level collection that has subcollections opens on a dashboard with one card per subcollection. Each card shows the subcollection's modes (Eisenhower, presentation), its number of papers, a progress bar with counts for each reading status, and the papers selected for presentation. Click a card, or press Enter, to open that subcollection.

Below the dashboard, the papers filed directly in the top-level collection are arranged in the usual layout. To turn the dashboard off for one collection, click the **Homepage** button; to turn it off everywhere, clear **Homepage mode** in the settings.

### Notes and attachments at a glance

<p align="center"><img src="docs/images/core-article-attachments.gif" width="100%" alt="Opening a paper&#39;s notes and attachments right under it, then right-clicking one in Zotero"></p>

See what is attached to a paper without opening anything. Click a paper that has notes or more than one attachment, and they expand into cards with previews right beside it.

- Double-click a card to open the attachment or note.
- Right-click any card, including these expanded cards, for Zotero's usual context menu (open in a new tab or window, show in Finder or in the library, and more).
- Click an empty area to collapse them.

The expanded state is preserved when you switch between the **Gallery** and **Table** views: expanding or collapsing a paper in one view does the same in the other. You can turn this feature off in the settings.

### Collection notes

Each collection can have a note at the top. Double-click the note to edit it. Markdown and LaTeX are supported:

- Inline math: `$…$` or `\(…\)`
- Display math: `$$…$$` or `\[…\]`
- Save with Ctrl/Cmd + Enter; cancel with Esc.

To keep Zotero responsive, notes longer than 100,000 characters are shown as plain text. The text itself is not changed.

### Settings

Open Zotero's settings and choose **Reading Shelf** to:

- change the card size, sorting, and which buttons and controls are shown (including the mode buttons);
- show the publication year next to the authors, e.g. *Raetzn et al. (2026)* (on by default);
- set the text size of titles and of the author line separately (small, medium, large, extra large). These sizes apply on top of the card size;
- hide the reading progress bar, or only its percentage;
- choose whether animations follow your system's "reduce motion" setting (the default), are always on, or are off. This helps on Windows, where animations are often turned off by the system;
- set the colors of *To read*, *Reading* and *Completed*, the ★ and ◷ buttons, and the Eisenhower section borders with a color picker or a `#RRGGBB` code, and reset one group or all colors;
- adjust preview shadows (off, soft, medium, strong; optionally also in dark mode).

Settings that depend on another option are grayed out while that option is off, but keep their values.

## Your data and privacy

- Reading order, collection notes, modes and statuses are saved on your computer in Zotero's preferences. The plugin does not sync them to other computers.
- Preview images are cached in the `reading-shelf-thumbnails` folder inside your Zotero data folder. You can delete them at any time; they are recreated when needed. Earlier versions used a `syllabus-lite-thumbnails` folder, which is no longer used and can be deleted.
- Your files are never uploaded anywhere.

## Known limitations

- Tested on macOS with Zotero 10.0.8 and on Windows 11 (over Remote Desktop). Compatibility with the Zotero desktop application on Linux has not yet been tested.
- On Windows, animations may not appear if they are turned off in the system, which is common over Remote Desktop and in virtual machines. To use them anyway, set **Appearance → Animations → Use animations** to *Always on* in the settings.
- Previews are available for PDFs, EPUBs and images. Encrypted or unsupported files may have no preview. On macOS, Quick Look (and Poppler, if installed) is used as a fallback.

## Feedback and language

Questions, bug reports and ideas are welcome in [Issues](https://github.com/4season/zotero-reading-shelf/issues) and [Discussions](https://github.com/4season/zotero-reading-shelf/discussions).

English is not my first language, so some of my wording may sound a little unusual. I may occasionally use translation tools, and replies may take longer because of the language difference and my time zone (Korea, UTC+9).

If anything I write is unclear, please feel free to ask. Feedback is welcome in both English and Korean, and I'm happy to reply in whichever you prefer.

## License and credits

Reading Shelf is free software licensed under **AGPL-3.0-only**. It is based on [Zotero Syllabus](https://github.com/janbaykara/zotero-syllabus) by Jan Baykara and contributors, and was inspired by [ZoteroThumbLibrary](https://github.com/gchapron/ZoteroThumbLibrary) by Guillaume Chapron; both are licensed under AGPLv3. The bundled markdown-it and KaTeX libraries are MIT-licensed. See [NOTICE.md](NOTICE.md) for details.

Reading Shelf is an independent third-party plugin and is not an official Zotero product. Zotero is a registered trademark of the Corporation for Digital Scholarship.

Developers: see [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing and releasing.
