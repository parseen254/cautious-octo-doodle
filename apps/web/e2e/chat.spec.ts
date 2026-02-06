import { test, expect } from "@playwright/test";

// Helper to create a unique user and sign in
async function signUpAndSignIn(page: any, name: string) {
  const uniqueEmail = `test-${name.toLowerCase().replace(/\s/g, "-")}-${Date.now()}@example.com`;
  const password = "password123456";

  await page.goto("/auth/signup");
  await page.getByLabel(/name/i).fill(name);
  await page.getByLabel(/email/i).fill(uniqueEmail);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign up/i }).click();
  await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

  return { email: uniqueEmail, password };
}

test.describe("Chat", () => {
  test.describe("User Header", () => {
    test("should display user info and sign out button", async ({ page }) => {
      await signUpAndSignIn(page, "Header User");

      // Should see the user header with name/email and sign out button
      await expect(page.getByRole("button", { name: /sign out/i })).toBeVisible();
    });

    test("should sign out when clicking sign out button", async ({ page }) => {
      await signUpAndSignIn(page, "Signout User");

      // Click sign out
      await page.getByRole("button", { name: /sign out/i }).click();

      // Should redirect to login
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });
    });
  });

  test.describe("Chat List", () => {
    test("should display empty chat list for new user", async ({ page }) => {
      await signUpAndSignIn(page, "New User");

      // Should see the chat page with empty state
      await expect(page.getByText(/no conversations/i)).toBeVisible();
    });

    test("should display chat sidebar with new chat button", async ({ page }) => {
      await signUpAndSignIn(page, "Sidebar User");

      // Should see the sidebar with Chats heading
      await expect(page.getByRole("heading", { name: /chats/i })).toBeVisible();
      
      // Should see the new chat button
      await expect(page.getByRole("button", { name: /new chat/i })).toBeVisible();
    });
  });

  test.describe("Chat Selection", () => {
    test("should show placeholder when no chat selected", async ({ page }) => {
      await signUpAndSignIn(page, "Select User");

      // Should see placeholder text
      await expect(page.getByText(/no chat selected/i)).toBeVisible();
      await expect(page.getByText(/select a conversation/i)).toBeVisible();
    });
  });

  test.describe("Chat Creation", () => {
    test("should open create chat dialog when clicking new chat button", async ({ page }) => {
      await signUpAndSignIn(page, "Create Dialog User");

      // Click the new chat button
      await page.getByRole("button", { name: /new chat/i }).click();

      // Should see the create chat dialog
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByText(/create new chat/i)).toBeVisible();
    });

    test("should create a group chat", async ({ page }) => {
      await signUpAndSignIn(page, "Group Creator");

      // Click the new chat button
      await page.getByRole("button", { name: /new chat/i }).click();

      // Fill in the group name
      await page.getByLabel(/group name/i).fill("Test Group");
      
      // Click create
      await page.getByRole("button", { name: /^create$/i }).click();

      // Dialog should close and chat should appear in sidebar
      await expect(page.getByRole("dialog")).not.toBeVisible();
      await expect(page.getByText("Test Group")).toBeVisible({ timeout: 5000 });
    });

    test("should create a channel", async ({ page }) => {
      await signUpAndSignIn(page, "Channel Creator");

      // Click the new chat button
      await page.getByRole("button", { name: /new chat/i }).click();

      // Select channel type
      await page.getByRole("button", { name: /^channel$/i }).click();

      // Fill in the channel name and description
      await page.getByLabel(/channel name/i).fill("general");
      await page.getByLabel(/description/i).fill("General discussion");
      
      // Click create
      await page.getByRole("button", { name: /^create$/i }).click();

      // Dialog should close and channel should appear in sidebar
      await expect(page.getByRole("dialog")).not.toBeVisible();
      await expect(page.getByText("general")).toBeVisible({ timeout: 5000 });
    });

    test("should close dialog when clicking cancel", async ({ page }) => {
      await signUpAndSignIn(page, "Cancel User");

      // Click the new chat button
      await page.getByRole("button", { name: /new chat/i }).click();
      await expect(page.getByRole("dialog")).toBeVisible();

      // Click cancel
      await page.getByRole("button", { name: /cancel/i }).click();

      // Dialog should close
      await expect(page.getByRole("dialog")).not.toBeVisible();
    });
  });

  test.describe("Messaging", () => {
    test("should select a chat and show message input", async ({ page }) => {
      await signUpAndSignIn(page, "Message User");

      // Create a group chat first
      await page.getByRole("button", { name: /new chat/i }).click();
      await page.getByLabel(/group name/i).fill("Message Test Group");
      await page.getByRole("button", { name: /^create$/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();

      // Wait for the chat to appear and click it
      await page.getByText("Message Test Group").click();

      // Should see the message input area
      await expect(page.getByPlaceholder(/type a message/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /send/i })).toBeVisible();
    });

    test("should send a message", async ({ page }) => {
      await signUpAndSignIn(page, "Send User");

      // Create a group chat
      await page.getByRole("button", { name: /new chat/i }).click();
      await page.getByLabel(/group name/i).fill("Send Test Group");
      await page.getByRole("button", { name: /^create$/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();

      // Select the chat
      await page.getByText("Send Test Group").click();

      // Type and send a message
      const messageContent = `Hello from Playwright ${Date.now()}`;
      await page.getByPlaceholder(/type a message/i).fill(messageContent);
      await page.getByRole("button", { name: /send/i }).click();

      // Message should appear in the chat
      await expect(page.getByText(messageContent)).toBeVisible({ timeout: 5000 });
    });

    test("should send message with Enter key", async ({ page }) => {
      await signUpAndSignIn(page, "Enter User");

      // Create a group chat
      await page.getByRole("button", { name: /new chat/i }).click();
      await page.getByLabel(/group name/i).fill("Enter Test Group");
      await page.getByRole("button", { name: /^create$/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();

      // Select the chat
      await page.getByText("Enter Test Group").click();

      // Type a message and press Enter
      const messageContent = `Enter key test ${Date.now()}`;
      const textarea = page.getByPlaceholder(/type a message/i);
      await textarea.fill(messageContent);
      await textarea.press("Enter");

      // Message should appear
      await expect(page.getByText(messageContent)).toBeVisible({ timeout: 5000 });
    });

    test("should show empty state for new chat", async ({ page }) => {
      await signUpAndSignIn(page, "Empty Chat User");

      // Create a group chat
      await page.getByRole("button", { name: /new chat/i }).click();
      await page.getByLabel(/group name/i).fill("Empty Chat Group");
      await page.getByRole("button", { name: /^create$/i }).click();
      await expect(page.getByRole("dialog")).not.toBeVisible();

      // Select the chat
      await page.getByText("Empty Chat Group").click();

      // Should see empty message state
      await expect(page.getByText(/no messages yet/i)).toBeVisible();
    });
  });

  test.describe("Real-time Updates", () => {
    test("should show real-time updates placeholder", async ({ page }) => {
      // This is a placeholder test for real-time functionality
      // In a full implementation, you would:
      // 1. Open two browser contexts
      // 2. Sign in as two different users
      // 3. Create a direct chat between them
      // 4. Send a message from one user
      // 5. Verify it appears for the other user
      
      await signUpAndSignIn(page, "Realtime User");
      await expect(page).toHaveURL(/\/chat/);
    });
  });
});

test.describe("Session Persistence", () => {
  test("should maintain session after page refresh", async ({ page }) => {
    await signUpAndSignIn(page, "Persist User");
    
    // Verify we're on the chat page
    await expect(page).toHaveURL(/\/chat/);
    
    // Refresh the page
    await page.reload();
    
    // Should still be on chat page (not redirected to login)
    await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
    await expect(page.getByRole("heading", { name: /chats/i })).toBeVisible();
  });

  test("should maintain session when navigating", async ({ page }) => {
    await signUpAndSignIn(page, "Navigate User");
    
    // Go to home page
    await page.goto("/");
    
    // Go back to chat
    await page.goto("/chat");
    
    // Should still be authenticated
    await expect(page).toHaveURL(/\/chat/);
    await expect(page.getByRole("heading", { name: /chats/i })).toBeVisible();
  });
});
