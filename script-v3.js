let STORAGE_KEY = 'borrow-with-ease:v1';
const form = document.getElementById('loan-form');
const personInput = document.getElementById('person');
const itemInput = document.getElementById('item');
const formMessage = document.getElementById('form-message');
const inventoryForm = document.getElementById('inventory-form');
const inventoryInput = document.getElementById('inventory-item');
const inventoryMessage = document.getElementById('inventory-message');
const itemHint = document.getElementById('item-hint');
const list = document.getElementById('item-list');
const searchInput = document.getElementById('search');
const filters = [...document.querySelectorAll('.filter')];
const emptyState = document.getElementById('empty-state');
const saveStatus = document.getElementById('save-status');
const resetButton = document.getElementById('reset-items');
const resetDialog = document.getElementById('reset-dialog');
const resetDescription = document.getElementById('reset-description');
const resetMessage = document.getElementById('reset-message');
const renameDialog = document.getElementById('rename-dialog');
const renameForm = document.getElementById('rename-form');
const renameInput = document.getElementById('rename-item');
const desk = document.getElementById('desk');
const mobileTabs = [...document.querySelectorAll('.mobile-tab')];

let hasUnsavedChanges = false;
let state = loadState();
let resetSelection = [];
let renamingId = null;

function showSaveStatus(saved) {
    saveStatus.classList.toggle('unsaved', !saved);
    saveStatus.lastChild.textContent = saved ? ' Saved on this device' : ' Could not save on this device';
}

function loadState(fallback = { items: [], filter: 'all' }, retry = true) {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === null) {
            return { items: [], filter: 'all' };
        }
        if (saved) {
            const data = JSON.parse(saved);
            if (Array.isArray(data.items)) {
                const filter = ['all', 'borrowed', 'available'].includes(data.filter) ? data.filter : 'all';
                const ids = new Set();
                let migrated = false;
                const items = data.items.map((record) => {
                    if (typeof record.id !== 'string' || !record.id || ids.has(record.id)) {
                        record.id = createItemId(ids);
                        migrated = true;
                    }
                    ids.add(record.id);
                    return record;
                });
                const loaded = { ...data, items, filter };
                if (migrated) {
                    // A cached page may have saved another item during migration.
                    // Re-read that version before writing IDs to the shared key.
                    if (localStorage.getItem(STORAGE_KEY) === saved) {
                        saveState(loaded);
                    } else if (retry) {
                        return loadState(fallback, false);
                    }
                }
                return loaded;
            }
        }
    } catch (error) {
        showSaveStatus(false);
    }
    return fallback;
}

function saveState(snapshot = state) {
    try {
        const previous = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"items":[]}');
        window.accountSync?.recordChanges(previous.items, snapshot.items);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
        hasUnsavedChanges = false;
        showSaveStatus(true);
    } catch (error) {
        hasUnsavedChanges = true;
        showSaveStatus(false);
    }
}

function refreshState() {
    if (!hasUnsavedChanges) {
        state = loadState(state);
    }
}

function normalize(value) {
    return value.trim().replace(/\s+/g, ' ');
}

function itemKey(value) {
    return normalize(value).toLowerCase();
}

function createItemId(usedIds) {
    let id;
    do {
        id = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    } while (usedIds.has(id));
    return id;
}

function itemName(record) {
    return record.displayName ?? record.name;
}

// Older pages select records by their original name field. Keep that field
// unique so cached pages can still lend and return individual copies.
function legacyName(name, excludedId = null) {
    const used = new Set();
    for (const record of state.items) {
        if (record.id !== excludedId) {
            used.add(itemKey(record.name));
            for (const formerName of record.legacyAliases || []) {
                used.add(itemKey(formerName));
            }
        }
    }
    let alias = name;
    let number = 2;
    while (used.has(itemKey(alias))) {
        alias = `${name} (${number})`;
        number += 1;
    }
    return alias;
}

function showMobileView(view) {
    desk.dataset.mobileView = view;
    mobileTabs.forEach((tab) => {
        const active = tab.dataset.view === view;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-pressed', String(active));
    });
}

mobileTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
        showMobileView(tab.dataset.view); render();
        if (window.matchMedia?.('(max-width: 800px)').matches) {
            desk.scrollIntoView({ block: 'start' });
        }
    });
});

