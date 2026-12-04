# Firestore model and security rules (Firebase mode)

Every user is signed in with **Firebase Anonymous Auth**. Roles are not accounts: they come from secret keys carried in links.
The rules live in `firestore.rules`; tests in `tests/rules/` (`npm run test:rules`, emulator only, project `demo-moatza`).

## Paths

| Path | Fields | Who |
|---|---|---|
| `councils/{cid}` | `name` 1..60, `officer` uid, `phone` 0..20, `grace` int 0..240 (min), `createdAt` ms | create: anyone signed in, with `officer == auth.uid`. read/update: the officer (`officer` immutable). delete: nobody. Query `where('officer','==',uid)` is allowed. |
| `councils/{cid}/members/{uid}` | `role` `manager`\|`teacher`, `gan` gid, `key` | create: the user himself (doc id = uid) with a valid key (below). update: nobody. delete: self or officer. get: self or officer; list: officer only. |
| `councils/{cid}/gans/{gid}` | `name` 1..60, `mgr` 0..40, `phone` 0..20, `createdAt` ms, `active` bool | write/list: officer. get: officer or a member with `gan == gid`. |
| `councils/{cid}/gans/{gid}/keys/k` | `mk`, `tk` (strings 20..200, `mk != tk`) | create/update/read: officer only. delete: nobody. Only doc id `k`. |
| `councils/{cid}/gans/{gid}/trips/{tid}` | `by` 1..40, `dest` 0..60, `kids` 0..500, `staff` 0..100, `start` ms, `eta` ms\|null, `r` ms, `status` `out`\|`back`\|`cancel`, `back` 0..500\|null, `at` ms, `month` `YYYY-MM`, `uid`, `late` bool | see below |

All documents must contain exactly the listed fields (`hasOnly` + `hasAll`), so nothing extra (e.g. children's names) can be stored.
"ms" = integer epoch milliseconds between 2020-01-01 and 2100-01-01. Numbers must be integers. Ids (`cid`, `gid`, `tid`, member `gan`) match `^[A-Za-z0-9_-]{1,64}$`.

## Joining with a link key

The gan link carries a key. The app creates `councils/{cid}/members/{auth.uid}` = `{role, gan, key}`; the rules `get()` the gan's `keys/k`:

- `role: 'manager'` only if `key == mk`.
- `role: 'teacher'` if `key == tk` or `key == mk`.

Members are immutable: to change gan or role, delete your member doc and create a new one. Rotating keys (officer rewrites `keys/k`) stops new joins with old links; removing a person = officer deletes the member doc.

## Trips

- **create**: a member (manager or teacher) of that gan; `uid == auth.uid`, `status: 'out'`, `back: null`.
- **update**: the caller must still be a member of that gan **and** be the trip's creator (`uid`) or a manager of that gan. `uid`, `start`, `month`, `by` never change. Allowed transitions (only these fields may change):
  - `out -> out`: `eta`, `kids`, `staff`, `dest`, `r`, `late`, `at` (`back` stays null)
  - `out -> back`: `status`, `back` (required, 0..500), `at`, `late`
  - `out -> cancel`: `status`, `at`, `late` (`back` stays null)
  - `back`/`cancel` are final: only `late` and `at` may change.
- **read**: the officer or members of that gan. Query per gan, e.g. `where('month','==','2026-12')` or `where('start','>=',t)`. Collection-group queries are denied.
- **delete**: officer only.

Everything else is denied (other councils, other gans, listing councils/members/keys by non-officers).
