# GarageRemade design system

Open `index.html` in a browser to see the homepage specimen. Open `styles.html` for the palette and button samples. `tokens.css` defines the R02 brand palette, semantic colours, type scale and spacing. `components.css` supplies baseline styling and reusable sections, grids, cards, buttons and fields.

- Use the supplied horizontal logo on clean white or light grey. Keep the supplied proportions and clear space. Start at 180 CSS pixels wide. Use an approved reversed lockup when one is available for dark placements.
- Use Inter 700 for headings and primary actions and Inter 400 for body copy. The included fonts carry the SIL Open Font License in `assets/OFL.txt`.
- Reserve signal orange for emphasis and primary actions. Use near-black text on orange and graphite body text on light backgrounds. Keep text links underlined and preserve the two-colour focus rings.
- Use semantic links for navigation and buttons for actions. Give controls visible labels and a 44-pixel minimum target. For custom validation, associate the text error with the field and set `aria-invalid`. Use a live status region for asynchronous feedback.
- Lead with a service and the GTA, describe the practical result and show which team owns the work. The generated concept photos and silent image-based MP4 are placeholders for approved footage and project photos. The hero video has a visible play/pause control and does not load automatically for reduced motion or when the browser reports data saving. Keep the static hero image usable on its own.
- `garage-viewer.js` draws an interactive 3D concept with on-demand rotation and feature highlights. It uses a static image when the canvas is unavailable. Keep keyboard-accessible rotation controls alongside any drag interaction. Use reduced motion for immediate view changes.
- Keep the sample form local. A production form needs server validation, a durable lead record and error recovery before it accepts real enquiries.
