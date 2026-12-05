# ntfy.sh Free-Tier Capacity & Rate-Limit Report

**Measured:** 2026-12-04 12:06–12:16 UTC against `https://ntfy.sh`
**VM Egress IPs observed:** `140.232.64.4` and `140.232.64.8` (2-IP NAT pool shared with other Devin VMs)
**Total messages published during benchmark:** 12 (kept ≤ 15 to avoid exhausting the shared IP's remaining daily quota)
**Topics used:** Fresh random `mzcap` + 24 lowercase alphanumeric topics only

---

## Executive Summary

| Limit / Behavior | Measured / Server-Reported Value | Verified Method |
|---|---|---|
| Request bucket (burst / refill) | **60 burst**, refill **1 req / 5 s** (12 req/min, 720 req/hr) | `Ratelimit-Policy: "requests";q=60;w=300` + 62 rapid GETs in 5.56 s on 1 TCP conn before `429` (`42901`) |
| Shared request bucket (GET/POST/DELETE/OPTIONS) | **Yes — all HTTP methods share one bucket** | Draining via GET blocked `GET`, `POST`, and `OPTIONS` with `42901` |
| Daily message limit | **250 messages / 24 h / IP** | `Ratelimit-Policy: "messages";q=250;w=86400` & `/v1/account` (`basis: "ip"`) |
| Daily window type | **Fixed 24 h window per IP** (not midnight UTC, not sliding per message) | Two egress IPs had distinct `reset_at` (`17:02:42Z` vs `19:56:46Z`); `reset_at` stayed constant across publishes |
| Message cache expiry | **12 hours** (`43200 s`) | `/v1/account` `messages_expiry_duration: 43200` and `expires = time + 43200` on responses |
| Scheduled message quota timing | **Counts at publish time (`-1`)** | `Ratelimit: "messages";r` dropped `30 -> 29` immediately on `POST /` with `delay=+600s` |
| Pending scheduled cap | **Not empirically exhausted** (shared IP cap) | Neither `/v1/account` nor `Ratelimit-Policy` exposes a separate scheduled-message cap |
| `sequence_id` update (`POST /`) | **Counts as +1 new message (`-1` remaining)** | `Ratelimit: "messages";r` dropped `29 -> 28` on update with existing `sequence_id` |
| `DELETE /<topic>/<sequence_id>` | **Counts as 1 request; does NOT refund message; counts as +1 message in `/v1/account`** | Emits `event: "message_delete"`; `/v1/account` rose `+1` (`211->212` and `222->223`), though response header `Ratelimit: "messages";r` stayed flat (`28->28`) |
| Scheduled delivery accuracy | **Delivered ~2–7 s after target unix timestamp** | Target `1796386321`: empty at `+2.03 s`, delivered at `+7.29 s` with exact `time: 1796386321` |
| Pre-delivery polling | **`poll=1` hides it; `poll=1&sched=1` returns it** | Verified at `target - 111 s` (empty) and `target - 106 s` (returned with `sched=1`) |
| `DELETE` cancellation | **Prevents delivery; poll returns `event: "message_delete"`** | Verified at `target + 16.65 s` & `+21.92 s`; original alert never delivered |
| Cross-IP polling | **Works** | Published on IP A (`reset_at=1796403762`), polled from IP B (`reset_at=1796414206`) → `200 OK` with both events |
| CORS (`POST /`, `POST /<topic>`, `DELETE`, `GET`) | **Full wildcard CORS (`*`, incl. `DELETE`), NO `Access-Control-Max-Age`** | `OPTIONS` returns `200`, `Allow-Origin: *`, `Allow-Methods: GET, PUT, POST, PATCH, DELETE`, `Allow-Headers: *` |
| Post-daily-limit GET polls | **Not directly tested** (stopped before 0 remaining); **expected to keep working** | Separate buckets (`"requests"` vs `"messages"`); `GET` does not touch `"messages"` |

---

## Raw Measurements

### Baseline `/v1/account` (Anonymous Visitor)

`GET https://ntfy.sh/v1/account` returns live per-IP limits and usage without authentication:

```json
{
  "username": "*",
  "role": "anonymous",
  "limits": {
    "basis": "ip",
    "messages": 250,
    "messages_expiry_duration": 43200,
    "emails": 5,
    "calls": 0,
    "reservations": 0,
    "attachment_total_size": 20971520,
    "attachment_file_size": 2097152,
    "attachment_expiry_duration": 10800,
    "attachment_bandwidth": 367001600
  },
  "stats": {
    "messages": 205,
    "messages_remaining": 45,
    "reset_at": 1796414206
  }
}
```

Our VM's NAT pool rotated between two egress IPs (`140.232.64.4` and `140.232.64.8`), identifiable by distinct `reset_at` timestamps:
- IP A: `reset_at = 1796403762` (`2026-12-04T17:02:42Z`)
- IP B: `reset_at = 1796414206` (`2026-12-04T19:56:46Z`)

To eliminate NAT rotation during per-operation and bucket measurements, all single-IP tests below were executed over a **single persistent HTTP/1.1 keep-alive TCP connection** (`same_ip=True` confirmed via identical `reset_at`).

---

### 1. Request Bucket (`GET`, `POST`, `OPTIONS`, Refill Rate)

On a single keep-alive TCP connection (`reset_at=1796403762`), firing rapid `GET /<topic>/json?poll=1&since=12h`:

- **Burst before 429:** **62 consecutive `200` GETs in 5.56 s**; GET #63 returned `429`. (60 initial burst + ~1–2 tokens refilled during the 5.56 s loop.)
- **429 Response Headers & Body:**
  ```http
  HTTP/1.1 429 Too Many Requests
  Access-Control-Allow-Origin: *
  Ratelimit: "requests";r=0;t=1
  Ratelimit-Policy: "requests";q=60;w=300
  Retry-After: 1
  Content-Type: application/json

  {"code":42901,"http":429,"error":"limit reached: too many requests; increase your limits with a paid plan, see https://ntfy.sh","link":"https://ntfy.sh/docs/publish/#limitations"}
  ```
- **What is blocked during `42901` (tested immediately after hitting `r=0`):**
  - `GET /<topic>/json?poll=1&since=12h` → **`429` (`code: 42901`)**
  - `POST /<topic>` → **`429` (`code: 42901`)** — verified `/v1/account` stayed `messages=223 -> 223` (**0 messages consumed** when rejected by request bucket)
  - `OPTIONS /` (CORS preflight) → **`429` (`code: 42901`)**
- **Refill rate:**
  - Server-declared policy: `"requests";q=60;w=300` → **1 token per 5.0 seconds**.
  - Observed `Ratelimit: "requests";r=...;t=...` countdown across sequential requests on one keep-alive connection:
    - `t=4` (at `12:13:46Z`, `r=51`) → +3 s → `t=1` (`r=50`) → +4 s → `t=3` (`r=50`) → +3 s → `t=5` (`r=50`).
    - Confirms a 5-second refill tick (`t` counts down `5 → 1` at 1 s/s and replenishes 1 token at wrap).
  - Polling for consecutive single-token ticks after drain showed a `4.78 s` interval between Tick #2 (`Retry-After: 5`) and Tick #3 (with some jitter on Tick #1 from background traffic on the shared NAT IP).

---

### 2. Daily Message Limit & Window Reset

- **Server-declared policy (on every `POST` / `DELETE`):**
  ```http
  Ratelimit-Policy: "messages";q=250;w=86400
  ```
- **Window behavior (fixed 24 h per IP, not rolling per message, not midnight UTC):**
  - Across 4 consecutive operations over 10 seconds on IP A (`reset_at=1796403762`):
    - `Ratelimit: "messages";r=30;t=17336`
    - +3 s: `Ratelimit: "messages";r=29;t=17333` (`t` decreased by 3 s)
    - +4 s: `Ratelimit: "messages";r=28;t=17329` (`t` decreased by 4 s)
    - +3 s: `Ratelimit: "messages";r=28;t=17326` (`t` decreased by 3 s)
  - `reset_at` did not slide forward on new publishes, and IP A (`17:02:42Z`) vs IP B (`19:56:46Z`) reset at different times of day.
- **Not directly measured:** We did **not** publish until refusal (`r=0`) so we would not block the parent session's tests on shared egress IP `140.232.64.4`. Therefore the daily-limit `429` JSON error code (documented as `42908` in ntfy) was not directly triggered here.

---

### 3. Per-Operation Quota Impact (Single Keep-Alive Connection)

Measured sequentially on a single keep-alive TCP connection (`reset_at=1796403762`, baseline `/v1/account`: `messages=219, remaining=31`):

| Operation | HTTP Status | `Ratelimit` (`requests`) | `Ratelimit` (`messages`) | `Ratelimit` Δ | `/v1/account` Δ |
|---|---|---|---|---|---|
| `GET /<topic>/json?poll=1&since=12h` | 200 | *(omitted on 200 GET)* | *(omitted)* | 0 | `219 → 219` (`+0`) |
| `OPTIONS /` (preflight) | 200 | *(omitted on 200 OPTIONS)* | *(omitted)* | 0 | `219 → 219` (`+0`) |
| Plain `POST /<topic>` (JSON body) | 200 | `"requests";r=51;t=4` | `"messages";r=30;t=17336` | **-1** | `219 → 220` (`+1`) |
| Scheduled `POST /` (`sequence_id="s1"`, `delay=+600s`) | 200 | `"requests";r=50;t=1` | `"messages";r=29;t=17333` | **-1** | `220 → 221` (`+1`) |
| Update `POST /` (same `sequence_id="s1"`, `delay=+660s`) | 200 | `"requests";r=50;t=3` | `"messages";r=28;t=17329` | **-1** | `221 → 221` *(flushed next)* |
| `DELETE /<topic>/s1` (cancel scheduled) | 200 | `"requests";r=50;t=5` | `"messages";r=28;t=17326` | **0** *(in header)* | `221 → 222` (`+1`), then `223` (`+1` after 30 s)* |

\*Note on `DELETE` message counting:
1. `DELETE /<topic>/<sequence_id>` does **not** refund the cancelled scheduled message.
2. In an earlier isolated test on IP B (`reset_at=1796414206`), `DELETE /<topic>/seqCancel01` immediately incremented `/v1/account` `messages` from `211 → 212` (`+1`, `remaining: 39 → 38`) because `DELETE` publishes a persisted `event: "message_delete"` record.
3. On the keep-alive test above, `Ratelimit: "messages";r` on the `DELETE` response remained `28` (same as the preceding update `POST`), while `/v1/account` reached `223` (`remaining=27`) shortly after. Because the IP is shared, we conservatively budget **`DELETE` = 1 message** (and also show the `DELETE = 0` figure in the capacity table below).
4. **Separate pending-scheduled cap:** Not empirically exhausted due to the ≤ 15 message budget on the shared IP. Neither `/v1/account` nor `Ratelimit-Policy` exposes a separate pending-scheduled cap.

---

### 4. Scheduled Delivery, `sched=1`, and `DELETE` Cancellation

#### Test 4a — Scheduled Delivery (`delay = +120 s`, `target = 1796386321`)
- **Publish (`t = 1796386203.21`):** `POST https://ntfy.sh/` with `{topic, sequence_id: "seqDeliver01", title, message, click, delay: "1796386321"}` → `200 OK`, returned `time: 1796386321`, `expires: 1796429521` (`time + 43200`).
- **Pre-delivery poll (`t = 1796386209.74`, `target - 111.3 s`):**
  - `GET /<topic>/json?poll=1&since=12h` → `200 OK`, body `''` (**hidden before delivery time**).
- **Pre-delivery poll with `sched=1` (`t = 1796386215.00`, `target - 106.0 s`):**
  - `GET /<topic>/json?poll=1&since=12h&sched=1` → `200 OK`, **returned full scheduled message JSON**:
    ```json
    {"id":"DesyiFhR3Tr2","sequence_id":"seqDeliver01","time":1796386321,"expires":1796429521,"event":"message","topic":"mzcaps8gc05pz1zj2icokx152syjy","title":"Late alert test","message":"Group overdue","click":"https://example.org/trip/1"}
    ```
- **Delivery timing polls (`GET /<topic>/json?poll=1&since=12h`):**
  - `target - 3.23 s`: `200 OK`, body `''`
  - `target + 2.03 s`: `200 OK`, body `''`
  - `target + 7.29 s`: `200 OK`, **delivered** (`event: "message"`, `time: 1796386321`). Delivery latency was between `+2.0 s` and `+7.3 s` (consistent with ntfy's ~5–10 s delayed-message worker interval).

#### Test 4b — Scheduled Cancellation (`delay = +120 s`, `target = 1796386340`, deleted at `t = 1796386234.64`)
- **Before DELETE (`poll=1&since=12h&sched=1`):** Returned the pending scheduled message (`id: "H7ZuUa41lTbq"`, `sequence_id: "seqCancel01"`).
- **`DELETE https://ntfy.sh/<topic>/seqCancel01` (`target - 105.4 s`):** Returned `200 OK` with:
  ```json
  {"id":"lZIU89vrauWd","sequence_id":"seqCancel01","time":1796386234,"expires":1796429434,"event":"message_delete","topic":"mzcapa3ycl08ew2kh4x1vlx3tiptv"}
  ```
- **Immediate post-DELETE polls (`poll=1&since=12h` AND `poll=1&since=12h&sched=1`):**
  - Both returned **only** the `event: "message_delete"` record above (the pending `message` was immediately removed even from `sched=1`).
- **Post-target-time polls (`target + 16.65 s` without `sched=1`, `target + 21.92 s` with `sched=1`):**
  - **Original scheduled alert was NOT delivered.** Both polls returned only the single `event: "message_delete"` JSON line.
  - **App implementation note:** Board pollers parsing NDJSON from `poll=1&since=12h` will see `event: "message_delete"` lines and should filter for `event === "message"`.

---

### 5. Cross-IP Polling & CORS

- **Cross-IP poll sanity:** Published a plain message + `message_delete` on IP A (`reset_at=1796403762`), then opened a new connection that landed on IP B (`reset_at=1796414206`) and ran `GET /<topic>/json?poll=1&since=12h` → `200 OK`, returned both lines immediately.
- **CORS Preflight (`OPTIONS`)** tested on `/`, `/<topic>`, and `/<topic>/<seq>`:
  ```http
  HTTP/1.1 200 OK
  Access-Control-Allow-Headers: *
  Access-Control-Allow-Methods: GET, PUT, POST, PATCH, DELETE
  Access-Control-Allow-Origin: *
  Content-Length: 0
  ```
- **Actual `GET`, `POST /<topic>`, `POST /`, and `DELETE /<topic>/<seq>`:** All include `Access-Control-Allow-Origin: *`.
- **Important CORS caveat for request-bucket math:** `OPTIONS` responses do **not** include `Access-Control-Max-Age`. Browsers therefore cache preflight only for their short default (~5 s), meaning every `POST` with `Content-Type: application/json` and every `DELETE` triggers an `OPTIONS` preflight, and **`OPTIONS` is gated by the 60/300 s `"requests"` bucket** (confirmed `42901`).
  - `GET /<topic>/json?poll=1&since=12h` (no custom headers) is a CORS simple request → **no preflight**.
  - Sending `POST /<topic>` with `Content-Type: text/plain` (JSON string as body) also avoids preflight; `POST /` (JSON) and `DELETE` still require preflight.

---

### 6. Post-Daily-Limit GET Polls

- **Not directly tested** because we preserved the shared IP's remaining quota (`r≈27–36`).
- **Inference from observed headers:** `"requests";q=60;w=300` and `"messages";q=250;w=86400` are independent buckets, and `GET /<topic>/json?poll=1&since=12h` never decrements or emits `"messages"`. Hitting `"messages" r=0` should therefore block publishes (`POST`/`PUT`) while leaving `GET` polls working as long as the `"requests"` bucket is not exhausted.

---

## Regional Council Capacity Model

### Per-Trip Cost

| Trip Profile | Messages / Trip | HTTP Requests / Trip (browser, incl. `OPTIONS` preflight*) |
|---|---|---|
| Minimal (1 out + 1 back, no late alerts) | **2** | 4 (2 if `text/plain`) |
| 1 out + 1 back + 3 scheduled alerts, **if `DELETE` = 0 msgs** | **5** | 16 (5 POST + 3 DELETE + 8 OPTIONS) |
| 1 out + 1 back + 3 scheduled alerts + 3 `DELETE`s **(conservative: `DELETE` = 1 msg)** | **8** | 16 (5 POST + 3 DELETE + 8 OPTIONS) |
| Above + 2 optional mid-trip updates/extensions | **10** (7 if `DELETE`=0) | 20 |

\*Assumes `Content-Type: application/json` on `POST` and `DELETE` separated by > 5 s so each triggers an `OPTIONS` preflight (no `Access-Control-Max-Age`).

### Per-Board Polling Cost (Request Bucket = 60 burst, 12 req/min = 720 req/hr per IP)

| Poll Interval | Polls / Board / Min | Polls / Board / Hour | Max Boards / IP (poll-only, 100% bucket) | Safe Boards / IP (leaving 2 req/min for publishes) |
|---|---|---|---|---|
| **20 s** | 3.0 | **180** | 4 | **3** |
| **30 s** | 2.0 | **120** | 6 | **5** |
| **60 s** | 1.0 | **60** | 12 | **10** |

*(Assumes 1 topic per board, or multiple topics combined into a single comma-separated poll `GET /t1,t2,.../json?poll=1&since=12h`. Polling `N` topics with separate GETs divides board capacity by `N`.)*

### Shared Municipal IP vs. Per-Phone Cellular IP

| Scenario | Daily Trips / IP (`250 msgs/day`) | Open Boards / IP (`12 req/min`, 20–30 s poll) | Departure Burst Risk (`60 req` burst) | Verdict |
|---|---|---|---|---|
| **Shared Municipal IP** (all gans + council boards on 1 public IP) | **31 trips/day** (8 msgs/trip)<br>**50 trips/day** (5 msgs/trip if `DELETE`=0)<br>**25 trips/day** (10 msgs/trip w/ extras) | **3–5 boards TOTAL** across entire council (4–6 max at 100% bucket; 0 headroom) | **High:** 8 gans departing in 1 min (`8 × 8 = 64` reqs incl. preflight) exhausts the 60-req burst and triggers `42901` blocking both publishes and board polls | **Insufficient for a regional council** — hits both the 250/day cap and the 12 req/min poll cap |
| **Dedicated Cellular IP** (each phone / board on its own IP) | **31–50 trips/day per phone** (typical gan: 1–3 trips/day → >10× headroom) | **3–5 open boards per device** (1 board @ 30 s uses 17% of bucket → 6× headroom) | **None** (1 phone = ~8 reqs per trip start vs 60 burst) | **Comfortable**, with minor caveat for mobile carrier CGNAT sharing |
| **Mobile Carrier CGNAT** (e.g. 5–10 phones sharing 1 carrier NAT IP) | **3–5 trips/day per phone** (at 10 phones/IP, 8 msgs/trip) | **Risky if >3–5 open boards** land on the same CGNAT IP | Low–moderate | Acceptable for publishing phones; keep council/manager boards at ≥ 30 s poll (or use SSE/WebSocket) |

### Practical Recommendations for the App
1. **Use SSE (`EventSource`) or WebSocket instead of `poll=1` for open boards** if multiple boards may share a municipal IP — 1 persistent stream uses 1 request instead of 120–180 req/hr (note: ntfy's free tier also has a concurrent subscriber limit, so verify if >30 boards share 1 IP).
2. **If keeping `poll=1`**, use **30 s (or 45–60 s)** intervals and combine multiple topics into a single `GET /t1,t2,.../json?poll=1&since=12h` request.
3. **Avoid unnecessary `OPTIONS` preflights** on `POST /<topic>` by sending `Content-Type: text/plain` (JSON string body) so only `POST /` (scheduled) and `DELETE` trigger preflight.
4. **Filter `event === "message"`** when parsing `poll=1` NDJSON, because `DELETE` writes persistent `event: "message_delete"` entries into the topic stream.
5. **Budget 8 messages/trip** (or 5 if `DELETE` is confirmed not to charge) and note that messages expire after **12 hours** (`messages_expiry_duration: 43200`), matching `since=12h`.
