// character.js — контроллер визуального тьютора-персонажа (Clippy-стиль).
// Управляет состояниями персонажа (idle / thinking / happy / sad / surprised / greeting),
// показывает облачко с репликами и анимирует SVG-мордашку.
//
// Ничего не знает про AI или задачи — это чисто визуальный слой.
// App.js вызывает методы, персонаж отвечает реакциями.

(function () {
    'use strict';

    // ----- Конфиг состояний -----

    const MOUTHS = {
        idle:       'M42 74 Q 50 80, 58 74',
        greeting:   'M44 73 Q 50 81, 56 73',
        happy:      'M40 72 Q 50 86, 60 72',
        sad:        'M42 80 Q 50 74, 58 80',
        surprised:  'M46 74 Q 50 84, 54 74',
        thinking:   'M46 77 Q 50 80, 54 77',
    };

    const TIPS = [
        '💡 Совет: нажми Ctrl+Enter, чтобы быстро проверить код.',
        '💡 Если застрянешь — жми кнопку «Подсказка».',
        '💡 В Python отступы — часть синтаксиса!',
        '💡 Попробуй сначала описать алгоритм словами, а потом писать код.',
        '💡 Имена переменных должны быть понятными — это важно для читаемости.',
    ];

    const DIFFICULTY_LABEL = { easy: 'лёгкая', medium: 'средняя', hard: 'сложная' };

    // ----- Состояние модуля -----

    let charEl, bubbleEl, bubbleText, bubbleActions, mouthEl, toggleBtn, headerToggle;
    let currentState = 'idle';
    let tipInterval = null;
    let idleRevertTimer = null;

    // ----- Инициализация -----

    function init() {
        charEl = document.getElementById('tutorCharacter');
        bubbleEl = document.getElementById('characterBubble');
        bubbleText = document.getElementById('bubbleText');
        bubbleActions = document.getElementById('bubbleActions');
        mouthEl = charEl ? charEl.querySelector('.mouth') : null;
        toggleBtn = document.getElementById('tutorToggle');
        headerToggle = document.getElementById('tutorToggleHeader');

        if (!charEl) return;

        // Клик по персонажу — переключает облачко
        charEl.addEventListener('click', function (e) {
            if (e.target.closest('.bubble-close')) return;
            if (e.target.closest('.bubble-action')) return;
            toggleBubble();
        });

        // Крестик в облачке
        const closeBtn = bubbleEl.querySelector('.bubble-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                hideBubble();
            });
        }

        // Кнопки переключения
        if (toggleBtn) toggleBtn.addEventListener('click', show);
        if (headerToggle) headerToggle.addEventListener('click', toggleCharacter);

        setState('idle');
    }

    // ----- Состояния -----

    function setState(state) {
        if (!MOUTHS[state]) state = 'idle';
        currentState = state;
        if (charEl) {
            charEl.dataset.state = state;
            charEl.classList.remove(
                'tutor--idle', 'tutor--greeting', 'tutor--happy',
                'tutor--sad', 'tutor--surprised', 'tutor--thinking'
            );
            charEl.classList.add('tutor--' + state);
        }
        if (mouthEl) {
            mouthEl.setAttribute('d', MOUTHS[state]);
        }
    }

    function revertToIdleAfter(ms) {
        if (idleRevertTimer) clearTimeout(idleRevertTimer);
        if (ms > 0) {
            idleRevertTimer = setTimeout(function () { setState('idle'); }, ms);
        }
    }

    // ----- Облачко -----

    function showBubble(text, opts) {
        opts = opts || {};
        if (bubbleText) bubbleText.textContent = text;
        if (bubbleActions) {
            bubbleActions.innerHTML = '';
            if (opts.actions) {
                for (const action of opts.actions) {
                    const btn = document.createElement('button');
                    btn.className = 'bubble-action';
                    btn.textContent = action.label;
                    btn.addEventListener('click', function (e) {
                        e.stopPropagation();
                        if (action.onClick) {
                            try { action.onClick(); } catch (err) { console.error(err); }
                        }
                        if (action.closeOnClick !== false) hideBubble();
                    });
                    bubbleActions.appendChild(btn);
                }
            }
        }
        if (bubbleEl) bubbleEl.classList.remove('hidden');
    }

    function hideBubble() {
        if (bubbleEl) bubbleEl.classList.add('hidden');
    }

    function toggleBubble() {
        if (!bubbleEl) return;
        if (bubbleEl.classList.contains('hidden')) {
            const greetings = {
                idle: 'Привет! Я — твой тьютор по Python 🐍 Чем могу помочь?',
                greeting: 'Что-нибудь ещё?',
                happy: 'Я рад, что всё получилось! 🎉',
                sad: 'Не переживай, ошибки — это часть обучения.',
                surprised: 'Ого, что случилось?',
                thinking: 'Подожди, я ещё думаю...',
            };
            showBubble(greetings[currentState] || greetings.idle);
        } else {
            hideBubble();
        }
    }

    // ----- Видимость персонажа -----

    function hide() {
        if (charEl) charEl.classList.add('hidden');
        if (toggleBtn) toggleBtn.classList.remove('hidden');
        if (headerToggle) headerToggle.classList.add('tutor-hidden');
    }

    function show() {
        if (charEl) charEl.classList.remove('hidden');
        if (toggleBtn) toggleBtn.classList.add('hidden');
        if (headerToggle) headerToggle.classList.remove('tutor-hidden');
    }

    function toggleCharacter() {
        if (!charEl) return;
        if (charEl.classList.contains('hidden')) show();
        else hide();
    }

    // ----- Реплики для разных сценариев -----

    function greet() {
        setState('greeting');
        showBubble('Привет! Я твой тьютор по Python 🐍 Готов разобрать задачки вместе?', {
            actions: [
                { label: 'Поехали!', onClick: function () {} },
                { label: 'Скрыть тьютора', onClick: hide, closeOnClick: false },
            ],
        });
        revertToIdleAfter(3500);
    }

    function reactToVerdict(verdict, callbacks) {
        callbacks = callbacks || {};
        if (verdict === 'ПРАВИЛЬНО') {
            setState('happy');
            showBubble('🎉 Отлично! Всё верно. Хочешь перейти к следующей задаче?', {
                actions: [
                    { label: 'Дальше →', onClick: callbacks.onNext, closeOnClick: true },
                    { label: 'Спасибо!', onClick: function () {} },
                ],
            });
            revertToIdleAfter(5000);
        } else if (verdict === 'НЕПРАВИЛЬНО') {
            setState('sad');
            showBubble('Есть ошибки — но это нормально! Посмотри обратную связь выше, там подсказки.', {
                actions: [
                    { label: 'Ещё подсказку', onClick: callbacks.onHint, closeOnClick: true },
                    { label: 'Понял', onClick: function () {} },
                ],
            });
            revertToIdleAfter(5000);
        } else {
            setState('surprised');
            showBubble('Хм, не могу разобрать ответ. Попробуй ещё раз.');
            revertToIdleAfter(3500);
        }
    }

    function think(text) {
        setState('thinking');
        showBubble(text || 'Думаю... 🤔');
    }

    function onTaskChange(task) {
        if (!task) return;
        const diff = DIFFICULTY_LABEL[task.difficulty] || task.difficulty;
        setState('greeting');
        showBubble('Новая задача: «' + task.title + '» (' + diff + '). Удачи! 🐍');
        revertToIdleAfter(4500);
    }

    function showSolutionReaction() {
        setState('surprised');
        showBubble('Вот эталон. А как бы ты решил(а) эту задачу? 🤔');
        revertToIdleAfter(5000);
    }

    function showHintReaction() {
        setState('thinking');
        showBubble('Готовлю подсказку... подумай пока сам 😉');
    }

    // ----- Проактивные подсказки в простое -----

    function startIdleTips() {
        if (tipInterval) clearInterval(tipInterval);
        let i = 0;
        tipInterval = setInterval(function () {
            if (!charEl || charEl.classList.contains('hidden')) return;
            if (currentState !== 'idle') return;
            if (bubbleEl && !bubbleEl.classList.contains('hidden')) return;
            showBubble(TIPS[i % TIPS.length]);
            setTimeout(hideBubble, 7000);
            i++;
        }, 30000);
    }

    // ----- Публичный API -----

    window.TutorCharacter = {
        init: init,
        setState: setState,
        showBubble: showBubble,
        hideBubble: hideBubble,
        greet: greet,
        reactToVerdict: reactToVerdict,
        think: think,
        onTaskChange: onTaskChange,
        showSolutionReaction: showSolutionReaction,
        showHintReaction: showHintReaction,
        startIdleTips: startIdleTips,
        hide: hide,
        show: show,
        toggleCharacter: toggleCharacter,
    };
})();
