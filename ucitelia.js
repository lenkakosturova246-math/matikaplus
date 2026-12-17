(() => {
    const config = window.MATIKAPLUS_SUPABASE;
    const storageBucket = 'dam tam matikaplus-materialy';
    const defaultCategories = [
        { id: null, nazov: 'Pracovné listy', ikona: '📄', nadradena: null, poradie: 10 },
        { id: null, nazov: 'Mathematík', ikona: '🧮', nadradena: 'Pracovné listy', poradie: 11 },
        { id: null, nazov: 'MedziMath', ikona: '🧩', nadradena: 'Pracovné listy', poradie: 12 },
        { id: null, nazov: 'Math+', ikona: '➕', nadradena: 'Pracovné listy', poradie: 13 },
        { id: null, nazov: 'Doučovanie', ikona: '✏️', nadradena: 'Pracovné listy', poradie: 14 },
        { id: null, nazov: 'Metodické materiály', ikona: '🎥', nadradena: null, poradie: 20 },
        { id: null, nazov: 'Mathematík', ikona: '🧮', nadradena: 'Metodické materiály', poradie: 21 },
        { id: null, nazov: 'MedziMath', ikona: '🧩', nadradena: 'Metodické materiály', poradie: 22 },
        { id: null, nazov: 'Math+', ikona: '➕', nadradena: 'Metodické materiály', poradie: 23 },
        { id: null, nazov: 'Doučovanie', ikona: '✏️', nadradena: 'Metodické materiály', poradie: 24 },
        { id: null, nazov: 'Výučbové videá YouTube', ikona: '🎥', nadradena: 'Metodické materiály', poradie: 25 },
        { id: null, nazov: 'Učebnice a pracovné zošity', ikona: '📚', nadradena: null, poradie: 30 },
        { id: null, nazov: 'Mathematík', ikona: '🧮', nadradena: 'Učebnice a pracovné zošity', poradie: 31 },
        { id: null, nazov: 'MedziMath', ikona: '🧩', nadradena: 'Učebnice a pracovné zošity', poradie: 32 },
        { id: null, nazov: 'Math+', ikona: '➕', nadradena: 'Učebnice a pracovné zošity', poradie: 33 },
        { id: null, nazov: 'Doučovanie', ikona: '✏️', nadradena: 'Učebnice a pracovné zošity', poradie: 34 },
        { id: null, nazov: 'Hry a aktivity', ikona: '🎮', nadradena: null, poradie: 40 },
        { id: null, nazov: 'Kartičkové hry', ikona: '🃏', nadradena: 'Hry a aktivity', poradie: 41 },
        { id: null, nazov: 'Hry týždňa', ikona: '📅', nadradena: 'Hry a aktivity', poradie: 42 },
        { id: null, nazov: 'Ostatné', ikona: '🎲', nadradena: 'Hry a aktivity', poradie: 43 },
        { id: null, nazov: 'Prístupové údaje a heslá', ikona: '🔑', nadradena: null, poradie: 50 },
        { id: null, nazov: 'Užitočné odkazy', ikona: '🔗', nadradena: null, poradie: 60 }
    ];
    ['Pracovné listy', 'Učebnice a pracovné zošity', 'Metodické materiály'].forEach((mainCategory, mainIndex) => {
        for (let grade = 3; grade <= 9; grade += 1) {
            defaultCategories.push({
                id: null,
                nazov: `${grade}. ročník ZŠ`,
                ikona: '🎓',
                nadradena: `${mainCategory} / Doučovanie`,
                poradie: 200 + mainIndex * 20 + grade
            });
        }
        for (let grade = 1; grade <= 4; grade += 1) {
            defaultCategories.push({
                id: null,
                nazov: `${grade}. ročník SŠ`,
                ikona: '🎓',
                nadradena: `${mainCategory} / Doučovanie`,
                poradie: 300 + mainIndex * 20 + grade
            });
        }
    });
    const imageExtensions = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp']);
    const supportedExtensions = new Set([
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
        'png', 'jpg', 'jpeg', 'gif', 'webp'
    ]);

    function createClient() {
        const key = config && config.publishableKey;
        if (!window.supabase || !config || !config.url || !key || key.includes('VLOZTE_')) {
            throw new Error('Pripojenie ešte nie je nakonfigurované. Doplňte publishable/anon kľúč do súboru supabase-config.js.');
        }

        return window.supabase.createClient(config.url, key, {
            auth: {
                persistSession: true,
                storage: window.sessionStorage,
                storageKey: 'matika-auth-session',
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        });
    }

    function setStatus(element, message, isError) {
        if (!element) return;
        element.textContent = message;
        element.classList.toggle('is-error', Boolean(isError));
    }

    function getErrorMessage(error, fallback) {
        return error && error.message ? error.message : fallback;
    }

    async function getFunctionErrorMessage(error, fallback) {
        if (error && error.context && typeof error.context.json === 'function') {
            try {
                const response = await error.context.json();
                if (response && typeof response.error === 'string') return response.error;
            } catch {
                return getErrorMessage(error, fallback);
            }
        }
        return getErrorMessage(error, fallback);
    }

    function normalizeFilename(name) {
        const normalized = name.normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[àáäâãåæ]/gi, 'a')
            .replace(/[čć]/gi, 'c')
            .replace(/[ď]/gi, 'd')
            .replace(/[éěëê]/gi, 'e')
            .replace(/[íïî]/gi, 'i')
            .replace(/[ľĺ]/gi, 'l')
            .replace(/[ňń]/gi, 'n')
            .replace(/[óöôő]/gi, 'o')
            .replace(/[ř]/gi, 'r')
            .replace(/[š]/gi, 's')
            .replace(/[ť]/gi, 't')
            .replace(/[úůüûű]/gi, 'u')
            .replace(/[ýÿ]/gi, 'y')
            .replace(/[ž]/gi, 'z')
            .replace(/[^A-Za-z0-9._-]+/g, '-')
            .replace(/-{2,}/g, '-')
            .replace(/^[.-]+|[.-]+$/g, '') || 'subor';
        return normalized.slice(0, 180);
    }

    function normalizeName(name) {
        return name.trim().normalize('NFKC').toLocaleLowerCase('sk');
    }

    function getExtension(name) {
        const parts = name.toLowerCase().split('.');
        return parts.length > 1 ? parts.pop() : '';
    }

    function isWeeklyGame(category, subcategory) {
        return category === 'Hry a aktivity' && subcategory === 'Hry týždňa';
    }

    function getStoredFilename(path) {
        const pathName = (path || '').split('/').pop() || '';
        const uuidAndFilename = pathName.match(/^(?:cover-)?[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}-(.+)$/i);
        return uuidAndFilename ? uuidAndFilename[1] : pathName;
    }

    function getDownloadFilename(material) {
        const filename = getStoredFilename(material.subor_path);
        const extension = getExtension(filename) || 'pdf';
        const title = (material.nazov || 'material').trim().replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-');
        const titleWithExtension = title.toLowerCase().endsWith(`.${extension}`)
            ? title
            : `${title}.${extension}`;
        return titleWithExtension;
    }

    function getYouTubeVideoId(urlValue) {
        try {
            const url = new URL(urlValue);
            if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0] || '';
            if (!/^(www\.)?(youtube\.com|youtube-nocookie\.com)$/.test(url.hostname.replace(/^m\./, ''))) return '';
            if (url.pathname.startsWith('/embed/')) return url.pathname.split('/embed/')[1].split('/')[0] || '';
            if (url.pathname === '/watch') return url.searchParams.get('v') || '';
            if (url.pathname.startsWith('/shorts/')) return url.pathname.split('/shorts/')[1].split('/')[0] || '';
        } catch {
            return '';
        }
        return '';
    }

    function getCategoryIcon(category) {
        const name = category.toLocaleLowerCase('sk');
        const custom = JSON.parse(localStorage.getItem('matikaplus-category-icons') || '{}');
        if (custom[category]) return custom[category];
        if (name.includes('prístupové')) return '🔑';
        if (name.includes('užitočné')) return '🔗';
        if (name.includes('hry')) return '🎮';
        if (name.includes('metodické')) return '🎥';
        if (name.includes('pracovné list')) return '📄';
        if (name.includes('zošit') || name.includes('učebnic')) return '📚';
        if (name.includes('odkaz')) return '🔗';
        if (name.includes('mathematik') || name.includes('mathematík') || name.includes('matemat')) return '🔢';
        if (name.includes('medzimath')) return '🧩';
        if (name.includes('math+')) return '➕';
        if (name.includes('douč')) return '✏️';
        return '📄';
    }


    function getCategoryIconSvg(category) {
        const name = (category || '').toLocaleLowerCase('sk');
        let path = '';
        if (name.includes('pracovné')) {
            path = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M12 8h5M12 12h5M12 16h3"/>';
        } else if (name.includes('metodické')) {
            path = '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 8h10M7 12h6M7 16h4M16 12v5M13.5 14.5h5"/>';
        } else if (name.includes('učebnic')) {
            path = '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8M8 11h7"/>';
        } else if (name.includes('hry')) {
            path = '<path d="M7 10h10l3 8H4z"/><path d="M9 13v3M7.5 14.5h3M16 14h.01M18 16h.01"/><circle cx="12" cy="6" r="2"/>';
        } else if (name.includes('úžitocn') || name.includes('odkaz')) {
            path = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18"/>';
        } else if (name.includes('prístup') || name.includes('hesl')) {
            path = '<circle cx="8" cy="15" r="3"/><path d="M10.8 13.2 19 5l2 2-2 2-2-2-6.2 6.2"/>';
        } else if (name.includes('numicon')) {
            path = '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="12" cy="16" r="3"/><path d="M9.5 9l1.5 4M14.5 9l-1.5 4"/>';
        } else {
            path = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>';
        }
        return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    }

    function addText(parent, tagName, className, text) {
        const element = document.createElement(tagName);
        if (className) element.className = className;
        element.textContent = text;
        parent.appendChild(element);
        return element;
    }

    async function initLogin() {
        const form = document.getElementById('teacher-login-form');
        if (!form) return;

        const status = document.getElementById('login-status');
        const submit = document.getElementById('login-submit');
        const forgotPassword = document.getElementById('forgot-password');

        try {
            const client = createClient();
            const { data: sessionData } = await client.auth.getSession();
            if (sessionData.session) {
                window.location.replace('ucitelia.html');
                return;
            }

            if (new URLSearchParams(window.location.search).get('password-updated') === '1') {
                setStatus(status, 'Heslo bolo zmenené. Teraz sa môžeš prihlásiť.', false);
            }

            if (forgotPassword) {
                forgotPassword.addEventListener('click', async () => {
                    const email = form.elements.name.value.trim();
                    if (!email || !email.includes('@')) {
                        setStatus(status, 'Zadaj e-mail administrátorského účtu. Obnova je dostupná iba administrátorovi.', true);
                        form.elements.name.focus();
                        return;
                    }

                    forgotPassword.disabled = true;
                    setStatus(status, 'Posielam e-mail na obnovu hesla…', false);
                    try {
                        const redirectTo = new URL('obnova-hesla.html', window.location.href).toString();
                        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
                        if (error) throw error;
                        setStatus(status, 'Ak je e-mail administrátorského účtu platný, príde naň odkaz na nastavenie nového hesla.', false);
                    } catch (error) {
                        setStatus(status, getErrorMessage(error, 'E-mail na obnovu hesla sa nepodarilo odoslať.'), true);
                    } finally {
                        forgotPassword.disabled = false;
                    }
                });
            }

            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                const name = form.elements.name.value.trim();
                const password = form.elements.password.value;
                submit.disabled = true;
                setStatus(status, 'Overujem prihlasovacie údaje…', false);

                try {
                    if (name.includes('@')) {
                        const { data: authData, error: authError } = await client.auth.signInWithPassword({
                            email: name,
                            password
                        });
                        if (authError || !authData.session) {
                            throw new Error('Meno alebo heslo nie je správne.');
                        }
                        sessionStorage.setItem('matika-is-admin', '1');
                        setStatus(status, 'Prihlásenie bolo úspešné.', false);
                        window.location.replace('ucitelia.html');
                        return;
                    }

                    const { data: authData, error: authError } = await client.auth.signInWithPassword({
                        email: 'ucitelia@matikaplus.sk',
                        password
                    });
                    if (authError || !authData.session || !authData.user) {
                        throw new Error('Učiteľský účet ešte nie je vytvorený alebo heslo nie je správne. Najprv ho nastav administrátor v časti Spoločné prihlasovanie učiteľov.');
                    }
                    const loginName = typeof authData.user.app_metadata?.login_name === 'string'
                        ? normalizeName(authData.user.app_metadata.login_name)
                        : '';
                    if (loginName !== normalizeName(name)) {
                        await client.auth.signOut({ scope: 'local' });
                        throw new Error('Meno alebo heslo nie je správne.');
                    }
                    sessionStorage.removeItem('matika-is-admin');
                    setStatus(status, 'Prihlásenie bolo úspešné.', false);
                    window.location.replace('ucitelia.html');
                } catch (error) {
                    setStatus(status, getErrorMessage(error, 'Prihlásenie sa nepodarilo.'), true);
                } finally {
                    submit.disabled = false;
                }
            });
        } catch (error) {
            setStatus(status, getErrorMessage(error, 'Pripojenie sa nepodarilo inicializovať.'), true);
            submit.disabled = true;
        }
    }

    async function initPasswordReset() {
        const form = document.getElementById('password-reset-form');
        if (!form) return;

        const status = document.getElementById('password-reset-status');
        const submit = document.getElementById('password-reset-submit');

        try {
            const client = createClient();
            let recoverySession = false;

            client.auth.onAuthStateChange((event, session) => {
                if (event === 'PASSWORD_RECOVERY' && session) {
                    recoverySession = true;
                    form.hidden = false;
                    setStatus(status, 'Zadaj nové heslo administrátorského účtu.', false);
                }
            });

            const { data: sessionData, error: sessionError } = await client.auth.getSession();
            if (sessionError) throw sessionError;
            const hashParams = new URLSearchParams(window.location.hash.slice(1));
            if (sessionData.session && hashParams.get('type') === 'recovery') {
                recoverySession = true;
                form.hidden = false;
                setStatus(status, 'Zadaj nové heslo administrátorského účtu.', false);
            }

            if (!recoverySession) {
                setStatus(status, 'Odkaz na obnovu hesla je neplatný alebo vypršal. Požiadaj o nový odkaz zo stránky Knižnica.', true);
                return;
            }

            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                const password = form.elements.password.value;
                const confirmation = form.elements.confirmPassword.value;
                if (password.length < 12) {
                    setStatus(status, 'Nové heslo musí mať aspoň 12 znakov.', true);
                    return;
                }
                if (password !== confirmation) {
                    setStatus(status, 'Zadané heslá sa nezhodujú.', true);
                    return;
                }

                submit.disabled = true;
                setStatus(status, 'Ukladám nové heslo…', false);
                try {
                    const { error: updateError } = await client.auth.updateUser({ password });
                    if (updateError) throw updateError;

                    const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
                    if (signOutError) throw signOutError;
                    window.location.replace('kniznica.html?password-updated=1');
                } catch (error) {
                    setStatus(status, getErrorMessage(error, 'Nové heslo sa nepodarilo uložiť.'), true);
                } finally {
                    submit.disabled = false;
                }
            });
        } catch (error) {
            setStatus(status, getErrorMessage(error, 'Obnovu hesla sa nepodarilo inicializovať.'), true);
            submit.disabled = true;
        }
    }

    async function initLibrary() {
        const root = document.getElementById('teacher-library');
        if (!root) return;
        const status = document.getElementById('library-status');
        const signOutButton = document.getElementById('sign-out');
        const searchInput = document.getElementById('material-search');
        const categoryFilter = document.getElementById('category-filter');
        const list = document.getElementById('material-list');
        const emptyState = document.getElementById('material-empty');
        const adminTools = document.getElementById('admin-tools');
        let client;
        let categories = [];
        let materials = [];
        let currentRole = '';
        let activeCategory = '';
        let activeSubcategory = '';
        let activeGrade = '';
        let supportsCoverColumn = true;

        try {
            client = createClient();
            const { data: sessionData, error: sessionError } = await client.auth.getSession();
            if (sessionError) throw sessionError;
            if (!sessionData.session) {
                window.location.replace('kniznica.html');
                return;
            }
            window.addEventListener('pageshow', async (event) => {
                if (!event.persisted) return;
                const { data, error } = await client.auth.getSession();
                if (error) {
                    setStatus(status, getErrorMessage(error, 'Prihlásenie sa nepodarilo overiť.'), true);
                } else if (!data.session) {
                    window.location.replace('kniznica.html');
                }
            });

            signOutButton.disabled = false;
            const libraryJumpButton = document.getElementById('library-jump');
            if (libraryJumpButton) {
                libraryJumpButton.addEventListener('click', () => {
                    const target = document.getElementById('library-title-section');
                    if (target) {
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }
            signOutButton.addEventListener('click', async () => {
                signOutButton.disabled = true;
                const { error } = await client.auth.signOut({ scope: 'local' });
                if (error) {
                    signOutButton.disabled = false;
                    setStatus(status, getErrorMessage(error, 'Odhlásenie sa nepodarilo.'), true);
                    return;
                }
                sessionStorage.removeItem('matika-is-admin');
                sessionStorage.removeItem('matika-library-view');
                sessionStorage.removeItem('matikaplus-card-game-session');
                window.location.replace('kniznica.html');
            });

            const teacherAccountForm = document.getElementById('teacher-account-form');
            if (teacherAccountForm) {
                teacherAccountForm.addEventListener('submit', saveTeacherAccount);
            }
            const credentialsForm = document.getElementById('credentials-form');
            if (credentialsForm) {
                credentialsForm.addEventListener('submit', saveCredentials);
            }
            document.getElementById('credentials-cancel').addEventListener('click', resetCredentialsForm);

            const { data: isAdmin, error: adminRoleError } = await client.rpc('is_admin');
            let roleAvailable = !adminRoleError;
            if (adminRoleError) {
                roleAvailable = false;
                currentRole = sessionStorage.getItem('matika-is-admin') === '1' ? 'admin' : 'teacher';
            } else {
                currentRole = isAdmin ? 'admin' : 'teacher';
            }
            if (roleAvailable) {
                const { data: hasMaterialRole, error: materialRoleError } = await client.rpc('has_material_role');
                if (materialRoleError) throw materialRoleError;
                if (!hasMaterialRole) {
                    await client.auth.signOut({ scope: 'local' });
                    window.location.replace('kniznica.html');
                    return;
                }
                const { data: activeSession, error: activeSessionError } = await client.rpc('has_active_auth_session');
                if (activeSessionError) throw activeSessionError;
                if (!activeSession) {
                    setStatus(status, 'Toto prihlásenie už nemá prístup k materiálom. Prihlás sa znova s aktuálnymi údajmi.', true);
                    return;
                }
            }
            addText(document.getElementById('user-role'), 'span', 'role-badge', currentRole === 'admin' ? 'Administrátor' : 'Učiteľ');
            if (currentRole === 'admin') {
                adminTools.hidden = false;
                document.getElementById('library-categories').hidden = true;
                document.getElementById('subcategory-panel').hidden = true;
                document.getElementById('grade-panel').hidden = true;
            }
            await initSchedule();

            const { data: categoryRows, error: categoryError } = await client
                .from('kategorie')
                .select('id,nazov,poradie')
                .order('poradie', { ascending: true })
                .order('nazov', { ascending: true });
            if (categoryError) throw categoryError;
            categories = defaultCategories.slice();
            (categoryRows || []).forEach((category) => {
                if (/^numicon$/i.test(category.nazov.trim())) return;
                if (!categories.some((item) => item.nazov === category.nazov && item.nadradena === null)) {
                    categories.push({ ...category, nadradena: null, ikona: getCategoryIcon(category.nazov) });
                }
            });
            renderCategoryOptions();
            renderLibraryCategories();

            let materialQuery = await client
                .from('materialy')
                .select('id,nazov,popis,kategoria,typ,subor_path,titulna_path,odkaz,vytvorene')
                .order('vytvorene', { ascending: false });
            if (materialQuery.error) {
                supportsCoverColumn = false;
                materialQuery = await client
                    .from('materialy')
                    .select('id,nazov,popis,kategoria,typ,subor_path,odkaz,vytvorene')
                    .order('vytvorene', { ascending: false });
            }
            if (materialQuery.error) throw materialQuery.error;
            materials = materialQuery.data || [];
            if (!history.state || !history.state.libraryView) {
                const savedView = sessionStorage.getItem('matika-library-view');
                history.replaceState({ ...history.state, libraryView: savedView ? JSON.parse(savedView) : {} }, '');
            }
            restoreLibraryView();
            window.addEventListener('popstate', restoreLibraryView);
            renderCredentialsTable();
            renderAdminMaterialList();
            renderAdminMaterialList();

            if (searchInput) searchInput.addEventListener('input', renderMaterials);
            if (categoryFilter) {
                categoryFilter.addEventListener('change', renderMaterials);
                categoryFilter.addEventListener('change', () => {
                    activeCategory = categoryFilter.value;
                    activeSubcategory = '';
                    activeGrade = '';
                    saveLibraryView();
                    renderLibraryCategories();
                    renderSubcategoryPanel();
                    renderMaterials();
                    scrollToMaterialResults();
                });
            }
            document.getElementById('resource-category').addEventListener('change', updateResourceSubcategories);
            document.getElementById('resource-category').addEventListener('change', updateResourceFields);
            document.getElementById('resource-type').addEventListener('change', updateResourceFields);
            document.getElementById('resource-file').addEventListener('change', updateResourceFileDisplay);
            document.getElementById('resource-file-replace').addEventListener('click', () => {
                const form = document.getElementById('resource-form');
                const isReplacing = form.dataset.replaceFile === 'true';
                if (isReplacing) form.elements.file.value = '';
                form.dataset.replaceFile = String(!isReplacing);
                updateResourceFileDisplay();
            });
            document.getElementById('resource-cover').addEventListener('change', updateResourceCoverDisplay);
            document.getElementById('resource-cover-replace').addEventListener('click', () => {
                const form = document.getElementById('resource-form');
                const isReplacing = form.dataset.replaceCover === 'true';
                if (isReplacing) form.elements.cover.value = '';
                form.dataset.replaceCover = String(!isReplacing);
                updateResourceCoverDisplay();
            });
            document.getElementById('resource-form').addEventListener('submit', saveMaterial);
            document.getElementById('resource-cancel').addEventListener('click', resetResourceForm);
            updateResourceFields();
            setStatus(status, '', false);
        } catch (error) {
            setStatus(status, getErrorMessage(error, 'Knižnicu sa nepodarilo načítať.'), true);
        }

        function renderCategoryOptions() {
            const selectedFilter = categoryFilter ? categoryFilter.value : '';
            const selectedForm = document.getElementById('resource-category').value;
            if (categoryFilter) categoryFilter.replaceChildren(new Option('Všetky kategórie', ''));
            document.getElementById('resource-category').replaceChildren(new Option('Bez kategórie', ''));
            const mainCategories = categories.filter((category) => !category.nadradena && !/^numicon$/i.test(category.nazov.trim()));
            mainCategories.forEach((category) => {
                if (categoryFilter) categoryFilter.add(new Option(category.nazov, category.nazov));
                document.getElementById('resource-category').add(new Option(category.nazov, category.nazov));
            });
            if (categoryFilter) categoryFilter.value = categories.some((category) => category.nazov === selectedFilter) ? selectedFilter : '';
            document.getElementById('resource-category').value = categories.some((category) => category.nazov === selectedForm) ? selectedForm : '';
            renderCategoryList();
            updateResourceSubcategories();
            renderLibraryCategories();
        }

        function renderCategoryList() {
            const categoryList = document.getElementById('category-list');
            if (!categoryList) return;
            categoryList.replaceChildren();
            categories.filter((category) => !category.nadradena && !/^numicon$/i.test(category.nazov.trim())).forEach((category) => {
                const row = document.createElement('li');
                row.className = 'category-row';
                const label = document.createElement('span');
                label.appendChild(document.createTextNode(`${getCategoryIcon(category.nazov)} ${category.nazov}`));
                row.appendChild(label);

                if (category.id) {
                    const removeButton = document.createElement('button');
                    removeButton.type = 'button';
                    removeButton.className = 'btn btn-sm btn-outline-danger';
                    removeButton.textContent = 'Vymazať';
                    removeButton.addEventListener('click', () => removeCategory(category));
                    row.appendChild(removeButton);
                }
                categoryList.appendChild(row);
            });
        }

        function scrollToMaterialResults() {
            const list = document.getElementById('material-list');
            const emptyState = document.getElementById('material-empty');
            const target = list.children.length
                ? list
                : (!emptyState.hidden ? emptyState : document.getElementById('library-categories'));
            if (!target) return;
            const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
            requestAnimationFrame(() => target.scrollIntoView({ behavior, block: 'start' }));
        }

        function saveLibraryView() {
            const libraryView = { category: activeCategory, subcategory: activeSubcategory, grade: activeGrade };
            sessionStorage.setItem('matika-library-view', JSON.stringify(libraryView));
            history.pushState({
                ...history.state,
                libraryView
            }, '');
        }

        function restoreLibraryView() {
            const view = history.state && history.state.libraryView;
            activeCategory = view && categories.some((item) => !item.nadradena && item.nazov === view.category)
                ? view.category : '';
            activeSubcategory = view && categories.some((item) => item.nadradena === activeCategory && item.nazov === view.subcategory)
                ? view.subcategory : '';
            activeGrade = view && categories.some((item) => item.nadradena === `${activeCategory} / ${activeSubcategory}` && item.nazov === view.grade)
                ? view.grade : '';
            sessionStorage.setItem('matika-library-view', JSON.stringify({
                category: activeCategory, subcategory: activeSubcategory, grade: activeGrade
            }));
            if (categoryFilter) categoryFilter.value = activeCategory;
            renderLibraryCategories();
            renderSubcategoryPanel();
            renderMaterials();
        }

        function animateCategoryPress(categoryName) {
            const card = [...document.querySelectorAll('#library-categories .library-category-card')]
                .find((item) => item.dataset.categoryName === categoryName);
            if (!card) return;
            requestAnimationFrame(() => {
                card.classList.add('is-pressed');
                window.setTimeout(() => card.classList.remove('is-pressed'), 180);
            });
        }

        function renderLibraryCategories() {
            const container = document.getElementById('library-categories');
            container.replaceChildren();
            categories.filter((category) => !category.nadradena && !/^numicon$/i.test(category.nazov.trim())).forEach((category) => {
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'library-category-card';
                card.dataset.categoryName = category.nazov;
                card.setAttribute('aria-pressed', String(activeCategory === category.nazov));
                if (activeCategory === category.nazov) card.classList.add('is-active');
                const icon = document.createElement('span');
                icon.className = 'library-category-icon';
                if (category.nazov.toLocaleLowerCase('sk').includes('numi')) {
                    icon.classList.add('numicon-logo');
                    icon.textContent = 'NUMI';
                } else {
                    icon.innerHTML = getCategoryIconSvg(category.nazov);
                }
                icon.setAttribute('aria-hidden', 'true');
                const name = document.createElement('span');
                name.className = 'library-category-name';
                name.textContent = category.nazov;
                card.append(icon, name);
                card.addEventListener('click', () => {
                    activeCategory = activeCategory === category.nazov ? '' : category.nazov;
                    activeSubcategory = '';
                    activeGrade = '';
                    if (categoryFilter) categoryFilter.value = activeCategory;
                    saveLibraryView();
                    renderLibraryCategories();
                    renderSubcategoryPanel();
                    renderMaterials();
                    animateCategoryPress(category.nazov);
                    scrollToMaterialResults();
                });
                container.appendChild(card);
            });
        }

        function renderSubcategoryPanel() {
            const panel = document.getElementById('subcategory-panel');
            const gradePanel = document.getElementById('grade-panel');
            panel.replaceChildren();
            gradePanel.replaceChildren();
            gradePanel.hidden = true;
            if (!activeCategory) {
                panel.hidden = true;
                return;
            }
            const subcategories = categories.filter((category) => category.nadradena === activeCategory);
            if (!subcategories.length) {
                panel.hidden = true;
                return;
            }
            panel.hidden = false;
            subcategories.forEach((subcategory) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'subcategory-button';
                if (activeSubcategory === subcategory.nazov) button.classList.add('is-active');
                const opensOnlineGames = activeCategory === 'Hry a aktivity' && subcategory.nazov === 'Kartičkové hry';
                if (opensOnlineGames) button.classList.add('is-online-games');
                button.textContent = opensOnlineGames ? 'Hry online' : subcategory.nazov;
                button.addEventListener('click', () => {
                    if (opensOnlineGames) {
                        window.location.href = 'online-hry.html';
                        return;
                    }
                    activeSubcategory = activeSubcategory === subcategory.nazov ? '' : subcategory.nazov;
                    activeGrade = '';
                    saveLibraryView();
                    renderSubcategoryPanel();
                    renderMaterials();
                    scrollToMaterialResults();
                });
                panel.appendChild(button);
            });
            renderGradePanel();
        }

        function renderGradePanel() {
            const gradePanel = document.getElementById('grade-panel');
            gradePanel.replaceChildren();
            if (!activeCategory || activeSubcategory !== 'Doučovanie') {
                gradePanel.hidden = true;
                return;
            }
            const parentPath = `${activeCategory} / ${activeSubcategory}`;
            const grades = categories.filter((category) => category.nadradena === parentPath);
            if (!grades.length) {
                gradePanel.hidden = true;
                return;
            }
            gradePanel.hidden = false;
            grades.forEach((grade) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'subcategory-button';
                if (activeGrade === grade.nazov) button.classList.add('is-active');
                button.textContent = grade.nazov;
                button.addEventListener('click', () => {
                    activeGrade = activeGrade === grade.nazov ? '' : grade.nazov;
                    saveLibraryView();
                    renderGradePanel();
                    renderMaterials();
                    scrollToMaterialResults();
                });
                gradePanel.appendChild(button);
            });
        }

        function renderMaterials() {
            const query = searchInput ? searchInput.value.trim().toLocaleLowerCase('sk') : '';
            const selectedCategory = categoryFilter ? categoryFilter.value : activeCategory;
            list.classList.toggle('games-grid',
                selectedCategory === 'Hry a aktivity'
            );
            list.classList.toggle('weekly-games-grid', isWeeklyGame(selectedCategory, activeSubcategory));
            list.classList.toggle('cover-grid',
                selectedCategory === 'Učebnice a pracovné zošity'
                || selectedCategory === 'Metodické materiály'
            );
            if (!selectedCategory) {
                list.replaceChildren();
                emptyState.hidden = true;
                return;
            }
            if (selectedCategory === 'Prístupové údaje a heslá') {
                renderTeacherCredentialsTable();
                emptyState.hidden = true;
                return;
            }
            const filtered = materials.filter((material) => {
                const categoryParts = (material.kategoria || '').split(' / ');
                const mainCategory = categoryParts[0] || '';
                const subcategory = categoryParts[1] || '';
                const grade = categoryParts[2] || '';
                const matchesCategory = !selectedCategory || mainCategory === selectedCategory || material.kategoria === selectedCategory;
                const matchesSubcategory = !activeSubcategory || subcategory === activeSubcategory;
                const matchesGrade = !activeGrade || grade === activeGrade;
                const searchable = `${material.nazov || ''} ${material.popis || ''} ${material.kategoria || ''}`.toLocaleLowerCase('sk');
                return matchesCategory && matchesSubcategory && matchesGrade && searchable.includes(query);
            });

            list.replaceChildren();
            filtered.forEach((material) => {
                const card = document.createElement('article');
                card.className = 'material-card';
                const category = material.kategoria || 'Bez kategórie';
                const categoryLabel = document.createElement('span');
                categoryLabel.className = 'material-category';
                addText(categoryLabel, 'span', 'category-icon', getCategoryIcon(category)).setAttribute('aria-hidden', 'true');
                addText(categoryLabel, 'span', '', category);
                const title = addText(document.createElement('div'), 'h3', 'material-title', material.nazov);
                const description = material.popis
                    ? addText(document.createElement('div'), 'p', 'material-description', material.popis)
                    : null;

                const isUsefulLink = material.typ === 'odkaz'
                    && (material.kategoria || '').startsWith('Užitočné odkazy');

                const categoryParts = (material.kategoria || '').split(' / ');
                const isWeekly = isWeeklyGame(categoryParts[0], categoryParts[1]);
                const isWeeklyImage = isWeekly && material.typ === 'subor'
                    && imageExtensions.has(getExtension(material.subor_path || ''));
                const isGameFile = material.typ === 'subor'
                    && (material.kategoria || '').startsWith('Hry a aktivity') && !isWeekly;
                if (isWeeklyImage) {
                    card.classList.add('cover-material-card', 'weekly-game-card');
                    const preview = document.createElement('div');
                    preview.className = 'cover-material-image weekly-game-image';
                    preview.textContent = 'Načítavam obrázok…';
                    card.appendChild(preview);
                    client.storage.from(storageBucket).createSignedUrl(material.subor_path, 300)
                        .then(({ data, error }) => {
                            if (error || !data?.signedUrl) throw error || new Error('Obrázok sa nepodarilo načítať.');
                            const image = document.createElement('img');
                            image.src = data.signedUrl;
                            image.alt = material.nazov || 'Hra týždňa';
                            image.loading = 'lazy';
                            image.onerror = () => { preview.textContent = 'Obrázok sa nepodarilo načítať.'; };
                            preview.replaceChildren(image);
                        })
                        .catch(() => { preview.textContent = 'Obrázok sa nepodarilo načítať.'; });
                    addText(card, 'h3', 'cover-material-title', material.nazov || '');
                } else if (material.typ === 'subor' && (getExtension(material.subor_path || '') === 'pdf' || isGameFile)) {
                    const coverCategory = (material.kategoria || '').startsWith('Učebnice a pracovné zošity')
                        || (material.kategoria || '').startsWith('Metodické materiály');
                    const gameCategory = isGameFile;
                    if (gameCategory) {
                        card.classList.add('game-material-card');
                        const gameBackground = document.createElement('div');
                        gameBackground.className = 'game-material-background';
                        card.appendChild(gameBackground);
                        if (material.titulna_path) {
                            client.storage.from(storageBucket).createSignedUrl(material.titulna_path, 300)
                                .then(({ data, error }) => {
                                    if (!error && data?.signedUrl) {
                                        const image = document.createElement('img');
                                        image.src = data.signedUrl;
                                        image.alt = '';
                                        image.loading = 'lazy';
                                        gameBackground.replaceChildren(image);
                                    }
                                });
                        } else {
                            card.classList.add('has-no-game-cover');
                        }
                        const gameTitle = document.createElement('h3');
                        gameTitle.className = 'game-material-title';
                        gameTitle.textContent = material.nazov || '';
                        card.appendChild(gameTitle);
                        if (description) {
                            description.className = 'game-material-description';
                            card.appendChild(description);
                        }
                    } else if (coverCategory) {
                        card.classList.add('cover-material-card');
                        const cover = document.createElement('div');
                        cover.className = 'cover-material-image';
                        if (material.titulna_path) {
                            client.storage.from(storageBucket).createSignedUrl(material.titulna_path, 300)
                                .then(({ data, error }) => {
                                    if (!error && data?.signedUrl) {
                                        const image = document.createElement('img');
                                        image.src = data.signedUrl;
                                        image.alt = material.nazov || 'Titulná strana';
                                        image.loading = 'lazy';
                                        image.onerror = () => {
                                            const publicUrl = client.storage.from(storageBucket).getPublicUrl(material.titulna_path).data.publicUrl;
                                            if (publicUrl && image.src !== publicUrl) image.src = publicUrl;
                                        };
                                        cover.replaceChildren(image);
                                    }
                                });
                        } else {
                            cover.setAttribute('aria-label', 'Titulný obrázok nie je priradený');
                        }
                        card.appendChild(cover);
                        const coverTitle = document.createElement('h3');
                        coverTitle.className = 'cover-material-title';
                        coverTitle.textContent = material.nazov || '';
                        card.appendChild(coverTitle);
                        if (description) {
                            const coverDescription = document.createElement('p');
                            coverDescription.className = 'cover-material-description';
                            coverDescription.textContent = material.popis || '';
                            card.appendChild(coverDescription);
                        }
                    } else {
                        const pdfInfo = document.createElement('div');
                        pdfInfo.className = 'pdf-material-info';
                        pdfInfo.append(categoryLabel, title);
                        if (description) pdfInfo.appendChild(description);
                        card.appendChild(pdfInfo);
                    }
                } else if (isUsefulLink) {
                    const linkInfo = document.createElement('div');
                    linkInfo.className = 'link-material-info';
                    linkInfo.append(categoryLabel, title);
                    if (description) linkInfo.appendChild(description);
                    card.appendChild(linkInfo);
                } else {
                    card.appendChild(categoryLabel);
                    card.appendChild(title);
                    if (description) card.appendChild(description);
                }

                if (material.typ === 'youtube') {
                    const videoId = getYouTubeVideoId(material.odkaz);
                    if (videoId) {
                        const frame = document.createElement('iframe');
                        frame.className = 'youtube-frame';
                        frame.src = `https://www.youtube-nocookie.com/embed/${videoId}`;
                        frame.title = material.nazov;
                        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
                        frame.allowFullscreen = true;
                        card.appendChild(frame);
                    }
                }

                const actions = document.createElement('div');
                actions.className = 'material-actions';
                const isPdf = material.typ === 'subor'
                    && getExtension(material.subor_path || '') === 'pdf';
                const isFile = material.typ === 'subor' && Boolean(material.subor_path);

                if (isFile) {
                    if (!card.classList.contains('cover-material-card')
                        && !card.classList.contains('game-material-card')) {
                        card.classList.add('pdf-material-card');
                    }
                    if (card.classList.contains('game-material-card')) {
                        const viewButton = document.createElement('button');
                        viewButton.type = 'button';
                        viewButton.className = 'btn btn-primary';
                        viewButton.textContent = 'Zobraziť';
                        viewButton.addEventListener('click', () => openMaterial(material, 'view'));
                        actions.appendChild(viewButton);

                        const downloadButton = document.createElement('button');
                        downloadButton.type = 'button';
                        downloadButton.className = 'btn btn-primary';
                        downloadButton.textContent = 'Stiahnuť';
                        downloadButton.addEventListener('click', () => openMaterial(material, 'download'));
                        actions.appendChild(downloadButton);
                    } else {
                        const viewButton = document.createElement('button');
                        viewButton.type = 'button';
                        viewButton.className = 'btn btn-primary';
                        viewButton.textContent = 'Zobraziť';
                        viewButton.addEventListener('click', () => openMaterial(material, 'view'));
                        actions.appendChild(viewButton);

                        const downloadButton = document.createElement('button');
                        downloadButton.type = 'button';
                        downloadButton.className = 'btn btn-primary';
                        downloadButton.textContent = 'Stiahnuť';
                        downloadButton.addEventListener('click', () => openMaterial(material, 'download'));
                        actions.appendChild(downloadButton);
                    }
                } else {
                    if (material.typ === 'odkaz' && (material.kategoria || '').startsWith('Užitočné odkazy')) {
                        card.classList.add('link-material-card');
                    }
                    const resourceButton = document.createElement('button');
                    resourceButton.type = 'button';
                    resourceButton.className = 'btn btn-primary';
                    resourceButton.textContent = material.typ === 'youtube'
                        ? 'Otvoriť video'
                        : (material.odkaz ? 'Otvoriť odkaz' : 'Stiahnuť');
                    resourceButton.addEventListener('click', () => openMaterial(material, 'download'));
                    actions.appendChild(resourceButton);
                }

                if (currentRole === 'admin') {
                    const editButton = document.createElement('button');
                    editButton.type = 'button';
                    editButton.className = 'btn btn-outline-dark';
                    editButton.textContent = 'Upraviť';
                    editButton.setAttribute('aria-label', `Upraviť materiál ${material.nazov || ''}`);
                    editButton.addEventListener('click', () => editMaterial(material));
                    actions.appendChild(editButton);

                    const deleteButton = document.createElement('button');
                    deleteButton.type = 'button';
                    deleteButton.className = 'btn btn-outline-danger';
                    deleteButton.textContent = 'Vymazať';
                    deleteButton.setAttribute('aria-label', `Vymazať materiál ${material.nazov || ''}`);
                    deleteButton.addEventListener('click', () => deleteMaterial(material));
                    actions.appendChild(deleteButton);
                }

                card.appendChild(actions);
                list.appendChild(card);
            });

            emptyState.hidden = filtered.length > 0;
            if (filtered.length === 0) {
                emptyState.textContent = materials.length ? 'Nenašli sa žiadne zodpovedajúce materiály.' : 'Zatiaľ tu nie sú pridané žiadne materiály.';
            }
        }

        async function openMaterial(material, action = 'download') {
            if (material.odkaz) {
                let url;
                try {
                    url = new URL(material.odkaz);
                } catch {
                    setStatus(status, 'Odkaz nemá platný formát.', true);
                    return;
                }
                if (!['https:', 'http:'].includes(url.protocol)) {
                    setStatus(status, 'Odkaz musí používať HTTP alebo HTTPS.', true);
                    return;
                }
                window.open(url.href, '_blank', 'noopener,noreferrer');
                return;
            }

            if (!material.subor_path) {
                setStatus(status, 'K tomuto materiálu nie je priradený súbor.', true);
                return;
            }

            try {
                const { data, error } = await client.storage
                    .from(storageBucket)
                    .createSignedUrl(material.subor_path, 300);
                if (error) throw error;
                if (action === 'view') {
                    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
                    return;
                }

                const response = await fetch(data.signedUrl);
                if (!response.ok) throw new Error('Súbor sa nepodarilo načítať.');
                const blob = await response.blob();
                const objectUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = objectUrl;
                link.download = getDownloadFilename(material);
                link.hidden = true;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
            } catch (error) {
                setStatus(status, getErrorMessage(error, 'Súbor sa nepodarilo pripraviť na stiahnutie.'), true);
            }
        }

        async function saveMaterial(event) {
            event.preventDefault();
            const form = event.currentTarget;
            const statusElement = document.getElementById('resource-status');
            const submit = document.getElementById('resource-submit');
            const id = form.elements.id.value;
            const type = form.elements.type.value;
            const file = form.elements.file.files[0];
            const oldPath = form.elements.existingPath.value;
            const coverFile = form.elements.cover.files[0];
            const oldCoverPath = form.elements.existingCoverPath.value;
            const mainCategory = form.elements.category.value || '';
            const subcategory = form.elements.subcategory ? form.elements.subcategory.value : '';
            const grade = form.elements.grade ? form.elements.grade.value : '';
            const weeklyGame = isWeeklyGame(mainCategory, subcategory);
            const values = {
                nazov: form.elements.title.value.trim(),
                popis: form.elements.description.value.trim() || null,
                kategoria: mainCategory && subcategory && grade
                    ? `${mainCategory} / ${subcategory} / ${grade}`
                    : mainCategory && subcategory
                        ? `${mainCategory} / ${subcategory}`
                        : mainCategory || null,
                typ: type,
                odkaz: null,
                subor_path: null
            };
            if (supportsCoverColumn) values.titulna_path = oldCoverPath || null;

            if (!values.nazov) {
                setStatus(statusElement, 'Zadaj názov materiálu.', true);
                return;
            }
            if (weeklyGame && (type !== 'subor'
                || !imageExtensions.has(getExtension(file ? file.name : oldPath)))) {
                setStatus(statusElement, 'Pre hry týždňa vyber obrázok PNG, JPG, JPEG, GIF alebo WebP.', true);
                return;
            }
            if (type === 'odkaz' || type === 'youtube') {
                try {
                    const linkField = type === 'youtube' ? form.elements.youtube : form.elements.link;
                    const url = new URL(linkField.value.trim());
                    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('protocol');
                    if (type === 'youtube' && !getYouTubeVideoId(url.href)) throw new Error('youtube');
                    values.odkaz = url.href;
                } catch {
                    setStatus(statusElement, type === 'youtube'
                        ? 'Zadaj platný odkaz na YouTube video.'
                        : 'Zadaj platný odkaz začínajúci na http:// alebo https://.', true);
                    return;
                }
            } else if (!file && !oldPath) {
                setStatus(statusElement, 'Vyber súbor, ktorý chceš nahrať.', true);
                return;
            } else if (file && !supportedExtensions.has(getExtension(file.name))) {
                setStatus(statusElement, 'Podporované sú PDF, Word, Excel, PowerPoint a bežné obrázky.', true);
                return;
            } else if (file && file.size > 200 * 1024 * 1024) {
                setStatus(statusElement, 'Súbor je väčší než 200 MB. Nahraj menší súbor.', true);
                return;
            }
            if (coverFile && !weeklyGame) {
                const coverExtension = getExtension(coverFile.name);
                if (!new Set(['png', 'jpg', 'jpeg', 'webp']).has(coverExtension)) {
                    setStatus(statusElement, 'Titulný obrázok môže byť PNG, JPG alebo WebP.', true);
                    return;
                }
                if (coverFile.size > 20 * 1024 * 1024) {
                    setStatus(statusElement, 'Titulný obrázok je väčší než 20 MB.', true);
                    return;
                }
            }

            submit.disabled = true;
            setStatus(statusElement, 'Ukladám materiál…', false);
            let uploadedPath = '';
            let uploadedCoverPath = '';
            let cleanupWarning = '';
            try {
                if (type === 'subor') {
                    values.subor_path = oldPath || null;
                    if (file) {
                        uploadedPath = `${crypto.randomUUID()}-${normalizeFilename(file.name)}`;
                        const { error: uploadError } = await client.storage
                            .from(storageBucket)
                            .upload(uploadedPath, file, { upsert: false, contentType: file.type || undefined });
                        if (uploadError) throw uploadError;
                        values.subor_path = uploadedPath;
                    }
                }
                if (coverFile && supportsCoverColumn && !weeklyGame) {
                    uploadedCoverPath = `cover-${crypto.randomUUID()}-${normalizeFilename(coverFile.name)}`;
                    const { error: coverUploadError } = await client.storage
                        .from(storageBucket)
                        .upload(uploadedCoverPath, coverFile, { upsert: false, contentType: coverFile.type || undefined });
                    if (coverUploadError) throw coverUploadError;
                    values.titulna_path = uploadedCoverPath;
                }

                let result;
                if (id) {
                    result = await client.from('materialy').update(values).eq('id', id);
                } else {
                    result = await client.from('materialy').insert(values);
                }
                if (result.error) {
                    if (uploadedPath) {
                        const { error: cleanupError } = await client.storage.from(storageBucket).remove([uploadedPath]);
                        if (cleanupError) {
                            cleanupWarning = ` Nahraný súbor sa nepodarilo odstrániť: ${cleanupError.message}`;
                        }
                    }
                    if (uploadedCoverPath) {
                        const { error: cleanupCoverError } = await client.storage.from(storageBucket).remove([uploadedCoverPath]);
                        if (cleanupCoverError) {
                            cleanupWarning = `${cleanupWarning} Nahraný titulný obrázok sa nepodarilo odstrániť: ${cleanupCoverError.message}`;
                        }
                    }
                    if (cleanupWarning) throw new Error(`${result.error.message}${cleanupWarning}`);
                    throw result.error;
                }

                if (id && oldPath && oldPath !== values.subor_path) {
                    const { error: removeError } = await client.storage.from(storageBucket).remove([oldPath]);
                    if (removeError) cleanupWarning = `Materiál je uložený, ale starý súbor sa nepodarilo odstrániť: ${removeError.message}`;
                }
                if (id && oldCoverPath && oldCoverPath !== values.titulna_path) {
                    const { error: removeCoverError } = await client.storage.from(storageBucket).remove([oldCoverPath]);
                    if (removeCoverError) cleanupWarning = `${cleanupWarning} Starý titulný obrázok sa nepodarilo odstrániť: ${removeCoverError.message}`.trim();
                }
                resetResourceForm();
                await refreshMaterials();
                setStatus(statusElement, cleanupWarning || 'Materiál bol uložený.', Boolean(cleanupWarning));
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Materiál sa nepodarilo uložiť.'), true);
            } finally {
                submit.disabled = false;
            }
        }

        function editMaterial(material) {
            const form = document.getElementById('resource-form');
            form.elements.file.value = '';
            form.elements.cover.value = '';
            form.dataset.replaceFile = 'false';
            form.dataset.replaceCover = 'false';
            form.elements.id.value = material.id;
            form.elements.title.value = material.nazov || '';
            form.elements.description.value = material.popis || '';
            const categoryParts = (material.kategoria || '').split(' / ');
            form.elements.category.value = categoryParts[0] || '';
            updateResourceSubcategories(categoryParts[1] || '');
            updateResourceGrades(categoryParts[2] || '');
            form.elements.type.value = material.typ || (material.odkaz ? 'odkaz' : 'subor');
            form.elements.link.value = material.odkaz || '';
            form.elements.youtube.value = material.typ === 'youtube' ? material.odkaz || '' : '';
            form.elements.existingPath.value = material.subor_path || '';
            form.elements.existingCoverPath.value = material.titulna_path || '';
            document.getElementById('resource-file-current-name').textContent = getStoredFilename(material.subor_path);
            document.getElementById('resource-cover-current-name').textContent = getStoredFilename(material.titulna_path);
            document.getElementById('resource-editor-title').textContent = 'Upraviť materiál';
            document.getElementById('resource-cancel').hidden = false;
            updateResourceFields();
            form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        function resetResourceForm() {
            const form = document.getElementById('resource-form');
            form.reset();
            form.elements.id.value = '';
            form.elements.existingPath.value = '';
            form.elements.existingCoverPath.value = '';
            form.dataset.replaceFile = 'false';
            form.dataset.replaceCover = 'false';
            document.getElementById('resource-file-current-name').textContent = '';
            document.getElementById('resource-cover-current-name').textContent = '';
            document.getElementById('resource-editor-title').textContent = 'Pridať materiál';
            document.getElementById('resource-cancel').hidden = true;
            updateResourceFields();
        }

        function updateResourceFields() {
            const form = document.getElementById('resource-form');
            const weeklyGame = isWeeklyGame(form.elements.category.value, form.elements.subcategory.value);
            const typeSelect = document.getElementById('resource-type');
            if (weeklyGame) typeSelect.value = 'subor';
            Array.from(typeSelect.options).forEach((option) => {
                option.disabled = weeklyGame && option.value !== 'subor';
            });
            const type = typeSelect.value;
            form.elements.file.accept = weeklyGame
                ? '.png,.jpg,.jpeg,.gif,.webp'
                : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.gif,.webp';
            document.getElementById('resource-file-label').textContent = weeklyGame
                ? 'Obrázok hry (PNG, JPG, JPEG, GIF alebo WebP; odporúčaný formát A4)'
                : 'Súbor (PDF, Word, Excel, PowerPoint alebo obrázok)';
            document.getElementById('resource-file-field').hidden = type !== 'subor';
            document.getElementById('resource-link-field').hidden = type !== 'odkaz';
            document.getElementById('resource-youtube-field').hidden = type !== 'youtube';
            updateResourceFileDisplay();
            updateResourceCoverField();
        }

        function updateResourceFileDisplay() {
            const form = document.getElementById('resource-form');
            const fileInput = form.elements.file;
            const hasExistingFile = Boolean(form.elements.id.value && form.elements.existingPath.value);
            const isFileType = form.elements.type.value === 'subor';
            const isReplacing = form.dataset.replaceFile === 'true';
            const currentFile = document.getElementById('resource-file-current');
            const replaceButton = document.getElementById('resource-file-replace');
            const fileNote = document.getElementById('resource-file-note');

            currentFile.hidden = !hasExistingFile || !isFileType;
            replaceButton.hidden = !hasExistingFile || !isFileType;
            fileInput.hidden = hasExistingFile && isFileType && !isReplacing;
            replaceButton.textContent = isReplacing ? 'Zrušiť výmenu' : 'Vymeniť prílohu';

            if (hasExistingFile && isFileType) {
                const selectedFile = fileInput.files[0];
                fileNote.textContent = selectedFile
                    ? `Nová príloha: ${selectedFile.name}. Po uložení nahradí pôvodnú.`
                    : isReplacing
                        ? 'Vyber novú prílohu. Pôvodná zostane zachovaná, kým neuložíš náhradu.'
                        : 'Pôvodná príloha zostane zachovaná, ak nevyberieš novú.';
                fileNote.hidden = false;
            } else {
                fileNote.textContent = '';
                fileNote.hidden = true;
            }
        }

        function updateResourceCoverField() {
            const coverField = document.getElementById('resource-cover-field');
            const mainCategory = document.getElementById('resource-category').value;
            const subcategory = document.getElementById('resource-subcategory').value;
            const hasExistingCover = Boolean(document.getElementById('resource-form').elements.existingCoverPath.value);
            coverField.hidden = isWeeklyGame(mainCategory, subcategory) || !supportsCoverColumn || (!hasExistingCover
                && !['Učebnice a pracovné zošity', 'Metodické materiály', 'Hry a aktivity'].includes(mainCategory));
            updateResourceCoverDisplay();
        }

        function updateResourceCoverDisplay() {
            const form = document.getElementById('resource-form');
            const coverInput = form.elements.cover;
            const hasExistingCover = Boolean(form.elements.id.value && form.elements.existingCoverPath.value);
            const isReplacing = form.dataset.replaceCover === 'true';
            const currentCover = document.getElementById('resource-cover-current');
            const replaceButton = document.getElementById('resource-cover-replace');
            const coverNote = document.getElementById('resource-cover-note');

            currentCover.hidden = !hasExistingCover;
            replaceButton.hidden = !hasExistingCover;
            coverInput.hidden = hasExistingCover && !isReplacing;
            replaceButton.textContent = isReplacing ? 'Zrušiť výmenu' : 'Vymeniť obrázok';

            if (hasExistingCover) {
                const selectedCover = coverInput.files[0];
                coverNote.textContent = selectedCover
                    ? `Nový obrázok: ${selectedCover.name}. Po uložení nahradí pôvodný.`
                    : isReplacing
                        ? 'Vyber nový obrázok. Pôvodný zostane zachovaný, kým neuložíš náhradu.'
                        : 'Pôvodný titulný obrázok zostane zachovaný, ak nevyberieš nový.';
                coverNote.hidden = false;
            } else {
                coverNote.textContent = '';
                coverNote.hidden = true;
            }
        }

        function updateResourceSubcategories(selectedSubcategory) {
            const categoryName = document.getElementById('resource-category').value;
            const subcategorySelect = document.getElementById('resource-subcategory');
            const gradeSelect = document.getElementById('resource-grade');
            subcategorySelect.replaceChildren(new Option('Bez podkategórie', ''));
            categories.filter((category) => category.nadradena === categoryName && category.nazov !== 'Kartičkové hry').forEach((subcategory) => {
                subcategorySelect.add(new Option(subcategory.nazov, subcategory.nazov));
            });
            subcategorySelect.value = selectedSubcategory || '';
            gradeSelect.replaceChildren(new Option('Bez ročníka', ''));
            subcategorySelect.onchange = () => {
                updateResourceGrades();
                updateResourceFields();
            };
            updateResourceGrades();
        }

        function updateResourceGrades(selectedGrade) {
            const categoryName = document.getElementById('resource-category').value;
            const subcategoryName = document.getElementById('resource-subcategory').value;
            const gradeSelect = document.getElementById('resource-grade');
            gradeSelect.replaceChildren(new Option('Bez ročníka', ''));
            if (subcategoryName !== 'Doučovanie') {
                gradeSelect.disabled = true;
                gradeSelect.value = '';
                return;
            }
            gradeSelect.disabled = false;
            const parentPath = `${categoryName} / ${subcategoryName}`;
            categories.filter((category) => category.nadradena === parentPath).forEach((grade) => {
                gradeSelect.add(new Option(grade.nazov, grade.nazov));
            });
            gradeSelect.value = selectedGrade || '';
        }

        function renderAdminMaterialList() {
            if (!document.getElementById('admin-material-list')) return;
            const list = document.getElementById('admin-material-list');
            list.replaceChildren();

            const categoryNames = [
                'Pracovné listy',
                'Metodické materiály',
                'Učebnice a pracovné zošity',
                'Hry a aktivity',
                'Užitočné odkazy'
            ];
            const grouped = new Map();
            materials.forEach((material) => {
                const category = (material.kategoria || 'Bez kategórie').split(' / ')[0];
                if (category === 'Prístupové údaje a heslá') return;
                if (!grouped.has(category)) grouped.set(category, []);
                grouped.get(category).push(material);
            });
            const orderedCategories = [
                ...categoryNames.filter((category) => grouped.has(category)),
                ...[...grouped.keys()].filter((category) => !categoryNames.includes(category))
            ];

            orderedCategories.forEach((category) => {
                const section = document.createElement('section');
                section.className = 'admin-material-category';
                const heading = document.createElement('h4');
                heading.textContent = category;
                const rows = document.createElement('div');
                rows.className = 'admin-material-category-list';
                grouped.get(category).forEach((material) => {
                const row = document.createElement('div');
                row.className = 'admin-material-row';
                row.dataset.materialId = material.id;
                const name = document.createElement('div');
                name.className = 'admin-material-name';
                const title = document.createElement('strong');
                title.textContent = material.nazov || 'Bez názvu';
                const meta = document.createElement('small');
                meta.textContent = `${material.kategoria || 'Bez kategórie'} · ${material.typ === 'youtube' ? 'YouTube' : material.typ === 'odkaz' ? 'Odkaz' : 'Súbor'}`;
                name.append(title, meta);

                const actions = document.createElement('div');
                actions.className = 'admin-material-actions';
                const editButton = document.createElement('button');
                editButton.type = 'button';
                editButton.className = 'btn btn-outline-dark';
                editButton.textContent = 'Upraviť';
                editButton.addEventListener('click', () => editMaterial(material));
                const deleteButton = document.createElement('button');
                deleteButton.type = 'button';
                deleteButton.className = 'btn btn-outline-danger';
                deleteButton.textContent = 'Vymazať';
                deleteButton.addEventListener('click', () => deleteMaterial(material));
                actions.append(editButton, deleteButton);
                row.append(name, actions);
                    rows.appendChild(row);
                });
                section.append(heading, rows);
                list.appendChild(section);
            });

            if (!materials.length) {
                const empty = document.createElement('p');
                empty.className = 'admin-help';
                empty.textContent = 'Zatiaľ nie sú pridané žiadne materiály.';
                list.appendChild(empty);
            }
        }

        function getCredentialRows() {
            return materials
                .filter((material) => material.kategoria === 'Prístupové údaje a heslá')
                .sort((a, b) => (a.nazov || '').localeCompare(b.nazov || '', 'sk'));
        }

        function getCredentialData(row) {
            if (!row.odkaz) return { link: '', password: '' };
            try {
                const parsed = JSON.parse(row.odkaz);
                if (parsed && typeof parsed === 'object') {
                    return {
                        link: typeof parsed.link === 'string' ? parsed.link : '',
                        password: typeof parsed.password === 'string' ? parsed.password : ''
                    };
                }
            } catch {
                return { link: '', password: row.odkaz };
            }
            return { link: '', password: row.odkaz };
        }

        function appendCredentialDetails(container, row) {
            const data = getCredentialData(row);
            if (data.link) {
                addText(container, 'strong', '', 'Odkaz: ');
                const link = document.createElement('a');
                link.href = data.link;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = data.link;
                container.append(link);
                container.appendChild(document.createElement('br'));
            } else {
                addText(container, 'strong', '', 'Odkaz: ');
                container.append(document.createTextNode('Nie je zadaný'));
                container.appendChild(document.createElement('br'));
            }
            addText(container, 'strong', '', 'Meno: ');
            container.append(document.createTextNode(row.popis || ''));
            container.appendChild(document.createElement('br'));
            addText(container, 'strong', '', 'Heslo: ');
            container.append(document.createTextNode(data.password || ''));
        }

        function renderTeacherCredentialsTable() {
            const rows = getCredentialRows();
            list.replaceChildren();
            const wrap = document.createElement('div');
            wrap.className = 'credentials-card-list';
            rows.forEach((row) => {
                const card = document.createElement('article');
                card.className = 'credential-card';
                const nameButton = document.createElement('button');
                nameButton.type = 'button';
                nameButton.className = 'credential-card-button';
                nameButton.textContent = row.nazov || '';
                const details = document.createElement('div');
                details.className = 'credential-card-details';
                details.hidden = true;
                appendCredentialDetails(details, row);
                card.append(nameButton, details);
                wrap.appendChild(card);

                nameButton.addEventListener('click', () => {
                    const isOpen = !details.hidden;
                    details.hidden = isOpen;
                    nameButton.classList.toggle('is-open', !isOpen);
                });
            });
            list.appendChild(wrap);
        }

        function renderCredentialsTable() {
            const rows = getCredentialRows();
            const list = document.getElementById('credentials-card-list');
            list.replaceChildren();

            rows.forEach((row) => {
                const card = document.createElement('article');
                card.className = 'credential-card';
                const nameButton = document.createElement('button');
                nameButton.type = 'button';
                nameButton.className = 'credential-card-button';
                nameButton.textContent = row.nazov || '';
                const details = document.createElement('div');
                details.className = 'credential-card-details';
                details.hidden = true;
                appendCredentialDetails(details, row);

                const actionWrap = document.createElement('div');
                actionWrap.className = 'credential-card-actions';
                const editButton = document.createElement('button');
                editButton.type = 'button';
                editButton.className = 'btn btn-outline-dark';
                editButton.textContent = 'Upraviť';
                editButton.addEventListener('click', () => editCredentials(row));
                const deleteButton = document.createElement('button');
                deleteButton.type = 'button';
                deleteButton.className = 'btn btn-outline-danger';
                deleteButton.textContent = 'Vymazať';
                deleteButton.addEventListener('click', () => deleteCredentials(row));
                actionWrap.append(editButton, deleteButton);
                details.appendChild(actionWrap);
                card.append(nameButton, details);
                list.appendChild(card);

                nameButton.addEventListener('click', () => {
                    const isOpen = !details.hidden;
                    details.hidden = isOpen;
                    nameButton.classList.toggle('is-open', !isOpen);
                });
            });

        }

        async function saveCredentials(event) {
            event.preventDefault();
            const form = event.currentTarget;
            const statusElement = document.getElementById('credentials-status');
            const submit = document.getElementById('credentials-submit');
            const id = form.elements.id.value;
            const title = form.elements.title.value.trim();
            const link = form.elements.link.value.trim();
            const username = form.elements.username.value.trim();
            const password = form.elements.password.value.trim();

            if (!title || !username || !password) {
                setStatus(statusElement, 'Vyplň názov, meno aj heslo.', true);
                return;
            }

            submit.disabled = true;
            setStatus(statusElement, id ? 'Ukladám úpravu…' : 'Pridávam údaje…', false);
            try {
                const values = {
                    nazov: title,
                    popis: username,
                    kategoria: 'Prístupové údaje a heslá',
                    typ: 'odkaz',
                    subor_path: null,
                    odkaz: JSON.stringify({ link, password })
                };

                if (id) {
                    const { error } = await client.from('materialy').update(values).eq('id', id);
                    if (error) throw error;
                } else {
                    const { error } = await client.from('materialy').insert(values);
                    if (error) throw error;
                }

                resetCredentialsForm();
                await refreshMaterials();
                setStatus(statusElement, id ? 'Údaje boli upravené.' : 'Údaje boli pridané.', false);
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Údaje sa nepodarilo uložiť.'), true);
            } finally {
                submit.disabled = false;
            }
        }

        function editCredentials(row) {
            const form = document.getElementById('credentials-form');
            const data = getCredentialData(row);
            form.elements.id.value = row.id;
            form.elements.title.value = row.nazov || '';
            form.elements.link.value = data.link;
            form.elements.username.value = row.popis || '';
            form.elements.password.value = data.password;
            document.getElementById('credentials-submit').textContent = 'Uložiť úpravu';
            document.getElementById('credentials-cancel').hidden = false;
            form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        function resetCredentialsForm() {
            const form = document.getElementById('credentials-form');
            form.reset();
            form.elements.id.value = '';
            document.getElementById('credentials-submit').textContent = 'Pridať údaje';
            document.getElementById('credentials-cancel').hidden = true;
        }

        async function deleteCredentials(row) {
            if (!window.confirm(`Naozaj chceš vymazať „${row.nazov}“?`)) return;
            const statusElement = document.getElementById('credentials-status');
            setStatus(statusElement, 'Mažem údaje…', false);
            try {
                const { error } = await client.from('materialy').delete().eq('id', row.id);
                if (error) throw error;
                await refreshMaterials();
                setStatus(statusElement, 'Údaje boli vymazané.', false);
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Údaje sa nepodarilo vymazať.'), true);
            }
        }

        async function initSchedule() {
            const section = document.getElementById('schedule-section');
            const tableWrap = document.getElementById('schedule-table-wrap');
            const scrollHint = document.getElementById('schedule-scroll-hint');
            const adminWrap = document.getElementById('schedule-admin-wrap');
            const yearInput = document.getElementById('schedule-year');
            const saveButton = document.getElementById('schedule-save');
            const addRowButton = document.getElementById('schedule-add-row');
            const status = document.getElementById('schedule-status');
            const studentsDialog = document.getElementById('schedule-students-dialog');
            const studentsCourse = document.getElementById('schedule-students-course');
            const studentsList = document.getElementById('schedule-students-list');
            const days = ['PON', 'UTO', 'STR', 'ŠTV', 'PIA', 'SOB', 'NED'];
            const times = ['8:30 - 10:30', '9:30 - 10:30', '14:00 - 14:45', '16:30 - 17:30', '17:40 - 18:40', '19:15 - 20:15'];
            const scheduleSlots = days.flatMap((day, dayIndex) =>
                (dayIndex < 5 ? ['Malá trieda', 'Veľká trieda'] : ['']).map((className) => ({
                    day,
                    dayIndex,
                    className
                }))
            );
            const createBlankCell = () => ({ course: '', names: '', teachers: '' });
            const createBlankCells = () => scheduleSlots.map(() => createBlankCell());
            const createBlankSchedule = () => ({
                year: '2026/2027',
                rows: times.map((time) => ({
                    time,
                    cells: createBlankCells()
                }))
            });
            function normalizeSchedule(scheduleData) {
                const rows = Array.isArray(scheduleData.rows) ? scheduleData.rows : createBlankSchedule().rows;
                return {
                    ...scheduleData,
                    rows: rows.map((row) => {
                        const cells = Array.isArray(row.cells) ? row.cells : [];
                        const normalizedCells = cells.length === days.length
                            ? cells.flatMap((cell, dayIndex) => dayIndex < 5 ? [cell, createBlankCell()] : [cell])
                            : scheduleSlots.map((_, slotIndex) => cells[slotIndex] || createBlankCell());
                        return { ...row, cells: normalizedCells };
                    })
                };
            }
            let schedule = createBlankSchedule();

            try {
                const { data, error } = await client
                    .from('rozvrh')
                    .select('skolsky_rok,data')
                    .eq('id', 1)
                    .maybeSingle();
                if (!error && data) {
                    schedule = normalizeSchedule({
                        year: data.skolsky_rok || '2026/2027',
                        rows: data.data?.rows && Array.isArray(data.data.rows) ? data.data.rows : createBlankSchedule().rows
                    });
                } else {
                    const stored = localStorage.getItem('matikaplus-rozvrh');
                    if (stored) schedule = normalizeSchedule(JSON.parse(stored));
                }
            } catch {
                const stored = localStorage.getItem('matikaplus-rozvrh');
                if (stored) {
                    try { schedule = normalizeSchedule(JSON.parse(stored)); } catch { schedule = createBlankSchedule(); }
                }
            }

            yearInput.value = schedule.year;
            document.getElementById('schedule-title').textContent = schedule.year;
            section.hidden = currentRole === 'admin';
            document.getElementById('schedule-intro').classList.toggle('no-schedule', section.hidden);

            function fitSchedule() {
                const table = tableWrap.querySelector('.schedule-table');
                if (!table) return;
                if (!tableWrap.clientWidth) return;
                const scale = Math.min(0.75, tableWrap.clientWidth / table.offsetWidth);
                table.style.zoom = String(scale);
                table.style.transform = '';
                tableWrap.style.height = '';
                const renderedWidth = table.getBoundingClientRect().width;
                table.style.margin = renderedWidth <= tableWrap.clientWidth ? '0 auto' : '0';
                const heading = section.querySelector('.schedule-heading');
                if (heading) {
                    heading.style.width = `${renderedWidth}px`;
                    heading.style.marginLeft = 'auto';
                    heading.style.marginRight = 'auto';
                }
                if (scrollHint) scrollHint.hidden = tableWrap.scrollWidth <= tableWrap.clientWidth + 1;
            }

            function renderSchedule(target, editable) {
                target.replaceChildren();
                const table = document.createElement('table');
                table.className = 'schedule-table';
                const thead = document.createElement('thead');
                const headRow = document.createElement('tr');
                const corner = document.createElement('th');
                corner.className = 'schedule-year-heading';
                corner.scope = 'col';
                corner.textContent = schedule.year;
                headRow.appendChild(corner);
                days.forEach((day, dayIndex) => {
                    const th = document.createElement('th');
                    th.textContent = day;
                    th.colSpan = dayIndex < 5 ? 2 : 1;
                    th.scope = dayIndex < 5 ? 'colgroup' : 'col';
                    headRow.appendChild(th);
                });
                thead.appendChild(headRow);
                table.appendChild(thead);

                const tbody = document.createElement('tbody');
                schedule.rows.forEach((row, rowIndex) => {
                    const tr = document.createElement('tr');
                    const timeCell = document.createElement('td');
                    timeCell.className = 'schedule-time';
                    if (editable) {
                        const timeInput = document.createElement('input');
                        timeInput.className = 'schedule-time-input';
                        timeInput.value = row.time;
                        timeInput.setAttribute('aria-label', `Čas riadka ${rowIndex + 1}`);
                        timeInput.addEventListener('input', () => {
                            schedule.rows[rowIndex].time = timeInput.value;
                        });
                        const removeRowButton = document.createElement('button');
                        removeRowButton.type = 'button';
                        removeRowButton.className = 'schedule-remove-row';
                        removeRowButton.textContent = '×';
                        removeRowButton.title = 'Odstrániť riadok';
                        removeRowButton.setAttribute('aria-label', `Odstrániť riadok ${rowIndex + 1}`);
                        removeRowButton.addEventListener('click', () => {
                            if (schedule.rows.length <= 1) return;
                            schedule.rows.splice(rowIndex, 1);
                            renderSchedule(tableWrap, false);
                            renderSchedule(adminWrap, true);
                        });
                        timeCell.replaceChildren(timeInput, removeRowButton);
                    } else {
                        timeCell.textContent = row.time;
                    }
                    tr.appendChild(timeCell);
                    scheduleSlots.forEach(({ day, dayIndex, className }, cellIndex) => {
                        const cell = row.cells[cellIndex];
                        const td = document.createElement('td');
                        td.className = 'schedule-cell';
                        if (cell.course) td.classList.add('is-course');

                        if (editable) {
                            td.className = 'schedule-cell';
                            const wrapper = document.createElement('div');
                            wrapper.className = 'schedule-admin-cell';
                            const courseInput = document.createElement('input');
                            courseInput.placeholder = 'Kurz';
                            courseInput.value = cell.course || '';
                            const namesInput = document.createElement('textarea');
                            namesInput.placeholder = 'Mená detí';
                            namesInput.value = cell.names || '';
                            namesInput.rows = 2;
                            const teacherInput = document.createElement('input');
                            teacherInput.placeholder = 'Učiteľ';
                            teacherInput.value = cell.teachers || '';
                            const slotLabel = `${day}${className ? ` ${className}` : ''}`;
                            courseInput.setAttribute('aria-label', `${row.time} ${slotLabel} kurz`);
                            namesInput.setAttribute('aria-label', `${row.time} ${slotLabel} mená detí`);
                            teacherInput.setAttribute('aria-label', `${row.time} ${slotLabel} učiteľ`);
                            courseInput.addEventListener('input', () => {
                                schedule.rows[rowIndex].cells[cellIndex].course = courseInput.value;
                            });
                            namesInput.addEventListener('input', () => {
                                schedule.rows[rowIndex].cells[cellIndex].names = namesInput.value;
                            });
                            teacherInput.addEventListener('input', () => {
                                schedule.rows[rowIndex].cells[cellIndex].teachers = teacherInput.value;
                            });
                            wrapper.append(courseInput, namesInput, teacherInput);
                            td.appendChild(wrapper);
                        } else if (cell.course) {
                            const courseButton = document.createElement('button');
                            courseButton.type = 'button';
                            courseButton.className = 'schedule-cell-button';
                            courseButton.setAttribute('aria-haspopup', 'dialog');
                            const teacherLabel = cell.teachers ? `, učí ${cell.teachers}` : '';
                            courseButton.setAttribute('aria-label', `${cell.course}${teacherLabel}, ${day}${className ? `, ${className}` : ''}, ${row.time}. Zobraziť zoznam detí`);
                            const courseName = document.createElement('span');
                            courseName.className = 'schedule-cell-name';
                            courseName.textContent = cell.course;
                            courseButton.appendChild(courseName);
                            if (cell.teachers) {
                                const teacher = document.createElement('span');
                                teacher.className = 'schedule-cell-teacher';
                                teacher.textContent = cell.teachers;
                                courseButton.appendChild(teacher);
                            }
                            courseButton.addEventListener('click', () => {
                                studentsCourse.textContent = cell.course;
                                studentsList.textContent = cell.names && cell.names.trim()
                                    ? cell.names
                                    : 'Zatiaľ nie sú uvedené žiadne deti.';
                                studentsDialog.showModal();
                            });
                            td.appendChild(courseButton);
                        }
                        tr.appendChild(td);
                    });
                    tbody.appendChild(tr);
                });
                table.appendChild(tbody);
                target.appendChild(table);
                if (!editable) requestAnimationFrame(fitSchedule);
            }

            renderSchedule(tableWrap, false);
            if (currentRole === 'admin') renderSchedule(adminWrap, true);
            window.addEventListener('resize', fitSchedule);
            document.fonts.ready.then(fitSchedule);

            yearInput.addEventListener('input', () => {
                schedule.year = yearInput.value.trim() || '2026/2027';
                document.getElementById('schedule-title').textContent = schedule.year;
                renderSchedule(tableWrap, false);
                renderSchedule(adminWrap, true);
            });

            addRowButton.addEventListener('click', () => {
                schedule.rows.push({
                    time: 'Nový čas',
                    cells: createBlankCells()
                });
                renderSchedule(tableWrap, false);
                renderSchedule(adminWrap, true);
            });

            saveButton.addEventListener('click', async () => {
                saveButton.disabled = true;
                setStatus(status, 'Ukladám rozvrh…', false);
                localStorage.setItem('matikaplus-rozvrh', JSON.stringify(schedule));
                try {
                    const { error } = await client
                        .from('rozvrh')
                        .upsert({
                            id: 1,
                            skolsky_rok: schedule.year,
                            data: schedule,
                            updated_at: new Date().toISOString()
                        }, { onConflict: 'id' });
                    if (error) throw error;
                    setStatus(status, 'Rozvrh bol uložený.', false);
                } catch (error) {
                    setStatus(status, 'Rozvrh je uložený len lokálne: ' + getErrorMessage(error, 'Ukladanie na server zlyhalo.'), true);
                } finally {
                    saveButton.disabled = false;
                }
            });
        }

        async function refreshMaterials() {
            let materialQuery = await client
                .from('materialy')
                .select('id,nazov,popis,kategoria,typ,subor_path,titulna_path,odkaz,vytvorene')
                .order('vytvorene', { ascending: false });
            if (materialQuery.error) {
                supportsCoverColumn = false;
                materialQuery = await client
                    .from('materialy')
                    .select('id,nazov,popis,kategoria,typ,subor_path,odkaz,vytvorene')
                    .order('vytvorene', { ascending: false });
            }
            if (materialQuery.error) throw materialQuery.error;
            materials = materialQuery.data || [];
            renderMaterials();
            renderCredentialsTable();
        }

        async function deleteMaterial(material) {
            if (!window.confirm(`Naozaj chceš vymazať „${material.nazov}“?`)) return;
            const statusElement = document.getElementById('admin-status');
            setStatus(statusElement, 'Mažem materiál…', false);
            try {
                document.querySelectorAll('.admin-material-row').forEach((row) => {
                    if (row.dataset.materialId === material.id) row.remove();
                });
                const { error } = await client.from('materialy').delete().eq('id', material.id);
                if (error) throw error;
                if (material.subor_path) {
                    const { error: removeError } = await client.storage.from(storageBucket).remove([material.subor_path]);
                    if (removeError) {
                        setStatus(statusElement, `Záznam bol vymazaný, ale súbor v Storage zostal: ${removeError.message}`, true);
                    }
                }
                if (material.titulna_path) {
                    const { error: removeCoverError } = await client.storage.from(storageBucket).remove([material.titulna_path]);
                    if (removeCoverError) {
                        setStatus(statusElement, `Záznam bol vymazaný, ale titulný obrázok zostal: ${removeCoverError.message}`, true);
                    }
                }
                await refreshMaterials();
                if (!statusElement.classList.contains('is-error')) setStatus(statusElement, 'Materiál bol vymazaný.', false);
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Materiál sa nepodarilo vymazať.'), true);
            }
        }

        async function addCategory(event) {
            event.preventDefault();
            const form = event.currentTarget;
            const statusElement = document.getElementById('category-status');
            const name = form.elements.name.value.trim();
            const icon = form.elements.icon.value || '📄';
            if (!name) return;
            if (categories.some((category) => category.nazov.toLocaleLowerCase('sk') === name.toLocaleLowerCase('sk'))) {
                setStatus(statusElement, 'Kategória s týmto názvom už existuje.', true);
                return;
            }
            try {
                const { error } = await client.from('kategorie').insert({ nazov: name });
                if (error) throw error;
                const icons = JSON.parse(localStorage.getItem('matikaplus-category-icons') || '{}');
                icons[name] = icon;
                localStorage.setItem('matikaplus-category-icons', JSON.stringify(icons));
                form.reset();
                await refreshCategories();
                setStatus(statusElement, 'Kategória bola pridaná.', false);
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Kategóriu sa nepodarilo pridať.'), true);
            }
        }

        async function removeCategory(category) {
            const statusElement = document.getElementById('category-status');
            const inUse = materials.some((material) => (material.kategoria || '').split(' / ')[0] === category.nazov);
            if (inUse) {
                setStatus(statusElement, 'Kategóriu nemožno vymazať, kým obsahuje materiály.', true);
                return;
            }
            if (!window.confirm(`Naozaj chceš vymazať kategóriu „${category.nazov}“?`)) return;
            try {
                const { error } = await client.from('kategorie').delete().eq('id', category.id);
                if (error) throw error;
                await refreshCategories();
                setStatus(statusElement, 'Kategória bola vymazaná.', false);
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Kategóriu sa nepodarilo vymazať.'), true);
            }
        }

        async function refreshCategories() {
            const { data, error } = await client
                .from('kategorie')
                .select('id,nazov,poradie')
                .order('poradie', { ascending: true })
                .order('nazov', { ascending: true });
            if (error) throw error;
            categories = defaultCategories.slice();
            (data || []).forEach((category) => {
                if (!categories.some((item) => item.nazov === category.nazov && item.nadradena === null)) {
                    categories.push({ ...category, nadradena: null, ikona: getCategoryIcon(category.nazov) });
                }
            });
            renderCategoryOptions();
        }

        async function saveTeacherAccount(event) {
            event.preventDefault();
            const form = event.currentTarget;
            const statusElement = document.getElementById('teacher-account-status');
            const button = form.querySelector('button[type="submit"]');
            const name = form.elements.name.value.trim();
            const password = form.elements.password.value;
            if (name.length < 1 || name.length > 64 || normalizeName(name) === 'admin') {
                setStatus(statusElement, 'Zadaj meno učiteľov (najviac 64 znakov). Meno „admin“ je vyhradené.', true);
                return;
            }
            if (password.length < 12) {
                setStatus(statusElement, 'Zvoľ heslo s minimálne 12 znakmi.', true);
                return;
            }

            button.disabled = true;
            setStatus(statusElement, 'Ukladám prihlasovacie údaje učiteľov…', false);
            try {
                const { data, error } = await client.functions.invoke('teacher-account', {
                    body: { name, password }
                });
                if (error) throw new Error(await getFunctionErrorMessage(error, 'Prihlasovacie údaje sa nepodarilo uložiť.'));
                if (!data || !data.success) throw new Error('Server nepotvrdil uloženie prihlasovacích údajov.');
                form.reset();
                setStatus(statusElement, 'Spoločné prihlasovacie údaje učiteľov boli uložené.', false);
            } catch (error) {
                setStatus(statusElement, getErrorMessage(error, 'Prihlasovacie údaje sa nepodarilo uložiť.'), true);
            } finally {
                button.disabled = false;
            }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        initLogin();
        initPasswordReset();
        initLibrary();
    });
})();
