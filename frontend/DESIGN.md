# PathWise frontend design

The landing page uses a cinematic introduction and editorial type. The student area uses the same route artwork and track colors for navigation, learning steps, and progress. The admin area keeps its resource table and direct editing controls.

## Design tokens

- `src/theme.css` defines the dark and light palettes, including canvas, panels, text, lime actions, focus outlines, and accent text. `src/components/ui.css` defines an 8px spacing scale, radii, fluid heading sizes, layers, and durations.
- Outfit is the display font. DM Sans is the body font. Both are served from local files. Track colors come from `src/careerTracks.js` and support grouping without replacing text labels.
- Interactive controls have visible focus styles. The road map uses named buttons, a native dialog, 48px or larger nodes, and an announced completion message. Admin reordering has arrow controls in addition to drag and drop.

## Shared components

- `PathWiseBrand` and `RouteArtwork` carry the existing visual identity. `LearningIcon` provides the pictograms used on steps and navigation.
- `ProgressMeter` renders a ring or bar with an accessible label. `EmptyState`, `Skeleton`, `Toast`, and `PathWiseLoading` cover feedback states.
- `StepSubmissionDialog` uses the resource type to choose a proof field and implements the backend’s 20 or 30 character minimum, URL rules, and 2,000 character limit. A successful API response updates the roadmap immediately. `useMyTracks` refreshes when `pathwise:track-progress` fires after a step completion or track switch.
- `CommandPalette` provides quick navigation. Its settings and the home footer expose the reduce-motion preference.

## Motion and loading

- Short CSS transitions use the shared easing curve. Motion springs support questionnaire transitions, with a static equivalent under reduced motion. Theme reveal uses View Transitions where available and applies immediately otherwise.
- The landing page loads GSAP ScrollTrigger on first scroll. Scroll effects use transforms, and the technology marquee pauses off-screen. Track filtering uses Flip. The roadmap uses MotionPath for the next marker and small CSS celebrations after saved proof.
- Mobile and data-saving visitors start with the video poster and can start the muted video explicitly. Desktop autoplay pauses outside the hero. Auth, roadmap, profile, admin, and onboarding use lazy route chunks.
- The roadmap defers rendering offscreen titles while keeping the steps keyboard accessible. Track XP is completed weight. Streaks use local dates from completion timestamps. The profile uses `/tracks/mine` for track progress and `/me/progress` for activity. Activity and lifetime totals include completed work on hidden resources. Track progress includes active resources only.

## Review

- [Screenshot index](../docs/screenshots/README.md) contains the student and admin screens at 375, 768, and 1440 pixels in both themes. Signed-in previews use local API fixtures.
- Three mobile Lighthouse runs against the local production build with gzip returned 98 for performance and 100 for accessibility, with zero cumulative layout shift. Lint, production build, and 23 backend tests passed.
- Design references include [Awwwards’ mobile criteria](https://www.awwwards.com/mobile-excellence-guidelines.pdf), [Dribbble learning progress concepts](https://dribbble.com/shots/23886567-EdTech-Learning-progress-dashboard), and [roadmap.sh](https://roadmap.sh/). The layouts and illustrations are PathWise’s own.
- No new app dependencies. Playwright and Lighthouse were installed outside the repository for verification.
- The motion is deliberately limited to the tasks it helps users understand. CSS layout handles sticky storytelling and horizontal browsing. Effects such as a custom cursor, WebGL overlay, and scroll hijacking were left out of this version.
- Verify a signed-in production session when the team deploys the Phase 4 backend. All UI progress depends on that API.
