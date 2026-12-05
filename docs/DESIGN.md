# moatza-tiyulim design notes (working doc)

Base: copy of gan-tiyulim/gan-trips (static Hebrew RTL PWA). NEVER push to gan-trips. Push to github.com/eilonosher/moatza-tiyulim (PR). No Pages, nothing live.

## Roles / links
- קב"ט (officer): `#k=<b64 council cfg>`; code chosen at council creation (sha256('moatza:'+salt+':'+code), salt = council seed ks).
  council cfg {k:name, phone, p, ks(seed), gr(grace min, default 15), s(server, default https://ntfy.sh/), mode:'ntfy'|'fb', fb?:webconfig, gans:[{id,n,m,ph,c(plain 6-digit manager code),u}], u}
- gan link `#c=<b64 gan cfg>` {gan,mgr,phone,ch,remind,teachers,id,ks,kn,gr,p(hash salt id),kp(council hash),s,o:1 if officer-issued,pm,u}
  topics derived: data `mzg<id>`, manager alerts `mzm<id>`, council alerts `mzk<ks>`, teacher alerts per device LS 'tt' = `mzt<rand>`
- merge rule: incoming officer link (o:1) with same id as cached -> keep cached teachers/remind/ch, and cached p if cached.pm. Link applies only if u >= cached.u.
- manager save drops `o`.
- empty hash -> LS 'area' ('k'|'g'); welcome screen if no config (paste link / create council).
- Unlock gan setup/board with manager code OR council code. Board remembers key in LS (dashKey/kKey), setup needs session.

## Events (data topic) {v:1,k:out|upd|back|cancel,id,by,dest,kids,staff,start,eta,r,at,back}
- boardState: back/cancel final; out/upd give fields; latest r by at.

## Alerts via ntfy scheduled messages (POST https://ntfy.sh/ JSON {topic,sequence_id,title,message,click,delay,priority,tags})
- teacher topic at r (only if she enabled alerts), manager + council at r+gr. sid = `${tripId}-t|m|k`.
- upd -> re-POST same sid. back/cancel -> DELETE /topic/sid if not due yet, else POST same sid "✅ חזרו" (updates notification).
- fewer kids back -> immediate to manager+council (sid id-x).
- outbox: one item per key (tp/sid); updates keep `tried` so no resend within RECHECK (15 s) of a possibly in-flight send; nonce n to avoid dropping an update made while in flight; `ever` flag: untried-never-sent sched + cancel -> just drop.
- delay must be >=10s: if due <= now+10s -> send without delay.
- click: teacher -> gan link; manager -> gan link&dash; officer -> base url (LS).

## Boards
- manager board: her gan only (as gan-trips) + subscribe card. Council board: one multi-topic poll `t1,t2/json?poll=1&since=12h` (verified works), row per gan, late/missing first in red, expand details, counts. Keep "only last 12 hours, no history" msg (ntfy mode).
- Firebase mode: history + reports per gan & month, stats dashboards.

## ntfy facts measured (2026-12-04)
- headers: ratelimit-policy "requests";q=60;w=300 and "messages";q=250;w=86400; `ratelimit: "messages";r=..`
- multi-topic poll OK; sched=1 returns pending scheduled; DELETE leaves a `message_delete` event in poll; CORS * incl DELETE.
- Devin VM egress IP 140.232.64.4 shared -> quota nearly used; live tests must check quota and skip.
- child session 91bbcab3821d4c91bc60fad22bb6cbdc measures limits -> report.

## A11y
labels for= inputs, aria-hidden svgs, focus-visible outline, reduced motion, contrast (darken gradients), toast role=status, tap targets >=44px, axe-core in tests.

## Tests
- tests/offline (Playwright phone emulation, ntfy mocked in-memory via context.route), CI workflow.
- tests/live real ntfy (frugal, quota check).
- Firebase: emulator tests + rules tests (see eilonosher/carpool).

## Deliverables
repo PR, test results, phone screenshots (officer setup, council board, manager board, teacher screens), silent Hebrew-captioned guide video MP4 (Playwright recording + ffmpeg, phone-framed), Hebrew summary + limits.

## Updates from user (2026-12-04 14:10)
- Repo is github.com/eilonosher/moatza-tiyulim (has 'Initial commit' with README.md on main). Work on branch, open PR.
- TWO storage modes behind one data layer, chosen once in officer setup: (a) ntfy (no DB, 12h); (b) Firebase (user's own project; Firestore+Auth) with history/reports per gan & month. Test fb mode on emulators only (firebase-tools + java installed; carpool uses ports auth 9099 / firestore 8085, `firebase emulators:start --only auth,firestore --project demo-moatza`). firestore.rules isolating gans/roles + rules tests (@firebase/rules-unit-testing). NEVER create/deploy real Firebase project. README section: what user must do (create project, paste web config).
- Firebase SDK: CDN ESM https://www.gstatic.com/firebasejs/10.12.2/firebase-{app,auth,firestore}.js loaded via dynamic import only in fb mode; tests route gstatic -> node_modules/firebase/firebase-*.js.
- fb data model: councils/{cid} {name, officer(uid), grace, phone, mk?}; councils/{cid}/secrets/s {mk (manager-key per gan map?), ...}; councils/{cid}/gans/{gid} {name,mgr,phone}; gans/{gid}/secrets/s {tk teacherKey, mk managerKey} (only officer reads); councils/{cid}/members/{uid} {role:officer|manager|teacher, gan, key} create allowed iff key matches secret via get(); trips councils/{cid}/gans/{gid}/trips/{tripId} {by,dest,kids,staff,start,eta,r,status,back,at,month,uid}. Teacher: create/update own trips in her gan; manager: read her gan; officer: read all. Alerts still via ntfy scheduled messages in both modes.
- Dashboards for officer: live council board, per-gan board, late/missing board, and (fb) history/stats: trips per gan, late returns, by month. Simple & bright.
- Think like a קב"ט: fear = group out with no one knowing, missing children, late returns, accountability after incident (fb history/log), one-glance picture, zero staff training. Wording around that.
- Deliverables add: silent guide video MP4 (no narration, no guide-video MCP), Hebrew on-screen captions, phone-framed, officer flow (setup, add gans, send links, dashboards, late alert) via Playwright recordVideo + ffmpeg. One-page Hebrew pitch (self-contained HTML/PDF with real screenshots: problem, 3 steps, what officer sees, privacy, cost/no maintenance).
- Everything tested; nothing live.
- child a3ac7b9413d64b11a9b31ccd37c5e126: firestore.rules + tests/rules on branch devin/firestore-rules (PR base devin/council-app)
- ntfy measurement report saved: docs/ntfy-capacity.md (DELETE preflight OPTIONS costs a request; POST text/plain no preflight)
