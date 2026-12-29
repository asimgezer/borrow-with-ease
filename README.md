# Borrow With Ease

Borrow With Ease is a retro checklist-style website for tracking game night items and who is borrowing them. It is built with HTML, CSS and JavaScript.

https://asimgezer.github.io/Borrow-with-ease/

## How to use it

1. Visit the [live site](https://asimgezer.github.io/Borrow-with-ease/) or download the project and open `index.html` in your browser. No installation or server is required.
2. Enter an item name and click **Add available item** to add it to your inventory. Multiple items can have the same name, and individual copies are tracked separately.
3. Enter the borrower's name, choose an available item and click **Register loan**. The item will show **Not available** and the borrower's name.
4. Click **Mark returned** when the borrower gives the item back. It becomes **Available** again.
5. Click **Rename** on any item to change its name while keeping its current borrower and status. On mobile, use the **Lend items** and **My items** tabs to switch between the forms and inventory.
6. Use the filters and search to find items or borrowers.
7. To clear available inventory, click **Reset available items** and confirm the reset. Active loans stay on the list.

Your inventory and filter preferences are saved in your browser's localStorage, so they persist between visits and website updates on the same browser and site address. Records from the original version are automatically upgraded. Cached older pages can still open and update the inventory, using numbered names for duplicate copies when necessary. The original script is retained for those pages; the updated site uses `script-v2.js`.
