# Fetch SGX content from Strapi 5 with an API key

Run authenticated requests in a Node script under `scripts/` before `npm run build`. The Next.js site exports static files to `out/`. Keep React components reading the existing local files through `lib/`. A content change appears on the live site after another sync, build and deployment.

## 1. Configure access

**Check the CMS first.** The sibling checkout `../sgx-website-cms/src/api/` contains schemas only. The paths below assume the CMS has registered Strapi's standard REST routes, controllers and services. Check the deployed revision. If those routes are absent, have the CMS enable authenticated `find` actions for the required types before testing. Keep public access disabled. A token cannot create a missing route.

In Strapi admin, open **Settings → API Tokens → Create new API Token**. Choose **Custom**, grant `find` only on the types the site reads, including related types such as Partner, and save. For the example below, Team Member is sufficient. Copy the [Content API token](https://docs.strapi.io/cms/features/api-tokens) into the website's ignored `.env.local`. Set the same variables as private CI secrets for the sync step.

```dotenv
STRAPI_URL=http://127.0.0.1:1337
STRAPI_API_TOKEN=replace_with_your_token
```

Use the CMS origin without `/admin` or `/api`. Use HTTPS outside local development. Never use `NEXT_PUBLIC_` for the key or pass it to a client component.

## 2. Fetch and map the team

Save this example as `scripts/preview-team.mjs`. It requests published records with `Authorization: Bearer <token>`, follows pagination and prints the shape expected by `data/team.json` without changing files.

```js
const { STRAPI_URL, STRAPI_API_TOKEN } = process.env;
if (!STRAPI_URL || !STRAPI_API_TOKEN) throw new Error("Missing Strapi configuration");
const origin = new URL(STRAPI_URL);
if (origin.protocol !== "https:" &&
    !(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname))) {
  throw new Error("Use HTTPS for the CMS");
}

async function get(resource, params = {}) {
  const url = new URL(origin.origin);
  url.pathname = "/api/" + resource;
  url.search = new URLSearchParams({ status: "published", ...params });
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${STRAPI_API_TOKEN}`, Accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`GET ${url.pathname} returned ${response.status}`);
  return response.json();
}

async function collection(resource, params) {
  const rows = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await get(resource, {
      ...params,
      "pagination[page]": String(page),
      "pagination[pageSize]": "100",
    });
    const count = meta?.pagination?.pageCount;
    if (!Array.isArray(data) || !Number.isInteger(count) || count < 0) {
      throw new Error(`Invalid collection response for ${resource}`);
    }
    rows.push(...data);
    if (page >= count) return rows;
  }
}

function localized(value) {
  if (!value?.indonesian) throw new Error("Missing Indonesian translation");
  return value.english ? { id: value.indonesian, en: value.english } : value.indonesian;
}

const members = await collection("team-members", {
  "populate[0]": "role",
  "sort[0]": "position:asc",
  "sort[1]": "documentId:asc",
});
const team = members.map(({ name, role }) => ({ name, role: localized(role) }));
console.log(JSON.stringify(team, null, 2));
```

Run `node --env-file=.env.local scripts/preview-team.mjs` from the website root. Compare the names, order and translated roles with published entries. In CI with injected variables, omit `--env-file=.env.local`.

## 3. Map the remaining resources

[Strapi 5 REST responses](https://docs.strapi.io/cms/api/rest) put fields directly on each record. For single types, read `const { data } = await get("contact")` and check that `data` is an object. For collections use `collection()` above. Request [components, relations and media](https://docs.strapi.io/cms/api/rest/populate-select) explicitly. Use the sibling CMS's `scripts/export.mjs` as the reference for output fields and optional values.

| GET path | Website destination | Query and mapping |
| --- | --- | --- |
| `/api/profile` | `data/profile.json` | Populate and localize `activities`, `base`, `highlight`. Keep `founded`. Handle branding separately. |
| `/api/contact` | `data/contacts.json` | Keep contact fields. Default missing YouTube, TikTok and email values to empty strings. |
| `/api/season` | `data/season.json` | Pick `number`, `startDate`, `minGameVersion`. |
| `/api/team-members` | `data/team.json` | Use the example above. |
| `/api/quotes` | `data/quotes.json` | Use team ordering. Populate and localize `role` and `text`. Keep `name`. |
| `/api/characters` | `data/characters.json` | Sort by `characterId`, map it to `id`, keep gaps, `name`, `slug` and `wavuName`. Populate `portrait`. |
| `/api/ranks` | `data/ranks.json` | Sort by `rankId`, require consecutive IDs from zero and output an array of names. Populate `icon`. |
| `/api/partners` | `data/partners.json` | Set `filters[approved][$eq]=true`. Use team ordering. Populate `support` and `logo`. Localize support. |
| `/api/tournaments` | `data/tournaments.json` | Sort by `date:desc`, then `documentId:asc`. Use the nested query below. |
| `/api/players` | Public roster only | Read `name` and `slug` in team order. Preserve the private stats inputs described below. |

For tournaments, pass these parameters to `collection("tournaments", params)`. Localize location, about and photo alt text. Keep photo order for the cover. Match partner document IDs against the approved list and output only their names.

```js
const params = {
  "sort[0]": "date:desc", "sort[1]": "documentId:asc",
  "populate[location]": "true", "populate[about]": "true",
  "populate[partners]": "true", "populate[results]": "true",
  "populate[photos][populate][0]": "image",
  "populate[photos][populate][1]": "alt",
};
```

**Player stats.** Strapi marks `tekkenId` private. REST results cannot replace `data/players.json`, which `scripts/update_snapshot.mjs` needs. Keep the existing private CMS export for that file. Leave `data/snapshot.json` and `data/snapshots/` to the website's snapshot job.

**Media.** Resolve relative URLs with `new URL(media.url, STRAPI_URL)`. Download trusted CMS or storage URLs during sync using a separate request without the API token. Signed URLs expire. Store local assets using the paths in the CMS's `scripts/media.mjs` and the image transformations in `scripts/export.mjs`. Keep the existing media export if the build cannot access private storage. Verify the portrait index, rank icons, branding, approved logos and tournament photos before replacing JSON.

## 4. Verify before publishing

Stage and validate all changed files before replacing local edits. Fail the sync on request or validation errors. Run `npm test` and `npm run build`. Check the rendered pages with CMS access disabled, confirm images load locally and verify that `out/` contains neither the token nor private Tekken IDs.

| Symptom | Check |
| --- | --- |
| 401 or 403 | Token expiry, bearer header, proxy forwarding and `find` grants. |
| 404 | CMS route registration, API prefix and singular versus plural path. For a single type, check publication too. |
| 200 with missing fields | Explicit population, relation permissions and private schema fields. |
| Missing records | Publication status, filters and `meta.pagination.pageCount`. |
