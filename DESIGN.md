# GOLFZON Help Desk: Design Direction

This direction is for the `/help-desk` FAQ landing page. It combines the layout cues in the user-provided Help Center reference with the existing GOLFZON palette and the supplied 2172 × 724 FAQ illustration. The reference image is design content, not a source of product copy or behavior.

## Identity

- **Product:** GOLFZON ID, indoor golf simulator booking and support.
- **Personality:** helpful, confident, welcoming, and practical.
- **Mood:** clear support first; the supplied golfer illustration adds a friendly note.
- **Typography:** use the app's existing Manrope for headings and DM Sans for body copy and controls. Exact typefaces in the compressed reference are not measurable.

## Palette

The reference's turquoise buttons are not carried over as the FAQ interface accent. Use the established GOLFZON dark slate, forest green, cream, and sage colors from the app; preserve the illustration's own colors as part of its artwork.

```css
:root {
  --golfzon-ink: #1b282d;
  --golfzon-forest: #1b4c3b;
  --golfzon-cream: #f4f3ec;
  --golfzon-white: #ffffff;
  --golfzon-muted: #69736f;
  --golfzon-border: #d9ddd5;
  --golfzon-sage: #d2d5c2;
  --golfzon-focus: #93d4a1;
  --font-heading: "Manrope", "DM Sans", Arial, sans-serif;
  --font-body: "DM Sans", Arial, sans-serif;
}
```

These tokens are existing GOLFZON values read from the support and customer stylesheets, not colors sampled from the Twitter reference.

## Reference Measurements

The Help Center reference is 555 × 376 px. Its visible composition measures approximately:

- A full-width hero occupies the top 141 px (about 37% of the screenshot).
- The centered search field is about 300 × 24 px, followed by compact popular-topic links in two rows.
- The white content area begins at y ≈ 141 px. Its centered title begins around y ≈ 159 px, with a short two-line explanation beneath it.
- Four category cards occupy a single row from approximately x = 55 to 491 px and y = 230 to 358 px. Each card groups a topical icon, category name, brief explanation, and a full-width action at its base.
- The screenshot does not identify exact fonts or capture FAQ answer states; those remain supplied by the existing application.

## Page Composition

1. **Help hero:** use the supplied wide GOLFZON FAQ illustration as the hero background, with a dark slate lower field for the Help Center title, search input, and a short list of real popular topics. Keep the art above that text field so the large “FAQ” lettering remains clear.
2. **Question results:** place the existing FAQ list directly after the hero. Retain search, category filtering, and expandable answers; selecting a popular topic filters and scrolls to its matching questions.

## Responsive Behavior

- **Wide desktop:** keep the hero full-width; constrain its text and search content to a readable centered column. Place the FAQ list below the hero.
- **Tablet and narrow desktop:** keep the hero artwork proportional and let popular topics wrap cleanly.
- **Phone:** preserve the full-width hero artwork above the title and search; let popular topic controls wrap. Keep 44 px minimum action targets and reserve space for the app's fixed mobile navigation.
- Keep the illustration uncropped where possible; if the viewport requires a crop, keep the FAQ title and golfer visible.

## Component Rules

- Use one strong hero image and the existing FAQ question list; omit the separate category-card layer.
- Use forest green or dark slate for primary actions and focus hierarchy; cream and white for content surfaces; muted text for descriptions.
- Keep search and category controls keyboard-operable with visible focus styles.
- All displayed category counts, popular topics, and FAQ copy must come from the existing FAQ data. Do not invent statistics or support claims.

## Direction Dials

- **Energy:** 2, welcoming illustration and restrained accents.
- **Rhythm:** 2, distinct hero and question results.
- **Motion:** 1, short hover and focus feedback only; no decorative animation.