function setFieldError(input, message = '') {
    const error = document.getElementById(`${input.id}-error`);
    error.textContent = message;
    error.hidden = !message;
    if (message) {
        input.setAttribute('aria-invalid', 'true');
    } else {
        input.removeAttribute('aria-invalid');
    }
}

function setMessage(element, message = '', isError = false) {
    element.textContent = message;
    element.classList.toggle('error', isError);
}

inventoryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const item = normalize(inventoryInput.value);

    if (!item) {
        setFieldError(inventoryInput, "You forgot to write the item name. Can't add an item without its name.");
        setMessage(inventoryMessage, 'Please enter an item name.', true);
        inventoryInput.focus();
        return;
    }

    refreshState();
    const id = createItemId(new Set(state.items.map((record) => record.id)));
    state.items.unshift({ id, name: legacyName(item), displayName: item, borrower: '', status: 'available' });
    if (state.filter === 'borrowed') {
        state.filter = 'all';
    }
    searchInput.value = '';
    saveState();
    inventoryForm.reset();
    setFieldError(inventoryInput);
    setMessage(inventoryMessage, `${item} is available and ready to lend.`);
    render();
    inventoryInput.focus();
});

inventoryInput.addEventListener('input', () => {
    setFieldError(inventoryInput);
    setMessage(inventoryMessage);
});

form.addEventListener('submit', (event) => {
    event.preventDefault();
    const person = normalize(personInput.value);
    const item = itemInput.value;
    setFieldError(personInput, person ? '' : "You forgot to write the name. Can't register without the name of the person.");
    setFieldError(itemInput, item ? '' : "You forgot to select an item. Can't register without the name of the item.");

    if (!person || !item) {
        setMessage(formMessage, 'Please fill in the missing information.', true);
        (person ? itemInput : personInput).focus();
        return;
    }

    refreshState();
    const record = state.items.find((entry) => entry.id === item);
    if (!record || record.status !== 'available') {
        render();
        const message = record ? `${itemName(record)} is not available. ${record.borrower} is still borrowing it.` : 'Choose an available item from your list.';
        setFieldError(itemInput, message);
        setMessage(formMessage, 'Only available items can be lent.', true);
        itemInput.focus();
        return;
    }

    record.borrower = person;
    record.status = 'borrowed';

    // Keep the registered loan visible.
    if (state.filter === 'available') {
        state.filter = 'all';
    }
    searchInput.value = '';
    saveState();
    form.reset();
    if (!inventoryInput.hasAttribute('aria-invalid')) {
        setMessage(inventoryMessage);
    }
    setMessage(formMessage, `${itemName(record)} has been lent to ${person}.`);
    render();
    personInput.focus();
});

[personInput, itemInput].forEach((input) => {
    input.addEventListener('input', () => {
        if (input.hasAttribute('aria-invalid')) {
            setFieldError(input);
        }
        setMessage(formMessage);
    });
});

function returnItem(previousRecord) {
    refreshState();
    const record = state.items.find((entry) => entry.id === previousRecord.id);
    if (!record || record.status !== 'borrowed' || record.borrower !== previousRecord.borrower) {
        render();
        setMessage(resetMessage, `${itemName(previousRecord)}'s loan has changed. Check its current status.`, true);
        return;
    }

    record.status = 'available';
    saveState();
    setMessage(formMessage);
    render();
    setMessage(resetMessage, `${itemName(record)} has been returned and is available again.`);

    const matchingButton = [...list.querySelectorAll('button')].find((button) => button.dataset.item === record.id);
    if (matchingButton) {
        matchingButton.focus();
    } else {
        filters.find((filter) => filter.dataset.filter === state.filter).focus();
    }
}

function prepareLoan(record) {
    itemInput.value = record.id;
    setFieldError(itemInput);
    setMessage(formMessage, 'Enter the borrower’s name to lend this item.');
    showMobileView('available');
    render();
    personInput.focus();
}

