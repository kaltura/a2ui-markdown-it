# @a2ui/markdown-it, patched copy

A temporary copy of [`@a2ui/markdown-it` 0.2.2](https://www.npmjs.com/package/@a2ui/markdown-it) with two changes in `package.json`. No code changes.

| | Upstream 0.2.2 | This copy |
|---|---|---|
| peer `@a2ui/web_core` | `^0.14.0` | `^0.15.0` |
| `dompurify` | `3.4.11` (critical XSS, fixed in 3.4.17) | `^3.4.17` |

Why: `@a2ui/react@0.15.0` needs `web_core ^0.15.0`, so a clean install shows `npm ls` errors and `npm audit` flags dompurify. Upstream: [#4059](https://github.com/a2ui-project/a2ui/issues/4059), [#4073](https://github.com/a2ui-project/a2ui/pull/4073).

## Use

Add one entry to your `package.json`. It replaces the package everywhere in your tree, including inside `@a2ui/react`:

```json
{ "overrides": { "@a2ui/markdown-it": "github:kaltura/a2ui-markdown-it#v0.2.2-kaltura.1" } }
```

Check it: `npm ls @a2ui/markdown-it @a2ui/web_core` shows no `invalid` line, and `npm audit` no longer lists dompurify. pnpm and Yarn use `pnpm.overrides` and `resolutions`.

## Remove it

Delete the override when upstream publishes a `@a2ui/markdown-it` that peers `@a2ui/web_core ^0.15.0` and uses `dompurify >=3.4.17`. The [Kaltura A2UI components repo](https://github.com/kaltura/kaltura-a2ui-components) checks this weekly and opens an issue. This repo is then archived.

## Trust

`node scripts/verify-upstream.mjs` downloads the upstream tarball and checks every file is identical, and that `package.json` differs only in the fields listed in [NOTICE](NOTICE). CI runs it on every push and every week. Pin the full tag. Tags are not moved.

Licence: Apache-2.0, as upstream. The upstream README is `UPSTREAM-README.md`.
