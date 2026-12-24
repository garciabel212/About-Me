---
name: Jose Garcia, Cinematic
description: Held scenes over a full-bleed dusk flight, joined by one glowing light that travels with the reader and writes each scene as it arrives.
colors:
  text: "#f3f4f6"
  text-2: "rgba(243, 244, 246, 0.84)"
  text-meta: "rgba(243, 244, 246, 0.92)"
  accent: "#4aa8ff"
  accent-text: "#8cc8ff"
  core: "#eaf6ff"
  dusk: "#0b0d18"
  falloff: "rgba(11, 13, 24, 0.56)"
  falloff-phone: "rgba(11, 13, 24, 0.68)"
  veil-corner: "rgba(11, 13, 24, 0.92)"
  veil-phone: "rgba(11, 13, 24, 0.94)"
  text-halo: "rgba(11, 13, 24, 0.7)"
  hairline: "rgba(243, 244, 246, 0.16)"
  track: "rgba(74, 168, 255, 0.34)"
  mark: "#3a6ea6"
  halo: "rgba(74, 168, 255, 0.1)"
  glow: "rgba(74, 168, 255, 0.32)"
typography:
  display:
    fontFamily: "Bodoni Moda, Times New Roman, serif"
    fontSize: "clamp(52px, 6.4vw, 92px)"
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Bodoni Moda, Times New Roman, serif"
    fontSize: "clamp(36px, 3.6vw, 64px)"
    fontWeight: 500
    lineHeight: 1.06
  title:
    fontFamily: "Bodoni Moda, Times New Roman, serif"
    fontSize: "clamp(24px, 2.1vw, 34px)"
    fontWeight: 500
    lineHeight: 1.15
  role:
    fontFamily: "Bodoni Moda, Times New Roman, serif"
    fontSize: "clamp(21px, 1.7vw, 26px)"
    fontWeight: 400
    lineHeight: 1.25
  brand:
    fontFamily: "Bodoni Moda, Times New Roman, serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0"
  body-lead:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(18px, 1.46vw, 23px)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.32vw, 21px)"
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(16px, 1.15vw, 18px)"
    fontWeight: 400
    lineHeight: 1.4
  meta:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(14px, 1.05vw, 16px)"
    fontWeight: 500
    letterSpacing: "0.02em"
  action:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(16px, 1.15vw, 18px)"
    fontWeight: 600
    lineHeight: 1.2
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.16em"
  caption:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
  disclosure:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.04em"
rounded:
  image: "10px"
spacing:
  gutter: "clamp(16px, 4vw, 56px)"
  header-h: "68px"
  column-gap: "24px"
  block-max: "min(560px, calc(0.43 * max(100vw, 181.82vh) - gutter - 12px))"
  stage-pad: "clamp(16px, 4svh, 48px)"
  part-scroll: "60svh"
  point-gap: "40svh"
  point-gap-phone: "28svh"
  feather: "280px"
  feather-phone: "160px"
  bottom-clear: "56px"
  actions-gap: "10px 22px"
  facts-gap: "12px 24px"
components:
  link-primary:
    textColor: "{colors.accent-text}"
    typography: "{typography.action}"
  link-secondary:
    textColor: "{colors.text}"
    typography: "{typography.action}"
  header-email:
    textColor: "{colors.accent}"
    height: "38px"
    padding: "0 12px"
  point-block:
    textColor: "{colors.text}"
    width: "{spacing.block-max}"
  work-shot:
    rounded: "{rounded.image}"
    width: "min(100%, calc(38svh * 1.6))"
  portrait:
    rounded: "{rounded.image}"
    size: "120px"
  ai-disclosure:
    textColor: "{colors.text-2}"
    typography: "{typography.disclosure}"
---

# Design System: Jose Garcia, Cinematic

Scope: the Cinematic landing (`src/landing/`, `src/pages/Home.tsx`) and the header and footer rules that apply over it (`.site-header.is-film`, `.site-shell.is-film` in `src/styles/site.css`). Read mode (`src/components/home/Sections.tsx`, `src/styles/site.css`, `src/styles/evidence.css`) is a separate incumbent surface with its own type (Playfair Display, Inter) and is not described or redesigned here.

## Overview

**Creative North Star: "The Light Ahead"**

The ground is a clean, full-bleed aerial of Miami at dusk, fixed behind everything and never framed. It stops six times. At each stop a scene holds: its label and headline stay put while its parts take turns in the open sky or water the shot was composed around. A single glowing light joins the scenes. It rests beside the part being read, travels down its rail as the parts go by, and flies across the film to the next stop as the camera does.

Type does the structural work that panels would do elsewhere. A high-contrast Bodoni Moda display carries names and headlines like title cards; Archivo carries every reading line and action. Legibility comes from a wide, eased dusk falloff behind each text block, plus a soft text halo, so the film stays continuous right up to the letters.

