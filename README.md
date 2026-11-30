# Extension mount through a package subpath

Minimal reproduction for eve 1.6.0: a mount file that re-exports a subpath of an extension package,
`export { default } from "ext-a/mounts/b"`, mounts `ext-a`'s own root extension instead of what the
subpath exports, and the extension call inside the subpath configures a different mount of `ext-b`.
`eve build` and `eve info` report no errors or warnings. Created with `npx eve@1.6.0 init` and trimmed
to what the repro needs; the model is `mockModel`, so no provider credentials are needed.

```bash
npm install
npm run repro
```

Output on eve 1.6.0:

```text
eve info: 0 errors, 0 warnings; mounted tools: direct__b_tool viasub__a_tool
direct__b_tool -> "ext-b: from ext-a/mounts/b"
viasub__a_tool -> "ext-a: config {}"
```

Expected: `viasub__b_tool -> "ext-b: from ext-a/mounts/b"` and `direct__b_tool -> "ext-b: direct"`, or a
discovery error for `agent/extensions/viasub.ts` if mounting through a subpath is not supported.

Files that matter:

- `packages/ext-b`: an extension with config `{ label: string }` and a tool `b_tool` that returns its label.
- `packages/ext-a`: an extension with a tool `a_tool` that returns its config. It also exports
  `ext-a/mounts/b` (`mounts/b.mjs`): `import b from "ext-b"; export default b({ label: "from ext-a/mounts/b" })`.
- `agent/extensions/direct.ts`: `import b from "ext-b"; export default b({ label: "direct" })`.
- `agent/extensions/viasub.ts`: `export { default } from "ext-a/mounts/b"`.
- `agent/agent.ts`: a `mockModel` that calls every `direct__*` and `viasub__*` tool once and replies with their outputs.
- `repro.mjs`: builds both extensions (`eve extension build`), prints `eve info`, starts `eve dev --no-ui`,
  sends one message, prints the reply and stops.
