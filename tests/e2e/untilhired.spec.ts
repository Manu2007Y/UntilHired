import { expect, test, type Page } from "@playwright/test";

const PRACTICE_URL = "/practice/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

async function loginAsTestUser(page: Page) {
  await page.goto("/");
  await page.locator("#username-input").fill("  Test_User  ");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Telangana Special").first()).toBeVisible({
    timeout: 15000,
  });
}

test.describe("UntilHired E2E", () => {
  test("shows error on unknown username login", async ({ page }) => {
    await page.goto("/");
    await page.locator("#username-input").fill("unknown_person_xyz");
    await page.getByRole("button", { name: "Continue" }).click();

    const alert = page.getByRole("alert").filter({ hasText: "Username does not exist" });
    await expect(alert).toBeVisible();
  });

  test("practice screen does not include answer or explanation in network response before clicking an option, and rapid double-tap saves only one attempt", async ({
    page,
  }) => {
    await loginAsTestUser(page);

    const preAnswerResponses: string[] = [];
    let recordingPreAnswer = true;

    page.on("response", async (res) => {
      if (!recordingPreAnswer) return;
      const url = res.url();
      if (!url.includes("localhost:3000")) return;
      const contentType = res.headers()["content-type"] ?? "";
      if (
        contentType.includes("text/x-component") ||
        contentType.includes("application/json") ||
        contentType.includes("text/html")
      ) {
        try {
          preAnswerResponses.push(await res.text());
        } catch {
          // ignore streaming/aborted bodies
        }
      }
    });

    await page.goto(PRACTICE_URL);
    await expect(
      page.getByText("Which river flows through Hyderabad?")
    ).toBeVisible({ timeout: 15000 });

    // Confirm secret explanation & source line are not in any network response yet
    recordingPreAnswer = false;
    const combinedPreBody = preAnswerResponses.join("\n");
    expect(combinedPreBody).not.toContain(
      "SECRET_EXPLANATION_Musi_River_Flows_Through_Hyderabad"
    );
    expect(combinedPreBody).not.toContain("SECRET_SOURCE_LINE_Hyd_Musi");

    // Also confirm not visible in DOM before clicking
    await expect(
      page.getByText("SECRET_EXPLANATION_Musi_River_Flows_Through_Hyderabad")
    ).toHaveCount(0);

    // Track submitAnswerAction POST requests during rapid double-tap
    let submitPostCount = 0;
    page.on("request", (req) => {
      if (
        req.method() === "POST" &&
        req.headers()["next-action"] &&
        req.postData()?.includes("cccccccc-cccc-4ccc-8ccc-cccccccccccc")
      ) {
        submitPostCount += 1;
      }
    });

    const optionA = page.getByRole("button", { name: /Musi/i });
    await optionA.dblclick();

    await expect(
      page.getByText("SECRET_EXPLANATION_Musi_River_Flows_Through_Hyderabad")
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("SECRET_SOURCE_LINE_Hyd_Musi")).toBeVisible();

    // Only one submitAnswerAction call should have been sent (submitting guard + server idempotency)
    expect(submitPostCount).toBe(1);

    // Leaderboard should show 1 Solved (not 2)
    await page.goto("/leaderboard");
    const podiumCard = page.locator("div", { hasText: "You (Test User)" }).first();
    await expect(podiumCard).toBeVisible({ timeout: 15000 });
    await expect(podiumCard).toContainText("1 Solved");
  });

  test("reset clears displayed answers without changing leaderboard count", async ({
    page,
  }) => {
    await loginAsTestUser(page);

    // Ensure at least 1 question is solved on leaderboard
    await page.goto(PRACTICE_URL);
    await expect(
      page.getByText("Question 1 of 2").or(page.getByText("Question 2 of 2"))
    ).toBeVisible({ timeout: 15000 });

    // If Q1 isn't answered yet (e.g. if run standalone), answer it first
    const q1Text = page.getByText("Which river flows through Hyderabad?");
    if (await q1Text.isVisible()) {
      const optA = page.getByRole("button", { name: /Musi/i });
      if (await optA.isEnabled()) {
        await optA.click();
        await expect(
          page.getByText("SECRET_EXPLANATION_Musi_River_Flows_Through_Hyderabad")
        ).toBeVisible({ timeout: 10000 });
      }
    }

    // Open Reset modal and confirm
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(
      page.getByRole("dialog", { name: "Reset this practice set?" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Reset Answers" }).click();

    // Should reset back to Question 1 of 2 with explanation hidden and options enabled
    await expect(page.getByText("Question 1 of 2")).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByText("SECRET_EXPLANATION_Musi_River_Flows_Through_Hyderabad")
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Musi/i })).toBeEnabled();

    // Leaderboard solved count must still be 1, and tapping user opens category breakdown
    await page.goto("/leaderboard");
    const podiumCard = page.getByRole("button", { name: /You \(Test User\)/i });
    await expect(podiumCard).toBeVisible({ timeout: 15000 });
    await expect(podiumCard).toContainText("1 Solved");

    await podiumCard.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Telangana Special");
    await expect(dialog).toContainText("1 / 2");
    await expect(dialog).toContainText("100% acc");
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("360 px mobile layout has no horizontal overflow in light and dark modes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await loginAsTestUser(page);

    const assertNoOverflow = async () => {
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    };

    // Top bar must not show language toggle, and light mode is default
    await expect(
      page.getByRole("group", { name: "Select question language" })
    ).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // Light mode check on Profile, Home, and Leaderboard
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText("Question Language")).toBeVisible();
    await expect(page.getByRole("button", { name: "System" })).toHaveCount(0);
    await page.getByRole("button", { name: "Light" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await assertNoOverflow();

    await page.goto("/");
    await expect(page.getByText("Telangana Special").first()).toBeVisible({
      timeout: 15000,
    });
    await assertNoOverflow();

    await page.goto("/leaderboard");
    await expect(
      page.getByRole("heading", { name: "Leaderboard" })
    ).toBeVisible({ timeout: 15000 });
    await assertNoOverflow();

    // Dark mode check
    await page.goto("/profile");
    await page.getByRole("button", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await assertNoOverflow();

    await page.goto("/");
    await expect(page.getByText("Telangana Special").first()).toBeVisible({
      timeout: 15000,
    });
    await assertNoOverflow();

    await page.goto(PRACTICE_URL);
    await expect(
      page.getByText("Which river flows through Hyderabad?")
    ).toBeVisible({ timeout: 15000 });
    await assertNoOverflow();
  });
});
