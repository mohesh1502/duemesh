# DueMesh · Open Agentic Web

**Draft** — A student has a lab clash. The syllabus permits a grace period, the lab calendar has three openings and only one fits the student's tutorial schedule. Show which constraint ruled each time in or out. Remove the policy and the assistant must defer to the adviser.

Try the [live timetable](https://mohesh1502.github.io/duemesh/). Choose Find a slot. Tuesday at 09:00 fits. Remove the policy to trigger manual review. Restore the policy and turn off the tutorial to see Monday move into first place. Every input is synthetic. No bookings or deadline changes occur.

## Run and inspect

Run `node --test test.mjs` and `python -m http.server 8080 --bind 127.0.0.1`. Open http://127.0.0.1:8080/. The schedule checker works without a provider. It tests fixed, complete sessions using hours since Monday midnight. An invalid interval or missing policy returns manual review.

The [manifest](agent-manifest.json) points to a [three-agent network](duemesh.network.json). A study coordinator delegates to a policy reader and a clash checker. The read-only actions in `actions.js` share current page state with the scheduling code. Cross-site peers are disabled. To test model inference, expand the assistant and configure your own supported provider on an isolated local copy. Use fictional prompts only. Your provider receives prompts and schedule data and may charge for use. Never put credentials in a URL or repository.

An isolated GitHub-hosted run used Qwen 2.5 1.5B through the browser runtime and reached both specialist agents. That run generated nonexistent sessions. In response, `guard.mjs` binds model proposals to explicit slot IDs, verifies them with the solver and renders only current timetable evidence. Invalid output is labeled and discarded. A schedule change during inference requires another check. The hosted browser test now verifies the final suggested time. Cross-site interoperability and full conformance remain unverified. No university systems are connected.

## Credits

The static browser modules under `runtime/` are redistributed from the [Cognizant Agentic Web 0.1.0 example](https://github.com/cognizant-ai-labs/agentic-web/tree/0.1.0/examples/pizza_restaurant_agentified/runtime) under the [Apache 2.0 license](RUNTIME-LICENSE.txt). The optional non-static LangChain bundle is omitted. The network, task, interface and example data are specific to DueMesh. Gemini Neon High assisted with design and Codex assisted with implementation and testing.