Motion is tied to the light: it writes each scene as it arrives, once. With motion off, or on a screen too short to hold a scene, everything stacks and simply scrolls.

**Key Characteristics:**
- Full-bleed dusk footage as the only ground; no panels, cards, glass, rings, or red.
- One blue (accent) for the light, its marks, focus rings, the current place, and Email me.
- Bodoni Moda display over Archivo text, ivory-white on dusk; body text never under 17px.
- Six held scenes in a zig-zag, each text block inside the open part of its shot.
- The camera and the light leave together and arrive together; the film is still only while a scene holds.
- Every part fits the window, whatever its size; text is split, never shrunk or cut off.
- The AI disclosure is always on screen with the film.

## Colors

A dusk-and-ivory world with one cool blue that belongs to the light.

### Primary
- **Flight Blue** (accent): the light's glow and halo, the rail and its marks, the header's Email button, the active nav and view underline, and focus outlines. Nothing else is colored.
- **Flight Blue, lifted** (accent-text): Email me over the film. The light's own blue is too dark for text there (2.3:1 at worst); this one passes at 4.7:1 or better.
- **Light Core** (core): the white-hot center of the light, its head, the lit part of a rail, and marks the reader has passed.

### Neutral
- **Ivory Ink** (text): names, headlines, leads, strong text, and secondary links.
- **Soft Ivory** (text-2): body paragraphs, lists, fact labels, captions, and the AI disclosure.
- **Meta Ivory** (text-meta): dates, locations, status lines, and the second line of a part's heading.
- **Dusk** (dusk): the film's ground before frames load, the opaque header bar, the page background under Cinematic, and the base of every falloff and veil.
- **Dusk Falloff** (falloff, falloff-phone, text-halo): the backing behind each text block and the text halo for bright skies.
- **Veils** (veil-corner, veil-phone): the soft patch behind the AI disclosure only.
- **Hairline** (hairline): the 1px edge on work screenshots, so bright UI captures do not bleed into the film.

### Named Rules
**The One Blue Rule.** Flight Blue and its core belong to the light and to the things the light points at (Email me, links in focus, the current place). No second accent, and never red.

**The Feathered Falloff Rule.** The backing is at full strength behind every line and fades only outside the block, over 280px on every side along a smootherstep curve (160px above and below on phones, edge to edge across). A shorter or stronger fade reads as the edge of a panel; a fade inside the block leaves the first and last lines unreadable. It is as tall as the part showing and arrives with the text, so empty film stays clean.

**The Measured Contrast Rule.** Every line passes WCAG AA against the film actually behind it (4.5:1, or 3:1 at 24px and up). Judge it from the rendered page, not from the tokens.

## Typography

**Display Font:** Bodoni Moda (with Times New Roman, serif)
**Body Font:** Archivo (with system-ui, sans-serif)

**Character:** A Didone with sharp hairlines reads like a film title against the footage; a sturdy grotesque keeps every detail line plain and readable over moving light.

### Hierarchy
- **Display** (500, clamp(52px, 6.4vw, 92px), 0.98, -0.01em): the name on the first scene only.
- **Headline** (500, clamp(36px, 3.6vw, 64px), 1.06, balanced): each later scene's headline.
- **Role** (400, clamp(21px, 1.7vw, 26px), 1.25): the role line under the name.
- **Title** (500, clamp(24px, 2.1vw, 34px), 1.15; clamp(24px, 1.9vw, 30px) for method steps): organizations, projects, method steps.
- **Brand** (500, 22px, 1): the site name in the header over the film.
- **Body lead** (400, clamp(18px, 1.46vw, 23px), 1.5, max 44ch): the intro statement and the closing invitation.
- **Body** (400, clamp(17px, 1.32vw, 21px), 1.55; about 19px at 1440): summaries, contributions, responsibilities.
- **Body small** (400, clamp(16px, 1.15vw, 18px), 1.4): quick-fact values; tools go to 19px.
- **Meta** (500, clamp(14px, 1.05vw, 16px), 0.02em): dates, places, status, and a heading's second line.
- **Action** (600, clamp(16px, 1.15vw, 18px), 1.2): Email me, Résumé, LinkedIn, GitHub, case-study links.
- **Label** (600, 11px, 0.16em, uppercase): quick-fact terms only (Current role, Education).
- **Caption** (400, 13px, 1.4): screenshot captions.
- **Disclosure** (400, 11px, 0.04em): the AI disclosure.

### Named Rules
**The Heading First Rule.** A part opens with its heading. What it is about comes first, large ("Service Map Planner"); which side of it this part shows comes second, in Meta, inside the same heading ("The problem and my part").

