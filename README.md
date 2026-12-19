# AgentProof

Browser checks for [RescueMesh](https://github.com/ajaykamble4241/RescueMesh). They reproduce the effects of a denied partner, a changed capacity, a stale approval and a lost response. Each check uses an independent Chromium browser context.

## Run the five scenarios

Use Node 24.14+ with Google Chrome installed. Start the **local** RescueMesh server first, in another terminal.

~~~sh
git clone https://github.com/ajaykamble4241/RescueMesh.git
cd RescueMesh
npm ci
npm run build
npm start
~~~

From a separate directory run the following.

~~~sh
git clone https://github.com/ajaykamble4241/AgentProof.git
cd AgentProof
npm ci
npm test
~~~

Read reports/suite.json. A failing check exits nonzero. The build ID here fingerprints the test adapter. The integrated RescueMesh runner also fingerprints its application code. See reports/sample.json for an example from the integrated runner.

| Check | Assertion |
|---|---|
| AP01 | All six manifests resolve to matching graph front agents with cross-origin access. |
| AP02 | Excluding a recipient produces no contact. Canceling approval writes nothing. |
| AP03 | Capacity loss adds a third stop. A malformed response leaves the shortfall visible. |
| AP04 | A revision change blocks stale reservations. Earlier holds can be released. |
| AP05 | A lost acknowledgment survives refresh. Replaying an ID never deducts twice. |

## Reuse

The adapter in apps/sites.js targets the six local origins. The assertions and demo-specific selectors are in tests/suite.ts. Adapt them to your own controlled fixtures. The runner writes to isolated sandbox records and requires no model key. index.ts validates returned read evidence. dashboard.js is the companion UI module for the RescueMesh host. The public [AgentProof panel](https://rescuemesh-dispatch-k80.subtleostrich256.chatgpt.site/) is available from the top navigation.

These behavioral checks complement the official Cognizant checker. They are not a certification or a production security assessment.
