const { test, expect } = require("@playwright/test");
// Wait for the SPA to finish wiring before clicking (see e2e/app-ready.js): a
// click on #askFab before the listener exists is silently lost.
const { gotoReady } = require("./app-ready");

const SSE = (text) => `event: delta\ndata: ${JSON.stringify({ text })}\n\nevent: done\ndata: {}\n\n`;

async function openChat(page) {
  await page.locator("#askFab").click();

  // The panel is revealed by toggling [hidden], which restarts its 0.22s `rise` animation, and
  // isVisible() does NOT retry. Probing it in the same tick as the click can observe the panel
  // before layout settles, return false, skip the consent click, and leave #askInput hidden for the
  // rest of the test — on CI that showed as #askInput resolving to hidden 183 times across 90s.
  //
  // Both controls are always in the DOM (#askBody is merely [hidden]), so a combined locator
  // is a strict-mode violation. Wait for whichever one is actually rendered instead.
  await page.waitForFunction(() => {
    const rendered = (id) => {
      const el = document.getElementById(id);
      return !!el && el.getClientRects().length > 0;
    };
    return rendered("askAccept") || rendered("askInput");
  });

  const accept = page.locator("#askAccept");
  if (await accept.isVisible()) await accept.click();
  await page.locator("#askInput").waitFor({ state: "visible" });
}

async function ask(page, q) {
  await page.locator("#askInput").fill(q);
  await page.locator("#askInput").press("Enter");
}

test("REL-02: reaching the conversation cap reveals Start-new and recovers", async ({ page }) => {
  await gotoReady(page);
  await page.route("**/api/ask", (route) => route.fulfill({
    status: 400,
    contentType: "application/json",
    body: JSON.stringify({ error: "This conversation is too long. Please start a new one.", code: "too_long" }),
  }));

  await openChat(page);
  await ask(page, "hi");

  await expect(page.locator("#askNew")).toBeVisible({ timeout: 5000 });
  await expect(page.locator("#askInput")).toBeDisabled();
  await expect(page.locator("#askSend")).toBeDisabled();

  await page.unroute("**/api/ask");
  await page.route("**/api/ask", (route) => route.fulfill({
    status: 200,
    contentType: "text/event-stream",
    body: SSE("All set — ask away."),
  }));

  await page.locator("#askNew").click();
  await expect(page.locator("#askNew")).toBeHidden();
  await expect(page.locator("#askInput")).toBeEnabled();
  await expect(page.locator("#askInput")).toBeFocused();
  await expect(page.locator("#askLog .ask-msg")).toHaveCount(0);

  await ask(page, "what is T2201");
  await expect(page.locator("#askLog .ask-msg.bot")).toContainText("All set", { timeout: 5000 });
});

test("REL-02: starting a new conversation does not clear questionnaire/profile", async ({ page }) => {
  await gotoReady(page);
  // Enter the wizard and answer a question so questionnaire/profile state exists.
  await page.locator(".js-start").first().click();
  const question = page.locator("#wizard-question");
  await expect(question).toBeVisible();
  const questionBefore = await question.textContent();
  await page.locator(".opt").first().click();
  // The first step is single-answer, so it auto-advances; wait for the new
  // question rather than sleeping past the timer.
  await expect(question).not.toHaveText(questionBefore);
  // Snapshot the current questionnaire state (the wizard lives in #app; the chat
  // panel and #askLog live outside it, so a conversation reset must not touch this).
  const profileBefore = await question.textContent();
  // Reach the conversation cap, then start a new conversation.
  await page.route("**/api/ask", (r) => r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "This conversation is too long. Please start a new one.", code: "too_long" }) }));
  await openChat(page);
  await ask(page, "hi");
  await expect(page.locator("#askNew")).toBeVisible();
  await page.locator("#askNew").click();
  await expect(page.locator("#askNew")).toBeHidden();
  await expect(page.locator("#askLog .ask-msg")).toHaveCount(0); // chat cleared
  // Questionnaire/profile is untouched by the reset.
  await expect(question).toHaveText(profileBefore);
});

test("REL-03: a stalled assistant fetch times out and restores controls", async ({ page }) => {
  // 1.5 s, not 400 ms: on a slow runner the Stop button could appear and vanish
  // inside 400 ms, so asserting it was visible raced the timeout itself.
  await page.addInitScript(() => { window.__ASK_TIMEOUT_MS = 1500; });
  await gotoReady(page);
  await page.route("**/api/ask", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.abort().catch(() => {});
  });

  await openChat(page);
  await ask(page, "hi");
  await expect(page.locator("#askStop")).toBeVisible();

  await expect(page.locator("#askSend")).toBeVisible({ timeout: 5000 });
  await expect(page.locator("#askStop")).toBeHidden();
  await expect(page.locator("#askLog .ask-msg.err")).toContainText(/too long|try again/i);
  await expect(page.locator("#askLive")).not.toBeEmpty();
});