function createItemRow(record) {
    const borrowed = record.status === 'borrowed';
    const row = document.createElement('li');
    row.className = `item-row ${record.status}`;

    const mark = document.createElement('span');
    mark.className = 'check-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = borrowed ? '' : '✓';

    const info = document.createElement('div');
    info.className = 'item-info';
    const name = document.createElement('h3');
    name.textContent = itemName(record);
    const borrower = document.createElement('p');
    if (record.borrower) {
        borrower.append(borrowed ? 'Borrowed by ' : 'Returned by ');
        const borrowerName = document.createElement('strong');
        borrowerName.textContent = record.borrower;
        borrower.append(borrowerName);
    } else {
        borrower.textContent = 'Ready to lend';
    }
    info.append(name);
    info.append(borrower);

    const actions = document.createElement('div');
    actions.className = 'item-actions';
    const status = document.createElement('span');
    status.className = `status-badge ${record.status}`;
    status.textContent = borrowed ? 'Not available' : 'Available';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'item-action';
    button.dataset.item = record.id;
    button.textContent = borrowed ? '✓ Mark returned' : '↗ Lend item';
    const label = itemName(record);
    button.setAttribute('aria-label', borrowed ? `Mark ${label} returned` : `Lend ${label}`);
    button.addEventListener('click', () => borrowed ? returnItem(record) : prepareLoan(record));
    const renameButton = document.createElement('button');
    renameButton.type = 'button';
    renameButton.className = 'item-action';
    renameButton.dataset.rename = record.id;
    renameButton.textContent = 'Rename';
    renameButton.setAttribute('aria-label', `Rename ${label}`);
    renameButton.addEventListener('click', () => openRename(record.id));
    const actionGroup = document.createElement('div');
    actionGroup.className = 'item-action-group';
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'item-action delete-action';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', 'Delete ' + label);
    deleteButton.addEventListener('click', () => {
        if (!window.confirm('Delete ' + label + '?' + (borrowed ? ' This will also remove its active loan.' : ''))) return;
        refreshState();
        state.items = state.items.filter((entry) => entry.id !== record.id);
        saveState();
        render();
        setMessage(resetMessage, label + ' has been deleted.');
    });
    actionGroup.append(button, renameButton, deleteButton);
    actions.append(status, actionGroup);
    row.append(mark, info, actions);
    return row;
}

function renderAvailableItems() {
    const availableItems = state.items.filter((record) => record.status === 'available');
    resetButton.disabled = availableItems.length === 0;
    const selectedItem = itemInput.value;
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.disabled = true;
    placeholder.defaultSelected = true;
    placeholder.textContent = availableItems.length ? 'Choose an available item' : 'No available items';

    const options = availableItems.map((record) => {
        const option = document.createElement('option');
        option.value = record.id;
        option.textContent = itemName(record);
        return option;
    });

    itemInput.replaceChildren(placeholder, ...options);
    itemInput.value = availableItems.some((record) => record.id === selectedItem) ? selectedItem : '';
    if (availableItems.length) {
        itemHint.textContent = 'Only available items can be borrowed.';
    } else {
        itemHint.textContent = state.items.length ? 'Everything is borrowed. Return or add an item first.' : 'Add an item to your list before lending.';
    }
}

function availableItemIds() {
    return state.items.filter((record) => record.status === 'available').map((record) => record.id).sort();
}

function describeReset(ids, changed = false) {
    resetSelection = ids;
    const count = ids.length;
    const notice = changed ? 'The available items have changed. Please confirm again. ' : '';
    resetDescription.textContent = `${notice}Remove ${count} available ${count === 1 ? 'item' : 'items'} from your list? Active loans stay in your list. You'll need to add the removed items again.`;
}

resetButton.addEventListener('click', () => {
    refreshState();
    render();
    const ids = availableItemIds();
    if (ids.length === 0) {
        setMessage(resetMessage, 'There are no available items to reset.');
        return;
    }
    describeReset(ids);
    resetDialog.showModal();
});

document.getElementById('cancel-reset').addEventListener('click', () => {
    resetDialog.close();
});

document.getElementById('confirm-reset').addEventListener('click', () => {
    refreshState();
    const ids = availableItemIds();
    if (ids.length === 0) {
        render();
        setMessage(resetMessage, 'There are no available items to reset.');
        resetDialog.close();
        return;
    }
    if (JSON.stringify(ids) !== JSON.stringify(resetSelection)) {
        render();
        describeReset(ids, true);
        return;
    }
    state.items = state.items.filter((record) => record.status !== 'available');
    if (state.filter === 'available') {
        state.filter = 'all';
    }
    searchInput.value = '';
    saveState();
    setFieldError(itemInput);
    setMessage(formMessage);
    if (!inventoryInput.hasAttribute('aria-invalid')) {
        setMessage(inventoryMessage);
    }
    render();
    setMessage(resetMessage, `${ids.length} available ${ids.length === 1 ? 'item' : 'items'} removed.`);
    resetDialog.close();
});

