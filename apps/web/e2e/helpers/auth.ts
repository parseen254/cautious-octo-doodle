import { type Page, expect } from "@playwright/test";

/**
 * Generate a unique email for test isolation
 */
export function uniqueEmail(prefix: string): string {
  return `test-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
}

/**
 * Default test password meeting minimum requirements
 */
export const TEST_PASSWORD = "password123456";

/**
 * Sign up a new user and wait for redirect to /chat
 * Returns the credentials for subsequent sign-in
 */
export async function signUp(
  page: Page,
  name: string,
  options?: { email?: string; password?: string }
): Promise<{ email: string; password: string; name: string }> {
  const email = options?.email ?? uniqueEmail(name.toLowerCase().replace(/\s/g, "-"));
  const password = options?.password ?? TEST_PASSWORD;

  await page.goto("/auth/signup");
  await page.getByLabel(/name/i).fill(name);
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign up/i }).click();
  await expect(page).toHaveURL(/\/chat/, { timeout: 15000 });

  return { email, password, name };
}

/**
 * Sign in with existing credentials and wait for redirect to /chat
 */
export async function signIn(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/auth/login");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/chat/, { timeout: 15000 });
}

/**
 * Sign out the current user via the menu
 */
export async function signOut(page: Page): Promise<void> {
  // Open the user menu
  await page.getByRole("button", { name: /menu/i }).click();
  // Click sign out
  await page.getByRole("button", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 });
}

/**
 * Sign out by clearing cookies (faster, no UI interaction)
 */
export async function signOutViaCookies(page: Page): Promise<void> {
  await page.context().clearCookies();
}

/**
 * Create a group chat and return to the chat page
 */
export async function createGroupChat(
  page: Page,
  name: string
): Promise<void> {
  await page.getByRole("button", { name: /new chat/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel(/group name/i).fill(name);
  await page.getByRole("button", { name: /^create$/i }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByText(name)).toBeVisible({ timeout: 5000 });
}

/**
 * Create a channel chat
 */
export async function createChannel(
  page: Page,
  name: string,
  description?: string
): Promise<void> {
  await page.getByRole("button", { name: /new chat/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: /^channel$/i }).click();
  await page.getByLabel(/channel name/i).fill(name);
  if (description) {
    await page.getByLabel(/description/i).fill(description);
  }
  await page.getByRole("button", { name: /^create$/i }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByText(name)).toBeVisible({ timeout: 5000 });
}

/**
 * Select a chat from the sidebar
 */
export async function selectChat(page: Page, name: string): Promise<void> {
  await page.getByText(name).click();
  // Wait for chat view to show the header with the name
  await expect(page.locator(".border-b").getByText(name)).toBeVisible({ timeout: 5000 });
}

/**
 * Send a message in the currently selected chat
 */
export async function sendMessage(
  page: Page,
  content: string
): Promise<void> {
  await page.getByPlaceholder(/type a message/i).fill(content);
  await page.getByRole("button", { name: /send/i }).click();
  await expect(page.getByText(content)).toBeVisible({ timeout: 5000 });
}

/**
 * Navigate to settings page
 */
export async function goToSettings(page: Page): Promise<void> {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: /settings/i })).toBeVisible();
}

/**
 * Switch to a specific settings tab
 */
export async function switchSettingsTab(
  page: Page,
  tab: "profile" | "security" | "privacy" | "account"
): Promise<void> {
  await page.getByRole("button", { name: new RegExp(`^${tab}$`, "i") }).click();
}

/**
 * Delete the current user's account (from settings page)
 */
export async function deleteAccount(page: Page): Promise<void> {
  await goToSettings(page);
  await switchSettingsTab(page, "account");
  await page.getByRole("button", { name: /delete account/i }).click();
  await page.getByRole("button", { name: /yes, delete my account/i }).click();
  await expect(page).toHaveURL(/\/goodbye/, { timeout: 15000 });
}

/**
 * Sign up, create a chat, send a message - full setup for messaging tests
 */
export async function setupUserWithChat(
  page: Page,
  userName: string,
  chatName: string,
  message?: string
): Promise<{ email: string; password: string }> {
  const creds = await signUp(page, userName);
  await createGroupChat(page, chatName);
  await selectChat(page, chatName);
  if (message) {
    await sendMessage(page, message);
  }
  return creds;
}
