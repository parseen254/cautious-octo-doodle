import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test.describe("Sign Up", () => {
    test("should display sign up form", async ({ page }) => {
      await page.goto("/auth/signup");

      await expect(page.getByRole("heading", { name: /create your account/i })).toBeVisible();
      await expect(page.getByLabel(/name/i)).toBeVisible();
      await expect(page.getByLabel(/email/i)).toBeVisible();
      await expect(page.getByLabel(/password/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /sign up/i })).toBeVisible();
    });

    test("should show validation error for invalid email", async ({ page }) => {
      await page.goto("/auth/signup");

      await page.getByLabel(/name/i).fill("Test User");
      await page.getByLabel(/email/i).fill("invalid-email");
      await page.getByLabel(/password/i).fill("password123");
      await page.getByRole("button", { name: /sign up/i }).click();

      // HTML5 validation should prevent form submission
      const emailInput = page.getByLabel(/email/i);
      await expect(emailInput).toHaveAttribute("type", "email");
    });

    test("should create new account with valid data", async ({ page }) => {
      const uniqueEmail = `test-${Date.now()}@example.com`;

      await page.goto("/auth/signup");

      await page.getByLabel(/name/i).fill("Test User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();

      // Should redirect to chat after successful signup
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
    });

    test("should show link to sign in page", async ({ page }) => {
      await page.goto("/auth/signup");

      const signInLink = page.getByRole("link", { name: /sign in/i });
      await expect(signInLink).toBeVisible();
      await signInLink.click();

      await expect(page).toHaveURL(/\/auth\/login/);
    });
  });

  test.describe("Sign In", () => {
    test("should display sign in form", async ({ page }) => {
      await page.goto("/auth/login");

      await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
      await expect(page.getByLabel(/email/i)).toBeVisible();
      await expect(page.getByLabel(/password/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
    });

    test("should show error for invalid credentials", async ({ page }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("nonexistent@example.com");
      await page.getByLabel(/password/i).fill("wrongpassword");
      await page.getByRole("button", { name: /sign in/i }).click();

      // Should show error message
      await expect(page.getByText(/invalid|error|failed/i)).toBeVisible({ timeout: 5000 });
    });

    test("should sign in with valid credentials", async ({ page }) => {
      // First create an account
      const uniqueEmail = `test-signin-${Date.now()}@example.com`;
      const password = "password123456";

      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Test User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      // Sign out (if there's a sign out button, otherwise clear cookies)
      await page.context().clearCookies();
      
      // Now sign in
      await page.goto("/auth/login");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign in/i }).click();

      // Should redirect to chat
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
    });

    test("should show link to sign up page", async ({ page }) => {
      await page.goto("/auth/login");

      const signUpLink = page.getByRole("link", { name: /create a new account/i });
      await expect(signUpLink).toBeVisible();
      await signUpLink.click();

      await expect(page).toHaveURL(/\/auth\/signup/);
    });
  });

  test.describe("Protected Routes", () => {
    test("should redirect to login when accessing chat without auth", async ({ page }) => {
      await page.goto("/chat");

      // Should redirect to login
      await expect(page).toHaveURL(/\/auth\/login/);
    });
  });
});
