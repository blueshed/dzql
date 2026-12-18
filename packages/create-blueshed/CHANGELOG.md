# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

create-blueshed and the app it makes, its `template/` (paintbrush), keep this one changelog and one
version, create-blueshed's, from the first release after 0.4.0. Before, paintbrush was a package
of its own with its own version, and this was its changelog: the sections headed `paintbrush x.y.z`
are its releases (create-blueshed 0.4.0 carried paintbrush 0.8.0; 0.3.0 and earlier fetched it from
its own repository). An app made before says "Started from paintbrush x.y.z": read from that
section up.

## [Unreleased]

- The template uses dzql ^0.15.0 and Bun 1.4.5 for Delta’s native Postgres backend.

### Breaking

- **The app moves to railroad's `when()`, which hands its branch the value as a keyed row is**
  (20 October, railroad #13; railroad's own changelog has the change). A `when()` branch over an
  object is handed its fields, each a signal, then `v$`, its own signal. `StatusCell`
  (`src/resources/status/status-view.tsx`) takes the status apart,
  `({ persistent, uptime, bun }) => …`, and the evolve skill's `auth` reference hands the person on
  with `(_, m$) => <Everyone who={m$.peek() as Person} />`. To move an app across: over an object,
  `(v$) => …v$.map((v) => v.x)…` is `({ x }) => …x…`, and `v$.peek()` is `(_, v$) => … v$.peek()`;
  over a string or a number (`when(sent, (s$) => …)`) nothing changes.
- **The Postgres step opens its store on the data folder** (20 October, root #129; needs dzql's
  next release): `store.open({ dataDir })`, PGlite in its `pg/` unless `DATABASE_URL` names a
  server, where the step said `database: process.env.DATABASE_URL || \`${dataDir}/pg\``. dzql's
  starter says where data lives the same way now (`DATA_PATH`, else `data/`), so the step to the
  thin client keeps it.

- **The Postgres step's seed is `openStore`'s `prepare`** (20 October, root #119; needs dzql's next
  release). evolve's `postgres.md`: `openStore({ ..., ws, prepare: async (pool) => { ... } })`, then
  `store.register(docs)` and `await store.open()`, where it was `await store.open(async () => ...)`:
  dzql's store opens as a server starts and closes as it stops, the shape the thin-client step
  keeps. An app on the step moves the same way.

- **The stories are dzql's `Stories` from the start, keyed** (20 October, root #118; needs dzql's
  next release). `stories.ts` exports `{ cast: {}, stories: { follows: story("..."), ... } }
  satisfies Stories`, the file dzql's harness reads, so when the app takes the step to the thin
  client a story gains its body on the same line, under the same key, and no test is renamed. A
  test is named `${stories.stories.saves.name}`; `tests/stories.test.ts` calls `untold(stories,
  sources)`. To move across: wrap the record as `stories: { ... }` beside `cast: {}`, end the file
  `} satisfies Stories;`, and rename each `stories.<key>` in a test to `stories.stories.<key>`. The
  evolve references add their stories after `stories: {`.

- **paintbrush is create-blueshed's `template/`** (20 October, Peter's decision: the two starters
  follow one pattern). `packages/paintbrush` moved whole, with its history, to
  `packages/create-blueshed/template`: a workspace still (`paintbrush`, private), tested where it
  lives, and published inside create-blueshed as it is. The pack-time copy is gone (`prepack`,
  `postpack`, `pack.ts`): what a new app never gets is left out by `files` in package.json as it
  packs, and by `copyTemplate` (`UNCOPIED`) as `cli.ts` copies, and a test holds the two lists
  together. One version, one changelog: paintbrush's `version` and this changelog fold into
  create-blueshed's, `cli.ts` writes create-blueshed's version into the app as it copies, and a new
  app's changelog starts "Started from create-blueshed x.y.z", linking here (it said paintbrush
  before). The template keeps its `todo.jsonl` (the ledger) and its `CLAUDE.md` (a new app's entry
  point, the template-only notes marked as before). create-blueshed's `test:fast` runs its own
  tests, then the template's (`bun check && bun test`); its `test:slow` is the template's evolve
  walk (`tests/evolve.ts`, which makes apps with `../cli.ts`). From the root, `bun run
  test:paintbrush` and `test:paintbrush:slow` are `test:create-blueshed` and
  `test:create-blueshed:slow`. To move across: a path that named `packages/paintbrush` names
  `packages/create-blueshed/template`.

### Fixed