resetDialog.addEventListener('close', () => {
    (resetButton.disabled ? filters.find((filter) => filter.dataset.filter === state.filter) : resetButton).focus();
});

function openRename(id) {
    refreshState();
    const record = state.items.find((entry) => entry.id === id);
    if (!record) {
        render();
        setMessage(resetMessage, 'This item has been removed. Check your list.', true);
        return;
    }
    renamingId = id;
    renameInput.value = itemName(record);
    setFieldError(renameInput);
    renameDialog.showModal();
}

renameForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = normalize(renameInput.value);
    if (!name) {
        setFieldError(renameInput, 'Please enter an item name.');
        renameInput.focus();
        return;
    }
    refreshState();
    const record = state.items.find((entry) => entry.id === renamingId);
    if (!record) {
        render();
        setFieldError(renameInput, 'This item has been removed.');
        return;
    }
    const previousName = itemName(record);
    if (name !== previousName) {
        const nextAlias = legacyName(name, record.id);
        // Avoid reusing a renamed item's former alias for another physical item
        // while an older open page might still have that alias selected.
        if (itemKey(nextAlias) !== itemKey(record.name)) {
            record.legacyAliases = [...new Set([...(record.legacyAliases || []), record.name])];
        }
        record.name = nextAlias;
        record.displayName = name;
        searchInput.value = '';
        saveState();
        setMessage(resetMessage, `${previousName} has been renamed to ${name}.`);
    }
    render();
    renameDialog.close();
});

renameInput.addEventListener('input', () => setFieldError(renameInput));
document.getElementById('cancel-rename').addEventListener('click', () => renameDialog.close());
renameDialog.addEventListener('close', () => {
    const button = [...list.querySelectorAll('button')].find((entry) => entry.dataset.rename === renamingId);
    (button || searchInput).focus();
    renamingId = null;
});

function render() {
    const total = state.items.length;
    const borrowed = state.items.filter((record) => record.status === 'borrowed').length;
    const query = itemKey(searchInput.value);

    document.getElementById('total-count').textContent = total;
    document.getElementById('borrowed-count').textContent = borrowed;
    document.getElementById('available-count').textContent = total - borrowed;
    document.getElementById('item-summary').textContent = `${total} ${total === 1 ? 'item' : 'items'} in your list`;
    renderAvailableItems();

    filters.forEach((button) => {
        const active = button.dataset.filter === state.filter;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });

    const mobile = window.matchMedia('(max-width: 800px)').matches;
    const activeFilter = mobile ? desk.dataset.mobileView : state.filter;
    document.getElementById('ledger-title').textContent = mobile
        ? (activeFilter === 'available' ? 'Available items' : 'Loaned out') : 'My stuff';
    const visibleItems = state.items.filter((record) => {
        const matchesFilter = activeFilter === 'all' || record.status === activeFilter;
        const matchesQuery = itemKey(itemName(record)).includes(query) || itemKey(record.name).includes(query) || itemKey(record.borrower || '').includes(query);
        return matchesFilter && matchesQuery;
    });

    list.replaceChildren(...visibleItems.map(createItemRow));
    emptyState.hidden = visibleItems.length > 0;
    if (total === 0) {
        document.getElementById('empty-title').textContent = 'Nothing on the list yet';
        document.getElementById('empty-text').textContent = 'Add an available item to start your inventory.';
    } else if (mobile && !query) {
        document.getElementById('empty-title').textContent = activeFilter === 'available' ? 'No available items' : 'No items loaned out';
        document.getElementById('empty-text').textContent = activeFilter === 'available' ? 'Add an item or mark one returned.' : 'Lend an item to see it here.';
    } else {
        document.getElementById('empty-title').textContent = 'No matching items';
        document.getElementById('empty-text').textContent = 'Choose a different filter or search for something else.';
    }
}

filters.forEach((button) => {
    button.addEventListener('click', () => {
        refreshState();
        state.filter = button.dataset.filter;
        saveState();
        render();
    });
});

window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
        refreshState();
        render();
    }
});

window.matchMedia('(max-width: 800px)').addEventListener('change', render);
searchInput.addEventListener('input', render);
render();
