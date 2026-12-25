# QLess design brief

## Review record

Run `npm run build`, then `npm run test:ui` in eventflow-frontend. The test uses installed Chrome (set CHROME_PATH if necessary), a simulated camera and local API fixtures. Use `npm run dev` for an interactive preview. See [desktop](design-previews/home1440.png), [mobile](design-previews/home390.png), [dashboard](design-previews/dashboard1440.png), [review](design-previews/events-event390.png) and [registration](design-previews/register-fest390.png) captures. The samples represent a signed-in test session.

| Gate | Outcome and evidence |
| --- | --- |
| Research and brief | PASS for the documented reference review. Gallery inspection was text based. |
| Art direction | PASS. Custom campus tickets, solid surfaces and task-based views replace effects and unsupported testimonials. |
| Fonts and icons | PASS. Bundled notices under eventflow-frontend/public/licenses. Original SVG artwork. |
| Color and typography | PASS for the sampled palette and loaded Latin WOFF2 faces. |
| Layout | PASS for horizontal overflow across 20 views at 320, 375, 390, 768, 1024 and 1440 CSS pixels in Chrome. Selected screenshots reviewed. |
| Core journeys | PASS with fixtures for sign-in, club creation, event setup, review dialog, imports, paid registration, scanner login and manual pass check. NOT RUN against production, live payments, mail, actual phone cameras or real-time multi-device traffic. |
| Accessibility | PASS for sampled keyboard focus, Escape dismissal, reduced-motion rendering and a 720px reflow check. Full assistive technology audit and actual browser zoom NOT RUN. |
| Motion and 3D | NOT APPLICABLE beyond brief CSS color transitions. |
| Build and tests | PASS for TypeScript, Vite, browser checks and four backend tests. Lint NOT RUN as no script is configured. |
| Performance | PASS for inspecting the production bundle. Initial JS chunk about 303 KB before compression and 99 KB gzip. Scanner loads separately. Lighthouse and field metrics NOT RUN. |

## Audience and goals

College clubs need to open registration, reconcile transfers and coordinate volunteers. Students need a readable form on a phone. Keep the QLess name, existing API, role boundaries, links and event artwork.

## Research

[Luma](https://luma.com/) puts sign-in next to a very short proposition. [Ticket Tailor](https://www.tickettailor.com/) groups tasks around selling tickets and running events. [Eventbrite](https://www.eventbrite.com/organizer/overview/) separates organizer actions from discovery. Adopt task language and direct role entry. Skip ticket marketplace navigation. [Huddle](https://onepagelove.com/huddle) pairs introductory details with a strong visual. [FlowFest](https://www.lapa.ninja/post/flowfest/) gives the event its own visual identity. Use an original printed campus ticket instead of sponsor walls or fake reviews. Evidence from published text and gallery descriptions, without copying artwork. 25.dev and the direct EventSlot and Nexo pages were inaccessible.

## Decisions

A green institutional portal would be familiar but dry. Burgundy and ochre evoke an alumni publication. Select a campus print direction, with warmer public pages and a quieter register for daily work. [Radix](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) separates interactive and text shades. [Open Props](https://open-props.style/) uses shared scales. Use navy #172440, muted #53617a and cobalt #2346bf on ivory or white. Green #086345, amber #8a4809 and red #ac3026 accompany explicit status text. Estimated contrast above 5.8 on paper for each. Reserve orange for print artwork.

[Fraunces](https://github.com/undercasetype/Fraunces) for public headings with [Public Sans](https://fontsource.org/fonts/public-sans) for labels, tables and app headings. Both have variable weights 100–900. [IBM Plex Sans](https://fontsource.org/fonts/ibm-plex-sans) 100–700 was a more technical alternative. Self-host Latin variable WOFF2 with OFL 1.1 licenses and system fallback for Indian scripts and currency. Google Fonts preview unreadable, used Fontsource and foundry information. Retain [Lucide](https://lucide.dev/license) for consistent open strokes and individual imports over a new [Material Symbols](https://developers.google.com/fonts/docs/material_symbols) font. Original vector mark and artwork.

Use 4px spacing increments, fine rules and modest corners. Public split layout, role navigation, one primary task per view. Stack columns on phones, use accessible disclosures, labeled controls, visible focus and scrollable data if necessary. Keep camera view dark for visibility. Only state transitions, disabled for reduced motion. No advanced motion or 3D as it would distract at check-in. Preserve React, Vite and existing API hooks. No paid assets. Check desktop, mobile, keyboard and simulated role flows before handoff.