- **A new app's coverage holds on Bun 1.4.4** (22 October). The template says `bun@1.4.4`. Bun
  1.4.4's coverage counts an unused default on a line of its own as not run, so `startServer`'s
  options are on one line, as create-dzql's are: `startServer({ … } = {})`, whose `= {}` only
  `run` uses, left the template at 99.47% and its `bun test` failing. The `postgres` and
  `thin-client` references and the orders fixture write it the same way, and the `http` reference's
  `s3 = Bun.s3` is that line with `s3` added, in its place (23 October: put after a `dataDir` line
  there no longer is, it broke the evolve walk's http step). An app made before moves across by
  putting its `startServer` options on one line.
- **The `postgres` reference says PGlite is never deployed** (22 October, dzql #92): under
  `NODE_ENV=production` dzql's `openStore` refuses PGlite unless `DZQL_PGLITE_IN_PRODUCTION=1` says it
  is meant.
- **The thin-client reference says the sign-in links are a demo door** (22 October, dzql #83): its
  copy of the starter's CLAUDE.md says each link is used once and shut under `NODE_ENV=production`.
- **The `auth` reference passes `mayLink`** (22 October, delta #95): delta's link sign-in now lets a
  person make only their own link unless the app says; the reference's people send each other theirs,
  so its `linkAuth` passes `mayLink: () => true`, and its opening says that is the app's choice.
- **The session hook uses the sandbox's own Chromium when its image has one** (22 October, root
  #145). Claude Code's cloud image carries Playwright's Chromium (`$PLAYWRIGHT_BROWSERS_PATH`,
  `/opt/pw-browsers`); the hook's shim now runs it headless and downloads nothing, and unpacks
  `@sparticuz/chromium` only where there is none.
- **Rows that name each other live in one store** (21 October, the Shed's run 6, finding 2).
  Sign-in put the people in SQLite while the documents their rows named stayed in a JSON file, so
  nothing held the two together. evolve's `references/auth.md` says what moves with the people:
  every document whose rows theirs name, or that names theirs. `references/two-documents.md`'s
  kitchen and undo need no move to SQLite only while the documents share one store. The Shed's
  `expected.md` stage 3 says the same rule, in place of every document in SQLite.
- **A story that names who does a thing says who may** (21 October, the Shed's run 6, finding 3).
  The rule (`accept`, told who is writing) is written with the story, never kept as an item for
  later: one line each in evolve's `references/auth.md` and `references/document.md`, and the
  template's `CLAUDE.md` where stories are described.
- **The last Shed noun out of the skill** (21 October, the Shed's run 6, finding 6): evolve's
  `references/sqlite.md` named a due date; it is now an order's pickup time. The root's
  `scripts/docs.ts` holds `due` out of every skill page (but "due to").
- **The Shed's driver installs what ships** (21 October, the Shed's run 6, finding 8). An app made
  with `--local` names the checkout's folders, and a session followed `node_modules`' links into
  the repository. `evals/shed/driver/run.ts` now installs the app from packed tarballs before stage
  1 (kept beside the app), fails if any link into the checkout is left, and commits that as its own
  step (`--installed-only` stops there). The packing is the root's `scripts/packed.ts`, which
  `scripts/evals.ts` imports.
- **A new app git-ignores `.claude/skills-backup/`**, where delta's `install-skills` now keeps a
  page it replaced (the Shed's run 6, finding 9: `prepare` left `.bak` files in the app's skills,
  committed with a stage). create-dzql's template too.
- **The migration's `up` keeps people's orders as they were** (21 October, the evolve evaluations'
  round 3, finding 1). evolve's `references/migrations.md` counted every version of a line, so a
  Tea taken off was counted back on, and its `DELETE` erased the history the temporal table keeps.
  The `up` now counts only live lines (`current_lines`) and closes the lines it folds
  (`valid_to` set), as delta closes a row; its test holds a Tea taken off, and every row kept. The
  page says it once: an `up` on a temporal table reads and writes only live versions, and closes
  rather than deletes. The orders fixture's `data/app.db` holds a line taken off, so the trap is in
  scenario 4, and its README says how it is made. **To move across**: a migration that has run is never
  edited. An app whose `up` was copied from the old page, and has not run anywhere, takes the new
  one; one that has run lost its closed lines, which only a backup from before it holds.
- **The page counts on the line once an order counts** (21 October, round 3, finding 2):
  `migrations.md` said the page stayed as it was, and then a second Tea made a second line. Add now
  puts one more on the item's line and × takes one off, each line saying how many, in your order
  and in the kitchen; a browser test counts (`tests/order-count.test.ts`). One line says the limit:
  a quantity read and written back is right for a document one person writes, like their order; a
  count several people change at once is rows, never a number read and written back.
- **The server waits for the last save, and closes the database** (21 October, round 3, finding
  4). `document.md` and `two-documents.md` dropped the JSON file's `.persisted`, so a stopping
  server might not finish writing the file; both push it onto `closing`, as the message does.
  `sqlite.md`'s `orderDocs` returns the database's close, and `routes.ts` pushes that. **To move
  across**: `closing.push((await notesDoc(ws, dataDir)).persisted)` in place of
  `await notesDoc(ws, dataDir)`; on SQLite, return `async () => db.close()` and push it.
- **The Undo test looks at the page** (21 October, round 3, finding 7): `sqlite.md`'s browser test
  checks the Your order cell, as a person sees it, where it read the order's document.

- **The step to Postgres takes every document, and its history moves without its `up`s** (20
  October, template #15 and #16, root #140). evolve's `references/postgres.md` now keeps every
  document in one store, `src/store.ts` (`appStore(ws)`, dzql's `openStore`), opened by
  `startServer` and closed as it stops, the message included: left on its JSON file, each server
  kept a message of its own (the Shed's run 5, finding 9). The order's history says `imported:
  true`, so on the new database its changes make the tables and its `up`s, SQLite's SQL, never run
  (finding 4); `references/migrations.md` says an `up` is its backend's SQL and is never edited to
  hold two. The page shows what an app with sign-in passes `openStore` (finding 5): `auth`, a
  history per resource, custom documents beside a resource's own, and `asOwner` for what the server
  reads past the paths. The move's test brings the message across from its file;
  `references/thin-client.md` builds on the store. **To move across**: an app that took the step
  before keeps its message's file; add its rows to the store's `prepare` as the page does, and
  `imported: true` to each history.

- **The evolve and Shed evaluations expect the JSON file** (20 October): a shared document from the
  start is `registerDocs` from `@blueshed/delta/json` with a schema, as the template's message is;
  delta no longer has the free-form document they named.

- **What a new app never gets is said once** (20 October): `UNCOPIED` in `create/setup.ts`
  (what running the template makes, its logo, the evolve skill's evaluations), read by
  create-blueshed as it copies the template and as it packs it, so the tarball no longer carries
  233 KB only to have setup delete it. `DELETED` keeps what setup needs while it runs. The README
  names the skills a new app gets by pointing at CLAUDE.md, which says which.

- **A new app is named, and keeps only its own scripts** (19 October, the DRY/YAGNI/KISS review): it
  kept `"name": "paintbrush"`, a `bun-create` entry to the setup it had just deleted, and a
  `test:slow` that ran the evolve test setup removes. Setup names it in `package.json`, and its
  `test` is `bun check && bun test`; the template drops `bun-create`, and `tsconfig.json` no longer
  includes a `scripts` folder there is none of. The scaffolding of the old way in (`bun create
  blueshed/paintbrush`: retrying and amending bun create's own commit) goes: setup makes the first
  commit, plainly.

### Added

- **A customer has an order of their own** (21 October, the evolve evaluations' round 3, finding
  5). `two-documents.md` gave everyone `order:1`. Before anyone signs in, the page keeps its
  order's number (`localStorage`), and its first Add takes the next from the server (`add
  /orders/-` on a new `orders:` document, `yourOrder()` in `order.ts`); once people sign in
  (`auth.md`), an order is theirs by who they are. The ordering story and its test say it: your
  order is there when you come back, and another browser's is its own. `sqlite.md`, `postgres.md`
  and the orders fixture carry `orders:`; the kitchen's tests no longer assume the page is on
  order 1.
- **On the thin client too, the order is the customer's own** (21 October, template #17).
  `thin-client.md` kept everyone on order 1, since a page drawn on the server cannot read
  `localStorage`. The session names the order there: a row the visit's cookie names (dzql's
  `sessionRows`, `Example.session`, as the café's visit is), whose document, `session:`, holds
  `order_id`. The first Add makes the order through `orders:` (a new `orders` resource, never
  undone) and writes its id to the session, then puts the line on it as the customer, so Undo
  takes back the line; the page reads the session's order. Two windows of one browser share it;
  another browser has its own. The ordering story keeps the light page's words, and its test is the
  light page's `order.test.ts`, no longer rewritten; the stories' cast gives Bob his order first.
  **To move across**: an app that took the step adds `session-api.ts` and its `sessions`, the
  `orders` resource, and the view's `sessionId`, as the page has them, and takes back the light
  page's `order.test.ts` and ordering story.
- **An upload is made in a modal** (21 October, round 3, finding 6). `http.md` has the page's view:
  Upload beside the page's name opens `addModal` with a file field, and the Files cell keeps a link
  to each file put, tested in the browser against the stand-in bucket. `addModal` takes `type:
  "file"`, and hands `add` the form's data as a second argument.

- **The thin-client step leaves the app as `bun create dzql` makes one** (20 October, root #130;
  needs dzql's next release, whose `openStore` takes several schemas): its `CLAUDE.md` and
  `README.md` become create-dzql's, word for word, under the app's own heading (a block `//
  CLAUDE.md: under its heading`, fenced by four backticks; `tests/evolve.ts` applies both forms,
  and the skill's grammar says them), so the app's docs say the thin page and the `dzql-app`
  skill it grows with; `scripts/docs.ts` holds the two to create-dzql's. `bun dev` serves the
  model's page beside the app (`--model`), as create-dzql's does, and `store.ts` gives
  `openStore` the two schemas, no longer spreading their `.tables`. The step is 620 lines, 72 of
  them create-dzql's two files, fenced; the rest is 548, where it was 571.
- **The kitchen has a view: the cook's cell** (20 October, root #122). evolve's `sqlite.md`, which
  adds the kitchen document, gives the light page a cell for it: each open order and what is on
  it (`KitchenCell`, `kitchen` in `order.ts`, the `Kitchen` type in `order-api.ts`), its story
  the cook's ("The cook sees each open order: ..."), and a test of it in the browser
  (`tests/kitchen.test.ts`). So the thin-client step carries the kitchen across as a part like any
  other (`kitchenCell`, a `kitchen` resource), and dzql's harness tells its story. A document is
  what someone needs in front of them: one no page draws was the gap. An app past `sqlite.md`
  takes the same blocks.
- **Undo and Redo are on the light page once undo is** (20 October, root #126). `sqlite.md` gives
  `bento()` the page's Undo and Redo (`undo()` and `redo()` from `@blueshed/delta/client`), since
  the undo story needs a control a person presses; its test presses Undo. Both bentos now draw
  them only when asked (dzql's `bento({ undo: true })`, which the thin-client step says), so the
  page keeps its tools as it moves; `tests/bento-page.tsx` holds the two equal for a box with
  none, open and closed.
- **A refusal says Not saved on the thin client too** (20 October, root #123; needs dzql's next
  release, whose kernel tells a store's 4xx with words): the thin-client step's message resource
  says `refused: "Not saved"`, so the `refused` story keeps the light page's words. The template's
  `refuseWrites` (`tests/browser.ts`) makes a refusal the store makes on either page (each value
  one no schema takes; an op without one, a path below), and the refusal's test is in
  `message.test.ts`, both pages', as is "where you are is the URL" (it ends `?message`), so the
  step writes no `message-view.test.ts`.
- **Cmd+Enter saves on the thin client too** (20 October, root #124; needs dzql's next release,
  whose client submits a `data-write` form on Cmd/Ctrl+Enter from a textarea): the `saves` story
  keeps its words through the thin-client step, and its Cmd+Enter test is in `message.test.ts`,
  both pages'. `tests/message-view.test.ts` goes: all it held is both pages' now.
- **Typing not yet saved is kept on the thin client too, the caret gone or not** (20 October, root
  #125; needs dzql's next release, whose morph keeps a field that differs from what was drawn into
  it): the `refused` story keeps its second half through the thin-client step, and its test in
  `message.test.ts` leaves the box before another window saves, then waits for the save to reach
  the box.
- **The evolve skill's last step: the page drawn on the server** (20 October, root #73):
  `references/thin-client.md`, applied after two-documents, sqlite and postgres by
  `tests/evolve.ts`, moves the order app to dzql's thin client in the shape `bun create dzql`
  makes. `src/routes.ts` serves an `Example` with `appOf` and `compose`, `/api/status` beside it;
  each `<name>.ts` is a `Resource` (the session, saying where a tab may stand; the message; the
  catalogue and the order); each `<name>-view.ts` is drawn with `dzql/rendering/bento`;
  `src/page.ts` is `render(sessionId, address)`; `src/store.ts` opens Postgres once, as the app
  loads, the documents' definitions unchanged and the message beside the order, the rows kept
  before carried in. The stories with a body are told by the harness (`bun run stories`, and
  `tests/stories.test.ts`), the rest by tests named from them (`unproven`), at 100%. The page keeps
  its HTML and each handler becomes a write, but the walk was not only that: what draws or holds
  the page, the stories' form and most of the tests are rewritten (about 340 lines of app and 430
  of tests), and the page changes for people in small ways the reference lists. Each stumble is
  open at the root, #118-#130. `tests/evolve.ts` runs a `sh` block's `rm` lines too, so a step
  can take files away; the skill's list and its description name the step.
- **The bento, drawn by railroad** (`src/resources/bento.tsx`): the trail and the heading, the box
  and its cells, rows, runs and pins, the drawer, the modal, fields and tools, with the same HTML
  and classes as dzql's `bento.ts`, the page the server draws, so one stylesheet draws both and a
  page moves to the server by turning each handler into a write. Where you are is the URL (`here`,
  `go`): Back closes a drawer, a link opens one, Escape puts away what opened last. The page is
  drawn again only when you go elsewhere (`paged`), what is over it when it opens or closes
  (`layers`), a list as it changes (`rowsOf`). `tests/bento.test.ts` draws every surface both ways
  and holds the two to the same HTML.

### Changed

- **evolve's `postgres.md`: what the server writes, how sign-in moves, and two servers at once** (21
  October, the Shed's run 6, finding 5; needs dzql's next release). A command, a job or a route that
  writes for no one signed in writes through the documents, `store.owner.call("delta", ...)`, its
  write the document's (its rule, the ledger, every page told), never `delta_apply` by hand. The
  links and sessions move by the link store's own calls (`addSession`, `addLink` for those still
  standing), since `importTables` carries only the documents' rows: never an `INSERT` into dzql's
  tables. The store takes its own turn as it opens, so two servers on one new database need no
  lock of the app's.

- **The evolve skill and its evals, from round 2** (20 October, root #113). `http.md` says why
  files go in the bucket and never on the data volume (a volume is one service's; a redirect keeps
  the bytes off the app's server), and what a test stands in for. `two-documents.md` says the
  kitchen and undo need no move to SQLite: the JSON file holds both. The evals follow the skill
  (cells, `rowsOf`, Undo on the page, `documentsOf`), and the quantity migration starts from a
  fixture of its own, the order app with a database holding repeated lines. The template's
  CLAUDE.md says why the ledger is written with the file tools.

- **Asked to build, an app builds** (20 October, found by the evolve evals, root #113). The
  template's CLAUDE.md sent every new app's stories to the model's page first, so a session asked
  for a whole app (a menu, orders, the kitchen) modelled it and stopped with questions. It, and the
  evolve skill's order of work, now say the model's page is for someone there telling the stories;
  asked to build, the stories go straight into `stories.ts`, and a question into `todo.jsonl`.

- **The thin-client step writes no `main.ts`** (20 October, root #37; needs dzql's next release
  only to match its starter): `src/index.html`'s script is dzql's client itself,
  `<script type="module" src="dzql/rendering/client/app"></script>`, as `bun create dzql`'s
  starter has it now; a `main.ts` comes with the first applet.

- **railroad's keyed row is its fields** (20 October, railroad's #6): the template's `rowsOf`
  (`src/resources/bento.tsx`) still hands its `row` the row's signal, now render's third argument
  (`list(items, key, (_, _i, item$) => row(item$))`), so no caller changes; evolve's `auth.md`
  takes a person's row apart (`({ id, name }) => tool(name.peek(), …)`).

- **The tests are written against what both clients share** (20 October, root #121; needs dzql's
  next release). A test of a document holds it through `tests/documents.ts` (dzql's
  `documentsOf`: here over delta's socket), not `connectWs` and `openDoc`; a test of the page uses
  the browser (`browser.ts`), where the light page and the one drawn on the server are the same
  bento HTML. What the light page alone does is in files of its own, `tests/app.test.ts` (routes
  by the hash, the status it fetches, the page not found) and `tests/message-view.test.ts` (the
  toast's Not saved, Cmd+Enter, the hash), out of `site.test.ts` and `message.test.ts`. Saved is
  heard as a status (the toast has `role="status"`, `role="alert"` for a refusal); `refuseWrites`
  sends each op below the path meant, which any server refuses; the message's last change is in
  its file before a stopped server is done (`closing.push(... .persisted)`), so the message's
  restart test changes it through another server meanwhile. evolve's `sqlite.md`, `migrations.md`
  and `postgres.md` hold their documents through `documents(server)`, and `testing.md` says so.
- **The thin-client step is the move, not a port** (20 October, roots #118-#121, #127, #129):
  `references/thin-client.md` is 571 lines where it was 943. What stays as it was: the documents'
  definitions and paths, the data folder and the rows kept before, `startServer({ port, dev,
  dataDir })`, `stories.ts` (two stories gain a body on their own line, three change their
  words), and the tests `site`, `message`, `order`, `kitchen`, `order-move`, `order-pg` and
  `order-pg-move`. What is rewritten is what draws the page, the store every document is in, and
  the light page's own tests; `documents.ts` changes one line and `stories.test.ts` gains the
  harness. No `.env.test`, no `PGLITE_DIR`, no default said twice.
- **Each of evolve's references says where it is shown working** (20 October, root #114): a line
  starting `Working:`, naming `tests/evolve.ts`, which applies the page to a new app and runs it.
- **The evolve skill's Postgres page registers documents with signing in as SQLite does**
  (20 October, root #37): dzql's `registerDocs(ws, pool, schema, docs, [], { auth })`, in place of
  a `docTypeFromDef` for each and a `createDocListener`.

- **A new app's skills come again on every install** (20 October, root #68): setup makes
  `delta install-skills --skip bun-route,dzql-app` (`SKILLS`) the app's `prepare`, as create-dzql's
  template has it, so `bun update` brings its packages' skills; and one copy rule, `copyTemplate`,
  is create-blueshed's copy and its pack; the evolve test makes its apps with create-blueshed itself.

- **The evolve skill's Postgres step opens its store in one call** (20 October): dzql's
  `openStore`, given the socket, the data folder and the history of migrations, in place of the
  pool, the migrations, the framework, the compiled SQL and the listener by hand; `close` is
  what the server calls when it stops. It needs dzql's next release (`openStore`'s `ws`).

- **A built app runs its migrations** (19 October): each resource imports its history from
  `migrations/index.ts` (written by `delta migrations make`), which the bundle carries; build.md's
  test builds an app with a history and starts it from `dist/`. `icon.tsx` is gone: the app draws its
  marks through the bento. The README's client routes are the bento's `here` and `go`. The evolve
  references say a document named by another moves with it, and a document is rows on Postgres.
- **Its siblings as released on 2026-10-19**: `@blueshed/railroad` `^0.17.0`, `@blueshed/delta` `^1.3.0`, `dzql` `^0.14.0` (create-blueshed 0.4.0 packs it).

- **Breaking: the page is a bento box, in the plain look** (Peter, 19 October: "the colors and
  style of paintbrush was clean and simple"; the look drawn in `docs/bento/paintbrush/`).
  `styles.css` imports dzql's `bento-plain.css` (white cells split by a hairline, black ink, 4px, no
  shadows) and keeps the page, `.help`, `.meta` and the toast, now black. `app.tsx` mounts the box:
  the app's name as its heading (from the page's title), the message and the status its cells. The
  message is a cell showing its text; its ✎ opens its drawer (`#/?message`), where the box and Save
  are, and its ×, Escape or Back close it. The views export `MessageCell`, `MessageDrawer` and
  `StatusCell` in place of `MessageView` and `StatusView`. To move an app across: copy
  `src/resources/bento.tsx` and the new `styles.css`, draw each view as a cell (and its drawer),
  and open the drawer in a test before typing in it.
- **The evolve skill draws with the bento.** `app.tsx` lists the box's `cells`, the page's
  `actions`, and `drawerOf` and `modalOf` by what is open, so a reference adds a resource a line
  each. The references' views are cells: the notes (a row each, the bin asking in a modal, a note
  added by the heading's deed and its modal), the catalogue and your order side by side (Add on
  each item, × on each line, a total), and the people (who are you; you and Sign out, everyone
  and their link, someone new in a modal); their tests press what a person presses. `test:evolve`
  proves all nine.

- **A new app opens with what it offers, and with the model's page.** Its README says it in one
  sentence (you write your stories, a schema and documents; you get a live page and proof that every
  story holds, on a JSON file today and SQLite or Postgres later) and quotes the three things you
  write from the app's own files, which a test holds it to. `bun run model` and `bun run cli:model`
  start dzql's model page beside the app, as `bun create dzql`'s do, and setup installs dzql's
  `modelling` skill (`claudeSkills`), leaving out `eta-app`.

- **Breaking: every document is a schema and a `defineDoc` from the start, kept in a JSON file**
  (`@blueshed/delta/json`). `message` is `message:1`, one row of `messages`: it opens as Hello,
  the first save makes the row, and a save is `replace /messages/1/text`. The schema refuses what it
  does not declare, in place of `accept`. Moving to SQLite or Postgres now changes the import, not
  the definitions, and the page does not change: `sqlite.md` takes `two-documents.md`'s definitions
  as they are and carries the JSON file's rows across. The reasons to move change with it: the JSON
  file holds documents over the same rows, undo and history; SQLite is for when the file is too much
  to rewrite after every change, or the schema must change on data in use. To move an app across:
  keep `message.json`'s text, delete the file, start the app and save the text again (or write
  `{ "tables": { "messages": [{ "id": 1, "text": "..." }] } }`).

- **The evolve skill says who sees what as `owns` paths, and how parts go with their whole**
  (Shed run 3): `postgres.md` gives each shape (a member's own, a team's, the kitchen for the
  cooks) and that rows hang under what decides who sees them; `sqlite.md` and `migrations.md` say
  a line names the whole and its parts come with it, and how rows become parts in an `up`; and
  that rows documents share move to SQLite together. The skill's examples no longer use the Shed's
  nouns, which the eval holds out.

- **The docs and the evolve skill say the shape, and every step adds its story**: CLAUDE.md and
  the README have the routes-and-resources table (both sides, joined by documents, entities
  behind), and each evolve reference adds its `story(...)` to `stories.ts` and names its tests
  from it. Setup's skills are described as they are: evolve, railroad, delta-doc.

### Changed

- **The evolve skill says what the rows are** (the Shed's run 2): a line or a part is a row under
  its parent, never JSON of ids; a fact from other rows (a tool out) is worked out by a recompute
  document, never stored; "one at a time" is the schema's `unique`; a migration's new rows take
  `nextId`; and who may open a document is an `owns` path, with a field's members seeing its loans
  as the worked case (`sqlite.md`, `migrations.md`, `postgres.md`).

- **Setup installs the skills with delta's `install-skills --skip bun-route`**, not copies of its own;
  without delta installed it says what to run. The evolve skill's references link to delta-doc where
  they restated delta, and keep the app's own code.
- **Stories as code**: `stories.md` is `stories.ts` (`story("...")` from `dzql/modelling/stories`),
  each test that makes one true is named from it, and `tests/stories.test.ts` fails a story no test
  tells. paintbrush depends on dzql for it (so the next dzql first); dzql's database packages are
  optional peers, so it brings none of them.
- **The server is delta's** (`@blueshed/delta/serve`, so the next delta first). `src/server.ts` and
  `src/main.ts` are one file, `src/routes.ts`: the routes and the documents, given to `serve`;
  run as the entry (`bun dev`, `bun start`), `run` keeps the pid file and the signals. `bun run stop`
  is `delta stop`. The evolve skill's references edit `src/routes.ts`; a build's entry is
  `dist/routes.js`.
- **The page tests' kit is railroad's** (`@blueshed/railroad/webview`, so the next railroad first):
  `tests/browser.ts` is railroad's `browser()` and the app's own `refuseWrites`; the Bun.WebView
  rules are in railroad's `webview.ts`.
- **The message refuses with delta's `accept`**: `message-api.ts` is its type and one `registerDoc`
  call; a write that is not a list of changes gets delta's own answer, "ops must be an array".
- paintbrush lives in blueshed/dzql (`packages/paintbrush`); `bun create blueshed my-app` makes one.
  Its ignores travel as `gitignore`, which setup dots.

### Added

- **The Shed, run 2's record** (`evals/shed/runs/2026-10-17-opus-5.5.md`): every story true at
  100%, run 1's fixes holding; where it departed from `expected.md` ("out" stored, `owns` as a
  function, lines and parts not rows, a hand-written trigger, `_delta_sequences` written by hand),
  and where each change belongs.

### Changed

- **The documents say what is built.** The 0.8.0 entry is one net statement. The evolve skill states
  the migration rule as it is (every change to the tables is the next migration), names its
  references without the template-only test, and its Postgres and SQLite steps open plainly; the
  build step says a built app cannot find its migrations yet (todo #11, rewritten). README and the
  generated README name stories, migrations and sign-in; `stories.md` numbers once through, with
  Cmd+Enter in its story. The file-tools rule moved into the part of CLAUDE.md an app keeps; the
  Shed's `expected.md`, run 1's record and the skill's evaluations match what shipped;
  `tsconfig.json` type-checks `scripts/`.

## paintbrush 0.8.0 - 2026-10-16

### Added

- **Stories** (`stories.md`). An app keeps the stories it was asked to make true, each a sentence
  someone could call true or false. CLAUDE.md and the evolve skill's order of work start from it:
  a request is written there as stories first, then made true with tests named for them.
- **Sign-in with no passwords** (`references/auth.md`). delta's link sign-in: a link is someone,
  tapped once, and makes a session cookie the socket is signed in by. A `people` resource with its
  own history, "Who are you?" in development, anyone's link from the People list, and
  `bun run link <name>` for the first person.
- **Migrations, a history from empty** (`references/sqlite.md`, `migrations.md`, `postgres.md`). A
  resource's tables are made by its migrations, from `001-order` on, each written by
  `bunx @blueshed/delta migrations make` from the schema; a schema change is the next migration,
  with an `up` beside it for data. The Postgres step runs the same history before dzql's compiled
  SQL.
- **The Shed** (`evals/shed/`): a held-out example for the evolve skill. An allotment society's
  tool library, told as stories in five stages; a fresh session is given only a stage's stories,
  and `expected.md` holds what each stage is checked against.

### Changed

- **delta 1.2.0, and Postgres is dzql's.** The Postgres step adds `dzql` and imports
  `dzql/postgres` and `dzql/pglite`: a `DATABASE_URL` server in production, PGlite in tests (never
  deployed), one app to a database.
- **The evolve skill is a compass and a file per step**: `SKILL.md` holds the model, the order of
  work and the invariants; `references/` has `document`, `testing`, `two-documents`, `sqlite`,
  `migrations`, `postgres`, `auth`, `http` and `build`, each leading with its example.
  `tests/evolve.ts` applies each to a new app and runs its tests, and fails if a reference is not
  in its list. A holder is told the fields that changed (`replace /lines/1/item`), and the
  kitchen's test checks exactly that.

### Fixed

- **The Postgres step starts on a data folder not made yet**: it makes the folder before PGlite
  opens `pg/` in it.
- **The two-documents step's lists stay inside the page**: each list is drawn as rows, the total in
  bold.
- **A slow browser start no longer fails the page tests after it** (`tests/browser.ts`): the first
  navigation has two minutes of its own, and navigations go one at a time.

## paintbrush 0.7.0 - 2026-10-12

### Added

- **A test that proves the evolve skill** (`bun run test:evolve`, and a CI step; not part of
  `bun test`). For each section of the skill's references it makes a new app from the template,
  applies the section's code blocks (each names its file on its first line) and its `bun add`
  lines, after those of the sections it builds on, and runs `bun run typecheck` and `bun test` at
  100%. It is about the template, so setup deletes `tests/evolve.ts`, its script and its CI
  step from a new app. Its first run found that `[ws.path]` as a route key
  widened every route's params to `string`, which broke a typed route such as
  `/api/files/:name`: the socket's route is the literal `"/ws"`.
- **Tests for what a person sees and clicks that had none:** the status line with `DATA_PATH`
  set ("mounted volume"), an `<Icon label>` read out as an image (on a small page in `tests/`,
  since the app has no icon on its own yet), Cmd+Enter in the message box, and the "home" link
  on a page that is not found. And a test that `bun dev` serves with hot reload: it starts
  `bun --hot src/main.ts`, saves a source file, and checks that `main.ts` ran again in the same
  process without taking its own pid file for another server.

### Changed

- **delta 0.13.0.** The template's documents and tests are unchanged on it (the message box
  still keeps typing that is not saved). The evolve skill's Postgres step gives the listener its
  document types (`createDocListener(ws, pool, { types })`; `registerDocType` is gone), so it
  now runs inside the app: `orderDocs` keeps the same schema and documents in PGlite, in `pg/`
  in the data folder, and the order's page tests and the kitchen's, undo included, run on it as
  they did on SQLite. The separate in-memory `createLocal()` test is gone. `tests/evolve.ts`
  takes `DELTA_SPEC` (`@blueshed/delta@<tarball>`) to try a delta that is not on npm yet.
- **`startServer()` answers `{ url, port, stop, close }`, not Bun's server.** `stop(force?)`
  stops serving, then closes what a resource opened: one that opens a database pushes its close
  onto `closing` in `server.ts`. `main.ts` stops on SIGTERM and SIGINT, and closes before `bun
  --hot` runs it again. In the evolve skill's Postgres step `orderDocs` answers its close (the
  listener, then the PGlite pool), so a server stopped and started again on the same folder
  carries on: without it Postgres recovered the folder as after a crash and the next id was 34,
  not 2 (`tests/order-pg.test.ts` there). The skill's code blocks can say `in place of <text>`.
- No `typescript` dependency: `bun check` type checks with Bun's built-in TypeScript 7, so tsc
  isn't needed. Bun 1.4.3 or later, as before.

- **The message is a delta document from the start**, because it is shared communication. The
  server registers it with delta's `registerDoc` (still `message.json` in the data folder, now
  `{ "text": ... }`) on the app's one WebSocket; the page opens it with `openDoc` and changes it
  with `message.send([{ op: "replace", path: "/text", value }])`, never locally, so every open
  window follows and the page reconnects and reopens it by itself. `GET` and `PUT /api/message`
  and the app's own `/ws` handler are gone, `startServer` is `async`, and a change that is not a
  replace of `/text` with a string is refused with delta's 400 (an empty one is taken, and
  nothing is written). `status` stays an HTTP route: it
  is not communication. `@blueshed/delta` ^0.12.0 is a dependency, and setup copies its
  `delta-doc` skill into a new app beside railroad's.
- **The evolve skill grows the app by its documents and where they're kept.** It starts from
  the concept in the owner's words (documents are how people communicate; think in documents,
  not entities; what grows is where they're kept), and its references have a section per task,
  each with code and tests: a new document (notes, made the way `message` is), two documents on
  one page (a catalogue and an order), storing documents in SQLite (the kitchen, a document over
  every order's rows, and undo with `{ ledger: true }`), Postgres (PGlite in this process, then a
  server, pointing at delta-doc's reference), HTTP routes for what isn't communication (health,
  status, files in S3), and a production build. The old steps (HTTP routes, then a WebSocket
  push, then a delta document) and their table are gone, and so is pushing changes over the
  WebSocket: a document already does it. eta is one line, marked as private and not run here. The skill's evaluations in
  `evals/` follow it.
- **README.md and CLAUDE.md open with what the app is:** documents are how people communicate,
  and what grows is where they're kept. CLAUDE.md's "Start small" framing gives way to how the
  app grows; its record-keeping and rules stay, with one for delta's documents. "What is here"
  lists the files as they are now, `tests/message.test.ts` and `tests/browser.ts` among them, and
  a new app's README says the same in short.
- **Ctrl+Enter saves the message too**, as Cmd+Enter does: Linux and Windows have no Cmd key.
- **Each resource's tests are in a file of their own.** `tests/message.test.ts` has the message
  document and its view; `tests/site.test.ts` keeps the status, the page's shell and the entry
  point, with the Bun.WebView rules at its top. The page helpers (`open`, `waitFor`,
  `replaceText`, `failFetch`, `refuseWrites`, `withOtherWindow`) are in `tests/browser.ts`, one
  WebView per file. The `evolve` skill's references point there, and eta is one line there,
  marked as private and not run or tested here.

### Fixed

- **What CI does for the browser tests is said right:** it gets Bun from setup-bun and sets up
  the runner's Chrome; it is the web sandbox's hook that installs both.
- **Two reasons in the docs were wrong, and are now what is true.** A `Bun.file(path)` keeps the
  size it first saw (Bun 1.4.3): after `Bun.write` changes the file, `exists()` turns true but
  `.json()` reads only that many bytes, so one that found no file reads nothing and throws (a
  test pins it). And the delta step removes railroad's `bun-route` skill because it scaffolds a
  bare project and keeps hot reload on, where this app turns it off in production; it no longer
  mentions Playwright.
- **The README promises only what is here.** It no longer names eta and shinko as what comes
  next (the `evolve` skill keeps them, marked as outside this app). It says what is proven of the
  web sandbox hook: a test shows it does nothing outside the sandbox; the install there is not
  tested. `CLAUDE.md` says the same.

## paintbrush 0.6.0 - 2026-10-11

### Added

- A new app's changelog names the paintbrush version it came from ("Started from paintbrush
  0.5.0"), with a link to this changelog: an app has no link back to the template, so updating
  one means reading what changed since that version and carrying across what applies. Found
  when limakilo, made from the template that morning, needed `/release` and had no record of
  which paintbrush it came from.

### Changed

- **railroad 0.16.0.** It drops only the deprecated async route handler that resolves to a
  bare `Promise<Node>` (none here), fixes several disposal cases, and ships a leaner skill, which
  setup copies into a new app.

- The evolve skill has three evaluations in `evals/` (a page, a live push, a shared document),
  which setup deletes from a new app with the rest of what is about the template. Its references'
  contents list links each section. Setup's reason for leaving out railroad's `bun-route` is the
  real one: it scaffolds a bare project with `bun init`, and an app grows through evolve.

- **`bun run typecheck` is `bun check`**, Bun's own type check (TypeScript 7), in place of
  `tsc --noEmit`: the same errors, from one command Bun already has. It needs Bun 1.4.3, so
  `packageManager` (which CI reads) is `bun@1.4.3` and `engines.bun` is `>=1.4.3`. The script
  keeps its name: one called `check` would hide Bun's built-in `bun check`.
- **The `evolve` skill's delta step is run again, on Bun 1.4.3 with railroad 0.16.0 and delta
  0.12.0** (16 tests at 100%; the SQLite and S3 sections too, 26). Its code still works as
  written; its words are corrected. `message.data` is a read-only signal, which only
  `message.send` changes (delta 0.12.0 types it so). `install-skills` also brings railroad's
  `bun-route` skill, which the app was made without (it runs `bun init` and suggests
  Playwright), so the step removes it again. Dropping `failed` drops its `when()` too.
- `/release` checks first that there is a remote to push to, and says how to add one if not. An
  app made by `bun create` has none until someone adds it (limakilo had none), and the release
  would otherwise fail at the push, after the commit and the tag.

## paintbrush 0.5.0 - 2026-10-03

Paintbrush is again what it was for: routes and resources, with railroad for the page and
Railway for the deploy, that a resource can evolve from. It follows the Bun website conventions
(a small core, tests at 100%), so this release moves nearly everything. It is 0.5.0, after 0.2.4:
the tags `v0.3.0` and `v0.4.0` were taken in February by the framework this replaced, so this
is the first free version.

### Breaking (for apps started from 0.2.x)

- **delta is no longer in the box.** A resource starts as HTTP routes: `GET`/`PUT /api/message`
  and `GET /api/status`, each with a fetching store. `/ws`, `registerDoc`, `registerMethod` and
  `call("status")` are gone, with the imports of `@blueshed/railroad/delta-client` and
  `delta-server`, which railroad removed in 0.7. A resource evolves to a WebSocket and then to a
  delta document: the `evolve` skill has each step, with its tests.
- **Everything is under `src/`.** `src/server.ts` lists the routes and exports `startServer()`,
  `src/main.ts` is the entry point (`dev` is `bun --hot src/main.ts`), and resources are in
  `src/resources/`.
- **`GET /api/status` no longer says where the data is.** It answers `persistent`, `uptime` and
  `bun`; it used to send the server's absolute data path to any client.
- **The default message is "Hello", the heading is "Message", and there is no favicon.** The
  template's name and logo no longer end up in an app.
- **Removed:** the Dockerfile, `@railway/cli`, `feather-icons`, the `/sample` style guide page
  and the `/add-resource` skill (its references pointed at files that no longer existed).

### Changed

- **`CHANGELOG.md` and `todo.jsonl` are named as a pair.** They are the project's memory between
  sessions: the changelog is where it has been, the ledger what is open now. `CLAUDE.md` says to
  read both before starting, and that they move together as work lands: an entry under
  `[Unreleased]`, and the item it settles marked fixed with a dated note. A new app's README and
  the `evolve` skill's checklist say the same. The docs had described the two files apart, and
  an agent that read `CLAUDE.md` took them as separate housekeeping.
- **Bun comes first.** The README and `CLAUDE.md` open with Bun as the server of routes and
  resources, with a WebSocket, SQLite and S3 built in; railroad and Railway come after, as the
  way on.
- **`message` pushes over a WebSocket.** `/ws` is the app's one socket. Each socket subscribes to
  the `message` topic, and `PUT /api/message` publishes what it saved with `server.publish`, so
  every open page follows. The view keeps typing that has not been saved. The store opens the
  socket again when it closes, and loads the message again in case a save was missed. A
  resource without a push (`status`) is still plain HTTP.
- **The `evolve` skill starts from the new app.** Step 2 (a WebSocket) is now what `message`
  does, so the skill describes it instead of giving an echo socket. Step 3 (delta) removes the
  app's `/ws` along with the message routes, and its tests are rewritten for that. It was
  applied to a scratch copy and run: 15 site tests pass at 100%, three runs.
- **`CLAUDE.md` holds what every session needs, and the skill holds the how.** `CLAUDE.md` is
  44 lines of what is here and the rules, and sends adding or changing a resource to the
  `evolve` skill. The skill's `SKILL.md` is the ladder, a workflow and a list of sections. Its
  `references.md`, read only when needed, has a table of contents and one section per task,
  each with code and tests: add a resource, push over the WebSocket, SQLite, S3, a delta
  document, eta, and an optional build.
- **No build.** A hello world runs from source: `bun run start` serves `src/main.ts` with hot
  reload off, and Bun bundles the page on its first request. The `build` and `serve:dist`
  scripts and the build test are gone, Railway runs `bun install` then `bun run start`, and
  `bun test` no longer leaves a `dist/` behind. A build is an optional section of the skill's
  references.
- railroad is `^0.15.1` (was `^0.6.1`); Bun is 1.4 or later; TypeScript 7.
- The rules sit next to what they describe: the design's at the top of `styles.css` (108 lines,
  from 268: only what the page uses), the browser-test rules at the top of the test file, the
  Railway rules at the top of `railway.ts`.

### Added

- **`/release`** (`.claude/commands/release.md`), in every new app. It checks (`main`, a clean
  tree, not behind, unreleased entries, the changelog and the ledger agreeing, a tag that is
  free), runs the typecheck and the tests, turns `[Unreleased]` into the version, takes the
  settled items out of `todo.jsonl`, bumps with `bun pm version --no-git-tag-version`, then
  commits, tags and pushes. With no argument it reports where things stand. Tried first in a
  scratch repo: `bun pm version` refuses any uncommitted change, and onto a tag that already
  exists it commits and then fails, so the command bumps only and tags itself, after checking
  the tag is free.
- A new app starts at version 0.0.0, not the template's, so its first `/release minor` makes
  0.1.0. Setup changes only the `version` line of `package.json`.
- **Icons are lucide, from the start.** `lucide` is a dependency, and `src/resources/icon.tsx` draws
  an icon as a real SVG node (`<Icon icon={Save} />`), sized by the text around it, hidden from
  screen readers beside a label and read out as `label` when alone. The Save button has one, and
  a browser test checks it. `CLAUDE.md` makes it the rule: lucide, through `<Icon>`, never
  another icon set or inline SVG.
- The `evolve` skill's references show how to use SQLite (`bun:sqlite`) and S3 (`Bun.s3`) as
  resources, with their handlers, their routes and their tests, including a stand-in S3 bucket of a few lines so tests
  need no real one. These are not in the box. Run on Bun 1.4.2 in a scratch copy: S3 against
  MinIO and against the stand-in, and the copy's whole suite at 100%.
- A pid file and `bun run stop`, so a server started in the background can be stopped.
- Tests, held at 100% coverage: every route and method with `fetch`, the page and what it does
  in a real browser (`Bun.WebView`), the entry point and pid file by spawning them, the
  production server running from source, and `create/setup.ts`. `bun run typecheck` checks the app, the tests,
  `create/` and `railway.ts`.
- The deploy in the box: `bun run start`, `/health`, and `.railway/railway.ts` with a volume for
  the data.
- The Claude Code web sandbox, whose Bun is older than this app needs and which has no browser:
  a SessionStart hook (railroad's, adapted) installs the latest Bun and a headless Chromium
  there, and does nothing anywhere else. A CI workflow runs the typecheck and the tests on
  GitHub, with Chrome.
- `create/setup.ts`, the template's `bun create` postinstall: a fresh `todo.jsonl` and
  `CHANGELOG.md`, the app's name, and railroad's skill in `.claude/skills` (not its `bun-route`
  skill, which tells a session to run `bun init` and use Playwright). It refuses to run in a
  clone of the template, and ends by leaving the new repository committed: bun create's own git
  step runs while the script does and can fail on a file the script has just deleted (found
  when a new app had no first commit). Run from GitHub on `main` after the merge, twice: both
  times bun create's git step failed that way and setup left one commit and a clean tree, and
  the new app's 17 tests pass at 100%.
- `todo.jsonl`, the ledger of open work, and a `.claude/launch.json` for the dev server.
- On npm: `create-blueshed` 0.3.0 (published from the invoket repo) runs `bun create
  blueshed/paintbrush`, so `bunx create-blueshed myapp`, `bun create blueshed myapp` and
  `npm create blueshed myapp` all make a paintbrush app. This repo itself is not an npm package.

### Fixed

- The `evolve` skill's step 3 view stopped following the other windows once it had saved
  itself: it took a new value only when the box still held what it last took from the document,
  and after a save the box held the saved text instead. It now also takes a value the box
  already holds. The bug showed when a test was added for it.

From the 24 Sep review of 0.2.4:

- The message view showed an empty box when you came back to `/`, because its effect ran before
  the textarea existed.
- A save from another window overwrote what you were typing.
- "Saved" appeared before the write had been answered, so a failed write still said it.
- A failed status call left the status area blank.
- `og:image` was a relative URL, which link-preview crawlers ignore; the tags are gone.
