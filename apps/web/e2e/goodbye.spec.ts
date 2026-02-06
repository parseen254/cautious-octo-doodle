import { test, expect } from "@playwright/test";
import {
  signUp,
  signIn,
  deleteAccount,
  signOutViaCookies,
  TEST_PASSWORD,
} from "./helpers/auth";

/**
 * Goodbye Page E2E Tests
 * Covers: GP-01 through GP-05 from the FRD
 * User Journey: UJ7 (Account Deletion)
 */
test.describe("Goodbye Page", () => {
  test.describe("Page Content", () => {
    test("should display success checkmark icon", async ({ page }) => {
      await page.goto("/goodbye");

      // Should have an SVG checkmark icon
      const checkIcon = page.locator("svg path[d*='5 13l4 4L19 7']");
      await expect(checkIcon).toBeVisible();
    });

    test("should display 'Account Deleted' heading", async ({ page }) => {
      await page.goto("/goodbye");
      await expect(
        page.getByRole("heading", { name: /account deleted/i })
      ).toBeVisible();
    });

    test("should display permanent deletion confirmation text", async ({
      page,
    }) => {
      await page.goto("/goodbye");
      await expect(
        page.getByText(/permanently deleted/i)
      ).toBeVisible();
    });

    test("should display farewell message", async ({ page }) => {
      await page.goto("/goodbye");
      await expect(
        page.getByText(/thank you for using our service/i)
      ).toBeVisible();
      await expect(page.getByText(/sorry to see you go/i)).toBeVisible();
    });

    test("should offer option to create new account", async ({ page }) => {
      await page.goto("/goodbye");
      await expect(
        page.getByText(/create a new account/i)
      ).toBeVisible();
    });

    test("should display 'Return to Home' link", async ({ page }) => {
      await page.goto("/goodbye");
      const returnLink = page.getByRole("link", { name: /return to home/i });
      await expect(returnLink).toBeVisible();
    });

    test("should navigate to home page when clicking 'Return to Home'", async ({
      page,
    }) => {
      await page.goto("/goodbye");
      await page.getByRole("link", { name: /return to home/i }).click();
      await expect(page).toHaveURL("/");
    });
  });

  test.describe("Post-Deletion Flow", () => {
    test("should reach goodbye page after account deletion", async ({
      page,
    }) => {
      await signUp(page, "Goodbye After Delete");
      await deleteAccount(page);

      await expect(page).toHaveURL(/\/goodbye/);
      await expect(
        page.getByRole("heading", { name: /account deleted/i })
      ).toBeVisible();
    });

    test("should not be able to sign in after deletion", async ({ page }) => {
      const creds = await signUp(page, "Goodbye No Signin");
      await deleteAccount(page);

      // Try signing in with deleted account credentials
      await page.goto("/auth/login");
      await page.getByLabel(/email/i).fill(creds.email);
      await page.getByLabel(/password/i).fill(creds.password);
      await page.getByRole("button", { name: /sign in/i }).click();

      // Should show error
      await expect(
        page.getByText(/invalid|error|failed|not found/i)
      ).toBeVisible({ timeout: 5000 });
    });

    test("should redirect to home and be able to sign up again", async ({
      page,
    }) => {
      await signUp(page, "Goodbye New Account");
      await deleteAccount(page);

      // Go to home
      await page.getByRole("link", { name: /return to home/i }).click();
      await expect(page).toHaveURL("/");

      // Should be able to sign up with a new account
      await expect(
        page.getByRole("link", { name: /sign up/i })
      ).toBeVisible();
    });
  });

  test.describe("Goodbye Page Accessibility", () => {
    test("should be accessible without authentication", async ({ page }) => {
      // Goodbye page should be publicly accessible
      await page.goto("/goodbye");
      await expect(page).toHaveURL(/\/goodbye/);
      await expect(
        page.getByRole("heading", { name: /account deleted/i })
      ).toBeVisible();
    });
  });
});
