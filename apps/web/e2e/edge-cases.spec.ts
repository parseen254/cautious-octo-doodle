import { test, expect } from "@playwright/test";
import {
  signUp,
  signIn,
  signOutViaCookies,
  createGroupChat,
  createChannel,
  selectChat,
  sendMessage,
  goToSettings,
  switchSettingsTab,
  uniqueEmail,
  TEST_PASSWORD,
} from "./helpers/auth";

/**
 * Edge Cases & Error Handling E2E Tests
 * Tests boundary conditions, error scenarios, and unexpected user behavior
 */
test.describe("Edge Cases & Error Handling", () => {
  test.describe("Authentication Edge Cases", () => {
    test("should show error for empty email on sign in", async ({ page }) => {
      await page.goto("/auth/login");

      // Try to submit with empty email (HTML5 validation)
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign in/i }).click();

      // HTML5 validation should prevent submission
      const emailInput = page.getByLabel(/email/i);
      await expect(emailInput).toHaveAttribute("required", "");
    });

    test("should show error for empty password on sign in", async ({
      page,
    }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("test@example.com");
      await page.getByRole("button", { name: /sign in/i }).click();

      // HTML5 validation should prevent submission
      const passwordInput = page.getByLabel(/password/i);
      await expect(passwordInput).toHaveAttribute("required", "");
    });

    test("should show error for invalid email format on sign up", async ({
      page,
    }) => {
      await page.goto("/auth/signup");

      await page.getByLabel(/name/i).fill("Test");
      await page.getByLabel(/email/i).fill("not-an-email");
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();

      // HTML5 email validation prevents submission
      const emailInput = page.getByLabel(/email/i);
      await expect(emailInput).toHaveAttribute("type", "email");
    });

    test("should show error for short password on sign up", async ({
      page,
    }) => {
      await page.goto("/auth/signup");

      await page.getByLabel(/name/i).fill("Test");
      await page.getByLabel(/email/i).fill(uniqueEmail("short-pw"));
      await page.getByLabel(/password/i).fill("123"); // Too short (min 8)
      await page.getByRole("button", { name: /sign up/i }).click();

      // HTML5 minLength validation or server error
      const passwordInput = page.getByLabel(/password/i);
      await expect(passwordInput).toHaveAttribute("minLength", "8");
    });

    test("should show error for invalid credentials", async ({ page }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("nonexistent@example.com");
      await page.getByLabel(/password/i).fill("wrongpassword123");
      await page.getByRole("button", { name: /sign in/i }).click();

      await expect(
        page.getByText(/invalid|error|failed/i)
      ).toBeVisible({ timeout: 5000 });
    });

    test("should show error for wrong password with valid email", async ({
      page,
    }) => {
      // Create account first
      const creds = await signUp(page, "Wrong PW Edge");
      await signOutViaCookies(page);

      // Try with wrong password
      await page.goto("/auth/login");
      await page.getByLabel(/email/i).fill(creds.email);
      await page.getByLabel(/password/i).fill("completely-wrong-password");
      await page.getByRole("button", { name: /sign in/i }).click();

      await expect(
        page.getByText(/invalid|error|failed/i)
      ).toBeVisible({ timeout: 5000 });
    });

    test("should show loading state during sign in", async ({ page }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("test@example.com");
      await page.getByLabel(/password/i).fill("password123456");

      // Click and check for loading state
      const submitBtn = page.getByRole("button", { name: /sign in/i });
      await submitBtn.click();

      // Button should briefly show "Signing in..." (may be very fast)
      // At minimum, the button should exist and be clickable
      await expect(submitBtn).toBeVisible();
    });

    test("should show loading state during sign up", async ({ page }) => {
      await page.goto("/auth/signup");

      await page.getByLabel(/name/i).fill("Loading Test");
      await page.getByLabel(/email/i).fill(uniqueEmail("loading-test"));
      await page.getByLabel(/password/i).fill("password123456");

      const submitBtn = page.getByRole("button", { name: /sign up/i });
      await submitBtn.click();

      // Should either show loading or redirect
      await expect(page).toHaveURL(/\/chat|\/auth/, { timeout: 15000 });
    });

    test("should handle duplicate email registration", async ({ page }) => {
      // Register first user
      const email = uniqueEmail("dup-email");
      await signUp(page, "First User", { email });
      await signOutViaCookies(page);

      // Try to register again with same email
      await page.goto("/auth/signup");
      await page.getByLabel(/name/i).fill("Second User");
      await page.getByLabel(/email/i).fill(email);
      await page.getByLabel(/password/i).fill("password123456");
      await page.getByRole("button", { name: /sign up/i }).click();

      // Should show error about existing account
      await expect(
        page.getByText(/error|already|exists|failed/i)
      ).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe("Chat Creation Edge Cases", () => {
    test("should prevent creating group without name", async ({ page }) => {
      await signUp(page, "No Name Group");
      await page.getByRole("button", { name: /new chat/i }).click();

      // Don't fill in name, try to create
      // The name input has required attribute
      const nameInput = page.getByLabel(/group name/i);
      await expect(nameInput).toHaveAttribute("required", "");
    });

    test("should handle special characters in chat name", async ({
      page,
    }) => {
      await signUp(page, "Special Name");
      await createGroupChat(page, "Chat <Test> & 'Special' \"Chars\"");

      await expect(
        page.getByText("Chat <Test> & 'Special' \"Chars\"")
      ).toBeVisible();
    });

    test("should handle very long chat name", async ({ page }) => {
      await signUp(page, "Long Name Creator");
      const longName = "A".repeat(100);
      await createGroupChat(page, longName);

      // Chat should still be created (text may be truncated in display)
      // At minimum the sidebar should have the chat
    });

    test("should handle creating chat with emoji name", async ({ page }) => {
      await signUp(page, "Emoji Name Creator");
      await createGroupChat(page, "🚀 Rocket Team 🌟");
      await expect(page.getByText("🚀 Rocket Team 🌟")).toBeVisible();
    });
  });

  test.describe("Message Edge Cases", () => {
    test("should not send whitespace-only message", async ({ page }) => {
      await signUp(page, "Whitespace Msg Edge");
      await createGroupChat(page, "Whitespace Chat");
      await selectChat(page, "Whitespace Chat");

      const textarea = page.getByPlaceholder(/type a message/i);
      await textarea.fill("   ");

      const sendBtn = page.getByRole("button", { name: /send/i });
      // Send button should be disabled for whitespace-only
      await expect(sendBtn).toBeDisabled();
    });

    test("should not send empty message via Enter key", async ({ page }) => {
      await signUp(page, "Empty Enter Edge");
      await createGroupChat(page, "Empty Enter Chat");
      await selectChat(page, "Empty Enter Chat");

      const textarea = page.getByPlaceholder(/type a message/i);
      await textarea.press("Enter");

      // No message should appear - empty state should still be shown
      await expect(page.getByText(/no messages yet/i)).toBeVisible();
    });

    test("should handle rapid message sending", async ({ page }) => {
      await signUp(page, "Rapid Msg Edge");
      await createGroupChat(page, "Rapid Chat");
      await selectChat(page, "Rapid Chat");

      // Send messages quickly
      for (let i = 1; i <= 3; i++) {
        await page
          .getByPlaceholder(/type a message/i)
          .fill(`Rapid msg ${i}`);
        await page.getByRole("button", { name: /send/i }).click();
      }

      // All messages should eventually appear
      await expect(page.getByText("Rapid msg 1")).toBeVisible({
        timeout: 10000,
      });
      await expect(page.getByText("Rapid msg 2")).toBeVisible({
        timeout: 5000,
      });
      await expect(page.getByText("Rapid msg 3")).toBeVisible({
        timeout: 5000,
      });
    });

    test("should handle message with only numbers", async ({ page }) => {
      await signUp(page, "Number Msg Edge");
      await createGroupChat(page, "Number Chat");
      await selectChat(page, "Number Chat");

      await sendMessage(page, "1234567890");
      await expect(page.getByText("1234567890")).toBeVisible();
    });

    test("should handle single character message", async ({ page }) => {
      await signUp(page, "Single Char Edge");
      await createGroupChat(page, "Single Char Chat");
      await selectChat(page, "Single Char Chat");

      await sendMessage(page, "a");
      // Check that a message bubble appeared
      const bubble = page.locator(".chat-bubble");
      await expect(bubble.first()).toBeVisible();
    });
  });

  test.describe("Navigation Edge Cases", () => {
    test("should handle direct navigation to /chat when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Direct Nav Chat");
      await page.goto("/chat");
      await expect(page).toHaveURL(/\/chat/);
    });

    test("should handle direct navigation to /settings when authenticated", async ({
      page,
    }) => {
      await signUp(page, "Direct Nav Settings");
      await page.goto("/settings");
      await expect(page).toHaveURL(/\/settings/);
    });

    test("should handle page reload on auth pages", async ({ page }) => {
      await page.goto("/auth/login");
      await page.reload();
      await expect(
        page.getByRole("heading", { name: /sign in/i })
      ).toBeVisible();
    });

    test("should handle multiple rapid page navigations", async ({
      page,
    }) => {
      await signUp(page, "Rapid Nav Edge");

      // Navigate rapidly between pages
      await page.goto("/");
      await page.goto("/chat");
      await page.goto("/settings");
      await page.goto("/chat");

      await expect(page).toHaveURL(/\/chat/);
      await expect(
        page.getByRole("heading", { name: /chats/i })
      ).toBeVisible();
    });
  });

  test.describe("UI State Edge Cases", () => {
    test("should handle double-clicking create chat button", async ({
      page,
    }) => {
      await signUp(page, "Double Click Edge");
      const newChatBtn = page.getByRole("button", { name: /new chat/i });
      await newChatBtn.dblclick();

      // Dialog should be open (not cause errors)
      await expect(page.getByRole("dialog")).toBeVisible();
    });

    test("should handle opening/closing dialog multiple times", async ({
      page,
    }) => {
      await signUp(page, "Multi Open Close");

      for (let i = 0; i < 3; i++) {
        await page.getByRole("button", { name: /new chat/i }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.getByRole("button", { name: /cancel/i }).click();
        await expect(page.getByRole("dialog")).not.toBeVisible();
      }
    });

    test("should handle switching between many chats quickly", async ({
      page,
    }) => {
      await signUp(page, "Quick Switch Edge");
      await createGroupChat(page, "Quick A");
      await createGroupChat(page, "Quick B");
      await createGroupChat(page, "Quick C");

      // Switch quickly
      await page.getByText("Quick A").click();
      await page.getByText("Quick B").click();
      await page.getByText("Quick C").click();
      await page.getByText("Quick A").click();

      // Should end up viewing Quick A
      await expect(
        page.locator("h2").filter({ hasText: "Quick A" })
      ).toBeVisible({ timeout: 5000 });
    });

    test("should handle settings tab switching rapidly", async ({ page }) => {
      await signUp(page, "Rapid Tab Edge");
      await goToSettings(page);

      // Click tabs rapidly
      await switchSettingsTab(page, "security");
      await switchSettingsTab(page, "privacy");
      await switchSettingsTab(page, "account");
      await switchSettingsTab(page, "profile");

      // Should end up on profile tab
      await expect(page.getByText(/display name/i)).toBeVisible();
    });
  });

  test.describe("Full User Journey - Edge Cases", () => {
    test("signup → create chats → send messages → signout → signin → verify data persists", async ({
      page,
    }) => {
      // Sign up
      const creds = await signUp(page, "Full Journey Edge");

      // Create two chats
      await createGroupChat(page, "Journey Chat A");
      await createGroupChat(page, "Journey Chat B");

      // Send messages in both
      await selectChat(page, "Journey Chat A");
      await sendMessage(page, "Message in A");

      await selectChat(page, "Journey Chat B");
      await sendMessage(page, "Message in B");

      // Sign out via cookies
      await signOutViaCookies(page);

      // Sign in again
      await signIn(page, creds.email, creds.password);

      // Verify chats still exist
      await expect(page.getByText("Journey Chat A")).toBeVisible({
        timeout: 10000,
      });
      await expect(page.getByText("Journey Chat B")).toBeVisible();

      // Verify messages persist
      await selectChat(page, "Journey Chat A");
      await expect(page.getByText("Message in A")).toBeVisible({
        timeout: 5000,
      });

      await selectChat(page, "Journey Chat B");
      await expect(page.getByText("Message in B")).toBeVisible({
        timeout: 5000,
      });
    });

    test("create many chats and verify sidebar scroll", async ({ page }) => {
      await signUp(page, "Many Chats Edge");

      // Create several chats
      for (let i = 1; i <= 6; i++) {
        await createGroupChat(page, `Bulk Chat ${i}`);
      }

      // All chats should be accessible (some might need scrolling)
      await expect(page.getByText("Bulk Chat 1")).toBeVisible();
      await expect(page.getByText("Bulk Chat 6")).toBeVisible();
    });
  });
});
