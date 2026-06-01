// ai.js — модуль взаимодействия с OpenRouter.
// Вся логика работы с ключом и сетевыми запросами изолирована здесь.
// Подключается обычным <script>, экспортирует API через window.AITutor.

(function () {
    'use strict';

    // CONFIG кладётся на window в config.js, который подключается ДО этого файла.
    const CONFIG = window.CONFIG;

    const STORAGE_KEY = 'pythonTutor.openrouterApiKey';

    // ---------- Работа с ключом (только localStorage, никаких сетевых утечек) ----------

    function getApiKey() {
        try {
            return localStorage.getItem(STORAGE_KEY) || '';
        } catch (e) {
            return '';
        }
    }

    function setApiKey(key) {
        const trimmed = (key || '').trim();
        if (!trimmed) {
            localStorage.removeItem(STORAGE_KEY);
        } else {
            localStorage.setItem(STORAGE_KEY, trimmed);
        }
    }

    function hasApiKey() {
        return Boolean(getApiKey());
    }

    function clearApiKey() {
        localStorage.removeItem(STORAGE_KEY);
    }

    // ---------- Низкоуровневый вызов OpenRouter ----------

    /**
     * Отправляет запрос к OpenRouter Chat Completions.
     * @param {Array<{role: string, content: string}>} messages
     * @param {Object} [options]
     * @returns {Promise<string>} — текст ответа модели
     */
    async function chatCompletion(messages, options) {
        options = options || {};
        const key = getApiKey();
        if (!key) {
            throw new Error('API-ключ OpenRouter не задан. Откройте настройки (⚙ сверху справа).');
        }

        const body = {
            model: options.model || CONFIG.MODEL,
            messages: messages,
            temperature: options.temperature !== undefined ? options.temperature : CONFIG.TEMPERATURE,
            max_tokens: options.max_tokens !== undefined ? options.max_tokens : CONFIG.MAX_TOKENS,
        };

        const headers = {
            'Authorization': 'Bearer ' + key,
            'Content-Type': 'application/json',
            'X-Title': CONFIG.APP_NAME,
        };
        if (CONFIG.APP_URL) {
            headers['HTTP-Referer'] = CONFIG.APP_URL;
        }

        let res;
        try {
            res = await fetch(CONFIG.OPENROUTER_URL, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(body),
            });
        } catch (e) {
            throw new Error('Сетевая ошибка: ' + e.message);
        }

        if (!res.ok) {
            let detail = '';
            try {
                const errJson = await res.json();
                detail = errJson && errJson.error && errJson.error.message
                    || (errJson && errJson.message)
                    || JSON.stringify(errJson);
            } catch (e2) {
                try { detail = await res.text(); } catch (e3) { detail = ''; }
            }
            throw new Error('OpenRouter ' + res.status + ': ' + (detail || res.statusText));
        }

        const data = await res.json();
        const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!content) {
            throw new Error('Пустой ответ от модели. Попробуйте ещё раз или смените модель в config.js.');
        }
        return content;
    }

    // ---------- Высокоуровневые функции для тьютора ----------

    /**
     * Формирует сообщения и запрашивает проверку кода.
     */
    async function checkSolution(task, userCode) {
        const userMessage = buildCheckPrompt(task, userCode);
        return chatCompletion([
            { role: 'system', content: CONFIG.SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
        ]);
    }

    /**
     * Запрашивает дополнительную подсказку (когда студент застрял).
     */
    async function getHint(task, userCode, previousFeedback) {
        const messages = [
            { role: 'system', content: CONFIG.SYSTEM_PROMPT },
            { role: 'user', content: buildCheckPrompt(task, userCode) },
            { role: 'assistant', content: previousFeedback || '(предыдущей обратной связи нет)' },
            { role: 'user', content: 'Я всё ещё не понимаю, как исправить код. Дай ОДНУ конкретную наводящую подсказку — не выдавай решение. Задай вопрос или укажи, на что обратить внимание.' },
        ];
        return chatCompletion(messages);
    }

    /**
     * Запрашивает эталонное решение (использовать только когда студент сам попросил).
     */
    async function getReferenceSolution(task) {
        const userMessage = 'Покажи эталонное решение следующей задачи на Python. Дай только код и одно предложение-пояснение. Больше НИЧЕГО не пиши.\n\n' +
            'Задача: ' + task.title + '\n' +
            'Описание: ' + task.description + '\n\n' +
            'Примеры:\n' +
            ((task.examples || []).map(function (ex) { return '  ' + ex.input + ' -> ' + ex.output; }).join('\n'));
        return chatCompletion([
            { role: 'system', content: 'Ты — преподаватель Python. Выдаёшь эталонные решения студентам, которые уже пытались решить задачу сами.' },
            { role: 'user', content: userMessage },
        ]);
    }

    // ---------- Вспомогательные функции ----------

    function buildCheckPrompt(task, userCode) {
        const examples = (task.examples || [])
            .map(function (ex) { return '  ' + ex.input + '  →  ' + ex.output; })
            .join('\n');

        return 'Задача: ' + task.title + '\n' +
            'Сложность: ' + (task.difficulty || 'не указана') + '\n\n' +
            'Условие:\n' + task.description + '\n\n' +
            'Примеры:\n' + (examples || '  (не приведены)') + '\n\n' +
            'Тесты для самопроверки (аргументы → ожидаемый результат):\n' +
            ((task.tests || [])
                .map(function (t) { return '  ' + JSON.stringify(t.args) + '  →  ' + JSON.stringify(t.expected); })
                .join('\n') || '  (не приведены)') + '\n\n' +
            'Код студента:\n```python\n' + userCode + '\n```\n\n' +
            'Проверь код. Дай ответ строго в указанном формате.';
    }

    /**
     * Простой парсер ответа модели: достаёт вердикт (ПРАВИЛЬНО / НЕПРАВИЛЬНО).
     */
    function parseVerdict(modelReply) {
        if (!modelReply) return 'unknown';
        const m = modelReply.match(/##\s*Вердикт[^\n]*\n+\s*(ПРАВИЛЬНО|НЕПРАВИЛЬНО)/i);
        if (!m) return 'unknown';
        return m[1].toUpperCase();
    }

    // ---------- Публичный API ----------
    window.AITutor = {
        getApiKey: getApiKey,
        setApiKey: setApiKey,
        hasApiKey: hasApiKey,
        clearApiKey: clearApiKey,
        chatCompletion: chatCompletion,
        checkSolution: checkSolution,
        getHint: getHint,
        getReferenceSolution: getReferenceSolution,
        parseVerdict: parseVerdict,
    };
})();
