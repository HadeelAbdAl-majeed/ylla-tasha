# Ylla Tasha design system

- Global custom properties are prefixed `--yt-ds-`. Existing public theme declarations reference these values where they already match.
- Shared components use `yt-ds-*` opt-in classes. They do not reset existing auth, owner, admin or customer pages.
- Use Button for buttons, not links. Keep native links for navigation. Button defaults to type="button"; specify submit intentionally.
- TextField requires a meaningful localized label; error/help text is linked through aria-describedby. Always provide explicit visible status text in StatusBadge; color is supplemental.
- StatePanel can accept a retry/navigation action. Only show errors, loading states and empty states that correspond to actual API results.
- Use the existing Arabic/English application language, explicit direction, local JOD pricing, and server-defined status codes. Translate labels in the caller; do not infer business status from visual tone.
- Use 48px controls, logical CSS properties, keyboard focus and responsive spacing. Prefer the three current brand colors for identity. Semantic red and amber are for errors and warnings only.
- Existing Login/Register remain unchanged. Adopt primitives incrementally after each approved page mockup.
- Test contrast pairs in designSystem.test.mjs. Automated tests do not replace real keyboard, mobile, and browser review.
