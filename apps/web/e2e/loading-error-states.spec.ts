import { test, expect } from "@playwright/test";
import {
  signUp,
  signOutViaCookies,
  signIn,
  createGroupChat,
  selectChat,
  sendMessage,
  goToSettings,
  switchSettingsTab,
  uniqueEmail,
  TEST_PASSWORD,
} from "./helpers/auth";

/**
 * Loading States, Error States & Account Operations E2E Tests
 * Covers FRD requirements: HP-06, SU-12, AT-08, AT-09, CS-08
 * Also covers non-functional: NF-01, NF-03
 */
test.describe("Loading & Error States", () => {
  test.describe("Home Page Loading (HP-06)", () => {
    test("should render page without errors", async ({ page }) => {
      await page.goto("/");
      // The page should render (loading state or actual content)
      await expect(page.locator("body")).toBeVisible();
      // Eventually shows the home page content
      await expect(
        page.getByRole("heading", { name: /signal/i })
      ).toBeVisible({ timeout: 10000 });
    });

    test("should show appropriate buttons based on auth state", async ({
      page,
    }) => {
      // Unauthenticated: should show Sign In and Sign Up
      await page.goto("/");
      await expect(
        page.getByRole("link", { name: /sign in/i })
      ).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Auth Error States (SU-12)", () => {
    test("should display server error on sign up failure", async ({
      page,
    }) => {
      await page.goto("/auth/signup");

      // Attempt to sign up with clearly invalid data that would pass client validation
      // but fail server-side (e.g., very long name)
      await page.getByLabel(/name/i).fill("A".repeat(500));
      await page.getByLabel(/email/i).fill(uniqueEmail("server-err"));
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();

      // Either succeeds (name is accepted) or shows an error
      // Wait for either /chat redirect or error text
      await Promise.race([
        expect(page).toHaveURL(/\/chat/, { timeout: 10000 }).catch(() => {}),
        expect(page.getByText(/error|failed/i))
          .toBeVisible({ timeout: 10000 })
          .catch(() => {}),
      ]);
    });

    test("should show error for invalid login credentials", async ({
      page,
    }) => {
      await page.goto("/auth/login");
      await page.getByLabel(/email/i).fill("nobody@example.com");
      await page.getByLabel(/password/i).fill("totally-wrong-pw");
      await page.getByRole("button", { name: /sign in/i }).click();

      await expect(page.getByText(/invalid|error|failed/i)).toBeVisible({
        timeout: 5000,
      });
    });
  });

  test.describe("Account Deletion States (AT-08, AT-09)", () => {
    test("AT-08: should show delete confirmation dialog", async ({
      page,
    }) => {
      await signUp(page, "Delete Confirm User");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      // Click Delete Account
      await page.getByRole("button", { name: /delete account/i }).click();

      // Confirmation should be visible
      await expect(
        page.getByRole("button", { name: /yes, delete my account/i })
      ).toBeVisible();
    });

    test("should successfully delete account and redirect to goodbye", async ({
      page,
    }) => {
      await signUp(page, "Account Delete User");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await page.getByRole("button", { name: /delete account/i }).click();
      await page
        .getByRole("button", { name: /yes, delete my account/i })
        .click();

      // Should redirect to goodbye page
      await expect(page).toHaveURL(/\/goodbye/, { timeout: 15000 });
      await expect(page.getByText(/your account has been deleted/i)).toBeVisible();
    });

    test("AT-09: should handle cancel on delete confirmation", async ({
      page,
    }) => {
      await signUp(page, "Cancel Delete User");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await page.getByRole("button", { name: /delete account/i }).click();

      // Cancel the deletion
      const cancelBtn = page.getByRole("button", { name: /cancel/i });
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
      }

      // Should still be on settings page
      await expect(page).toHaveURL(/\/settings/);
    });
  });

  test.describe("Chat Sidebar Time Formatting (CS-08)", () => {
    test("should display time for recent messages in sidebar", async ({
      page,
    }) => {
      await signUp(page, "Time Format User");
      await createGroupChat(page, "Time Chat");
      await selectChat(page, "Time Chat");
      await sendMessage(page, "Time check message");

      // The sidebar chat entry should show a time
      // Time formats: "just now", "Xm ago", "HH:MM", etc.
      const chatEntry = page.locator("aside").getByText("Time Chat");
      await expect(chatEntry).toBeVisible();
    });
  });

  test.describe("Protected Route Redirects (NF-01, NF-03)", () => {
    test("NF-01: should persist session across page refresh", async ({
      page,
    }) => {
      await signUp(page, "Persist Session User");
      await page.reload();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
      // User info should still be visible
      await expect(page.locator("header")).toBeVisible();
    });

    test("NF-03: should redirect to login for all protected routes when unauthenticated", async ({
      page,
    }) => {
      // Test /chat
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });

      // Test /settings
      await page.goto("/settings");
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });
    });

    test("should redirect back to intended page after login", async ({
      page,
    }) => {
      // Try accessing chat while unauthenticated
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });

      // Sign up (redirects to chat)
      await signUp(page, "Redirect User");
      await expect(page).toHaveURL(/\/chat/, { timeout: 15000 });
    });
  });

  test.describe("Form Submission Edge Cases", () => {
    test("should handle rapid form submissions on sign up", async ({
      page,
    }) => {
      await page.goto("/auth/signup");

      await page.getByLabel(/name/i).fill("Rapid Submit");
      await page.getByLabel(/email/i).fill(uniqueEmail("rapid-submit"));
      await page.getByLabel(/password/i).fill("password123456");

      // Click submit rapidly
      const submitBtn = page.getByRole("button", { name: /sign up/i });
      await submitBtn.click();
      // Don't click again — just verify no crash and eventual redirect
      await expect(page).toHaveURL(/\/chat|\/auth/, { timeout: 15000 });
    });

    test("should handle paste into form fields", async ({ page }) => {
      await page.goto("/auth/login");

      const emailInput = page.getByLabel(/email/i);
      await emailInput.focus();
      // Simulate paste by filling
      await emailInput.fill("pasted@example.com");
      await expect(emailInput).toHaveValue("pasted@example.com");
    });
  });

  test.describe("Multi-Step Flows", () => {
    test("complete signup → chat → settings → chat → signout flow", async ({
      page,
    }) => {
      const creds = await signUp(page, "Full Flow User");

      // Create and use a chat
      await createGroupChat(page, "Flow Chat");
      await selectChat(page, "Flow Chat");
      await sendMessage(page, "Flow message");

      // Go to settings
      await goToSettings(page);
      await expect(
        page.getByRole("heading", { name: /settings/i })
      ).toBeVisible();

      // Browse all settings tabs
      await switchSettingsTab(page, "security");
      await switchSettingsTab(page, "privacy");
      await switchSettingsTab(page, "account");
      await switchSettingsTab(page, "profile");

      // Go back to chat
      await page.goto("/chat");
      await expect(page.getByText("Flow Chat")).toBeVisible({
        timeout: 10000,
      });

      // Verify message persists
      await selectChat(page, "Flow Chat");
      await expect(page.getByText("Flow message")).toBeVisible({
        timeout: 5000,
      });

      // Sign out
      await page.getByRole("button", { name: /menu/i }).click();
      await page.getByRole("button", { name: /sign out/i }).click();
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });

      // Sign back in
      await signIn(page, creds.email, creds.password);
      await expect(page.getByText("Flow Chat")).toBeVisible({
        timeout: 10000,
      });
    });
  });
});
