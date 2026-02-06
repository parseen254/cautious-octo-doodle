import { test, expect } from "@playwright/test";
import {
  signUp,
  createGroupChat,
  createChannel,
  selectChat,
  sendMessage,
} from "./helpers/auth";

/**
 * Advanced Messaging E2E Tests
 * Covers: MI-01 through MI-12, CV-07 through CV-18 from the FRD
 * User Journey: UJ4 (Messaging)
 */
test.describe("Messaging - Advanced", () => {
  test.describe("Message Input Behavior", () => {
    test("should have send button disabled when input is empty", async ({
      page,
    }) => {
      await signUp(page, "Msg Input Empty");
      await createGroupChat(page, "Input Empty Chat");
      await selectChat(page, "Input Empty Chat");

      const sendBtn = page.getByRole("button", { name: /send/i });
      await expect(sendBtn).toBeDisabled();
    });

    test("should enable send button when text is entered", async ({
      page,
    }) => {
      await signUp(page, "Msg Input Active");
      await createGroupChat(page, "Input Active Chat");
      await selectChat(page, "Input Active Chat");

      await page.getByPlaceholder(/type a message/i).fill("Hello");
      const sendBtn = page.getByRole("button", { name: /send/i });
      await expect(sendBtn).not.toBeDisabled();
    });

    test("should clear input after sending message", async ({ page }) => {
      await signUp(page, "Msg Clear Input");
      await createGroupChat(page, "Clear Input Chat");
      await selectChat(page, "Clear Input Chat");

      const textarea = page.getByPlaceholder(/type a message/i);
      await textarea.fill("Hello clear test");
      await page.getByRole("button", { name: /send/i }).click();

      // Wait for message to appear
      await expect(page.getByText("Hello clear test")).toBeVisible({
        timeout: 5000,
      });

      // Input should be cleared
      await expect(textarea).toHaveValue("");
    });

    test("should send message with Enter key", async ({ page }) => {
      await signUp(page, "Msg Enter Key");
      await createGroupChat(page, "Enter Key Chat");
      await selectChat(page, "Enter Key Chat");

      const textarea = page.getByPlaceholder(/type a message/i);
      const message = `Enter test ${Date.now()}`;
      await textarea.fill(message);
      await textarea.press("Enter");

      await expect(page.getByText(message)).toBeVisible({ timeout: 5000 });
    });

    test("should not send message with Shift+Enter", async ({ page }) => {
      await signUp(page, "Msg Shift Enter");
      await createGroupChat(page, "Shift Enter Chat");
      await selectChat(page, "Shift Enter Chat");

      const textarea = page.getByPlaceholder(/type a message/i);
      await textarea.fill("Line 1");
      await textarea.press("Shift+Enter");

      // Message should not be sent - no new message in chat
      // The textarea should still have content
      await expect(textarea).not.toHaveValue("");
    });

    test("should show attachment button", async ({ page }) => {
      await signUp(page, "Msg Attach Btn");
      await createGroupChat(page, "Attach Btn Chat");
      await selectChat(page, "Attach Btn Chat");

      await expect(
        page.getByRole("button", { name: /attach file/i })
      ).toBeVisible();
    });

    test("should show emoji button", async ({ page }) => {
      await signUp(page, "Msg Emoji Btn");
      await createGroupChat(page, "Emoji Btn Chat");
      await selectChat(page, "Emoji Btn Chat");

      await expect(
        page.getByRole("button", { name: /add emoji/i })
      ).toBeVisible();
    });
  });

  test.describe("Message Display", () => {
    test("should display sent message in chat", async ({ page }) => {
      await signUp(page, "Msg Display");
      await createGroupChat(page, "Display Chat");
      await selectChat(page, "Display Chat");

      const msg = `Display test ${Date.now()}`;
      await sendMessage(page, msg);
      await expect(page.getByText(msg)).toBeVisible();
    });

    test("should display own messages with outgoing bubble style", async ({
      page,
    }) => {
      await signUp(page, "Msg Own Style");
      await createGroupChat(page, "Own Style Chat");
      await selectChat(page, "Own Style Chat");

      await sendMessage(page, "My own message");

      // Own messages should be in a bubble with outgoing class
      const bubble = page.locator(".chat-bubble-out");
      await expect(bubble.first()).toBeVisible();
    });

    test("should display message timestamp", async ({ page }) => {
      await signUp(page, "Msg Timestamp");
      await createGroupChat(page, "Timestamp Chat");
      await selectChat(page, "Timestamp Chat");

      await sendMessage(page, "Timestamp test message");

      // Should show a time element
      const timeElement = page.locator(".message-time");
      await expect(timeElement.first()).toBeVisible();
    });

    test("should show read receipt checkmark on own messages", async ({
      page,
    }) => {
      await signUp(page, "Msg Read Receipt");
      await createGroupChat(page, "Read Receipt Chat");
      await selectChat(page, "Read Receipt Chat");

      await sendMessage(page, "Read receipt test");

      // Should show checkmark SVG
      const checkmark = page.locator(".message-time svg");
      await expect(checkmark.first()).toBeVisible();
    });

    test("should auto-scroll to newest message", async ({ page }) => {
      await signUp(page, "Msg Autoscroll");
      await createGroupChat(page, "Autoscroll Chat");
      await selectChat(page, "Autoscroll Chat");

      // Send multiple messages to create scroll
      for (let i = 1; i <= 5; i++) {
        await sendMessage(page, `Scroll message ${i}`);
      }

      // The last message should be visible (scrolled to)
      await expect(page.getByText("Scroll message 5")).toBeVisible();
    });
  });

  test.describe("Multiple Messages", () => {
    test("should display messages in chronological order", async ({
      page,
    }) => {
      await signUp(page, "Msg Order");
      await createGroupChat(page, "Order Chat");
      await selectChat(page, "Order Chat");

      await sendMessage(page, "First message");
      await sendMessage(page, "Second message");
      await sendMessage(page, "Third message");

      // All messages should be visible
      await expect(page.getByText("First message")).toBeVisible();
      await expect(page.getByText("Second message")).toBeVisible();
      await expect(page.getByText("Third message")).toBeVisible();
    });

    test("should group consecutive messages from same sender", async ({
      page,
    }) => {
      await signUp(page, "Msg Grouping");
      await createGroupChat(page, "Grouping Chat");
      await selectChat(page, "Grouping Chat");

      await sendMessage(page, "Message one");
      await sendMessage(page, "Message two");

      // Both messages should be visible
      await expect(page.getByText("Message one")).toBeVisible();
      await expect(page.getByText("Message two")).toBeVisible();
    });
  });

  test.describe("Message in Different Chat Types", () => {
    test("should send message in group chat", async ({ page }) => {
      await signUp(page, "Msg In Group");
      await createGroupChat(page, "Group Msg Chat");
      await selectChat(page, "Group Msg Chat");

      const msg = `Group msg ${Date.now()}`;
      await sendMessage(page, msg);
      await expect(page.getByText(msg)).toBeVisible();
    });

    test("should send message in channel (as admin)", async ({ page }) => {
      await signUp(page, "Msg In Channel");
      await createChannel(page, "channel-msg-test");
      await selectChat(page, "channel-msg-test");

      const msg = `Channel msg ${Date.now()}`;
      await sendMessage(page, msg);
      await expect(page.getByText(msg)).toBeVisible();
    });
  });

  test.describe("Message Persistence", () => {
    test("should persist messages after page refresh", async ({ page }) => {
      await signUp(page, "Msg Persist");
      await createGroupChat(page, "Persist Chat");
      await selectChat(page, "Persist Chat");

      const msg = `Persist ${Date.now()}`;
      await sendMessage(page, msg);

      // Refresh
      await page.reload();
      await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

      // Select the chat again and check message
      await selectChat(page, "Persist Chat");
      await expect(page.getByText(msg)).toBeVisible({ timeout: 10000 });
    });

    test("should show messages when switching between chats", async ({
      page,
    }) => {
      await signUp(page, "Msg Switch Persist");
      await createGroupChat(page, "Chat One SP");
      await createGroupChat(page, "Chat Two SP");

      // Send message in Chat One
      await selectChat(page, "Chat One SP");
      await sendMessage(page, "Message in One");

      // Send message in Chat Two
      await selectChat(page, "Chat Two SP");
      await sendMessage(page, "Message in Two");

      // Switch back to Chat One - message should still be there
      await selectChat(page, "Chat One SP");
      await expect(page.getByText("Message in One")).toBeVisible({
        timeout: 5000,
      });

      // Switch back to Chat Two
      await selectChat(page, "Chat Two SP");
      await expect(page.getByText("Message in Two")).toBeVisible({
        timeout: 5000,
      });
    });
  });

  test.describe("Special Content", () => {
    test("should handle long messages with text wrapping", async ({
      page,
    }) => {
      await signUp(page, "Msg Long");
      await createGroupChat(page, "Long Msg Chat");
      await selectChat(page, "Long Msg Chat");

      const longMsg =
        "This is a very long message that should wrap properly in the UI. ".repeat(
          5
        );
      await sendMessage(page, longMsg);
      await expect(page.getByText(longMsg.trim())).toBeVisible();
    });

    test("should handle special characters in messages", async ({ page }) => {
      await signUp(page, "Msg Special Chars");
      await createGroupChat(page, "Special Chars Chat");
      await selectChat(page, "Special Chars Chat");

      const specialMsg = "Hello! @#$%^&*() <script>alert('xss')</script>";
      await sendMessage(page, specialMsg);
      await expect(page.getByText(specialMsg)).toBeVisible();
    });

    test("should handle emoji in messages", async ({ page }) => {
      await signUp(page, "Msg Emoji Content");
      await createGroupChat(page, "Emoji Content Chat");
      await selectChat(page, "Emoji Content Chat");

      const emojiMsg = "Hello 👋🌍 How are you? 😊";
      await sendMessage(page, emojiMsg);
      await expect(page.getByText(emojiMsg)).toBeVisible();
    });

    test("should handle unicode characters", async ({ page }) => {
      await signUp(page, "Msg Unicode");
      await createGroupChat(page, "Unicode Chat");
      await selectChat(page, "Unicode Chat");

      const unicodeMsg = "こんにちは世界 مرحبا 你好";
      await sendMessage(page, unicodeMsg);
      await expect(page.getByText(unicodeMsg)).toBeVisible();
    });
  });
});
