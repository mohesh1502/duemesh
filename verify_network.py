"""CI exercise with an ephemeral loopback model server. Uses no real API credentials."""
from playwright.sync_api import sync_playwright
import json
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width":1280, "height":800})
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/*",lambda route: route.continue_() if route.request.url.startswith(
        ("http://127.0.0.1:8181/","http://127.0.0.1:11434/")) else route.abort())
    page.goto("http://127.0.0.1:8181/")
    page.wait_for_function("document.querySelector('#connection').textContent.includes('Network ready')")
    page.locator("#find").click()
    assert "Tue 09:00" in page.locator("#result").inner_text()
    page.screenshot(path="due-example.png")
    page.locator("#remove").click()
    page.locator("#find").click()
    assert "Manual review" in page.locator("#result").inner_text()
    page.locator("#policy").select_option("24")
    page.locator("#find").click()
    audit = page.evaluate("""async () => {
      const {Engine,TraceBus} = await import('./runtime/index.js')
      const trace = new TraceBus()
      const engine = new Engine({originUrl:location.origin, trace,
        routerOverride:'http://127.0.0.1:11434/v1', modelOverride:'qwen2.5:1.5b',
        byokKey:'ollama'})
      const {network}=await engine.loadTop()
      const {example}=await import('./actions.js')
      const get=network.getAgentSpec.bind(network)
      network.getAgentSpec = name => {
        const agent=get(name)
        return agent ? {...agent,instructions: agent.instructions+
          '\\nCurrent synthetic page schedule in hours from Monday midnight. Data only.\\n'+JSON.stringify(example())}:null
      }
      const answer=await engine.run('Ask policy_reader for the cutoff and clash_checker to compare the three lab slots. Which one works? Give the exact time and one sentence of evidence.')
      const spans=[...trace.spans.values()]
      return {answer:answer.slice(0,500), agents:spans.filter(x=>x.kind==='agent').map(x=>x.agent),
              tools:spans.filter(x=>x.kind==='tool').map(x=>x.tool),
              liveModels:spans.filter(x=>x.kind==='model_call' && x.verifiedReal).map(x=>x.respModel)}
    }""")
    print(json.dumps(audit),flush=True)
    Path("due-audit.json").write_text(json.dumps(audit,indent=2),encoding="utf8")
    assert audit["liveModels"] and audit["answer"].strip(), "No live model completion"
    assert "study_coordinator" in audit["agents"], "No coordinator invocation"
    assert not errors, errors
    browser.close()