test("REL-03: the user can stop an in-progress response", async ({ page }) => {
  await gotoReady(page);
  await page.route("**/api/ask", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.abort().catch(() => {});
  });

  await openChat(page);
  await ask(page, "hi");
  await expect(page.locator("#askStop")).toBeVisible();
  await page.locator("#askStop").click();

  await expect(page.locator("#askSend")).toBeVisible({ timeout: 5000 });
  await expect(page.locator("#askStop")).toBeHidden();
  await expect(page.locator("#askLog .ask-msg.note, #askLog .ask-msg.err")).toContainText(/stopped/i);
  await expect(page.locator("#askLog .ask-msg.bot")).toHaveCount(0);
});

test("REL-03: no duplicate assistant requests while busy", async ({ page }) => {
  let count = 0;
  await gotoReady(page);
  await page.route("**/api/ask", async (route) => {
    count += 1;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.abort().catch(() => {});
  });

  await openChat(page);
  await ask(page, "hi");
  // Wait for the deterministic busy state instead of sleeping: #askStop replaces
  // #askSend while a request is in flight.
  await expect(page.locator("#askStop")).toBeVisible();
  await page.locator("#askInput").press("Enter");
  // The send handler starts its fetch synchronously, so a duplicate would already
  // have been counted by now.
  expect(count).toBe(1);
});