**The Split, Never Shrink Rule.** Body text is never under 17px. When a part is taller than the window, it becomes two parts.

**The Plain Words Rule.** No em dashes in copy. Date ranges and separators read as words ("October 2022 to Present"); the landing converts dashes with `plain()`.

## Layout

Each scene is a tall section with a sticky, full-screen stage: 100svh, plus 60svh of scroll for each part. A scene with one part (the intro) holds for 12svh only, so the first scroll already moves the camera. Scenes are separated by 40svh of open film (28svh on phones).

The stage is a 12-column grid (24px column gap) inside the shared gutter (clamp(16px, 4vw, 56px)), padded below the 68px header by clamp(16px, 4svh, 48px). Text ends at least 56px above the bottom edge. Blocks sit in a zig-zag: top-right (columns 7 to 13), left (1 to 7), center (4 to 10), right (7 to 13), left, bottom-left (1 to 7, bottom aligned).

**Text stays in the open part of its shot.** A block is at most 560px wide and never wider than the open 43% of the frame on its side. On windows squarer than the film, the film slides sideways at each stop until the landmark starts 20px past the text (`framing.ts`), and pans to the next stop's framing in flight.

**Parts fit by measurement.** Each part declares the blocks it can be split at. The landing renders every part whole, measures the room this window gives it, and splits only what does not fit, into the fewest, most even pages (`fit.ts`, `useFit.ts`). When a single block cannot fit (a phone on its side, 200% zoom), scenes do not hold and everything scrolls. Text can also grow in a window that does not (spacing the reader sets, a translated page, a font that loads late): it is split again then, and if that keeps happening, scenes stop holding. Test in browser windows, not screen sizes: a 1920x1080 laptop at 125% gives a page 1536x730.

**The reader keeps their place.** Splitting changes how long the page is, so the landing remembers what is being read (which part, and how far into it), never how far the page is scrolled. Turning a phone, resizing, pausing the motion, or a font that loads late puts them back on it before the browser paints (`place.ts`, `useKeepPlace.ts`).

**Every part can be reached without the wheel.** Space and Page Down show the next part, Shift+Space and Page Up the one before: a normal page jump is longer than a part, so it would skip some. Tab brings in the part its link is in, and so does a find-in-page match when the find bar closes. The wheel, touch and arrow keys scroll freely, and nothing snaps.

Tablets (to 1023px) drop the center: center joins the left (1 to 9), left placements widen to 1 to 10, right placements to 4 to 13. Phones (to 767px) go to one column, 52px from the left so the light runs down that margin; fact and tool grids go single column.

The header shares the gutter and runs edge to edge over the film. The footer under Cinematic also drops its max width and sits on solid dusk.

## Elevation & Depth

Depth is light, not lift. The film is the back plane; the light flies above it (z 1) and behind the building layer cut from the same frame (z 2); text sits above that (z 3), and the veils and disclosure on top (z 5 and 6). There are no box shadows on content and no raised surfaces. The pointer sways the film one way and the text the other, and the camera pushes in by 5% while a scene holds, both through one writer (`camera.ts`).

### Named Rules
**The Only Ink Is Light Rule.** Nothing is drawn on the film except the light. No rings, callouts, markup, panels, cards, or glass over the footage.

**The Veil Is Not a Band Rule.** The top veil is an opaque dusk bar exactly the header's height plus a 24px fade; the bottom veil is only a corner patch (min(420px, 100%) by 64px) behind the disclosure, a full-width 64px fade on phones and very short windows. The film is never framed in bands.

## Shapes

Almost no shapes: type on footage. The few hard objects are work screenshots and the portrait, gently rounded (10px), screenshots with a 1px hairline. The light is a 2px line with round marks (8px) and a round head.

## Components

### Links and actions
Text links, not buttons. **Email me** is the primary action: lifted Flight Blue, 600 weight, with a 2px underline in its own color. Every other link is Ivory Ink with a 1px underline at half strength, 4px below, that goes solid on hover, so links are never told apart by shade alone. Actions wrap with a 10px by 22px gap. Focus is a 2px Flight Blue outline at 3px offset.

### Navigation (over the film)
The header carries no band of its own; the top veil sits under it. Brand in Bodoni Moda 500 22px; nav, tools, and view switch in Archivo. The current place gets a 2px Flight Blue underline that scales in (0.3s); the active view gets an inset 2px Flight Blue bottom line instead of a filled pill. The Email header button is outlined in Flight Blue, 700 weight. Links land just inside a scene's hold, on the right part (`/#exp-globenet`).

