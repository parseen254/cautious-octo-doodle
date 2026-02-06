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

    test("should redirect to chat after sign up", async ({ page }) => {
      const uniqueEmail = `test-redirect-${Date.now()}@example.com`;

      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Redirect User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();

      // Should redirect to chat
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
    });

    test("should redirect to chat after sign in", async ({ page }) => {
      // First create an account
      const uniqueEmail = `test-signin-redirect-${Date.now()}@example.com`;
      const password = "password123456";

      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("SignIn Redirect");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      // Clear cookies to simulate sign out
      await page.context().clearCookies();

      // Sign in again
      await page.goto("/auth/login");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign in/i }).click();

      // Should redirect to chat
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
    });
  });

  test.describe("Settings & Account Management", () => {
    test("should navigate to settings page", async ({ page }) => {
      // Sign up first
      const uniqueEmail = `test-settings-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Settings User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      // Navigate to settings
      await page.goto("/settings");

      // Should see settings page
      await expect(page.getByRole("heading", { name: /settings/i })).toBeVisible();
      await expect(page.getByText(/profile/i)).toBeVisible();
      await expect(page.getByText(/security/i)).toBeVisible();
      await expect(page.getByText(/privacy/i)).toBeVisible();
      await expect(page.getByText(/account/i)).toBeVisible();
    });

    test("should display profile tab by default", async ({ page }) => {
      const uniqueEmail = `test-profile-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Profile User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");

      // Profile tab content should be visible
      await expect(page.getByText(/display name/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /save changes/i })).toBeVisible();
    });

    test("should switch between settings tabs", async ({ page }) => {
      const uniqueEmail = `test-tabs-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Tabs User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");

      // Click security tab
      await page.getByRole("button", { name: /security/i }).click();
      await expect(page.getByText(/change password/i)).toBeVisible();

      // Click privacy tab
      await page.getByRole("button", { name: /privacy/i }).click();
      await expect(page.getByText(/read receipts/i)).toBeVisible();

      // Click account tab
      await page.getByRole("button", { name: /account/i }).click();
      await expect(page.getByText(/danger zone/i)).toBeVisible();
    });

    test("should show delete account button in account tab", async ({ page }) => {
      const uniqueEmail = `test-delete-btn-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Delete Btn User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");

      // Switch to account tab
      await page.getByRole("button", { name: /account/i }).click();

      // Should see delete account button
      await expect(page.getByRole("button", { name: /delete account/i })).toBeVisible();
    });

    test("should show confirmation dialog when clicking delete account", async ({ page }) => {
      const uniqueEmail = `test-confirm-delete-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Confirm Delete User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");

      // Switch to account tab
      await page.getByRole("button", { name: /account/i }).click();

      // Click delete account
      await page.getByRole("button", { name: /delete account/i }).click();

      // Should show confirmation
      await expect(page.getByText(/are you sure/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /yes, delete my account/i })).toBeVisible();
      await expect(page.getByRole("button", { name: /cancel/i })).toBeVisible();
    });

    test("should cancel account deletion when clicking cancel", async ({ page }) => {
      const uniqueEmail = `test-cancel-delete-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Cancel Delete User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");

      // Switch to account tab
      await page.getByRole("button", { name: /account/i }).click();

      // Click delete account
      await page.getByRole("button", { name: /delete account/i }).click();

      // Click cancel
      await page.getByRole("button", { name: /cancel/i }).click();

      // Confirmation should disappear
      await expect(page.getByText(/are you sure/i)).not.toBeVisible();
      
      // User should still be on settings page
      await expect(page).toHaveURL(/\/settings/);
    });

    test("should delete account and redirect to goodbye page", async ({ page }) => {
      const uniqueEmail = `test-actual-delete-${Date.now()}@example.com`;
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Actually Delete User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");

      // Switch to account tab
      await page.getByRole("button", { name: /account/i }).click();

      // Click delete account
      await page.getByRole("button", { name: /delete account/i }).click();

      // Confirm deletion
      await page.getByRole("button", { name: /yes, delete my account/i }).click();

      // Should redirect to goodbye page
      await expect(page).toHaveURL(/\/goodbye/, { timeout: 15000 });
      await expect(page.getByText(/account deleted/i)).toBeVisible();
    });

    test("should not be able to sign in after account deletion", async ({ page }) => {
      const uniqueEmail = `test-cant-signin-${Date.now()}@example.com`;
      const password = "password123456";
      
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Deleted Signin User");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      await page.goto("/settings");
      await page.getByRole("button", { name: /account/i }).click();
      await page.getByRole("button", { name: /delete account/i }).click();
      await page.getByRole("button", { name: /yes, delete my account/i }).click();

      await expect(page).toHaveURL(/\/goodbye/, { timeout: 15000 });

      // Try to sign in with deleted account
      await page.goto("/auth/login");
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign in/i }).click();

      // Should show error
      await expect(page.getByText(/invalid|error|failed|not found/i)).toBeVisible({ timeout: 5000 });
    });

    test("should protect settings page from unauthenticated access", async ({ page }) => {
      await page.goto("/settings");

      // Should redirect to login
      await expect(page).toHaveURL(/\/auth\/login/);
    });
  });

  test.describe("Full User Journey", () => {
    test("complete user journey: signup -> chat -> settings -> delete", async ({ page }) => {
      const uniqueEmail = `test-journey-${Date.now()}@example.com`;
      const password = "password123456";
      const userName = "Journey User";
      
      // 1. Sign up
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill(userName);
      await page.getByLabel(/email/i).fill(uniqueEmail);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign up/i }).click();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      // 2. Create a chat
      await page.getByRole("button", { name: /new chat/i }).click();
      await page.getByLabel(/group name/i).fill("Journey Group");
      await page.getByRole("button", { name: /^create$/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();

      // 3. Send a message
      await page.getByText("Journey Group").click();
      const messageContent = "Hello from the journey!";
      await page.getByPlaceholder(/type a message/i).fill(messageContent);
      await page.getByRole("button", { name: /send/i }).click();
      await expect(page.getByText(messageContent)).toBeVisible({ timeout: 5000 });

      // 4. Navigate to settings
      await page.goto("/settings");
      await expect(page.getByRole("heading", { name: /settings/i })).toBeVisible();

      // 5. Check security tab
      await page.getByRole("button", { name: /security/i }).click();
      await expect(page.getByText(/end-to-end encryption/i)).toBeVisible();

      // 6. Delete account
      await page.getByRole("button", { name: /account/i }).click();
      await page.getByRole("button", { name: /delete account/i }).click();
      await page.getByRole("button", { name: /yes, delete my account/i }).click();

      // 7. Verify redirect to goodbye page
      await expect(page).toHaveURL(/\/goodbye/, { timeout: 15000 });
      await expect(page.getByText(/account deleted/i)).toBeVisible();

      // 8. Verify can return to home
      await page.getByRole("link", { name: /return to home/i }).click();
      await expect(page).toHaveURL("/");
    });
  });
});
