# Maybeck Peer Tutoring — Visual Style Guide

## Direction

The interface should feel like a friendly school learning space. Use warm
colors, rounded shapes, welcoming illustrations and clear everyday language.
Keep the layout organized enough for Project Managers to review information
quickly. The Tutor and Tutee views share the same visual identity.

## Color

Use the tokens and component styles in `src/theme.css` for the visual theme.
The layout and responsive rules live in `src/styles.css`.

| Color | Value | Use |
| --- | --- | --- |
| Ink | `#382e49` | Headings and primary text |
| Muted ink | `#6d6278` | Supporting text |
| Plum | `#392b4c` | Navigation background |
| Lavender | `#e2d4ff` | Selected navigation and filters |
| Berry | `#6845a2` | Links and small headings |
| Cream | `#fff9ef` | Page background |
| Paper | `#fffdf8` | Panels and dialogs |
| Line | `#e5d9ca` | Panel borders |
| Apricot | `#ffe5ba` | Overview welcome panel |
| Pastel blue, mint, peach, rose | Component palettes in `theme.css` | Statistics, avatars and illustrations |

Use color alongside text labels and icons for statuses. Reserve amber for
items awaiting action and green for active partnerships. Maintain readable
foreground and background contrast.

## Typography

Use the system sans-serif stack for body text. Headings use Trebuchet MS with
rounded system fallbacks. Keep headings short, prominent and sentence case.
Use small uppercase labels sparingly for workspace context. Avoid tiny text
for essential information.

## Components

- Use softly rounded panels with light borders and a subtle offset shadow.
- Give the overview a warm welcome panel and a small original study illustration.
- Use distinct pastel statistic cards with consistent icon sizing.
- Use initials in colorful circular avatars when no image is available.
- Keep buttons and links clearly recognizable with visible focus indicators.
- Pair status badges with explicit words such as “Active” and “Needs match.”
- Use the shared line icons in `src/components/Icon.tsx` for navigation and actions.

## Illustration

Use simple original SVG drawings with rounded strokes, dark plum outlines,
warm pastel fills and a few small playful details. Decorative illustrations
should be hidden from assistive technology and should never obscure text.
Keep them secondary to the information on the page.

## Responsive behavior

Preserve readable text and clear navigation at narrow widths. Collapse the
sidebar into a menu, allow tables to scroll horizontally, and reduce decorative
art where space is limited. Honor reduced-motion preferences.

## Implementation checklist

When adding a screen, reuse the existing palette, type styles, icons and panel
patterns. Check the screen at desktop and narrow widths. Verify keyboard focus,
text contrast, clear status labels and understandable empty states.
