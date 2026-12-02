# Example theme

A small, self-contained theme, here so you can see runtime theming work locally without needing a
hosted `base-branding`-style theme. It is not a copy of ALA's real header/footer — those are
hundreds of lines of ALA-specific navigation — just a minimal banner and footer that exercise the
same contract `Header`/`Footer` expect: `{{containerClass}}`, `{{searchServer}}{{searchPath}}`,
`{{loginStatus}}`, and the `loginBtn`/`logoutBtn` class hooks (see
`common-ui/src/components/header.tsx`'s doc comment for the full contract).

The search box also keeps the real `ala-combined.js`'s own default selectors
(`#autocompleteHeader`, `#autocompleteSearchALA`, `#autoCompleteTemplate` — see its
`window.BC_CONF.autoCompleteSelector`/etc. fallbacks), so `THEME_JS_URL` doesn't need to be set at
all: it falls back to the build's own default JS and the autocomplete widget just works, the same way
`base-branding` reuses ALA's JS for legacy apps — a markup contract, not custom code.

`search-ui` bundles `@atlasoflivingaustralia/ui/theme.css` (Bootstrap 5.3 + Phoenix design tokens),
and `THEME_CSS_URL` is appended after the bundled theme so runtime overrides win the cascade. This
means `accent-override.css` only needs to style this example's own header/footer classes and set
`--bs-primary` / `--bs-primary-rgb` on `:root, [data-bs-theme]`:

```js
window.APP_CONFIG_LOCAL = {
  PORTAL_NAME: 'Example Atlas', // optional — from #183, unrelated to THEME_*, shown together here
  THEME_HEADER_URL: '/theme/example/banner.mustache',
  THEME_FOOTER_URL: '/theme/example/footer.mustache',
  THEME_CSS_URL: '/theme/example/accent-override.css',
};
```

`THEME_JS_URL` is left out on purpose: unset, it falls back to the build's own default JS
(`ala-combined.js`), and this example's markup already matches what that script expects — see above.

`community/` is served as-is in dev and copied whole into `dist/` for the LA Community build
(`yarn build:community`), so these paths work the same in both. A real deployment would point
`THEME_HEADER_URL`/`THEME_FOOTER_URL` at its own hosted theme instead — same keys, no atlas-index
rebuild either way.

## What this does and does not change

The header/footer bar switches to this example theme, with no rebuild — that part was already
external. For the SPA's own Phoenix components (buttons, search button, active tabs, pagination,
section headings, focus rings), `@atlasoflivingaustralia/ui/theme.css` derives its brand tokens from
`--bs-primary` and `--bs-primary-rgb` on `:root, [data-bs-theme]` (lifting the shade automatically
in dark mode). Declaring `:root, [data-bs-theme] { --bs-primary: ...; --bs-primary-rgb: ...; }` in a
stylesheet loaded via `THEME_CSS_URL` recolours them with no rebuild.

Everything else about the app's own layout, icons, and non-brand styling stays as built unless the
override stylesheet targets additional Phoenix `--ala-*` custom properties.
