import { test, expect } from "@playwright/test";
import { signUp, signOutViaCookies } from "./helpers/auth";

/**
 * Home Page E2E Tests
 * Covers: HP-01 through HP-07 from the FRD
 * User Journey: UJ11 (Home Page Experience)
 */
test.describe("Home Page", () => {
  test.describe("Unauthenticated Visitor", () => {
    test("should display app title and branding", async ({ page }) => {
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: /tanstack \+ convex chat/i })
      ).toBeVisible();
    });

    test("should display technology feature list", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByText(/tanstack start/i)).toBeVisible();
      await expect(page.getByText(/convex/i)).toBeVisible();
      await expect(page.getByText(/better auth/i)).toBeVisible();
      await expect(page.getByText(/tailwind css/i)).toBeVisible();
    });

    test("should show Sign In and Sign Up buttons when not authenticated", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /sign up/i })).toBeVisible();
    });

    test("should not show Go to Chat button when not authenticated", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(
        page.getByRole("link", { name: /go to chat/i })
      ).not.toBeVisible();
    });

    test("should show prompt to sign in", async ({ page }) => {
      await page.goto("/");
      await expect(
        page.getByText(/sign in to view your chats/i)
      ).toBeVisible();
    });

    test("should navigate to login page when clicking Sign In", async ({
      page,
    }) => {
      await page.goto("/");
      await page.getByRole("link", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/auth\/login/);
    });

    test("should navigate to signup page when clicking Sign Up", async ({
      page,
    }) => {
      await page.goto("/");
      await page.getByRole("link", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/auth\/signup/);
    });
  });

  test.describe("Authenticated Visitor", () => {
    test("should show Go to Chat button when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Home Auth User");
      await page.goto("/");
      await expect(
        page.getByRole("link", { name: /go to chat/i })
      ).toBeVisible();
    });

    test("should show chat count when authenticated", async ({ page }) => {
      await signUp(page, "Home Chat Count");
      await page.goto("/");
      // New user has 0 chats
      await expect(page.getByText(/you have \d+ chat/i)).toBeVisible({
        timeout: 10000,
      });
    });

    test("should navigate to chat page when clicking Go to Chat", async ({
      page,
    }) => {
      await signUp(page, "Home Nav User");
      await page.goto("/");
      await page.getByRole("link", { name: /go to chat/i }).click();
      await expect(page).toHaveURL(/\/chat/);
    });

    test("should not show Sign In/Sign Up buttons when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Home No Auth Btns");
      await page.goto("/");
      await expect(
        page.getByRole("link", { name: /^sign in$/i })
      ).not.toBeVisible();
      await expect(
        page.getByRole("link", { name: /^sign up$/i })
      ).not.toBeVisible();
    });
  });
});
