import { test, expect } from "@playwright/test";
import {
  signUp,
  createGroupChat,
  selectChat,
  goToSettings,
} from "./helpers/auth";

/**
 * Accessibility E2E Tests
 * Covers: NF-08 through NF-12 from the FRD
 * Tests ARIA attributes, keyboard navigation, labels, roles, and semantic HTML
 */
test.describe("Accessibility", () => {
  test.describe("Form Labels & Inputs", () => {
    test("sign up form inputs have associated labels", async ({ page }) => {
      await page.goto("/auth/signup");

      // Name input should be labeled
      const nameInput = page.getByLabel(/name/i);
      await expect(nameInput).toBeVisible();
      await expect(nameInput).toHaveAttribute("id");

      // Email input should be labeled
      const emailInput = page.getByLabel(/email/i);
      await expect(emailInput).toBeVisible();
      await expect(emailInput).toHaveAttribute("type", "email");

      // Password input should be labeled
      const passInput = page.getByLabel(/password/i);
      await expect(passInput).toBeVisible();
      await expect(passInput).toHaveAttribute("type", "password");
    });

    test("sign in form inputs have associated labels", async ({ page }) => {
      await page.goto("/auth/login");

      const emailInput = page.getByLabel(/email/i);
      await expect(emailInput).toBeVisible();
      await expect(emailInput).toHaveAttribute("type", "email");

      const passInput = page.getByLabel(/password/i);
      await expect(passInput).toBeVisible();
      await expect(passInput).toHaveAttribute("type", "password");
    });

    test("sign up form has required attributes", async ({ page }) => {
      await page.goto("/auth/signup");

      await expect(page.getByLabel(/name/i)).toHaveAttribute(
        "required",
        ""
      );
      await expect(page.getByLabel(/email/i)).toHaveAttribute(
        "required",
        ""
      );
      await expect(page.getByLabel(/password/i)).toHaveAttribute(
        "required",
        ""
      );
    });

    test("sign in form has required attributes", async ({ page }) => {
      await page.goto("/auth/login");

      await expect(page.getByLabel(/email/i)).toHaveAttribute(
        "required",
        ""
      );
      await expect(page.getByLabel(/password/i)).toHaveAttribute(
        "required",
        ""
      );
    });
  });

  test.describe("ARIA Attributes", () => {
    test("create chat dialog has correct ARIA attributes", async ({
      page,
    }) => {
      await signUp(page, "A11y Dialog");
      await page.getByRole("button", { name: /new chat/i }).click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      await expect(dialog).toHaveAttribute("aria-labelledby");
    });

    test("new chat button has aria-label", async ({ page }) => {
      await signUp(page, "A11y New Chat");
      const newChatBtn = page.getByRole("button", { name: /new chat/i });
      await expect(newChatBtn).toHaveAttribute("aria-label", "New chat");
    });

    test("send button has aria-label", async ({ page }) => {
      await signUp(page, "A11y Send Btn");
      await createGroupChat(page, "A11y Send Chat");
      await selectChat(page, "A11y Send Chat");

      await expect(
        page.getByRole("button", { name: /send message/i })
      ).toBeVisible();
    });

    test("attach file button has aria-label", async ({ page }) => {
      await signUp(page, "A11y Attach");
      await createGroupChat(page, "A11y Attach Chat");
      await selectChat(page, "A11y Attach Chat");

      await expect(
        page.getByRole("button", { name: /attach file/i })
      ).toBeVisible();
    });

    test("emoji button has aria-label", async ({ page }) => {
      await signUp(page, "A11y Emoji Btn");
      await createGroupChat(page, "A11y Emoji Chat");
      await selectChat(page, "A11y Emoji Chat");

      await expect(
        page.getByRole("button", { name: /add emoji/i })
      ).toBeVisible();
    });

    test("more options button has aria-label", async ({ page }) => {
      await signUp(page, "A11y More Opts");
      await createGroupChat(page, "A11y Opts Chat");
      await selectChat(page, "A11y Opts Chat");

      await expect(
        page.getByRole("button", { name: /more options/i })
      ).toBeVisible();
    });

    test("menu button has aria-expanded attribute", async ({ page }) => {
      await signUp(page, "A11y Menu Expanded");

      const menuBtn = page.getByRole("button", { name: /menu/i });
      await expect(menuBtn).toHaveAttribute("aria-expanded", "false");

      await menuBtn.click();
      await expect(menuBtn).toHaveAttribute("aria-expanded", "true");
    });

    test("close dialog button has aria-label", async ({ page }) => {
      await signUp(page, "A11y Close Dialog");
      await page.getByRole("button", { name: /new chat/i }).click();

      await expect(
        page.getByRole("button", { name: /close/i })
      ).toBeVisible();
    });
  });

  test.describe("Semantic HTML", () => {
    test("home page uses heading hierarchy", async ({ page }) => {
      await page.goto("/");

      const h1 = page.locator("h1");
      await expect(h1).toBeVisible();
    });

    test("auth pages use heading hierarchy", async ({ page }) => {
      await page.goto("/auth/login");
      await expect(page.locator("h2")).toBeVisible();

      await page.goto("/auth/signup");
      await expect(page.locator("h2")).toBeVisible();
    });

    test("settings page uses heading hierarchy", async ({ page }) => {
      await signUp(page, "A11y Settings Heading");
      await goToSettings(page);

      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("h2")).toBeVisible();
    });

    test("forms use form element", async ({ page }) => {
      await page.goto("/auth/login");
      await expect(page.locator("form")).toBeVisible();

      await page.goto("/auth/signup");
      await expect(page.locator("form")).toBeVisible();
    });

    test("navigation uses header/nav elements", async ({ page }) => {
      await signUp(page, "A11y Header Element");
      await expect(page.locator("header")).toBeVisible();

      await goToSettings(page);
      await expect(page.locator("nav")).toBeVisible();
    });

    test("chat list uses unordered list", async ({ page }) => {
      await signUp(page, "A11y Chat List UL");
      await createGroupChat(page, "A11y UL Chat");

      await expect(page.locator("ul")).toBeVisible();
      await expect(page.locator("ul li")).toBeVisible();
    });
  });

  test.describe("Keyboard Navigation", () => {
    test("should tab through sign in form fields", async ({ page }) => {
      await page.goto("/auth/login");

      // Focus on email input
      await page.getByLabel(/email/i).focus();
      await expect(page.getByLabel(/email/i)).toBeFocused();

      // Tab to password
      await page.keyboard.press("Tab");
      await expect(page.getByLabel(/password/i)).toBeFocused();
    });

    test("should tab through sign up form fields", async ({ page }) => {
      await page.goto("/auth/signup");

      // Focus on name input
      await page.getByLabel(/name/i).focus();
      await expect(page.getByLabel(/name/i)).toBeFocused();

      // Tab to email
      await page.keyboard.press("Tab");
      await expect(page.getByLabel(/email/i)).toBeFocused();

      // Tab to password
      await page.keyboard.press("Tab");
      await expect(page.getByLabel(/password/i)).toBeFocused();
    });

    test("should submit sign in form with Enter key", async ({ page }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("test@test.com");
      await page.getByLabel(/password/i).fill("password");
      await page.getByLabel(/password/i).press("Enter");

      // Form should attempt submission (may show error for invalid creds)
      // The loading state or error should appear
      await expect(
        page.getByText(/signing in|invalid|error/i)
      ).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe("Error Messages", () => {
    test("sign in errors are visible and descriptive", async ({ page }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("wrong@example.com");
      await page.getByLabel(/password/i).fill("wrongpassword");
      await page.getByRole("button", { name: /sign in/i }).click();

      const errorMsg = page.getByText(/invalid|error|failed/i);
      await expect(errorMsg).toBeVisible({ timeout: 5000 });
    });

    test("error messages have appropriate styling (red)", async ({ page }) => {
      await page.goto("/auth/login");

      await page.getByLabel(/email/i).fill("wrong@example.com");
      await page.getByLabel(/password/i).fill("wrongpassword");
      await page.getByRole("button", { name: /sign in/i }).click();

      // Error div should have red styling
      const errorDiv = page.locator(".bg-red-50, [class*='destructive']");
      await expect(errorDiv.first()).toBeVisible({ timeout: 5000 });
    });
  });
});
