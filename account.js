(() => {
    const guestKey = 'borrow-with-ease:v1';
    const dialog = document.getElementById('account-dialog');
    const button = document.getElementById('account-button');
    const form = document.getElementById('account-form');
    const contact = document.getElementById('account-contact');
    const password = document.getElementById('account-password');
    const modeButton = document.getElementById('account-mode');
    const submit = document.getElementById('account-submit');
    const guest = document.getElementById('account-guest');
    const message = document.getElementById('account-message');
    const methods = [...dialog.querySelectorAll('[data-method]')];
    const configured = Boolean(ACCOUNT_CONFIG.url && ACCOUNT_CONFIG.publishableKey);

    let client;
    let user;
    let method = 'email';
    let mode = 'signup';
    let sending = false;
    let syncing = false;
    let exitOffered = false;
    let pending = {};

    const pendingKey = () => STORAGE_KEY + ':pending';
    function notice(text, error = false) {
        setMessage(message, text, error);
    }

    function chooseMode(next) {
        mode = next;
        const creating = mode === 'signup';
        document.getElementById('account-title').textContent = creating ? 'Create account.' : 'Log in.';
        document.getElementById('account-switch-text').textContent = creating ? 'Already have an account?' : 'New to Borrow With Ease?';
        modeButton.textContent = creating ? 'Log in' : 'Create account';
        password.autocomplete = creating ? 'new-password' : 'current-password';
        password.minLength = creating ? 8 : 1;
        password.placeholder = creating ? 'At least 8 characters' : 'Your password';
        document.getElementById('password-hint').hidden = !creating;
        password.value = '';
        submit.textContent = creating ? 'Create account' : 'Log in';
        notice(configured ? '' : 'Account sign-in will be available when cloud storage is connected.', !configured);
    }

    function chooseMethod(next) {
        method = next;
        contact.type = method === 'email' ? 'email' : 'tel';
        contact.autocomplete = method === 'email' ? 'email' : 'tel';
        contact.placeholder = method === 'email' ? 'you@example.com' : '+1 555 123 4567';
        document.getElementById('contact-label').textContent = method === 'email' ? 'Email address' : 'Phone number (with country code)';
        contact.value = '';
        password.value = '';
        methods.forEach((entry) => {
            const active = entry.dataset.method === method;
            entry.classList.toggle('active', active);
            entry.setAttribute('aria-pressed', String(active));
        });
        notice(configured ? '' : 'Account sign-in will be available when cloud storage is connected.', !configured);
    }

    function openAccount(exit = false) {
        if (user || dialog.open) return;
        document.getElementById('account-description').textContent = exit
            ? 'Before you leave, sign in to bring your items to another browser.'
            : 'Keep your lending list with you, wherever you open it.';
        chooseMode('signup');
        chooseMethod('email');
        dialog.showModal();
    }

    function status(text, error = false) {
        saveStatus.classList.toggle('unsaved', error);
        saveStatus.lastChild.textContent = ' ' + text;
    }

    function persistPending() {
        localStorage.setItem(pendingKey(), JSON.stringify(pending));
    }

    window.accountSync = {
        recordChanges(previous, next) {
            if (!user) return;
            const oldItems = new Map(previous.map((item) => [item.id, item]));
            const newItems = new Map(next.map((item) => [item.id, item]));
            for (const [id, item] of newItems) {
                if (JSON.stringify(oldItems.get(id)) !== JSON.stringify(item)) pending[id] = item;
            }
            for (const id of oldItems.keys()) {
                if (!newItems.has(id)) pending[id] = null;
            }
            persistPending();
            setTimeout(sync, 0);
        }
    };

    // Upload only changed records, so editing one item cannot overwrite the rest of the account.
    async function sync() {
        if (!user || syncing) return;
        syncing = true;
        const owner = user.id;
        try {
            while (Object.keys(pending).length) {
                const batch = Object.entries(pending);
                for (const [id, item] of batch) {
                    const result = item
                        ? await client.from('lending_items').upsert({ user_id: owner, item_id: id, record: item })
                        : await client.from('lending_items').delete().eq('user_id', owner).eq('item_id', id);
                    if (result.error) throw result.error;
                    if (pending[id] === item) delete pending[id];
                    persistPending();
                }
            }
            const result = await client.from('lending_items').select('record').eq('user_id', owner);
            if (result.error) throw result.error;
            if (Object.keys(pending).length === 0) {
                const remote = result.data.map((row) => row.record);
                const order = new Map(state.items.map((item, index) => [item.id, index]));
                remote.sort((a, b) => (order.get(a.id) ?? -1) - (order.get(b.id) ?? -1));
                state = { ...state, items: remote };
                localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
                render();
                status('Synced to your account');
            }
        } catch {
            status('Sync pending — saved on this device', true);
        } finally {
            syncing = false;
        }
    }

    async function enterAccount(session) {
        const guestState = loadState();
        user = session.user;
        STORAGE_KEY = guestKey + ':' + user.id;
        state = loadState();
        pending = JSON.parse(localStorage.getItem(pendingKey()) || '{}');
        // Merge existing guest items into the signed-in inventory once.
        if (guestState.items.length) {
            const existing = new Set(state.items.map((item) => item.id));
            for (const item of guestState.items) {
                if (!existing.has(item.id)) {
                    state.items.unshift(item);
                    pending[item.id] = item;
                }
            }
            persistPending();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            localStorage.removeItem(guestKey);
        }
        button.textContent = 'Sign out';
        document.getElementById('footer-save').textContent = 'Your list is linked to your account.';
        render();
        dialog.close();
        status('Syncing your list…');
        await sync();
    }

    async function ensureClient() {
        if (!configured) throw new Error('Account sign-in will be available when cloud storage is connected.');
        if (!client) {
            const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
            client = createClient(ACCOUNT_CONFIG.url, ACCOUNT_CONFIG.publishableKey);
        }
    }

    methods.forEach((entry) => entry.addEventListener('click', () => {
        if (!sending) chooseMethod(entry.dataset.method);
    }));
    modeButton.addEventListener('click', () => {
        if (!sending) chooseMode(mode === 'signup' ? 'login' : 'signup');
    });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (sending) return;
        sending = true;
        submit.disabled = true;
        guest.disabled = true;
        modeButton.disabled = true;
        contact.readOnly = true;
        password.readOnly = true;
        try {
            await ensureClient();
            const value = contact.value.trim().replace(method === 'phone' ? /\s+/g : /$^/, '');
            if (method === 'phone' && !/^\+[1-9]\d{6,14}$/.test(value)) {
                throw new Error('Enter your phone number with its country code, beginning with +.');
            }
            const credentials = { [method]: value, password: password.value };
            const { data, error } = mode === 'signup'
                ? await client.auth.signUp(credentials)
                : await client.auth.signInWithPassword(credentials);
            if (error) throw error;
            if (!data.session) {
                throw new Error('Account confirmation is required by the server. Please contact the site administrator.');
            }
            password.value = '';
            await enterAccount(data.session);
        } catch (error) {
            notice(error.message || 'Could not sign in. Please try again.', true);
        } finally {
            sending = false;
            submit.disabled = false;
            guest.disabled = false;
            modeButton.disabled = false;
            contact.readOnly = false;
            password.readOnly = false;
        }
    });

    dialog.addEventListener('close', () => { password.value = ''; contact.value = ''; });
    guest.addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', (event) => {
        if (sending) event.preventDefault();
    });
    button.addEventListener('click', async () => {
        if (!user) return openAccount();
        if (syncing) return;
        await sync();
        if (Object.keys(pending).length) {
            status('Sync first before signing out', true);
            return;
        }
        const { error } = await client.auth.signOut();
        if (error) return status('Could not sign out', true);
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(pendingKey());
        user = null;
        STORAGE_KEY = guestKey;
        state = loadState();
        button.textContent = 'Sign in';
        document.getElementById('footer-save').textContent = 'Your list stays saved in this browser.';
        showSaveStatus(true);
        render();
        openAccount();
    });

    // Browsers control the wording of close-tab confirmation dialogs.
    window.addEventListener('beforeunload', (event) => {
        if ((!user && state.items.length) || (user && Object.keys(pending).length)) {
            event.preventDefault();
            event.returnValue = '';
        }
    });
    document.addEventListener('mouseout', (event) => {
        if (!user && state.items.length && !exitOffered && event.relatedTarget === null && event.clientY <= 0) {
            exitOffered = true;
            openAccount(true);
        }
    });
    window.addEventListener('online', sync);
    window.addEventListener('focus', sync);
    setInterval(sync, 15000);

    async function initialize() {
        if (configured) {
            try {
                await ensureClient();
                const { data, error } = await client.auth.getSession();
                if (error) throw error;
                if (data.session) return enterAccount(data.session);
            } catch {
                openAccount();
                notice('Could not connect to account storage. You can continue on this device.', true);
                return;
            }
        }
        openAccount();
    }
    initialize();
})();
