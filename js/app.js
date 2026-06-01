// app.js — UI-логика приложения.
// Связывает задачи (tasks.js) с нейросетевым модулем (ai.js) и DOM.
// Подключается обычным <script> после config.js / tasks.js / ai.js.

(function () {
    'use strict';

    // Покажем на экране любую необработанную ошибку — иначе при сбое пользователь
    // увидит пустую страницу без объяснений.
    function showFatalError(msg) {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:20px;right:20px;top:20px;background:#7f1d1d;color:#fff;padding:14px 18px;border-radius:8px;z-index:9999;font-family:monospace;font-size:13px;white-space:pre-wrap;box-shadow:0 4px 20px rgba(0,0,0,0.4);';
        box.textContent = '⚠ Ошибка инициализации приложения:\n' + msg;
        document.body.appendChild(box);
    }

    window.addEventListener('error', function (e) {
        if (e && e.error && e.error.stack) {
            console.error(e.error);
        }
    });

    // ---------------------------------------------------------------------

    const TASKS = window.TASKS || [];
    const {
        checkSolution,
        getHint,
        getReferenceSolution,
        parseVerdict,
        hasApiKey,
        setApiKey,
        clearApiKey,
        getApiKey,
    } = window.AITutor || {};

    // Визуальный тьютор-персонаж (опционально — если character.js не подключён, всё работает).
    const TutorCharacter = window.TutorCharacter || null;

    if (!TASKS.length) {
        showFatalError('window.TASKS пуст — файл js/tasks.js не подключён или пуст.');
        return;
    }
    if (!window.AITutor) {
        showFatalError('window.AITutor не найден — файл js/ai.js не подключён.');
        return;
    }

    // ---------- Состояние приложения ----------

    const state = {
        currentTaskId: TASKS[0].id,
        attempts: 0,
        lastFeedback: '',
        lastVerdict: 'unknown',
    };

    // ---------- Утилиты для DOM ----------

    const $ = (sel) => document.querySelector(sel);

    const els = {
        taskList: $('#taskList'),
        taskTitle: $('#taskTitle'),
        taskDifficulty: $('#taskDifficulty'),
        taskDescription: $('#taskDescription'),
        taskExamples: $('#taskExamples'),
        codeEditor: $('#codeEditor'),
        checkBtn: $('#checkBtn'),
        hintBtn: $('#hintBtn'),
        solutionBtn: $('#solutionBtn'),
        nextBtn: $('#nextBtn'),
        resultPanel: $('#resultPanel'),
        resultBody: $('#resultBody'),
        verdictBadge: $('#verdictBadge'),
        settingsBtn: $('#settingsBtn'),
        keyStatus: $('#keyStatus'),
        keyModal: $('#keyModal'),
        apiKeyInput: $('#apiKeyInput'),
        saveKeyBtn: $('#saveKeyBtn'),
        clearKeyBtn: $('#clearKeyBtn'),
        closeKeyBtn: $('#closeKeyBtn'),
        keyError: $('#keyError'),
        loader: $('#loader'),
        loaderText: $('#loaderText'),
    };

    // ---------- Рендеринг ----------

    function renderTaskList() {
        els.taskList.innerHTML = '';
        for (const task of TASKS) {
            const li = document.createElement('li');
            li.className = 'task-item';
            if (task.id === state.currentTaskId) li.classList.add('active');
            li.dataset.id = task.id;

            const title = document.createElement('span');
            title.textContent = task.title;
            li.appendChild(title);

            const badge = document.createElement('span');
            badge.className = 'task-badge task-badge--' + task.difficulty;
            badge.textContent = difficultyLabel(task.difficulty);
            li.appendChild(badge);

            li.addEventListener('click', () => selectTask(task.id));
            els.taskList.appendChild(li);
        }
    }

    function difficultyLabel(d) {
        return ({ easy: 'лёгкая', medium: 'средняя', hard: 'сложная' })[d] || d;
    }

    function renderCurrentTask() {
        const task = TASKS.find(t => t.id === state.currentTaskId);
        if (!task) return;

        els.taskTitle.textContent = task.title;
        els.taskDifficulty.textContent = difficultyLabel(task.difficulty);
        els.taskDifficulty.className = 'badge badge--' + task.difficulty;

        els.taskDescription.textContent = task.description;

        els.taskExamples.innerHTML = '';
        if (task.examples && task.examples.length) {
            const wrap = document.createElement('div');
            wrap.className = 'examples';
            const h = document.createElement('h4');
            h.textContent = 'Примеры:';
            wrap.appendChild(h);
            for (const ex of task.examples) {
                const row = document.createElement('div');
                row.className = 'example';
                row.innerHTML = '<code>' + escapeHtml(ex.input) + '</code> &rarr; <code>' + escapeHtml(ex.output) + '</code>';
                wrap.appendChild(row);
            }
            els.taskExamples.appendChild(wrap);
        }

        els.codeEditor.value = task.starterCode || '';
        state.attempts = 0;
        state.lastFeedback = '';
        state.lastVerdict = 'unknown';
        hideResult();
        setLoading(null);

        if (TutorCharacter) TutorCharacter.onTaskChange(task);
    }

    function escapeHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showResult(reply) {
        state.lastFeedback = reply;
        const verdict = parseVerdict(reply);
        state.lastVerdict = verdict;

        els.resultPanel.classList.remove('hidden');
        els.verdictBadge.className = 'verdict ' + (
            verdict === 'ПРАВИЛЬНО' ? 'verdict--ok' :
            verdict === 'НЕПРАВИЛЬНО' ? 'verdict--bad' : 'verdict--unknown'
        );
        els.verdictBadge.textContent = verdict === 'ПРАВИЛЬНО' ? '✓ Верно' :
            verdict === 'НЕПРАВИЛЬНО' ? '✗ Есть ошибки' : '—';

        els.resultBody.innerHTML = renderMarkdown(reply);
    }

    function hideResult() {
        els.resultPanel.classList.add('hidden');
        els.resultBody.innerHTML = '';
        els.verdictBadge.textContent = '';
        els.verdictBadge.className = 'verdict';
    }

    function selectTask(id) {
        state.currentTaskId = id;
        renderTaskList();
        renderCurrentTask();
        els.codeEditor.focus();
    }

    // ---------- Лоадер ----------

    function setLoading(text) {
        if (text) {
            els.loaderText.textContent = text;
            els.loader.classList.remove('hidden');
        } else {
            els.loader.classList.add('hidden');
        }
        const isLoading = !!text;
        els.checkBtn.disabled = isLoading;
        els.hintBtn.disabled = isLoading;
        els.solutionBtn.disabled = isLoading;
        els.nextBtn.disabled = isLoading || state.lastVerdict !== 'ПРАВИЛЬНО';
    }

    function showError(msg) {
        els.resultPanel.classList.remove('hidden');
        els.verdictBadge.className = 'verdict verdict--bad';
        els.verdictBadge.textContent = 'Ошибка';
        els.resultBody.innerHTML = '<p class="error-text">' + escapeHtml(msg) + '</p>';
        els.nextBtn.disabled = true;
    }

    // ---------- Мини-Markdown рендер ----------

    function renderMarkdown(src) {
        const lines = src.split(/\r?\n/);
        let html = '';
        let i = 0;
        let paraBuf = [];

        const flushParagraph = (buf) => {
            const text = buf.join(' ').trim();
            if (text) html += '<p>' + inlineMd(text) + '</p>';
        };

        while (i < lines.length) {
            const line = lines[i];

            if (line.trim().startsWith('```')) {
                flushParagraph(paraBuf); paraBuf = [];
                const lang = line.trim().slice(3).trim();
                i++;
                const code = [];
                while (i < lines.length && !lines[i].trim().startsWith('```')) {
                    code.push(lines[i]);
                    i++;
                }
                i++;
                const cls = lang ? ' class="lang-' + escapeHtml(lang) + '"' : '';
                html += '<pre><code' + cls + '>' + escapeHtml(code.join('\n')) + '</code></pre>';
                continue;
            }

            const hMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (hMatch) {
                flushParagraph(paraBuf); paraBuf = [];
                const level = Math.min(hMatch[1].length, 4);
                html += '<h' + level + '>' + inlineMd(hMatch[2]) + '</h' + level + '>';
                i++;
                continue;
            }

            const liMatch = line.match(/^[-*]\s+(.+)$/);
            if (liMatch) {
                flushParagraph(paraBuf); paraBuf = [];
                html += '<ul>';
                while (i < lines.length) {
                    const m = lines[i].match(/^[-*]\s+(.+)$/);
                    if (!m) break;
                    html += '<li>' + inlineMd(m[1]) + '</li>';
                    i++;
                }
                html += '</ul>';
                continue;
            }

            if (line.trim() === '') {
                flushParagraph(paraBuf); paraBuf = [];
                i++;
                continue;
            }

            paraBuf.push(line);
            i++;
        }
        flushParagraph(paraBuf);

        return html;
    }

    function inlineMd(s) {
        let out = escapeHtml(s);
        out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
        out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        out = out.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,!?;:]|$)/g, '$1<em>$2</em>');
        return out;
    }

    // ---------- Обработчики ----------

    async function onCheck() {
        const task = TASKS.find(t => t.id === state.currentTaskId);
        if (!task) return;
        if (!hasApiKey()) {
            openKeyModal();
            showError('Сначала укажите API-ключ OpenRouter в настройках.');
            return;
        }
        const code = els.codeEditor.value.trim();
        if (!code) {
            showError('Поле кода пустое — напишите решение и попробуйте снова.');
            return;
        }

        state.attempts++;
        setLoading('Проверяю решение...');
        if (TutorCharacter) TutorCharacter.think('Проверяю твоё решение...');
        try {
            const reply = await checkSolution(task, code);
            showResult(reply);
        } catch (e) {
            showError(e.message || String(e));
        } finally {
            setLoading(null);
            if (TutorCharacter) {
                TutorCharacter.reactToVerdict(state.lastVerdict, {
                    onNext: onNext,
                    onHint: onHint,
                });
            }
        }
    }

    async function onHint() {
        const task = TASKS.find(t => t.id === state.currentTaskId);
        if (!task) return;
        if (!hasApiKey()) { openKeyModal(); return; }
        const code = els.codeEditor.value;

        setLoading('Готовлю подсказку...');
        if (TutorCharacter) TutorCharacter.showHintReaction();
        try {
            const reply = await getHint(task, code, state.lastFeedback);
            showResult(reply);
        } catch (e) {
            showError(e.message || String(e));
        } finally {
            setLoading(null);
        }
    }

    async function onSolution() {
        const task = TASKS.find(t => t.id === state.currentTaskId);
        if (!task) return;
        if (!hasApiKey()) { openKeyModal(); return; }

        const ok = confirm('Показать эталонное решение? Рекомендуется использовать только после самостоятельной попытки.');
        if (!ok) return;

        setLoading('Запрашиваю решение...');
        if (TutorCharacter) TutorCharacter.think('Достаю эталон...');
        try {
            const reply = await getReferenceSolution(task);
            els.resultPanel.classList.remove('hidden');
            els.verdictBadge.className = 'verdict verdict--unknown';
            els.verdictBadge.textContent = 'Эталон';
            els.resultBody.innerHTML = renderMarkdown(reply);
            els.nextBtn.disabled = false;
        } catch (e) {
            showError(e.message || String(e));
        } finally {
            setLoading(null);
            if (TutorCharacter) TutorCharacter.showSolutionReaction();
        }
    }

    function onNext() {
        const idx = TASKS.findIndex(t => t.id === state.currentTaskId);
        if (idx === -1) return;
        const next = TASKS[(idx + 1) % TASKS.length];
        selectTask(next.id);
    }

    // ---------- Модальное окно ключа ----------

    function openKeyModal() {
        els.apiKeyInput.value = getApiKey();
        els.keyError.classList.add('hidden');
        els.keyModal.classList.remove('hidden');
        els.apiKeyInput.focus();
    }

    function closeKeyModal() {
        els.keyModal.classList.add('hidden');
    }

    function updateKeyStatus() {
        els.keyStatus.textContent = hasApiKey() ? 'Ключ ✓' : 'Ключ';
        els.keyStatus.style.color = hasApiKey() ? '#4ade80' : '';
    }

    function onSaveKey() {
        const val = els.apiKeyInput.value.trim();
        if (!val) {
            els.keyError.textContent = 'Введите ключ или нажмите «Удалить ключ».';
            els.keyError.classList.remove('hidden');
            return;
        }
        if (!val.startsWith('sk-')) {
            els.keyError.textContent = 'Похоже, это не OpenRouter-ключ (обычно начинается с «sk-or-v1-...»).';
            els.keyError.classList.remove('hidden');
            return;
        }
        setApiKey(val);
        updateKeyStatus();
        closeKeyModal();
    }

    function onClearKey() {
        clearApiKey();
        els.apiKeyInput.value = '';
        updateKeyStatus();
        closeKeyModal();
    }

    // ---------- Инициализация ----------

    function init() {
        renderTaskList();
        renderCurrentTask();
        updateKeyStatus();

        els.checkBtn.addEventListener('click', onCheck);
        els.hintBtn.addEventListener('click', onHint);
        els.solutionBtn.addEventListener('click', onSolution);
        els.nextBtn.addEventListener('click', onNext);

        els.settingsBtn.addEventListener('click', openKeyModal);
        els.saveKeyBtn.addEventListener('click', onSaveKey);
        els.clearKeyBtn.addEventListener('click', onClearKey);
        els.closeKeyBtn.addEventListener('click', closeKeyModal);

        els.codeEditor.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                onCheck();
            }
        });

        if (!hasApiKey()) {
            setTimeout(openKeyModal, 300);
        }

        // Запускаем визуального тьютора-персонажа.
        if (TutorCharacter) {
            TutorCharacter.init();
            TutorCharacter.greet();
            TutorCharacter.startIdleTips();
        }
    }

    // ---------- Запуск ----------
    try {
        init();
    } catch (e) {
        console.error(e);
        showFatalError((e && e.message) + '\n' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n') : ''));
    }
})();
