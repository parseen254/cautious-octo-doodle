import { test, expect } from "@playwright/test";
import { signUp, goToSettings, switchSettingsTab } from "./helpers/auth";

/**
 * Detailed Settings E2E Tests
 * Covers: SP-01 through SP-07, PT-01 through PT-05, ST-01 through ST-03,
 *         PV-01 through PV-03, AT-01 through AT-10 from the FRD
 * User Journey: UJ6 (Settings Management), UJ7 (Account Deletion)
 */
test.describe("Settings - Detailed", () => {
  test.describe("Settings Page Layout", () => {
    test("should display Settings heading", async ({ page }) => {
      await signUp(page, "Settings Layout Head");
      await goToSettings(page);
      await expect(
        page.getByRole("heading", { name: /settings/i })
      ).toBeVisible();
    });

    test("should display back button/link", async ({ page }) => {
      await signUp(page, "Settings Layout Back");
      await goToSettings(page);

      // Back button should be a link to /chat
      const backLink = page.getByRole("link").first();
      await expect(backLink).toBeVisible();
    });

    test("should display all four tab buttons", async ({ page }) => {
      await signUp(page, "Settings Layout Tabs");
      await goToSettings(page);

      await expect(
        page.getByRole("button", { name: /profile/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /security/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /privacy/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /account/i })
      ).toBeVisible();
    });

    test("should display tab icons", async ({ page }) => {
      await signUp(page, "Settings Layout Icons");
      await goToSettings(page);

      // Each tab button should contain an SVG icon
      const tabButtons = page.locator("nav button");
      const tabCount = await tabButtons.count();
      expect(tabCount).toBe(4);

      for (let i = 0; i < tabCount; i++) {
        const svgInBtn = tabButtons.nth(i).locator("svg");
        await expect(svgInBtn).toBeVisible();
      }
    });

    test("should default to Profile tab", async ({ page }) => {
      await signUp(page, "Settings Default Tab");
      await goToSettings(page);

      // Profile content should be visible by default
      await expect(page.getByText(/display name/i)).toBeVisible();
    });
  });

  test.describe("Profile Tab", () => {
    test("should display user avatar with initial", async ({ page }) => {
      await signUp(page, "Profile Avatar");
      await goToSettings(page);

      // Avatar should show first letter of user name
      const avatar = page.locator(".avatar");
      await expect(avatar.first()).toBeVisible();
    });

    test("should display user name", async ({ page }) => {
      await signUp(page, "Profile Name Display");
      await goToSettings(page);

      await expect(page.getByText("Profile Name Display")).toBeVisible();
    });

    test("should display user email", async ({ page }) => {
      const creds = await signUp(page, "Profile Email Display");
      await goToSettings(page);

      await expect(page.getByText(creds.email)).toBeVisible();
    });

    test("should display editable name input with current value", async ({
      page,
    }) => {
      await signUp(page, "Profile Edit Name");
      await goToSettings(page);

      const nameInput = page.getByRole("textbox").first();
      await expect(nameInput).toBeVisible();
      // Should have the current name as default value
      await expect(nameInput).toHaveValue("Profile Edit Name");
    });

    test("should display Save Changes button", async ({ page }) => {
      await signUp(page, "Profile Save Btn");
      await goToSettings(page);

      await expect(
        page.getByRole("button", { name: /save changes/i })
      ).toBeVisible();
    });
  });

  test.describe("Security Tab", () => {
    test("should display E2EE status indicator", async ({ page }) => {
      await signUp(page, "Security E2EE Status");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      await expect(
        page.getByText(/end-to-end encryption active/i)
      ).toBeVisible();
      await expect(page.getByText(/messages are encrypted/i)).toBeVisible();
    });

    test("should display change password section", async ({ page }) => {
      await signUp(page, "Security Change PW");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      await expect(page.getByText(/change password/i)).toBeVisible();
    });

    test("should display current password input", async ({ page }) => {
      await signUp(page, "Security Curr PW");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      await expect(
        page.getByPlaceholder(/current password/i)
      ).toBeVisible();
    });

    test("should display new password input", async ({ page }) => {
      await signUp(page, "Security New PW");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      await expect(page.getByPlaceholder(/new password/i)).toBeVisible();
    });

    test("should display confirm password input", async ({ page }) => {
      await signUp(page, "Security Confirm PW");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      await expect(
        page.getByPlaceholder(/confirm new password/i)
      ).toBeVisible();
    });

    test("should display Update Password button", async ({ page }) => {
      await signUp(page, "Security Update Btn");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      await expect(
        page.getByRole("button", { name: /update password/i })
      ).toBeVisible();
    });

    test("should display encryption shield icon", async ({ page }) => {
      await signUp(page, "Security Shield Icon");
      await goToSettings(page);
      await switchSettingsTab(page, "security");

      // The E2EE status section should have an SVG icon
      const e2eeSection = page.locator("[class*='verified']").first();
      await expect(e2eeSection).toBeVisible();
    });
  });

  test.describe("Privacy Tab", () => {
    test("should display Read Receipts toggle", async ({ page }) => {
      await signUp(page, "Privacy Read Receipts");
      await goToSettings(page);
      await switchSettingsTab(page, "privacy");

      await expect(page.getByText(/read receipts/i)).toBeVisible();
      await expect(
        page.getByText(/let others know when you've read/i)
      ).toBeVisible();
    });

    test("should display Typing Indicators toggle", async ({ page }) => {
      await signUp(page, "Privacy Typing Ind");
      await goToSettings(page);
      await switchSettingsTab(page, "privacy");

      await expect(page.getByText(/typing indicators/i)).toBeVisible();
      await expect(
        page.getByText(/show when you're typing/i)
      ).toBeVisible();
    });

    test("should display Last Seen toggle", async ({ page }) => {
      await signUp(page, "Privacy Last Seen");
      await goToSettings(page);
      await switchSettingsTab(page, "privacy");

      await expect(page.getByText("Last Seen")).toBeVisible();
      await expect(page.getByText(/when you were last active/i)).toBeVisible();
    });

    test("should display three toggle switches", async ({ page }) => {
      await signUp(page, "Privacy Toggles Count");
      await goToSettings(page);
      await switchSettingsTab(page, "privacy");

      // Should see 3 toggle switch elements (round buttons)
      const toggles = page.locator(
        "button.relative[class*='rounded-full'][class*='w-11']"
      );
      await expect(toggles).toHaveCount(3);
    });
  });

  test.describe("Account Tab", () => {
    test("should display account email", async ({ page }) => {
      const creds = await signUp(page, "Account Email");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await expect(page.getByText(creds.email)).toBeVisible();
    });

    test("should display Account Information section", async ({ page }) => {
      await signUp(page, "Account Info Section");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await expect(page.getByText(/account information/i)).toBeVisible();
    });

    test("should display account created field", async ({ page }) => {
      await signUp(page, "Account Created Field");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await expect(page.getByText(/account created/i)).toBeVisible();
    });

    test("should display Danger Zone section", async ({ page }) => {
      await signUp(page, "Account Danger Zone");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await expect(page.getByText(/danger zone/i)).toBeVisible();
    });

    test("should display warning text about permanent deletion", async ({
      page,
    }) => {
      await signUp(page, "Account Warn Text");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await expect(
        page.getByText(/permanently removed/i)
      ).toBeVisible();
    });

    test("should display Delete Account button", async ({ page }) => {
      await signUp(page, "Account Del Btn");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await expect(
        page.getByRole("button", { name: /delete account/i })
      ).toBeVisible();
    });

    test("should show confirmation when clicking Delete Account", async ({
      page,
    }) => {
      await signUp(page, "Account Del Confirm");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await page.getByRole("button", { name: /delete account/i }).click();

      await expect(page.getByText(/are you sure/i)).toBeVisible();
      await expect(
        page.getByRole("button", { name: /yes, delete my account/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /cancel/i })
      ).toBeVisible();
    });

    test("should show list of data to be deleted in confirmation", async ({
      page,
    }) => {
      await signUp(page, "Account Del Data List");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await page.getByRole("button", { name: /delete account/i }).click();

      await expect(page.getByText(/your profile and settings/i)).toBeVisible();
      await expect(page.getByText(/all your messages/i)).toBeVisible();
      await expect(page.getByText(/your encryption keys/i)).toBeVisible();
      await expect(page.getByText(/chat memberships/i)).toBeVisible();
    });

    test("should cancel deletion when clicking Cancel", async ({ page }) => {
      await signUp(page, "Account Cancel Del");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await page.getByRole("button", { name: /delete account/i }).click();
      await expect(page.getByText(/are you sure/i)).toBeVisible();

      await page.getByRole("button", { name: /cancel/i }).click();
      await expect(page.getByText(/are you sure/i)).not.toBeVisible();

      // Still on settings page
      await expect(page).toHaveURL(/\/settings/);
    });

    test("should delete account and redirect to goodbye page", async ({
      page,
    }) => {
      await signUp(page, "Account Actual Delete");
      await goToSettings(page);
      await switchSettingsTab(page, "account");

      await page.getByRole("button", { name: /delete account/i }).click();
      await page
        .getByRole("button", { name: /yes, delete my account/i })
        .click();

      await expect(page).toHaveURL(/\/goodbye/, { timeout: 15000 });
      await expect(page.getByText(/account deleted/i)).toBeVisible();
    });
  });

  test.describe("Tab Switching", () => {
    test("should switch from Profile to Security", async ({ page }) => {
      await signUp(page, "Tab Profile Security");
      await goToSettings(page);

      await switchSettingsTab(page, "security");
      await expect(
        page.getByText(/end-to-end encryption active/i)
      ).toBeVisible();
      // Profile content should be hidden
      await expect(page.getByText(/display name/i)).not.toBeVisible();
    });

    test("should switch from Security to Privacy", async ({ page }) => {
      await signUp(page, "Tab Security Privacy");
      await goToSettings(page);

      await switchSettingsTab(page, "security");
      await switchSettingsTab(page, "privacy");
      await expect(page.getByText(/read receipts/i)).toBeVisible();
      await expect(page.getByText(/change password/i)).not.toBeVisible();
    });

    test("should switch from Privacy to Account", async ({ page }) => {
      await signUp(page, "Tab Privacy Account");
      await goToSettings(page);

      await switchSettingsTab(page, "privacy");
      await switchSettingsTab(page, "account");
      await expect(page.getByText(/danger zone/i)).toBeVisible();
      await expect(page.getByText(/read receipts/i)).not.toBeVisible();
    });

    test("should switch back to Profile from any tab", async ({ page }) => {
      await signUp(page, "Tab Back Profile");
      await goToSettings(page);

      await switchSettingsTab(page, "account");
      await switchSettingsTab(page, "profile");
      await expect(page.getByText(/display name/i)).toBeVisible();
      await expect(page.getByText(/danger zone/i)).not.toBeVisible();
    });

    test("should cycle through all tabs", async ({ page }) => {
      await signUp(page, "Tab Cycle All");
      await goToSettings(page);

      // Profile (default)
      await expect(page.getByText(/display name/i)).toBeVisible();

      // Security
      await switchSettingsTab(page, "security");
      await expect(page.getByText(/change password/i)).toBeVisible();

      // Privacy
      await switchSettingsTab(page, "privacy");
      await expect(page.getByText(/read receipts/i)).toBeVisible();

      // Account
      await switchSettingsTab(page, "account");
      await expect(page.getByText(/danger zone/i)).toBeVisible();

      // Back to Profile
      await switchSettingsTab(page, "profile");
      await expect(page.getByText(/display name/i)).toBeVisible();
    });
  });
});
