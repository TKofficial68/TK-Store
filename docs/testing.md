# Testing

Run from the project root:

```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
```

## Browser and API checklist

- Open home, apps, games, categories, a category, a demo detail page, wishlist, history, support and profile. Check direct navigation, refresh, Back/Forward and the page transitions on desktop and mobile.
- Ensure a demo detail page remains stable after several seconds; it must not enter a render loop. Demo cards and pages must be labeled preview-only and have no GET button.
- New visitors see Dark Neon. Select another theme, refresh, and verify the choice persists; switch back to Dark Neon.
- Switch English/Bengali and verify labels and developer contact links. Check at 320 px and 375 px widths.
- Verify the profile email links to `mailto:tkofficial68@gmail.com` and Telegram links to `https://t.me/tkParsonalChatBot`.
- Sign in using configured owner environment credentials. Create and delete a temporary demo record; verify it disappears from the public catalog and that a deletion job is recorded.
- Attempt to initiate a demo download: the server must reject it without recording a download.
- For real uploaded versions, test GET, actual byte progress, hash validation, cancellation and error handling. Long-press no longer copies a link because public content copying has been disabled. External browser downloads must only report a start, not a fabricated completion.
- Verify the custom theme/language/sort and admin dropdowns work with mouse, touch, arrow keys, Enter and Escape, and that no native select or color picker appears. The operating system file chooser is still required for uploads.
- Verify copy/cut/context-menu/text-selection and image dragging are blocked for public content, while editable inputs remain usable. This discourages casual copying but cannot prevent screenshots, browser developer tools, or network access.
- Test HTTPS import validation with a public allowlisted URL, as well as blocked HTTP, localhost, private IP and unapproved redirect targets. For games, adding OBB/data must not replace the active APK.
- Firebase/Cloud Storage operations cannot be tested until the resources and implementation described in `docs/firebase.md` are supplied.
