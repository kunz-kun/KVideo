# EdgeOne Makers test deployment

Use a separate **free** project and custom test hostname. Keep the existing
Vercel deployment and production DNS unchanged until mainland-network tests
confirm the new host is better.

## Configuration

The root `edgeone.json` selects the supported Node.js 22 build environment and
sets the non-secret `NEXT_PUBLIC_KVIDEO_MANAGED_PROVIDER=edgeone` build marker.
Set this same variable in the EdgeOne project environment for all runtime routes.
It prevents the managed deployment from enabling external media proxy, hotlink
forwarding or IPTV relay. Do not remove this restriction.

- Framework: Next.js (App Router); root: repository root.
- Install/build: use `edgeone.json`; keep automatic Next.js output detection
  (not a static export).
- Region: global (excluding Chinese mainland) if the custom domain is not
  ICP-filed. If the domain is appropriately filed and the content is eligible,
  consider mainland acceleration only after the provider approves it.
- Configure the same *kind* of authentication and approved metadata/source
  settings as the existing installation. Create a separate test password.
  Do not commit credentials and do not connect the production user-data database
  until migration is explicitly approved.
- Keep external media direct and only configure sources you are authorized to use.
  Free-tier resource limits and content policies apply.

Use the official CLI for a direct upload from a checked-out test branch, or the
dashboard to select that branch for a preview deployment. Authentication is
required. See https://pages.edgeone.ai/document/edgeone-cli and
https://pages.edgeone.ai/document/framework-nextjs.

## Smoke and performance checks

1. Test `/api/auth/session` (private, no-store), `/api/douban/tags?type=movie`,
   `/api/douban/recommend?type=movie`, real poster loading and category changes.
2. Verify `/api/proxy` refuses requests and IPTV is not available on the managed host.
3. Verify incremental search results, the detail request and actual playback of
   an authorized test asset on desktop and mobile, including Safari.
4. Verify changing sources, episode navigation, manual retries, and sign-in.
5. Bind an available separate test hostname using the provider's supplied DNS
   record; do not replace the production hostname.
6. Compare at least five uncached runs per carrier (China Mobile, Telecom,
   Unicom), then warm loads. Record DNS/TLS/TTFB, first usable home cards,
   first search result, detail latency, and time to decoded video first frame.
   Test the same source/episode at similar times on both platforms.
7. Only consider switching production DNS once the test host passes functionality,
   privacy and policy checks and shows a repeatable improvement.
