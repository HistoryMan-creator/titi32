document.addEventListener('DOMContentLoaded', () => {
    const taskContainer = document.getElementById('task-container');
    const navButtons = document.querySelectorAll('.nav-btn');
    const mobileToggle = document.getElementById('mobile-toggle');
    const sidebar = document.getElementById('sidebar');
    const successOverlay = document.getElementById('success-overlay');
    
    // Statistics & Skills state
    const defaultStats = {
        completed: { '18': 0, '19': 0, '20': 0, '22': 0, '25': 0 },
        skills: { theorist: 0, lawyer: 0, logic: 0 },
        mistakes: 0,
        perfect: 0,
        answerHistory: []
    };
    
    const ANSWER_HISTORY_LIMIT = 50;

    function normalizeStats(stats) {
        const source = stats && typeof stats === 'object' ? stats : {};
        return {
            completed: { ...defaultStats.completed, ...(source.completed || {}) },
            skills: { ...defaultStats.skills, ...(source.skills || {}) },
            mistakes: Number(source.mistakes || 0),
            perfect: Number(source.perfect || 0),
            answerHistory: Array.isArray(source.answerHistory) ? source.answerHistory : []
        };
    }

    function loadStats() {
        try {
            return normalizeStats(JSON.parse(localStorage.getItem('obsh_stats')));
        } catch (e) {
            return normalizeStats(defaultStats);
        }
    }

    let userStats = loadStats();
    
    function saveStats() {
        localStorage.setItem('obsh_stats', JSON.stringify(userStats));
        renderSidebarStats();
    }
    
    function renderSidebarStats() {
        const calcProgress = xp => xp % 100;
        document.getElementById('skill-theorist').style.width = `${calcProgress(userStats.skills.theorist)}%`;
        document.getElementById('skill-lawyer').style.width = `${calcProgress(userStats.skills.lawyer)}%`;
        document.getElementById('skill-logic').style.width = `${calcProgress(userStats.skills.logic)}%`;
    }
    
    // Initialize sidebar
    renderSidebarStats();
    
    function updateSkill(skill, amount) {
        userStats.skills[skill] += amount;
        saveStats();
        
        // Show success animation overlay
        successOverlay.classList.remove('hidden');
        setTimeout(() => successOverlay.classList.add('hidden'), 1500);
    }
    
    // Navigation logic
    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            navButtons.forEach(b => b.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('open');
            }
            
            // Скрываем модальное окно фактов при любой навигации
            const rfFactsModal = document.getElementById('rf-facts-modal');
            if(rfFactsModal) rfFactsModal.classList.add('hidden');
            
            const task = target.dataset.task;
            if (task) {
                renderTask(task);
            }
        });
    });
    
    mobileToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
    
    function renderTask(taskNumber) {
        taskContainer.innerHTML = '';
        taskContainer.className = 'anim-in';
        setTimeout(() => taskContainer.classList.remove('anim-in'), 350);
        
        switch(taskNumber) {
            case '18': renderTask18(); break;
            case '19': renderTask19(); break;
            case '20': renderTask20(); break;
            case '22': renderTask22(); break;
            case '25': renderTask25(); break;
            case 'stats': renderStats(); break;
            default: renderTask18();
        }
    }
    window.renderTask = renderTask;
    
    // UI Helper components
    function createAntiPattern(wrong, right) {
        return `
            <div class="antipattern mb-16">
                <button class="antipattern-toggle" onclick="this.nextElementSibling.classList.toggle('open')">
                    <span>⚠️ Как делают 80% (и теряют баллы)</span>
                    <span>▼</span>
                </button>
                <div class="antipattern-body">
                    <div class="antipattern-col">
                        <h4>Неправильно</h4>
                        <p>${wrong}</p>
                    </div>
                    <div class="antipattern-col">
                        <h4>Как хочет эксперт</h4>
                        <p>${right}</p>
                    </div>
                </div>
            </div>
        `;
    }
    
    function createChecklist(items) {
        return `
            <ul class="checklist mt-12 mb-16">
                ${items.map(item => `
                    <li onclick="this.classList.toggle('checked')">
                        <div class="check-box">✓</div>
                        <span>${item}</span>
                    </li>
                `).join('')}
            </ul>
        `;
    }

    const SELF_SCORE_RUBRICS = {
        '18': {
            max: 2,
            title: 'Самооценка по заданию 18',
            criteria: [
                { label: 'Названы не менее трёх корректных признаков понятия', max: 1 },
                { label: 'Объяснена связь понятия с указанным фрагментом/процессом', max: 1 }
            ]
        },
        '19': {
            max: 3,
            title: 'Самооценка по заданию 19',
            criteria: [
                { label: 'Первый пример конкретен и раскрывает требуемый признак', max: 1 },
                { label: 'Второй пример конкретен и раскрывает требуемый признак', max: 1 },
                { label: 'Третий пример конкретен и раскрывает требуемый признак', max: 1 }
            ]
        },
        '20': {
            max: 3,
            title: 'Самооценка по заданию 20',
            criteria: [
                { label: 'Первый аргумент является теоретическим суждением, а не примером', max: 1 },
                { label: 'Второй аргумент является теоретическим суждением, а не примером', max: 1 },
                { label: 'Третий аргумент является теоретическим суждением, а не примером', max: 1 }
            ]
        },
        '22': {
            max: 4,
            title: 'Самооценка по заданию 22',
            criteria: [
                { label: 'Вопрос 1 решён верно', max: 1 },
                { label: 'Вопрос 2 решён верно', max: 1 },
                { label: 'Вопрос 3 решён верно', max: 1 },
                { label: 'Вопрос 4 решён верно', max: 1 }
            ]
        },
        '25': {
            max: 6,
            title: 'Самооценка по заданию 25',
            criteria: [
                { label: 'К1: обоснование раскрыто с причинно-следственной/функциональной связью', max: 2 },
                { label: 'К2: названы ровно три корректные позиции', max: 1 },
                { label: 'К3: приведены три развёрнутых примера, связанные с позициями К2', max: 3 }
            ]
        }
    };

    function createPointOptions(max) {
        return Array.from({ length: max + 1 }, (_, value) => `<option value="${value}">${value}</option>`).join('');
    }

    function createSelfScorePanel(task, rubricOverride) {
        const rubric = rubricOverride || SELF_SCORE_RUBRICS[task];
        return `
            <div class="self-score-panel mt-16" data-task="${task}" data-max="${rubric.max}">
                <div class="self-score-header">
                    <div>
                        <div class="expert-header compact-header">${rubric.title}</div>
                        <p class="field-hint mt-8">Сравните свой ответ с эталоном и выставьте себе баллы вручную.</p>
                    </div>
                    <div class="score-total" id="score-total-${task}">0/${rubric.max}</div>
                </div>
                <div class="score-criteria">
                    ${rubric.criteria.map((criterion, index) => `
                        <label class="score-row">
                            <span>${criterion.label}</span>
                            <select class="input score-select" data-criterion="${index}" data-max="${criterion.max}">
                                ${createPointOptions(criterion.max)}
                            </select>
                        </label>
                    `).join('')}
                </div>
                <button class="btn btn-dark btn-full mt-16 score-save" type="button">Сохранить самооценку</button>
                <div class="score-feedback hidden mt-16"></div>
            </div>
        `;
    }

    function createReadyRevealButton(targetId, label = 'Готов') {
        return `<button class="btn btn-dark btn-full mt-16 ready-reveal-btn" type="button" data-reveal-target="${targetId}">${label}</button>`;
    }

    function bindReadyReveal(targetId) {
        const button = document.querySelector(`[data-reveal-target="${targetId}"]`);
        const target = document.getElementById(targetId);
        if (!button || !target) return;
        button.addEventListener('click', () => {
            target.classList.remove('hidden');
            button.classList.add('hidden');
        });
    }

    function parseTask25Questions(prompt) {
        let text = (prompt || '')
            .replace(/^\s*Тема доклада:\s*[«"][^»"]+[»"]\s*/i, '')
            .replace(/^\s*Используя обществоведческие знания,\s*факты общественной жизни и личный социальный опыт,\s*выполните задания,\s*ответьте на вопрос\.\s*/i, '')
            .trim();

        // Split only on numbered items that start a line (after newline or at beginning),
        // not on "2)" inside phrases like "в пункте 2)"
        const matches = [...text.matchAll(/(?:^|\n)\s*(\d)\)\s*([\s\S]*?)(?=\n\s*\d\)\s|$)/g)];
        if (!matches.length) return [text].filter(Boolean).map((body, index) => ({ number: index + 1, body }));
        return matches.map(match => ({
            number: match[1],
            body: match[2].trim()
        }));
    }

    function renderTask25QuestionList(data) {
        return `
            <div class="question-list mb-16">
                ${parseTask25Questions(data.prompt).map(item => `
                    <div class="question-card">
                        <div class="question-number">${item.number}</div>
                        <div class="question-body">${item.body}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function bindSelfScorePanel(task, getPayload, rubricOverride) {
        const panel = document.querySelector(`.self-score-panel[data-task="${task}"]`);
        if (!panel) return;
        const rubric = rubricOverride || SELF_SCORE_RUBRICS[task];
        const selects = Array.from(panel.querySelectorAll('.score-select'));
        const totalEl = panel.querySelector(`#score-total-${task}`);
        const feedback = panel.querySelector('.score-feedback');
        const getTotal = () => selects.reduce((sum, select) => sum + Number(select.value || 0), 0);
        const updateTotal = () => {
            totalEl.textContent = `${getTotal()}/${rubric.max}`;
        };
        selects.forEach(select => select.addEventListener('change', updateTotal));
        updateTotal();

        panel.querySelector('.score-save').addEventListener('click', () => {
            const score = getTotal();
            const payload = getPayload();
            recordAnswer(task, payload.title, payload.answer, `самооценка ${score}/${rubric.max}`);
            userStats.completed[task]++;
            if (score === rubric.max) userStats.perfect++;
            saveStats();
            feedback.className = 'alert alert-tip mt-16';
            feedback.innerHTML = `<span class="alert-icon">✓</span><span>Самооценка сохранена: <strong>${score}/${rubric.max}</strong>. Ответ можно пересмотреть и сохранить оценку ещё раз.</span>`;
        });
    }

    function createFipiStatus(title, status, details) {
        const classes = {
            accepted: 'alert-tip',
            rejected: 'alert-error',
            extra: 'alert-warn'
        };
        const labels = {
            accepted: 'засчитывается',
            rejected: 'не засчитывается',
            extra: 'есть лишняя/ошибочная позиция'
        };
        const icons = {
            accepted: '✅',
            rejected: '❌',
            extra: '⚠️'
        };
        return `
            <div class="alert ${classes[status]} mb-8" style="padding:10px;">
                <span class="alert-icon">${icons[status]}</span>
                <span><strong>${title}:</strong> ${labels[status]}. ${details}</span>
            </div>
        `;
    }

    function splitAnswerPositions(text) {
        return (text || '')
            .replace(/\r/g, '')
            .replace(/(^|\s)(\d+[\).:-])\s+/g, '\n$2 ')
            .split(/\n|;/)
            .map(item => item.replace(/^\s*(\d+[\).:-]?|[-–—])\s*/, '').trim())
            .filter(Boolean);
    }

    function wordCount(text) {
        return (text.trim().match(/[A-Za-zА-Яа-яЁё0-9]+/g) || []).length;
    }

    function normalizeAnswerText(text) {
        return (text || '')
            .toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/[^a-zа-я0-9]+/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function hasAnyPhrase(text, phrases) {
        const normalized = normalizeAnswerText(text);
        return phrases.some(phrase => normalized.includes(normalizeAnswerText(phrase)));
    }

    function hasMechanismSignal(text) {
        return hasAnyPhrase(text, [
            'поскольку', 'так как', 'поэтому', 'следовательно', 'таким образом',
            'в результате', 'это приводит', 'что приводит', 'что позволяет',
            'тем самым', 'благодаря', 'из-за этого', 'способствует', 'обеспечивает',
            'влияет на', 'формирует', 'создает', 'укрепляет', 'снижает', 'повышает',
            'позволяет', 'помогает', 'обусловливает', 'связано с'
        ]);
    }

    function hasConcreteExampleMarker(text) {
        return hasAnyPhrase(text, [
            'например', 'к примеру', 'так гражданин', 'гражданин а', 'гражданка',
            'иванов', 'петров', 'сидоров', 'личный опыт', 'мой знакомый',
            'ученик', 'студент', 'семья петровых', 'компания', 'фирма'
        ]);
    }

    function getMeaningfulTokens(text) {
        const stopWords = new Set([
            'который', 'которая', 'которые', 'данный', 'таким', 'образом',
            'например', 'потому', 'поэтому', 'может', 'могут', 'должен',
            'должна', 'позволяет', 'способствует', 'является', 'имеет',
            'также', 'через', 'между', 'более', 'менее', 'своих', 'своего'
        ]);
        return normalizeAnswerText(text)
            .split(' ')
            .filter(token => token.length >= 5 && !stopWords.has(token));
    }

    function hasNearDuplicatePositions(positions) {
        const tokenSets = positions.map(position => new Set(getMeaningfulTokens(position)));
        for (let i = 0; i < tokenSets.length; i++) {
            for (let j = i + 1; j < tokenSets.length; j++) {
                const a = tokenSets[i];
                const b = tokenSets[j];
                if (!a.size || !b.size) continue;
                const shared = [...a].filter(token => b.has(token)).length;
                const smaller = Math.min(a.size, b.size);
                if (shared >= 3 && shared / smaller >= 0.7) return true;
            }
        }
        return false;
    }

    function hasSharedKeyword(position, example) {
        const positionTokens = getMeaningfulTokens(position);
        const exampleTokens = new Set(getMeaningfulTokens(example));
        return positionTokens.some(token => exampleTokens.has(token));
    }

    function answerPartMatchesExpected(expectedPart, userPart) {
        const expected = normalizeAnswerText(expectedPart);
        const user = normalizeAnswerText(userPart);
        if (!expected || !user) return false;
        if (expected.length >= 5 && user.includes(expected)) return true;
        if (user.length >= 5 && expected.includes(user)) return true;
        return hasSharedKeyword(expectedPart, userPart);
    }

    function openAnswerMatchesExpected(userAnswer, expectedAnswer) {
        const expectedParts = splitAnswerPositions(expectedAnswer);
        const userParts = splitAnswerPositions(userAnswer);
        if (!expectedParts.length || !userParts.length) return false;

        if (expectedParts.length > 1) {
            return expectedParts.every(expectedPart =>
                userParts.some(userPart => answerPartMatchesExpected(expectedPart, userPart))
            );
        }

        return answerPartMatchesExpected(expectedParts[0], userAnswer);
    }

    function hasExampleStructure(text) {
        const hasActor = /[А-ЯЁ][а-яё]+/.test(text) || hasAnyPhrase(text, [
            'гражданин', 'гражданка', 'ученик', 'студент', 'семья', 'организация',
            'компания', 'предприятие', 'школа', 'университет', 'вуз', 'партия',
            'суд', 'банк', 'правительство', 'министерство', 'государство',
            'россия', 'рф', 'работодатель'
        ]);
        return hasActor && hasMechanismSignal(text);
    }

    function getTask25Scaffold(data) {
        const block = normalizeAnswerText(`${data.topicBlock} ${data.topic}`);
        const generic = {
            k1: [
                ['Раскройте ключевое понятие темы и покажите, о каком явлении идет речь.', 'Дайте точное понятие и сразу свяжите его с вопросом...'],
                ['Покажите причинно-следственную или функциональную связь.', 'Объясните механизм: почему одно влияет на другое...'],
                ['Сделайте вывод о значении для общества, государства или личности.', 'Завершите мысль конкретным выводом...']
            ],
            k2Hint: 'Запишите ровно три позиции. Каждая позиция должна быть самостоятельной, без "и т.д." и открытого перечня.',
            k3Hint: 'Каждый пример должен быть привязан к позиции с тем же номером: субъект + действие + результат.'
        };

        if (block.includes('эконом')) {
            return {
                k1: [
                    ['Определите экономическое явление, институт или процесс из темы.', 'Назовите явление и участников экономических отношений...'],
                    ['Покажите механизм влияния на ресурсы, стимулы, доходы, издержки или устойчивость.', 'Объясните, как это меняет поведение граждан, бизнеса или государства...'],
                    ['Сделайте вывод о значении для экономики, граждан, бизнеса или государства.', 'Покажите итог: стабильность, рост, защита интересов, эффективность...']
                ],
                k2Hint: 'Для экономики позиции лучше формулировать как функции, меры, факторы или последствия.',
                k3Hint: 'В примере должны быть экономический субъект, действие и измеримый/понятный результат.'
            };
        }

        if (block.includes('прав')) {
            return {
                k1: [
                    ['Назовите правовой институт, норму или круг субъектов.', 'Укажите, какие отношения регулируются и кто в них участвует...'],
                    ['Покажите, как норма регулирует поведение, защищает права или устанавливает ответственность.', 'Объясните правовой механизм: обязанность, запрет, гарантия, санкция...'],
                    ['Сделайте вывод о значении для законности, правопорядка или защиты граждан.', 'Покажите, какую общественную проблему решает правовое регулирование...']
                ],
                k2Hint: 'Для права позиции должны быть юридически разными: права, обязанности, гарантии, ответственность, процедуры.',
                k3Hint: 'В примере нужен субъект права, правовое действие и правовой результат.'
            };
        }

        if (block.includes('полит')) {
            return {
                k1: [
                    ['Определите политический институт, процесс или форму участия.', 'Назовите институт и его роль в политической системе...'],
                    ['Покажите механизм влияния на власть, участие граждан, легитимность или принятие решений.', 'Объясните, как политическое действие приводит к общественному результату...'],
                    ['Сделайте вывод о значении для демократии, государства или гражданского общества.', 'Завершите выводом о стабильности, представительности или контроле власти...']
                ],
                k2Hint: 'Для политики позиции лучше давать как функции, формы участия, полномочия или каналы влияния.',
                k3Hint: 'В примере нужны политический субъект, действие и результат для власти/общества.'
            };
        }

        if (block.includes('социаль')) {
            return {
                k1: [
                    ['Определите социальную группу, институт или процесс из темы.', 'Назовите группу/институт и его место в социальной структуре...'],
                    ['Покажите механизм социализации, интеграции, мобильности или поддержки.', 'Объясните, как это влияет на статус, возможности или поведение людей...'],
                    ['Сделайте вывод о значении для социальной стабильности и развития общества.', 'Покажите итог для личности, семьи, группы или общества...']
                ],
                k2Hint: 'Для социальной сферы позиции должны различаться по мерам, институтам, функциям или социальным последствиям.',
                k3Hint: 'В примере нужны конкретные люди/организации, социальное действие и результат для развития или адаптации.'
            };
        }

        if (block.includes('культур') || block.includes('человек')) {
            return {
                k1: [
                    ['Раскройте понятие, связанное с личностью, познанием или духовной культурой.', 'Дайте понятие и укажите его связь с развитием человека...'],
                    ['Покажите механизм влияния на ценности, мировоззрение, знания или поведение.', 'Объясните, как духовный/социальный процесс меняет личность или общество...'],
                    ['Сделайте вывод о значении для личности и общества.', 'Покажите итог: развитие, социализация, самореализация, преемственность...']
                ],
                k2Hint: 'Позиции лучше формулировать как признаки, функции, формы проявления или направления влияния.',
                k3Hint: 'В примере нужны субъект, действие в сфере культуры/социализации/познания и понятный результат.'
            };
        }

        return generic;
    }

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function recordAnswer(task, title, answer, verdict) {
        userStats.answerHistory = userStats.answerHistory || [];
        userStats.answerHistory.unshift({
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            date: new Date().toISOString(),
            task,
            title,
            answer,
            verdict
        });
        userStats.answerHistory = userStats.answerHistory.slice(0, ANSWER_HISTORY_LIMIT);
        saveStats();
    }
    
    function renderStats() {
        const totalCompleted = Object.values(userStats.completed).reduce((a, b) => a + b, 0);
        const calcLevel = xp => Math.floor(xp / 100) + 1;
        const recentAnswers = (userStats.answerHistory || []).slice(0, 10);
        
        taskContainer.innerHTML = `
            <h2 class="task-title">Моя статистика</h2>
            <p class="task-subtitle">Подробный учет успеваемости</p>
            
            <div class="card card-purple">
                <h3 class="section-title mb-16">Общий прогресс</h3>
                <div style="display: flex; gap: 20px; flex-wrap: wrap; margin-bottom: 20px;">
                    <div style="flex: 1; min-width: 150px; background: var(--bg); padding: 16px; border: var(--border); border-radius: var(--radius); text-align: center;">
                        <div style="font-size: 32px; font-weight: 700;">${totalCompleted}</div>
                        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase;">Заданий решено</div>
                    </div>
                    <div style="flex: 1; min-width: 150px; background: var(--bg); padding: 16px; border: var(--border); border-radius: var(--radius); text-align: center;">
                        <div style="font-size: 32px; font-weight: 700; color: var(--green);">${userStats.perfect || 0}</div>
                        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase;">Идеальных ответов</div>
                    </div>
                    <div style="flex: 1; min-width: 150px; background: var(--bg); padding: 16px; border: var(--border); border-radius: var(--radius); text-align: center;">
                        <div style="font-size: 32px; font-weight: 700; color: var(--red);">${userStats.mistakes || 0}</div>
                        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase;">Ошибок допущено</div>
                    </div>
                </div>
                
                <h3 class="section-title mb-16">Решено по типам заданий</h3>
                <div class="stats-grid mb-16" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px;">
                    ${Object.entries(userStats.completed).map(([task, count]) => `
                        <div style="background: var(--card); padding: 12px; border: 2px solid var(--text); border-radius: var(--radius); text-align: center;">
                            <div style="font-size: 20px; font-weight: 700;">№ ${task}</div>
                            <div style="font-size: 24px; font-weight: 700; color: var(--pink); margin: 8px 0;">${count}</div>
                            <div style="font-size: 10px; text-transform: uppercase; font-weight: bold; opacity: 0.7;">раз</div>
                        </div>
                    `).join('')}
                </div>

                <h3 class="section-title mb-16">Уровни навыков</h3>
                <div class="skill-levels">
                    <div class="mb-12">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <strong>🧠 Теоретик (Уровень ${calcLevel(userStats.skills.theorist)})</strong>
                            <span>${userStats.skills.theorist % 100} / 100 XP</span>
                        </div>
                        <div class="skill-track"><div class="skill-fill" style="width: ${userStats.skills.theorist % 100}%"></div></div>
                    </div>
                    <div class="mb-12">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <strong>⚖️ Юрист (Уровень ${calcLevel(userStats.skills.lawyer)})</strong>
                            <span>${userStats.skills.lawyer % 100} / 100 XP</span>
                        </div>
                        <div class="skill-track"><div class="skill-fill skill-fill-blue" style="width: ${userStats.skills.lawyer % 100}%"></div></div>
                    </div>
                    <div class="mb-12">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <strong>🔗 Логик (Уровень ${calcLevel(userStats.skills.logic)})</strong>
                            <span>${userStats.skills.logic % 100} / 100 XP</span>
                        </div>
                        <div class="skill-track"><div class="skill-fill skill-fill-purple" style="width: ${userStats.skills.logic % 100}%"></div></div>
                    </div>
                </div>
                
                <button class="btn btn-red mt-16" id="reset-stats">Сбросить прогресс</button>
            </div>

            <div class="card card-blue mt-16">
                <h3 class="section-title mb-16">Последние ответы</h3>
                ${recentAnswers.length ? recentAnswers.map(item => `
                    <div class="expert-box mb-12">
                        <div class="expert-header">№ ${escapeHtml(item.task)} · ${escapeHtml(item.title)} · ${escapeHtml(item.verdict)}</div>
                        <div class="expert-body">
                            <div class="field-hint mb-8">${new Date(item.date).toLocaleString('ru-RU')}</div>
                            <pre style="white-space:pre-wrap; font-family:inherit; margin:0;">${escapeHtml(item.answer)}</pre>
                        </div>
                    </div>
                `).join('') : '<p class="field-hint">Пока нет сохранённых ответов. Они появятся здесь после сохранения самооценки по заданиям 18, 19, 20, 22 и 25.</p>'}
            </div>
        `;
        
        document.getElementById('reset-stats').addEventListener('click', () => {
            if(confirm("Вы уверены, что хотите полностью сбросить всю статистику? Это действие необратимо.")) {
                userStats = normalizeStats(defaultStats);
                saveStats();
                renderStats();
            }
        });
    }

    // --- TASK 18 (Terms) ---
    function renderTask18() {
        const terms = Object.keys(DICTIONARY_18);
        let selectedTerm = terms[Math.floor(Math.random() * terms.length)];
        let termData = DICTIONARY_18[selectedTerm];
        
        const renderContent = () => `
            <h2 class="task-title">Задание 18</h2>
            <p class="task-subtitle">Признаки и связь понятий</p>
            
            ${createAntiPattern(termData.antiWrong, termData.antiRight)}
            
            <div class="card card-pink">
                <h3 class="section-title">Анализ понятия: ${selectedTerm}</h3>
                <p class="mb-16">Текст о: <strong>${termData.textReference}</strong></p>
                
                <div class="select-term mb-16">
                    <span class="field-label">Выбрать другой термин:</span>
                    <select class="input" id="term-selector">
                        ${terms.map(t => `<option value="${t}" ${t === selectedTerm ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                </div>
                
                <div class="field mb-16">
                    <label class="field-label">1. Укажите не менее трёх основных признаков понятия «${selectedTerm}»:</label>
                    <div class="mt-8 mb-8" style="display:flex; flex-direction:column; gap:8px;">
                        <input type="text" class="input t18-feature" placeholder="Признак 1...">
                        <input type="text" class="input t18-feature" placeholder="Признак 2...">
                        <input type="text" class="input t18-feature" placeholder="Признак 3...">
                    </div>
                </div>
                
                <div class="field mb-16">
                    <label class="field-label">2. Объясните связь понятия «${selectedTerm}» ${termData.textReference}:</label>
                    <textarea class="textarea" id="t18-connection" placeholder="Напишите развёрнутое объяснение (минимум 1-2 предложения)..."></textarea>
                </div>
                
                ${createReadyRevealButton('t18-review')}
                <div id="t18-review" class="hidden mt-16">
                    <div id="t18-expert-block">
                        <div class="expert-box">
                            <div class="expert-header">Эталон эксперта</div>
                            <div class="expert-body">
                                <strong>Признаки:</strong>
                                <ul style="margin-left:20px; margin-bottom:12px; margin-top:6px;">
                                    ${termData.features.map(f => `<li>${f}</li>`).join('')}
                                </ul>
                                <strong>Связь:</strong>
                                <p style="margin-top:6px;">${termData.expertConnection}</p>
                            </div>
                        </div>
                        <p class="field-label mt-12">Самопроверка:</p>
                        ${createChecklist([
                            "Написано не менее 3 признаков (без сплошного текста)",
                            "Признаки точно описывают суть и не являются тавтологией",
                            "Связь раскрыта в виде законченного предложения",
                            "В связи прослеживается причинно-следственная логика"
                        ])}
                    </div>
                    ${createSelfScorePanel('18')}
                </div>
            </div>
        `;
        
        const bindEvents = () => {
            document.getElementById('term-selector').addEventListener('change', (e) => {
                selectedTerm = e.target.value;
                termData = DICTIONARY_18[selectedTerm];
                taskContainer.innerHTML = renderContent();
                bindEvents();
            });
            bindSelfScorePanel('18', () => {
                const features = Array.from(document.querySelectorAll('.t18-feature')).map(input => input.value.trim()).filter(val => val.length > 0);
                const connection = document.getElementById('t18-connection').value.trim();
                const answerText = `Признаки:\n${features.map((feature, i) => `${i + 1}) ${feature}`).join('\n') || 'Не заполнено'}\n\nСвязь:\n${connection || 'Не заполнено'}`;
                return { title: selectedTerm, answer: answerText };
            });
            bindReadyReveal('t18-review');
        };
        
        taskContainer.innerHTML = renderContent();
        bindEvents();
    }
    
    // --- TASK 19 (Examples) ---
    function renderTask19() {
        const spheres = Object.keys(TASK_19_DATA.spheres);
        let activeSphere = spheres[Math.floor(Math.random() * spheres.length)];
        
        const renderContent = () => {
            const data = TASK_19_DATA.spheres[activeSphere];
            return `
                <h2 class="task-title">Задание 19</h2>
                <p class="task-subtitle">Конструктор примеров</p>
                
                <div class="select-term mb-16">
                    <span class="field-label">Выбрать тему:</span>
                    <select class="input" id="t19-selector">
                        ${spheres.map(s => `<option value="${s}" ${s === activeSphere ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                </div>
                
                <div class="card card-yellow">
                    <h3 class="section-title">${data.prompt}</h3>

                    <div class="field">
                        <label class="field-label">Быстрые субъекты для примеров</label>
                        <div class="chip-row">
                            ${data.subjects.map(sub => `<button class="chip" onclick="const el=Array.from(document.querySelectorAll('.t19-subject')).find(input=>!input.value.trim())||document.querySelector('.t19-subject'); el.value='${sub}'; el.focus();">${sub}</button>`).join('')}
                        </div>
                    </div>

                    <div class="alert alert-info mt-8 mb-16" style="padding:10px;">
                        <span class="alert-icon">💡</span><span>${data.actionHint}</span>
                    </div>

                    <div class="field">
                        <label class="field-label">Связки для результата</label>
                        <div class="chip-row">
                            ${TASK_19_DATA.connectors.map(c => `<button class="chip" onclick="const el=Array.from(document.querySelectorAll('.t19-result')).find(input=>!input.value.trim())||document.querySelector('.t19-result'); el.value+='${c} '; el.focus();">${c}</button>`).join('')}
                        </div>
                    </div>

                    <div class="answer-stack">
                        ${[1, 2, 3].map(i => `
                            <div class="answer-slab">
                                <div class="answer-slab-title">Пример ${i}</div>
                                <div class="answer-grid answer-grid-3">
                                    <div class="field compact-field">
                                        <label class="field-label">Кто?</label>
                                        <input type="text" class="input t19-subject" data-index="${i}" placeholder="Конкретный субъект...">
                                    </div>
                                    <div class="field compact-field">
                                        <label class="field-label">Что сделал?</label>
                                        <textarea class="textarea textarea-compact t19-action" data-index="${i}" placeholder="Конкретное действие по теме..."></textarea>
                                    </div>
                                    <div class="field compact-field">
                                        <label class="field-label">Что получилось?</label>
                                        <textarea class="textarea textarea-compact t19-result" data-index="${i}" placeholder="Результат/значение действия..."></textarea>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    ${createReadyRevealButton('t19-review')}
                    <div id="t19-review" class="hidden mt-16">
                        <div id="t19-expert-block">
                            <div class="expert-box">
                                <div class="expert-header">Пример эксперта</div>
                                <div class="expert-body">${data.expert}</div>
                            </div>
                            <p class="field-label mt-12">Самопроверка:</p>
                            ${createChecklist([
                                "Есть конкретный субъект (не абстрактный)",
                                "Действие развернутое и отражает теорию",
                                "Показан логичный результат"
                            ])}
                        </div>
                        ${createSelfScorePanel('19')}
                    </div>
                </div>
            `;
        };
        
        const bindEvents = () => {
            const selector = document.getElementById('t19-selector');
            if(selector) {
                selector.addEventListener('change', (e) => {
                    activeSphere = e.target.value;
                    taskContainer.innerHTML = renderContent();
                    bindEvents();
                });
            }

            bindSelfScorePanel('19', () => {
                const examples = [1, 2, 3].map(index => {
                    const subject = document.querySelector(`.t19-subject[data-index="${index}"]`).value.trim();
                    const action = document.querySelector(`.t19-action[data-index="${index}"]`).value.trim();
                    const result = document.querySelector(`.t19-result[data-index="${index}"]`).value.trim();
                    return `${index}) ${subject || 'Не заполнено'} ${action || 'Не заполнено'} ${result || 'Не заполнено'}`;
                });
                return { title: activeSphere, answer: examples.join('\n\n') };
            });
            bindReadyReveal('t19-review');
        };
        
        taskContainer.innerHTML = renderContent();
        bindEvents();
    }
    
    // --- TASK 20 (Arguments) ---
    function renderTask20() {
        let currentItem = Math.floor(Math.random() * TASK_20_DATA_LIST.length);
        let passedCurrent = false;
        
        const renderContent = () => {
            const TASK_20_DATA = TASK_20_DATA_LIST[currentItem];
            return `
            <h2 class="task-title">Задание 20</h2>
            <p class="task-subtitle">Конструктор аргументов</p>
            
            ${createAntiPattern(TASK_20_DATA.antiWrong, TASK_20_DATA.antiRight)}
            
            <div class="card card-purple">
                <div class="select-term mb-16">
                    <span class="field-label">Выбрать вариант:</span>
                    <select class="input" id="t20-selector">
                        ${TASK_20_DATA_LIST.map((item, i) => `<option value="${i}" ${i === currentItem ? 'selected' : ''}>[${item.topicBlock}] Вариант ${i + 1} (${item.prompt.substring(0, 30)}...)</option>`).join('')}
                    </select>
                </div>

                <h3 class="section-title mb-16">${TASK_20_DATA.prompt}</h3>
                
                <div class="color-legend">
                    <span><i class="dot dot-red"></i> Тезис</span>
                    <span><i class="dot dot-blue"></i> Механизм</span>
                    <span><i class="dot dot-green"></i> Микровывод</span>
                </div>
                
                <div class="field">
                    <label class="field-label">Собери 3 теоретические позиции по схеме: тезис -> механизм -> вывод.</label>
                    <div class="chip-row">
                        ${TASK_20_DATA.connectors.map(c => `<button class="chip" onclick="const el=Array.from(document.querySelectorAll('.t20-part[data-part=mechanism]')).find(t=>!t.value.trim())||document.querySelector('.t20-part[data-part=mechanism]'); el.value+=' ${c} '; el.focus();">${c}</button>`).join('')}
                    </div>
                    <div class="answer-stack">
                        ${[1, 2, 3].map(i => `
                            <div class="answer-slab">
                                <div class="answer-slab-title">Позиция ${i}</div>
                                <div class="answer-grid answer-grid-3">
                                    <div class="field compact-field">
                                        <label class="field-label"><span class="mini-dot mini-red"></span>Тезис</label>
                                        <textarea class="textarea textarea-compact t20-part" data-index="${i}" data-part="thesis" placeholder="Что утверждаю?"></textarea>
                                    </div>
                                    <div class="field compact-field">
                                        <label class="field-label"><span class="mini-dot mini-blue"></span>Механизм</label>
                                        <textarea class="textarea textarea-compact t20-part" data-index="${i}" data-part="mechanism" placeholder="Почему это работает?"></textarea>
                                    </div>
                                    <div class="field compact-field">
                                        <label class="field-label"><span class="mini-dot mini-green"></span>Вывод</label>
                                        <textarea class="textarea textarea-compact t20-part" data-index="${i}" data-part="conclusion" placeholder="К чему это приводит?"></textarea>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                ${createReadyRevealButton('t20-review')}
                <div id="t20-review" class="hidden mt-16">
                    <div id="t20-expert">
                        <div class="expert-box">
                            <div class="expert-header">Аргументы эксперта</div>
                            <div class="expert-body">
                                ${TASK_20_DATA.expert.map(e => `<div class="expert-item">${e}</div>`).join('')}
                            </div>
                        </div>
                    </div>
                    ${createSelfScorePanel('20')}
                </div>
            </div>
            `;
        };
        
        const bindEvents = () => {
            const TASK_20_DATA = TASK_20_DATA_LIST[currentItem];
            document.getElementById('t20-selector').addEventListener('change', (e) => {
                currentItem = parseInt(e.target.value);
                passedCurrent = false;
                taskContainer.innerHTML = renderContent();
                bindEvents();
            });

            bindSelfScorePanel('20', () => {
                const argumentCards = [1, 2, 3].map(index => {
                    const thesis = document.querySelector(`.t20-part[data-index="${index}"][data-part="thesis"]`).value.trim();
                    const mechanism = document.querySelector(`.t20-part[data-index="${index}"][data-part="mechanism"]`).value.trim();
                    const conclusion = document.querySelector(`.t20-part[data-index="${index}"][data-part="conclusion"]`).value.trim();
                    return {
                        thesis,
                        mechanism,
                        conclusion,
                        text: [thesis, mechanism, conclusion].filter(Boolean).join(' ')
                    };
                });
                const answerText = argumentCards.map((arg, index) =>
                    `${index + 1}) Тезис: ${arg.thesis || 'Не заполнено'}\nМеханизм: ${arg.mechanism || 'Не заполнено'}\nВывод: ${arg.conclusion || 'Не заполнено'}`
                ).join('\n\n');
                return { title: TASK_20_DATA.prompt, answer: answerText };
            });
            bindReadyReveal('t20-review');
        };
        
        taskContainer.innerHTML = renderContent();
        bindEvents();
    }
    
    // --- TASK 22 (Cases) ---
    function renderTask22() {
        let currentItem = Math.floor(Math.random() * CASE_22_LIST.length);
        const getMarkerText = (caseData, question) => {
            const needsTextSelection = question.needsTextSelection !== undefined ? question.needsTextSelection : true;
            if (!needsTextSelection) return 'Маркер в тексте не требуется.';
            let markers = question.correctMarkers;
            if (!markers) {
                markers = [];
                Object.values(caseData.markers || {}).forEach(mTexts => {
                    if (!Array.isArray(mTexts)) mTexts = [mTexts];
                    markers = markers.concat(mTexts);
                });
            }
            return markers.length ? markers.join('; ') : 'Смотрите ключевые слова в условии и тексте.';
        };

        const renderContent = () => {
            const CASE_22 = CASE_22_LIST[currentItem];
            const rubric = {
                max: CASE_22.questions.length,
                title: 'Самооценка по заданию 22',
                criteria: CASE_22.questions.map((_, index) => ({ label: `Вопрос ${index + 1} решён верно`, max: 1 }))
            };
            return `
            <h2 class="task-title">Задание 22</h2>
            <p class="task-subtitle">Анализ кейсов и самопроверка</p>

            <div class="card card-blue">
                <div class="select-term mb-16">
                    <span class="field-label">Выбрать кейс:</span>
                    <select class="input" id="t22-selector">
                        ${CASE_22_LIST.map((item, i) => `<option value="${i}" ${i === currentItem ? 'selected' : ''}>[${item.topicBlock}] Кейс ${i + 1}</option>`).join('')}
                    </select>
                </div>

                <div class="case-text mb-16" id="t22-case">
                    ${CASE_22.text}
                </div>

                <div class="answer-stack">
                    ${CASE_22.questions.map((q, index) => `
                        <div class="expert-box">
                            <div class="expert-header">Вопрос ${index + 1}</div>
                            <div class="expert-body" style="background:var(--card);">
                                <p style="font-weight:700; margin-bottom: 8px;">${q.q}</p>
                                ${(q.options && q.options.length > 0) ? `
                                    <div class="option-list mb-12">
                                        ${q.options.map(opt => `<span class="option-pill">${opt}</span>`).join('')}
                                    </div>
                                ` : ''}
                                <textarea class="textarea t22-answer" data-index="${index}" placeholder="Ваш ответ на вопрос ${index + 1}..."></textarea>
                                <div class="expert-box mt-16 t22-review-block hidden">
                                    <div class="expert-header">Эталон и пояснение</div>
                                    <div class="expert-body">
                                        <p><strong>Маркер:</strong> ${getMarkerText(CASE_22, q)}</p>
                                        <p class="mt-8"><strong>Ответ:</strong> ${q.a}</p>
                                        <p class="mt-8"><strong>Пояснение:</strong> ${q.exp}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                ${createReadyRevealButton('t22-review')}
                <div id="t22-review" class="hidden mt-16">
                    ${createSelfScorePanel('22', rubric)}
                </div>
            </div>
            `;
        };

        const bindEvents = () => {
            const CASE_22 = CASE_22_LIST[currentItem];
            const rubric = {
                max: CASE_22.questions.length,
                title: 'Самооценка по заданию 22',
                criteria: CASE_22.questions.map((_, index) => ({ label: `Вопрос ${index + 1} решён верно`, max: 1 }))
            };
            document.getElementById('t22-selector').addEventListener('change', (e) => {
                currentItem = parseInt(e.target.value);
                taskContainer.innerHTML = renderContent();
                bindEvents();
            });

            bindSelfScorePanel('22', () => {
                const answers = Array.from(document.querySelectorAll('.t22-answer')).map((input, index) => {
                    const question = CASE_22.questions[index];
                    return `Вопрос ${index + 1}: ${question.q}\nОтвет ученика: ${input.value.trim() || 'Не заполнено'}\nЭталон: ${question.a}`;
                });
                return { title: `[${CASE_22.topicBlock}] Кейс ${currentItem + 1}`, answer: answers.join('\n\n') };
            }, rubric);
            const readyButton = document.querySelector('[data-reveal-target="t22-review"]');
            if (readyButton) {
                readyButton.addEventListener('click', () => {
                    document.querySelectorAll('.t22-review-block').forEach(block => block.classList.remove('hidden'));
                });
            }
            bindReadyReveal('t22-review');
        };
        
        taskContainer.innerHTML = renderContent();
        bindEvents();
    }
    
    // --- TASK 25 (Complex) ---
    function renderTask25() {
        let currentItem = Math.floor(Math.random() * TASK_25_DATA_LIST.length);
        let passedCurrent = false;
        
        const renderContent = () => {
            const TASK_25_DATA = TASK_25_DATA_LIST[currentItem];
            const scaffold = getTask25Scaffold(TASK_25_DATA);
            return `
            <h2 class="task-title">Задание 25</h2>
            <p class="task-subtitle">Финальный босс</p>
            
            <div class="card card-orange">
                <div class="select-term mb-16">
                    <span class="field-label">Выбрать тему:</span>
                    <select class="input" id="t25-selector">
                        ${TASK_25_DATA_LIST.map((item, i) => `<option value="${i}" ${i === currentItem ? 'selected' : ''}>[${item.topicBlock}] ${item.topic}</option>`).join('')}
                    </select>
                </div>
                
                <h3 class="section-title">${TASK_25_DATA.topic}</h3>
                ${renderTask25QuestionList(TASK_25_DATA)}
                
                <div class="expert-box mb-16">
                    <div class="expert-header">Умный каркас обоснования (К1)</div>
                    <div class="expert-body" style="background:var(--card)">
                        <div class="field">
                            <label class="field-label">1. ${scaffold.k1[0][0]}</label>
                            <textarea class="textarea" id="t25-s1" placeholder="${scaffold.k1[0][1]}"></textarea>
                        </div>
                        <div class="field">
                            <label class="field-label">2. ${scaffold.k1[1][0]}</label>
                            <textarea class="textarea" id="t25-s2" placeholder="${scaffold.k1[1][1]}"></textarea>
                        </div>
                        <div class="field">
                            <label class="field-label">3. ${scaffold.k1[2][0]}</label>
                            <textarea class="textarea" id="t25-s3" placeholder="${scaffold.k1[2][1]}"></textarea>
                        </div>
                    </div>
                </div>

                <div class="expert-box mb-16">
                    <div class="expert-header">К2 + К3: позиция и пример должны быть связаны</div>
                    <div class="expert-body" style="background:var(--card)">
                        <p class="field-hint mb-16">${scaffold.k2Hint} ${scaffold.k3Hint}</p>
                        <div class="answer-stack">
                            ${[1, 2, 3].map(i => `
                                <div class="answer-slab">
                                    <div class="answer-slab-title">Связка ${i}</div>
                                    <div class="answer-grid">
                                        <div class="field compact-field">
                                            <label class="field-label">К2. Позиция ${i}</label>
                                            <textarea class="textarea textarea-compact t25-k2-position" data-index="${i}" placeholder="Назовите одну самостоятельную позицию без открытого перечня..."></textarea>
                                        </div>
                                        <div class="field compact-field">
                                            <label class="field-label">К3. Пример к позиции ${i}</label>
                                            <textarea class="textarea textarea-compact t25-k3-example" data-index="${i}" placeholder="Субъект + действие + результат именно к этой позиции..."></textarea>
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        <p class="field-hint mt-8">Лишняя четвёртая позиция, открытый перечень или пример не к своей позиции могут испортить элемент ответа.</p>
                    </div>
                </div>
                
                ${createReadyRevealButton('t25-review')}
                <div id="t25-review" class="hidden mt-16">
                    <div id="t25-result">
                        <div class="alert alert-tip"><span class="alert-icon">🎯</span><span>Эталон ниже: сравните свой К1/К2/К3 с образцом и отметьте, где потерялась логика или конкретика.</span></div>
                        
                        <div class="expert-box mt-16 mb-16">
                            <div class="expert-header">Идеальное обоснование (К1)</div>
                            <div class="expert-body">${TASK_25_DATA.expertK1}</div>
                        </div>
                        
                        <h3 class="section-title mt-16">Чек-лист для К2 и К3 (Примеры)</h3>
                        ${createChecklist(TASK_25_DATA.factChecklist)}
                        
                        <div class="expert-box mt-16">
                            <div class="expert-header">Примеры эксперта</div>
                            <div class="expert-body">
                                <div class="expert-item"><strong>К2:</strong> ${TASK_25_DATA.expertK2}</div>
                                <div class="expert-item"><strong>К3:</strong> ${TASK_25_DATA.expertK3}</div>
                            </div>
                        </div>
                    </div>
                    ${createSelfScorePanel('25')}
                </div>
            </div>
            `;
        };
        
        const bindEvents = () => {
            document.getElementById('t25-selector').addEventListener('change', (e) => {
                currentItem = parseInt(e.target.value);
                passedCurrent = false;
                taskContainer.innerHTML = renderContent();
                bindEvents();
            });

            bindSelfScorePanel('25', () => {
                const TASK_25_DATA = TASK_25_DATA_LIST[currentItem];
                const s1 = document.getElementById('t25-s1').value;
                const s2 = document.getElementById('t25-s2').value;
                const s3 = document.getElementById('t25-s3').value;
                const k2Fields = Array.from(document.querySelectorAll('.t25-k2-position')).map(input => input.value.trim());
                const k3Fields = Array.from(document.querySelectorAll('.t25-k3-example')).map(input => input.value.trim());
                const answerText = `К1:\n1) ${s1 || 'Не заполнено'}\n2) ${s2 || 'Не заполнено'}\n3) ${s3 || 'Не заполнено'}\n\nК2 и К3:\n${[0, 1, 2].map(index => `${index + 1}) Позиция: ${k2Fields[index] || 'Не заполнено'}\nПример: ${k3Fields[index] || 'Не заполнено'}`).join('\n\n')}`;
                return { title: TASK_25_DATA.topic, answer: answerText };
            });
            bindReadyReveal('t25-review');
        };
        
        taskContainer.innerHTML = renderContent();
        bindEvents();
    }

    // --- RF FACTS BANK MODAL ---
    const rfFactsBtn = document.getElementById('nav-rf-facts');
    const rfFactsModal = document.getElementById('rf-facts-modal');
    const closeRfFacts = document.getElementById('close-rf-facts');
    const factsFilters = document.getElementById('facts-filters');
    const factsList = document.getElementById('facts-list');
    let activeFactCategory = 'Все';

    if (rfFactsBtn && rfFactsModal) {
        rfFactsBtn.addEventListener('click', (e) => {
            // Task navigation logic handles active state removal
            rfFactsModal.classList.remove('hidden');
            renderRfFacts();
        });

        closeRfFacts.addEventListener('click', () => {
            rfFactsModal.classList.add('hidden');
        });

        // Close when clicking outside modal content
        rfFactsModal.addEventListener('click', (e) => {
            if (e.target === rfFactsModal) {
                rfFactsModal.classList.add('hidden');
            }
        });
    }

    function renderRfFacts() {
        if (typeof rfFactsBank === 'undefined') return;

        // Render Filters
        const categories = ['Все', ...rfFactsBank.map(c => c.category)];
        factsFilters.innerHTML = categories.map(cat => `
            <button class="fact-filter-btn ${activeFactCategory === cat ? 'active' : ''}" 
                onclick="window.changeFactCategory('${cat}')">${cat}</button>
        `).join('');

        // Render List
        let itemsHtml = '';
        rfFactsBank.forEach(catBlock => {
            if (activeFactCategory !== 'Все' && activeFactCategory !== catBlock.category) return;
            
            catBlock.items.forEach(item => {
                itemsHtml += `
                    <div class="fact-card">
                        <h3>${catBlock.icon} ${item.title} <span style="font-size:12px; color:#666; font-weight:normal;">(${catBlock.category})</span></h3>
                        <p class="fact-desc">${item.description}</p>
                        <div class="fact-example">
                            <strong>Пример для ЕГЭ:</strong><br/>
                            ${item.example}
                        </div>
                        ${item.crossTopics ? `<p class="fact-desc" style="margin-top:10px;"><strong>Закрывает темы:</strong> ${item.crossTopics.join(', ')}</p>` : ''}
                        ${item.tags ? `<p class="fact-desc" style="margin-top:6px;"><strong>Теги:</strong> ${item.tags.join(', ')}</p>` : ''}
                        ${item.risk === 'medium' ? `<div class="alert alert-warn mt-8" style="padding:8px;"><span class="alert-icon">⚠️</span><span>Перед публикацией лучше проверить актуальные условия/формулировку.</span></div>` : ''}
                    </div>
                `;
            });
        });
        factsList.innerHTML = itemsHtml;
    }

    window.changeFactCategory = (cat) => {
        activeFactCategory = cat;
        renderRfFacts();
    };

    // Music Player Logic
    const musicToggle = document.getElementById('music-toggle');
    const bgMusic = document.getElementById('bg-music');
    
    if (musicToggle && bgMusic) {
        musicToggle.addEventListener('click', () => {
            if (bgMusic.paused) {
                bgMusic.play().then(() => {
                    musicToggle.classList.add('playing');
                    musicToggle.querySelector('.music-icon').textContent = '🔊';
                }).catch(err => {
                    console.error("Error playing music:", err);
                });
            } else {
                bgMusic.pause();
                musicToggle.classList.remove('playing');
                musicToggle.querySelector('.music-icon').textContent = '🎵';
            }
        });
    }

    // Initialize first view
    renderTask('18');
});
