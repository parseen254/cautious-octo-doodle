import { test, expect } from "@playwright/test";
import { signUp, signIn, signOutViaCookies, TEST_PASSWORD } from "./helpers/auth";

/**
 * Navigation & Routing E2E Tests
 * Covers: UJ10 (Cross-Page Navigation), NF-01, NF-03 from the FRD
 */
test.describe("Navigation & Routing", () => {
  test.describe("Auth Page Cross-Links", () => {
    test("should navigate from login to signup via link", async ({ page }) => {
      await page.goto("/auth/login");
      await page.getByRole("link", { name: /create a new account/i }).click();
      await expect(page).toHaveURL(/\/auth\/signup/);
      await expect(
        page.getByRole("heading", { name: /create your account/i })
      ).toBeVisible();
    });

    test("should navigate from signup to login via link", async ({ page }) => {
      await page.goto("/auth/signup");
      await page.getByRole("link", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/auth\/login/);
      await expect(
        page.getByRole("heading", { name: /sign in/i })
      ).toBeVisible();
    });
  });

  test.describe("Protected Route Redirects", () => {
    test("should redirect /chat to /auth/login when unauthenticated", async ({
      page,
    }) => {
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/auth\/login/);
    });

    test("should redirect /settings to /auth/login when unauthenticated", async ({
      page,
    }) => {
      await page.goto("/settings");
      await expect(page).toHaveURL(/\/auth\/login/);
    });

    test("should allow access to /chat when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Nav Chat Access");
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/chat/);
      await expect(
        page.getByRole("heading", { name: /chats/i })
      ).toBeVisible();
    });

    test("should allow access to /settings when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Nav Settings Access");
      await page.goto("/settings");
      await expect(page).toHaveURL(/\/settings/);
      await expect(
        page.getByRole("heading", { name: /settings/i })
      ).toBeVisible();
    });
  });

  test.describe("Post-Auth Redirects", () => {
    test("should redirect to /chat after successful signup", async ({
      page,
    }) => {
      await signUp(page, "Nav Signup Redirect");
      await expect(page).toHaveURL(/\/chat/);
    });

    test("should redirect to /chat after successful signin", async ({
      page,
    }) => {
      const creds = await signUp(page, "Nav Signin Redirect");
      await signOutViaCookies(page);
      await signIn(page, creds.email, creds.password);
      await expect(page).toHaveURL(/\/chat/);
    });
  });

  test.describe("Settings Navigation", () => {
    test("should navigate from chat to settings via menu", async ({
      page,
    }) => {
      await signUp(page, "Nav Menu Settings");

      // Open the user menu
      await page.getByRole("button", { name: /menu/i }).click();
      // Click settings link
      await page.getByRole("link", { name: /^settings$/i }).click();
      await expect(page).toHaveURL(/\/settings/);
    });

    test("should navigate from settings back to chat via back button", async ({
      page,
    }) => {
      await signUp(page, "Nav Back Chat");
      await page.goto("/settings");

      // Click the back arrow link
      await page.getByRole("link", { name: /chat/i }).first().click();
      await expect(page).toHaveURL(/\/chat/);
    });
  });

  test.describe("Home Page Navigation", () => {
    test("should navigate from home to login", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/auth\/login/);
    });

    test("should navigate from home to signup", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/auth\/signup/);
    });

    test("should navigate from home to chat when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Nav Home Chat");
      await page.goto("/");
      await page.getByRole("link", { name: /go to chat/i }).click();
      await expect(page).toHaveURL(/\/chat/);
    });
  });

  test.describe("Goodbye Page Navigation", () => {
    test("should navigate from goodbye to home", async ({ page }) => {
      await page.goto("/goodbye");
      await page.getByRole("link", { name: /return to home/i }).click();
      await expect(page).toHaveURL("/");
    });
  });

  test.describe("Session Persistence", () => {
    test("should maintain session after page refresh", async ({ page }) => {
      await signUp(page, "Nav Persist Refresh");
      await expect(page).toHaveURL(/\/chat/);

      await page.reload();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
      await expect(
        page.getByRole("heading", { name: /chats/i })
      ).toBeVisible();
    });

    test("should maintain session when navigating between pages", async ({
      page,
    }) => {
      await signUp(page, "Nav Persist Pages");

      // Go to home
      await page.goto("/");
      // Go to chat
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/chat/);
      await expect(
        page.getByRole("heading", { name: /chats/i })
      ).toBeVisible();
    });

    test("should lose session after sign out", async ({ page }) => {
      await signUp(page, "Nav Lose Session");

      // Sign out via menu
      await page.getByRole("button", { name: /menu/i }).click();
      await page.getByRole("button", { name: /sign out/i }).click();
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });

      // Try accessing protected route
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/auth\/login/);
    });

    test("should lose session after clearing cookies", async ({ page }) => {
      await signUp(page, "Nav Clear Cookies");

      await signOutViaCookies(page);
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/auth\/login/);
    });
  });

  test.describe("Direct URL Access", () => {
    test("should load home page at /", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL("/");
      await expect(
        page.getByRole("heading", { name: /tanstack \+ convex chat/i })
      ).toBeVisible();
    });

    test("should load login page at /auth/login", async ({ page }) => {
      await page.goto("/auth/login");
      await expect(
        page.getByRole("heading", { name: /sign in/i })
      ).toBeVisible();
    });

    test("should load signup page at /auth/signup", async ({ page }) => {
      await page.goto("/auth/signup");
      await expect(
        page.getByRole("heading", { name: /create your account/i })
      ).toBeVisible();
    });

    test("should load goodbye page at /goodbye", async ({ page }) => {
      await page.goto("/goodbye");
      await expect(
        page.getByRole("heading", { name: /account deleted/i })
      ).toBeVisible();
    });
  });
});
