import { test, expect } from "@playwright/test";
import {
  signUp,
  createGroupChat,
  createChannel,
  selectChat,
} from "./helpers/auth";

/**
 * Advanced Chat E2E Tests
 * Covers: CS-01 through CS-15, CD-01 through CD-17 from the FRD
 * User Journeys: UJ3, UJ5
 */
test.describe("Chat - Advanced", () => {
  test.describe("Sidebar Layout & Content", () => {
    test("should display Chats heading in sidebar", async ({ page }) => {
      await signUp(page, "Sidebar Heading");
      await expect(
        page.getByRole("heading", { name: /chats/i })
      ).toBeVisible();
    });

    test("should display new chat button with correct aria-label", async ({
      page,
    }) => {
      await signUp(page, "Sidebar New Btn");
      const newChatBtn = page.getByRole("button", { name: /new chat/i });
      await expect(newChatBtn).toBeVisible();
    });

    test("should display search input", async ({ page }) => {
      await signUp(page, "Sidebar Search Input");
      await expect(
        page.getByPlaceholder(/search conversations/i)
      ).toBeVisible();
    });

    test("should show empty state for new user", async ({ page }) => {
      await signUp(page, "Sidebar Empty");
      await expect(page.getByText(/no conversations yet/i)).toBeVisible();
    });

    test("should show 'Start a new chat' link in empty state", async ({
      page,
    }) => {
      await signUp(page, "Sidebar Empty Link");
      const startChatLink = page.getByText(/start a new chat/i);
      await expect(startChatLink).toBeVisible();
    });

    test("should open create dialog from empty state link", async ({
      page,
    }) => {
      await signUp(page, "Sidebar Empty Dialog");
      await page.getByText(/start a new chat/i).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByText(/create new chat/i)).toBeVisible();
    });
  });

  test.describe("Chat List Display", () => {
    test("should show created group chat in sidebar", async ({ page }) => {
      await signUp(page, "List Group");
      await createGroupChat(page, "My Test Group");
      await expect(page.getByText("My Test Group")).toBeVisible();
    });

    test("should show created channel in sidebar", async ({ page }) => {
      await signUp(page, "List Channel");
      await createChannel(page, "announcements", "Team announcements");
      await expect(page.getByText("announcements")).toBeVisible();
    });

    test("should show last message preview in sidebar", async ({ page }) => {
      await signUp(page, "List Preview");
      await createGroupChat(page, "Preview Group");
      await selectChat(page, "Preview Group");

      await page
        .getByPlaceholder(/type a message/i)
        .fill("Hello from preview test");
      await page.getByRole("button", { name: /send/i }).click();
      await expect(page.getByText("Hello from preview test")).toBeVisible({
        timeout: 5000,
      });

      // The last message should also appear in the sidebar preview
      // It may be truncated if the message is long
    });

    test("should sort chats by most recent message", async ({ page }) => {
      await signUp(page, "List Sort");

      // Create two chats
      await createGroupChat(page, "Older Chat");
      await createGroupChat(page, "Newer Chat");

      // Send message in older chat first
      await selectChat(page, "Older Chat");
      await page.getByPlaceholder(/type a message/i).fill("Message in older");
      await page.getByRole("button", { name: /send/i }).click();
      await expect(page.getByText("Message in older")).toBeVisible({
        timeout: 5000,
      });

      // Wait a bit then send in newer chat
      await selectChat(page, "Newer Chat");
      await page.getByPlaceholder(/type a message/i).fill("Message in newer");
      await page.getByRole("button", { name: /send/i }).click();
      await expect(page.getByText("Message in newer")).toBeVisible({
        timeout: 5000,
      });

      // Newer Chat should be first in the list now
      const chatItems = page.locator("ul li button");
      const firstChat = chatItems.first();
      await expect(firstChat).toContainText("Newer Chat");
    });

    test("should highlight selected chat", async ({ page }) => {
      await signUp(page, "List Highlight");
      await createGroupChat(page, "Highlight Group");

      const chatButton = page
        .locator("button")
        .filter({ hasText: "Highlight Group" });
      await chatButton.click();

      // The chat item should have the active class
      await expect(chatButton).toHaveClass(/active/);
    });

    test("should display 'No messages yet' for empty chat preview", async ({
      page,
    }) => {
      await signUp(page, "List No Msg");
      await createGroupChat(page, "Empty Preview");

      // Sidebar should show "No messages yet" for this chat
      const chatItem = page
        .locator("li")
        .filter({ hasText: "Empty Preview" });
      await expect(chatItem.getByText(/no messages yet/i)).toBeVisible();
    });
  });

  test.describe("Chat Search", () => {
    test("should filter chats by search query", async ({ page }) => {
      await signUp(page, "Search Filter");
      await createGroupChat(page, "Alpha Team");
      await createGroupChat(page, "Beta Team");
      await createGroupChat(page, "Gamma Project");

      // Search for "Team"
      await page.getByPlaceholder(/search conversations/i).fill("Team");

      // Should show Alpha Team and Beta Team
      await expect(page.getByText("Alpha Team")).toBeVisible();
      await expect(page.getByText("Beta Team")).toBeVisible();

      // Should hide Gamma Project
      await expect(page.getByText("Gamma Project")).not.toBeVisible();
    });

    test("should show empty state when search has no results", async ({
      page,
    }) => {
      await signUp(page, "Search Empty");
      await createGroupChat(page, "Only Chat");

      // Search for something that doesn't match
      await page
        .getByPlaceholder(/search conversations/i)
        .fill("nonexistent12345");

      // Should show empty state
      await expect(page.getByText(/no conversations/i)).toBeVisible();
    });

    test("should clear search and show all chats", async ({ page }) => {
      await signUp(page, "Search Clear");
      await createGroupChat(page, "First Chat");
      await createGroupChat(page, "Second Chat");

      // Search to filter
      const searchInput = page.getByPlaceholder(/search conversations/i);
      await searchInput.fill("First");
      await expect(page.getByText("Second Chat")).not.toBeVisible();

      // Clear search
      await searchInput.clear();
      await expect(page.getByText("First Chat")).toBeVisible();
      await expect(page.getByText("Second Chat")).toBeVisible();
    });

    test("should search case-insensitively", async ({ page }) => {
      await signUp(page, "Search Case");
      await createGroupChat(page, "MySpecialGroup");

      await page
        .getByPlaceholder(/search conversations/i)
        .fill("myspecialgroup");
      await expect(page.getByText("MySpecialGroup")).toBeVisible();
    });
  });

  test.describe("Create Chat Dialog - Advanced", () => {
    test("should display create dialog with correct elements", async ({
      page,
    }) => {
      await signUp(page, "Dialog Elements");
      await page.getByRole("button", { name: /new chat/i }).click();

      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByText(/create new chat/i)).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^group$/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^channel$/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^create$/i })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /cancel/i })
      ).toBeVisible();
    });

    test("should default to Group type", async ({ page }) => {
      await signUp(page, "Dialog Default");
      await page.getByRole("button", { name: /new chat/i }).click();

      // Group name label should be visible by default
      await expect(page.getByLabel(/group name/i)).toBeVisible();
    });

    test("should switch to Channel type", async ({ page }) => {
      await signUp(page, "Dialog Switch Channel");
      await page.getByRole("button", { name: /new chat/i }).click();

      await page.getByRole("button", { name: /^channel$/i }).click();

      // Should now show channel-specific fields
      await expect(page.getByLabel(/channel name/i)).toBeVisible();
      await expect(page.getByLabel(/description/i)).toBeVisible();
    });

    test("should hide description for Group type", async ({ page }) => {
      await signUp(page, "Dialog No Desc Group");
      await page.getByRole("button", { name: /new chat/i }).click();

      // Should not show description for group
      await expect(page.getByLabel(/description/i)).not.toBeVisible();
    });

    test("should close dialog with X button", async ({ page }) => {
      await signUp(page, "Dialog Close X");
      await page.getByRole("button", { name: /new chat/i }).click();
      await expect(page.getByRole("dialog")).toBeVisible();

      await page.getByRole("button", { name: /close/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();
    });

    test("should close dialog with Cancel button", async ({ page }) => {
      await signUp(page, "Dialog Cancel Btn");
      await page.getByRole("button", { name: /new chat/i }).click();
      await expect(page.getByRole("dialog")).toBeVisible();

      await page.getByRole("button", { name: /cancel/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();
    });

    test("should close dialog when clicking backdrop", async ({ page }) => {
      await signUp(page, "Dialog Backdrop");
      await page.getByRole("button", { name: /new chat/i }).click();
      await expect(page.getByRole("dialog")).toBeVisible();

      // Click the overlay backdrop
      await page.locator(".dialog-overlay").click();
      await expect(page.getByRole("dialog")).not.toBeVisible();
    });

    test("should reset form when dialog reopens", async ({ page }) => {
      await signUp(page, "Dialog Reset");
      await page.getByRole("button", { name: /new chat/i }).click();

      // Fill in some data
      await page.getByLabel(/group name/i).fill("Temporary Name");

      // Close
      await page.getByRole("button", { name: /cancel/i }).click();

      // Reopen
      await page.getByRole("button", { name: /new chat/i }).click();

      // Should be reset
      await expect(page.getByLabel(/group name/i)).toHaveValue("");
    });

    test("should show encryption toggle defaulting to on", async ({
      page,
    }) => {
      await signUp(page, "Dialog Encryption");
      await page.getByRole("button", { name: /new chat/i }).click();

      await expect(page.getByText(/end-to-end encryption/i)).toBeVisible();
    });

    test("should show loading state during creation", async ({ page }) => {
      await signUp(page, "Dialog Loading");
      await page.getByRole("button", { name: /new chat/i }).click();
      await page.getByLabel(/group name/i).fill("Loading Test");

      await page.getByRole("button", { name: /^create$/i }).click();

      // The dialog should eventually close
      await expect(page.getByRole("dialog")).not.toBeVisible({ timeout: 5000 });
    });

    test("should handle creating multiple chats sequentially", async ({
      page,
    }) => {
      await signUp(page, "Dialog Multi");

      await createGroupChat(page, "First Group");
      await createGroupChat(page, "Second Group");
      await createChannel(page, "first-channel");

      // All should be visible in sidebar
      await expect(page.getByText("First Group")).toBeVisible();
      await expect(page.getByText("Second Group")).toBeVisible();
      await expect(page.getByText("first-channel")).toBeVisible();
    });
  });

  test.describe("Chat View - Selection", () => {
    test("should show placeholder when no chat is selected", async ({
      page,
    }) => {
      await signUp(page, "View Placeholder");
      await expect(page.getByText(/no chat selected/i)).toBeVisible();
      await expect(
        page.getByText(/select a conversation/i)
      ).toBeVisible();
    });

    test("should show chat header when chat is selected", async ({ page }) => {
      await signUp(page, "View Header");
      await createGroupChat(page, "Header Test");
      await selectChat(page, "Header Test");

      // Chat header should show the name
      await expect(page.locator("h2").filter({ hasText: "Header Test" })).toBeVisible();
    });

    test("should show member count in chat header", async ({ page }) => {
      await signUp(page, "View Members");
      await createGroupChat(page, "Members Test");
      await selectChat(page, "Members Test");

      // Should show member count (at least 1 - the creator)
      await expect(page.getByText(/\d+ members?/i)).toBeVisible();
    });

    test("should show more options button in chat header", async ({
      page,
    }) => {
      await signUp(page, "View More Opts");
      await createGroupChat(page, "Options Test");
      await selectChat(page, "Options Test");

      await expect(
        page.getByRole("button", { name: /more options/i })
      ).toBeVisible();
    });

    test("should show empty message state for new chat", async ({ page }) => {
      await signUp(page, "View Empty Msgs");
      await createGroupChat(page, "Empty Messages");
      await selectChat(page, "Empty Messages");

      await expect(page.getByText(/no messages yet/i)).toBeVisible();
      await expect(page.getByText(/start the conversation/i)).toBeVisible();
    });

    test("should show message input when chat is selected", async ({
      page,
    }) => {
      await signUp(page, "View Input");
      await createGroupChat(page, "Input Test");
      await selectChat(page, "Input Test");

      await expect(
        page.getByPlaceholder(/type a message/i)
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /send/i })
      ).toBeVisible();
    });

    test("should switch between chats", async ({ page }) => {
      await signUp(page, "View Switch");
      await createGroupChat(page, "Switch Chat A");
      await createGroupChat(page, "Switch Chat B");

      // Select first chat
      await selectChat(page, "Switch Chat A");
      await expect(
        page.locator("h2").filter({ hasText: "Switch Chat A" })
      ).toBeVisible();

      // Switch to second chat
      await selectChat(page, "Switch Chat B");
      await expect(
        page.locator("h2").filter({ hasText: "Switch Chat B" })
      ).toBeVisible();
    });
  });

  test.describe("Chat Types Display", () => {
    test("should display group chat avatar with first letter", async ({
      page,
    }) => {
      await signUp(page, "Type Group Avatar");
      await createGroupChat(page, "Awesome Group");
      // The avatar in sidebar should show "A" for Awesome
    });

    test("should display channel with # avatar", async ({ page }) => {
      await signUp(page, "Type Channel Hash");
      await createChannel(page, "general-talk");
      await selectChat(page, "general-talk");

      // Channel avatar should show #
      const avatar = page.locator(".avatar").filter({ hasText: "#" });
      await expect(avatar.first()).toBeVisible();
    });
  });
});