test("REL-03: feedback timeout preserves the message and allows one clean retry", async ({ page }) => {
  await page.addInitScript(() => { window.__FB_TIMEOUT_MS = 400; });
  await gotoReady(page);
  await page.route("**/api/feedback", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.abort().catch(() => {});
  });

  const message = "Please fix the AISH phone number.";
  await page.locator("#fb-msg").scrollIntoViewIfNeeded();
  await page.locator("#fb-msg").fill(message);
  await page.locator("#fb-send").click();

  await expect(page.locator("#fb-send")).toBeEnabled({ timeout: 2500 });
  await expect(page.locator("#fb-msg")).toHaveValue(message);
  await expect(page.locator("#fb-status")).toContainText(/timed out|try again/i);

  let retryCount = 0;
  await page.unroute("**/api/feedback");
  await page.route("**/api/feedback", (route) => {
    retryCount += 1;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.locator("#fb-send").click();
  await expect(page.locator("#fb-status")).toContainText(/thank/i, { timeout: 5000 });
  await expect(page.locator("#fb-msg")).toHaveValue("");
  expect(retryCount).toBe(1);
});

test("REL-02/03: accessible names and EN/FR copy", async ({ page }) => {
  await gotoReady(page);
  await expect(page.locator("#askStop")).toHaveAttribute("aria-label", "Stop response");

  await page.route("**/api/ask", (route) => route.fulfill({
    status: 400,
    contentType: "application/json",
    body: JSON.stringify({ error: "This conversation is too long. Please start a new one.", code: "too_long" }),
  }));
  await openChat(page);
  await ask(page, "hi");

  await expect(page.locator("#askNew")).toBeVisible({ timeout: 5000 });
  await expect(page.locator("#askNew")).toHaveAccessibleName("Start a new conversation");

  const response = await page.request.get("/i18n.js");
  expect(response.ok()).toBe(true);
  const i18nSource = await response.text();
  expect(i18nSource).toContain("Commencer une nouvelle conversation");
  expect(i18nSource).toContain("Réponse arrêtée");
});

test("both daily-limit responses use the selected language", async ({ page }) => {
  await gotoReady(page);
  await page.locator("#langBtn").click();
  await openChat(page);
  let streamed = false;
  await page.route("**/api/ask", route => streamed
    ? route.fulfill({
      status: 200, contentType: "text/event-stream",
      body: 'event: error\ndata: {"message":"English fallback","code":"daily_limit"}\n\n',
    })
    : route.fulfill({ status: 503, json: { error: "English fallback", code: "daily_limit" } }));
  const errors = page.locator("#askLog .ask-msg.err");
  await ask(page, "Un programme au Québec?");
  await expect(errors).toHaveCount(1);
  await expect(errors.last()).toContainText("L’assistant a atteint sa petite limite quotidienne");
  streamed = true;
  await ask(page, "Un programme au Manitoba?");
  await expect(errors).toHaveCount(2);
  await expect(errors.last()).toContainText("L’assistant a atteint sa petite limite quotidienne");
});

for (const lang of ["en", "fr"]) {
  test(`${lang}: an answer stopped at the length limit says the end is missing and stays in history`, async ({ page }) => {
    const bodies = [];
    await page.route("**/api/ask", route => {
      bodies.push(route.request().postDataJSON());
      const body = bodies.length === 1
        ? 'event: delta\ndata: {"text":"Partial."}\n\nevent: done\ndata: {"finish_reason":"length"}\n\n'
        : SSE("Complete.");
      return route.fulfill({ contentType: "text/event-stream", body });
    });
    await gotoReady(page);
    if (lang === "fr") await page.locator("#langBtn").click();
    await openChat(page);
    await ask(page, "First question");
    const note = lang === "fr"
      ? "Cette réponse était trop longue et la fin manque. Posez une question plus courte ou ouvrez la fiche du programme."
      : "This answer was too long, so the end is missing. Ask a smaller question, or open the program’s guide.";
    const partial = page.locator("#askLog .bot").last();
    await expect(partial).toHaveText("Partial.");
    await expect(partial.locator("+ .ask-msg")).toHaveText(note);
    await expect(page.locator("#askLive")).toContainText(note);
    await ask(page, "Next question");
    await expect(page.locator("#askLog .bot").last()).toHaveText("Complete.");
    await expect(partial.locator("xpath=..").getByText(note)).toHaveCount(1);
    expect(bodies[1].messages.map(m => m.content)).toEqual(["First question", "Partial.", "Next question"]);
  });
  for (const mode of ["error", "end without done", "network drop", "idle timeout", "stop"]) {
    test(`${lang}: ${mode} keeps released text and drops the incomplete turn from history`, async ({ page }) => {
      await page.addInitScript(({ mode, complete, delta }) => {
        const fetchReal = window.fetch.bind(window);
        window.__askRequests = [];
        // Only the timeout case may time out: a slow machine needs longer to click Stop.
        if (mode === "idle timeout") window.__ASK_TIMEOUT_MS = 1500;
        window.fetch = async (url, init) => {
          if (url !== "/api/ask") return fetchReal(url, init);
          const calls = window.__askRequests;
          calls.push(JSON.parse(init.body));
          if (calls.length !== 2) return new Response(complete);
          const encode = text => new TextEncoder().encode(text);
          return new Response(new ReadableStream({
            start(controller) {
              controller.enqueue(encode(delta));
              if (mode === "end without done") controller.close();
              else if (mode === "error") {
                controller.enqueue(encode('event: error\ndata: {"code":"busy"}\n\n'));
                controller.close();
              } else if (mode === "network drop") {
                // Let the test wait for the delta before simulating a read failure.
                window.__dropAsk = () => controller.error(new TypeError("Connection dropped"));
              } else {
                init.signal.addEventListener("abort", () => controller.error(init.signal.reason), { once: true });
              }
            },
          }));
        };
      }, { mode, complete: SSE("Complete."), delta: 'event: delta\ndata: {"text":"Partial."}\n\n' });
      await gotoReady(page);
      if (lang === "fr") await page.locator("#langBtn").click();
      await openChat(page);
      await ask(page, "First question");
      await expect(page.locator("#askLive")).toHaveText("Complete.");
      await ask(page, "Interrupted question");
      const partial = page.locator("#askLog .bot").last();
      await expect(partial).toHaveText("Partial.");
      if (mode === "stop") await page.locator("#askStop").click();
      if (mode === "network drop") await page.evaluate(() => window.__dropAsk());
      const message = mode === "stop"
        ? (lang === "fr" ? "Réponse arrêtée." : "Response stopped.")
        : (lang === "fr"
          ? "La réponse a été interrompue. Il peut manquer un détail important. Posez votre question de nouveau."
          : "The answer was cut short. It may be missing something important. Please ask again.");
      await expect(partial.locator("+ .ask-msg")).toHaveText(message);
      await expect(page.locator("#askLive")).toHaveText(message);
      await expect(page.locator("#askSend")).toBeVisible();
      await expect(page.locator("#askNew")).toBeHidden();
      await ask(page, "Next question");
      await expect(page.locator("#askLog .bot").last()).toHaveText("Complete.");
      expect(await page.evaluate(() => window.__askRequests.at(-1))).toEqual({ lang, messages: [
        { role: "user", content: "First question" },
        { role: "assistant", content: "Complete." },
        { role: "user", content: "Next question" },
      ] });
    });
  }
}

test("the privacy page shows the IP and log disclosures in both languages", async ({ page }) => {
  await gotoReady(page, "/?view=privacy");
  await expect(page.getByText(/We briefly use your IP address/)).toContainText("The server keeps short technical logs.");
  await page.locator("#langBtn").click();
  await expect(page.getByText(/Nous utilisons brièvement votre adresse IP/)).toContainText("Le serveur garde de courts journaux techniques.");
});
