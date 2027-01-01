# Borrow With Ease V3

Borrow With Ease is a simple inventory and lending tracker for game nights, school supplies, tools, or anything else you share. Keep track of what you own, what is available, who has borrowed it, and when it is returned.

**[Open Borrow With Ease](https://asimgezer.github.io/borrow-with-ease/)**

## What's new in V3

- An account screen for creating an account or logging in with an email address or phone number and a password.
- A guest option for using the tracker without an account.
- A sign-in reminder when leaving the website.
- Individual Delete buttons for available and loaned-out items.
- Two mobile tabs, **Available items** and **Loaned out**.
- Duplicate items are tracked independently with hidden IDs.

## How to use Borrow With Ease

### 1. Get started

Open the website and select **Continue without signing in** to start in guest mode. Your list is saved automatically in the browser you are using.

The account screen also includes **Create account** and **Log in** options. Cloud accounts require a connected Supabase project and are currently unavailable on the default deployment.

### 2. Add items

1. Enter an item name, such as Controller or Board game, in **Add an item**.
2. Select **Add available item**.
3. Repeat for every item you want to track. You can add multiple items with the same name.

### 3. Lend an item

1. Select **Lend item** beside an available item, or choose it from the available item list in the **Lend an item** form.
2. Enter the borrower's name.
3. Select **Register loan**. The item is now marked as loaned out, along with the borrower's name.

### 4. Return, rename or delete items

- **Mark returned** makes a loaned-out item available again.
- **Rename** lets you change an item's name while retaining its current status.
- **Delete** removes one item after you confirm. Deleting a loaned-out item also removes its active loan record.
- **Reset available items** clears all available items after confirmation. Items currently loaned out stay in the list.

### 5. Find items and use the mobile version

Use the search box to find an item by its name or borrower. Desktop users can filter the list by All, Borrowed or Available.

On a mobile device:

- **Available items** shows the items ready to lend, along with the forms for adding and lending items.
- **Loaned out** shows the items people are currently borrowing. Select **Mark returned** when an item comes back.

## Accounts and saving

Guest inventory is saved in your browser's localStorage and persists between visits on the same website and browser. Items from earlier versions are automatically upgraded.

Once cloud accounts are configured:

1. Choose **Email** or **Phone number** on the account screen.
2. Enter your email address or phone number (including its country code), choose a password with at least eight characters, and select **Create account**.
3. In another browser, select **Already have an account? Log in** and enter the same email address or phone number and password.
4. Existing guest items are imported into your account when you sign in, and your inventory synchronizes across browsers.

When you leave the site with a guest inventory, the browser may display a standard leave-page confirmation. On desktop, moving toward the browser toolbar can also open a reminder to sign in.

## Run locally

Download the repository and open `index.html`. The app uses HTML, CSS and JavaScript. No server or installation is required for guest mode.

## Configure cloud accounts

Cloud synchronization uses Supabase. To enable it:

1. Create a Supabase project and run `supabase-schema.sql` in its SQL editor.
2. Enable email and phone sign-in and new user signups in Authentication. Set the minimum password length to at least eight characters.
3. The password-only registration flow requires Confirm Email and Confirm Phone to be disabled. These identifiers are then unverified, so ownership must be verified independently before using them for account recovery.
4. Set `url` and `publishableKey` in `account-config.js` to the project URL and public publishable key. Never put a secret or service-role key in the website.
5. Deploy the site and verify creating an account, logging in from another browser, and syncing inventory changes.

Database row-level security restricts each account to its own data. Use the same identifier and password across browsers.

Provider documentation:

- [Password-based authentication](https://supabase.com/docs/guides/auth/passwords)
- [Phone sign-in](https://supabase.com/docs/guides/auth/phone-login)
- [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
