# Контур сроков — AusJobix visual system

## Direction and provenance

The user-supplied local `AusJobix/` project is the visual source: slate Aurora on an almost-black ground, translucent panels, floating pill navigation, white pill actions and restrained amber, blue and emerald icon accents. This replaces the earlier green screenshot direction. The existing project brand, routes, account operations and backend contract remain in place.

The Aurora GLSL comes from AusJobix `components/Aurora.tsx`, with stops `#475569`, `#64748b`, `#475569`, amplitude `1.2`, blend `0.6` and speed `0.8`. `AmbientBackground` renders it with native WebGL2; no OGL, Next.js runtime, analytics or reference-site content is imported. Attribution is recorded in `THIRD_PARTY_NOTICES.md`, including the existing ripple loader. This redesign introduces no shipping raster assets or remote asset dependencies.

## Source of truth

- `src/styles/_tokens.scss`: theme colors, type sizes, panel radius and control dimensions.
- `src/styles/_layout.scss`: floating navigation, centered content, Aurora presentation, drawer and search dialog.
- `src/styles/_profile.scss`: merged account overview, tabs, account actions and responsive layouts.
- `src/styles/_auth.scss`, `_components.scss`, `_home.scss` and `_workspace.scss`: forms, controls and route surfaces.
- `src/components/background/aurora-shaders.ts` and `AmbientBackground.tsx`: shader and renderer.

## Theme and type

| Token               | Dark         | Light            |
| ------------------- | ------------ | ---------------- |
| Background          | `#050507`    | `#f5f6f9`        |
| Shell               | `#0c0d10`    | `#ffffff`        |
| Panel               | white at 6%  | white at 76%     |
| Raised surface      | `#24262d`    | `#e7eaf0`        |
| Main text           | `#fafafa`    | `#17191f`        |
| Secondary text      | `#d3d5dc`    | `#424855`        |
| Muted text          | `#a9adb9`    | `#606777`        |
| Rule                | white at 12% | `#1e293b` at 15% |
| Control border      | `#626773`    | `#9098a7`        |
| Primary action      | `#fafafa`    | `#20232b`        |
| Primary action text | `#111216`    | `#ffffff`        |

Panels use a 16px radius, a 1px rule and 12px backdrop blur. Navigation uses 20px blur; dialogs use 24px blur. Primary actions and segmented controls use pill shapes. Green remains in the existing brand and semantic icon accents; it is no longer the main action color.

The font stack is Inter, Segoe UI, sans-serif, without a new remote font dependency. Inter is declared as in the reference, but neither source bundles its font files; external font download was unavailable, so the current rendering uses a system fallback. Tokens are 12px captions, 14px small text, 15px body and 20px section headings at the default root size; page headings scale from 30px to 42px. Icons use existing Lucide components. Buttons use a 44px minimum height. Coarse-pointer rules give header search, avatar and theme buttons 44px targets and retain 44px drawer navigation targets in compact mode.

## Composition and responsive behavior

The desktop topbar floats 24px from the top, at 95% viewport width capped at 1440px. Main content is capped at 1200px with 32px side clearance and starts at 136px. At 1180px and below, desktop links become a native modal drawer. At 600px and below, the topbar moves to 12px, content clearance becomes 16px and the theme control moves into the drawer.

Profile starts with its page heading and pill tabs. The overview combines initials, name, email and a fixed employee interface badge with read-only personal data in one main panel. A 340px side panel contains password and email actions. The side panel becomes 300px at 1000px, then stacks beneath the main panel at 820px. Other profile tabs use a single column capped at 920px. The edit action remains in the main panel footer; password and email changes open the existing account editor.

Long identity strings wrap. At 380px and below, identity content and personal-data fields become single-column and tab icons are hidden, preserving text labels at 320px. Login and registration use the same background, glass panels and primary actions, with a two-column introduction/form composition that collapses at 900px. Registration names stack at 480px.

## Interaction and product constraints

Theme and density preferences persist in localStorage. Compact density reduces desktop navigation height, drawer navigation spacing, home row and profile spacing, and identity header padding; touch targets retain their coarse-pointer minimums. Search opens through its button or Ctrl/Cmd+K and filters existing navigation destinations. Native dialog-based search, navigation and account editing preserve keyboard and Escape behavior. Focus-visible outlines, a skip link and reduced-motion handling remain implemented.

Aurora draws at a maximum of 30fps with device pixel ratio capped at 1.5. It pauses while the document is hidden and renders a static frame for reduced motion. Without WebGL2 or a working shader, the background retains its CSS ground and radial fallback. In light mode the canvas uses opacity `0.18` and multiply blending. Content enters over 400ms; profile content uses 340ms; reduced motion disables CSS transitions and animations.

The real backend supplies profile data through `GET /api/v1/users/me` at `http://localhost:8080`. Authentication still uses one two-hour access JWT in localStorage without a refresh token. The frontend does not add session timestamps, fabricated profile data, email-delivery claims or security guarantees. Password and email changes require the current password. The employee badge is interface wording, not authorization evidence; the profile response has no role field. Public registration does not select a role. Work sections retain their existing development placeholders.

## Verification boundaries

`tests/visual-preview.tsx` provides development-only interface fixtures: token storage and fetch are replaced in memory, and requests do not reach the live backend. Those fixtures are for appearance and interaction review and do not add production data. The production build, ESLint, all 12 authentication tests and formatting check pass. Browser checks cover 320px with long identity in light mode, 390px dark mode, home at 1280px, profile and its account dialog at 1440px, and login/registration in both themes. Final captures recheck the 320px light profile with long identity and the 1440px dark profile; all mobile tabs fit, no horizontal overflow was measured, and the compact toggle was checked. Horizontal overflow was also not observed at 390px. These are implementation browser checks, not independent live visual sign-off. This document does not claim a formal WCAG audit, measured contrast compliance for translucent surfaces, or a completed live-backend end-to-end test. Backend container execution is unavailable in the current environment.