### Scene
The repeated unit: a numbered label ("01 / EXPERIENCE": Archivo 600 12px, 0.28em tracking, uppercase, the number in #b9e0ff), a headline, and the scene's parts, on the falloff. The label and headline never move while the scene holds. The intro has no label. The numbered labels come from the owner's reference image and were kept by the owner's explicit decision (2026-10-15), over the craft rule against kicker labels; the numbers also carry the light's order.

Nothing is behind a click: everything that was once under "More" is a part of its own (owner's decision, 2026-10-19). Parts share one box, clipped top and bottom with a 20 and 28px fade that sits in padding, so text at rest is never dimmed.

### Step list (Expertise)
The one scene whose parts light up in place. All five steps stay listed; the one being read is at full strength and shows its examples, the others wait at 66%. The light's marks sit beside the steps. Examples of steps still to come stay in the page for screen readers and Tab, out of sight. In windows where the list does not fit, each step becomes a part of its own.

### Light (signature)
One light, one look: a 5px core in a 24px bloom (core to 20%, blue 0.5 at 36%, clear at the edge).
- **On the rail,** while a scene holds: a 2px dim track down the text's outer side (toward the screen edge, away from the landmark; the left at Downtown), 17px out, with one mark per part spread from top to bottom. The line is lit from the top down to the part being read, where the head rests. On the last part it is at the bottom, where it leaves.
- **In flight,** between scenes: an S-curve from that point to the top of the next rail, drawn by scroll in three strokes (halo 28px, glow 9px, core 1.8px) with the head at its tip, passing behind buildings. Between scenes on the same side it bows out by a fifth of the width instead of dropping straight.

With motion off, the whole light is drawn and the head and marks are hidden.

### Quick facts
A two-column definition list (12px by 24px gap): Label terms in Soft Ivory, Body-small values in Ivory Ink. Used in the intro and in About.

### Work screenshot
Up to the block's width and 38% of the window's height, 10px radius, hairline edge, caption below. It comes after the project's text and link, its space is reserved before it loads, and it loads one scene early.

### AI disclosure
"AI-rendered flight · not real footage", fixed bottom right (16px, 12px), 11px Soft Ivory, on its corner veil. Always visible while the film is.

### Motion
- **Flight:** the film plays by scroll across the whole stretch between one hold and the next, in step with the light, easing in and out. It is still only while a scene holds.
- **Arrival, the light writes the scene:** as a scene starts to hold, a pulse runs down the rail (1000ms, cubic-bezier(0.45, 0, 0.25, 1), 150ms after the light lands; at once on the first screen) and a soft-edged wipe reveals the text at its height. Once per scene.
- **Between parts, credits roll:** the part rolls out the top as the next rolls in from below, in one move (1100ms, cubic-bezier(0.65, 0, 0.35, 1)); the light travels down the rail on the same clock.
- **Between steps:** the list glides to its new positions (500ms, ease-arrive: cubic-bezier(0.16, 1, 0.3, 1)) and the examples fade in behind it.
- **Push-in:** the camera scales from 1 to 1.05 across a hold and back out in flight.

Parts change when a threshold is crossed, never by dragging, so nothing stalls halfway; scrolling back reverses them. Only the reader's scrolling animates: when the layout itself changes, everything is in its new place at once (`finishMoves.ts`).

Reduced motion turns the site's motion off. If a visitor turns it back on, the film plays as they scroll, scenes and parts swap with a 200ms fade, and the camera neither sways nor pushes in.

## Do's and Don'ts

### Do:
- **Do** keep the film full-bleed, fixed, and clean, with dusk (#0b0d18) behind it.
- **Do** keep the camera moving between scenes; check it one wheel notch at a time.
- **Do** keep text inside the open part of its shot, clear of the landmark, at every window size.
- **Do** put the light where the reading is, and let it leave from where it rests.
- **Do** reserve Flight Blue for the light, focus, the current place, and Email me.
- **Do** set names and headlines in Bodoni Moda 500 and everything else in Archivo.
- **Do** declare the blocks of any new part, so it can split, and let useFit decide.
- **Do** keep the AI disclosure visible whenever the film is on screen.
- **Do** write date ranges and separators as words.
- **Do** give a new scene the same numbered label as the others ("0N / NAME"); the sequence is the light's order.

### Don't:
- **Don't** draw anything on the film but the light: no rings, markup, callouts, or redlines.
- **Don't** put text in panels, cards, or glass, and don't let the falloff show an edge.
- **Don't** introduce red or a second accent color.
- **Don't** hide text behind a click, cut it off, or shrink it to fit.
- **Don't** move a scene's label or headline while it holds.
- **Don't** snap, capture the wheel, or trap the reader in a scene.
- **Don't** frame the film in solid bands top and bottom; only the header bar and the disclosure patch are veiled.
- **Don't** use em dashes in copy, or any other kicker text above headings.
