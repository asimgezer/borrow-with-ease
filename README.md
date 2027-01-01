# Borrow With Ease

Borrow With Ease is a retro checklist-style website for tracking game night items and who is borrowing them. It is built with HTML, CSS and JavaScript.

https://asimgezer.github.io/borrow-with-ease/

## How to use it

1. Visit the live site above or download the project and open `index.html` in your browser. No installation or server is required.
2. Enter an item name and click **Add available item** to add it to your inventory. Multiple items can have the same name, and individual copies are tracked separately.
3. Enter the borrower's name, choose an available item and click **Register loan**. The item will show **Not available** and the borrower's name.
4. Click **Mark returned** when the borrower gives the item back. It becomes **Available** again.
5. Click **Rename** on any item to change its name while keeping its current borrower and status. Click **Delete** to remove an individual item, including an active loan if you confirm. On mobile, use **Available items** and **Loaned out** to switch between the two inventories.
6. Use the filters and search to find items or borrowers.
7. To clear available inventory, click **Reset available items** and confirm the reset. Active loans stay on the list.

Your inventory and filter preferences are saved in your browser's localStorage, so they persist between visits and website updates on the same browser and site address. Records from the original version are automatically upgraded. Cached older pages can still open and update the inventory, using numbered names for duplicate copies when necessary. The original script is retained for those pages; V3 uses `script-v3.js`.

## V3 accounts

Guest mode continues to work without a server. V3 includes password-based registration and login with an email address or phone number, account-specific inventory synchronization, and automatic import of existing guest items when signing in. The sign-in screen also offers guest access. Browsers only permit a generic confirmation when closing a tab, so V3 additionally offers the sign-in screen when a desktop pointer moves toward the browser toolbar.

### Enable cloud accounts

1. Create a Supabase project and run the contents of `supabase-schema.sql` in its SQL editor.
2. In Authentication, enable email sign-in and new user signups. Set the minimum password length to at least 8 characters. For the requested password-only registration flow, disable Confirm Email.
3. Enable phone authentication and disable Confirm Phone. With confirmations disabled, the supplied email addresses and phone numbers are unverified identifiers. Do not rely on them as proof of ownership or use them for account recovery without independently verifying ownership.
4. Set `url` and `publishableKey` in `account-config.js` to the project URL and public publishable key. Never put a secret or service-role key in the website.
5. Serve or deploy the static files. On two different browsers, create an account on the first browser, then log in on the second using the same email address or phone number and password and confirm that adding, lending, returning, renaming, and deleting an item appears in the other browser.

The database policy restricts each account to its own items. Email and phone sign-ins create separate accounts unless the same identity is linked through Supabase. Use the same identifier and password on both browsers for the same inventory.

Provider documentation:
- [Password-based authentication](https://supabase.com/docs/guides/auth/passwords)
- [Phone sign-in](https://supabase.com/docs/guides/auth/phone-login)
- [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
