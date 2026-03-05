// Internationalization (i18n)

let currentLang = localStorage.getItem('language') || 'zh';

const TRANSLATIONS = {
    zh: {
        // Header
        title: '💰 财富代价模拟器',
        subtitle: '探索财富与风险的博弈 · 基于几何分布的蒙特卡洛模拟',
        badge_perf: '⚡ 高性能版',
        share_config: '🔗 分享配置',
        copy_link: '📋 复制链接',
        link_copied: '✅ 已复制!',
        
        // Settings
        settings_title: '参数设置',
        challenge_mode: '🎮 挑战模式',
        challenge_desc: '亲身体验：看看你能活多久？',
        anim_mode: '🎬 动态动画模式',
        anim_desc: '实时可视化展示模拟过程',
        compare_mode: '📊 多场景对比',
        compare_desc: '开启后可添加多组参数进行对比分析',
        add_scenario: '+ 添加方案',
        scenario_selector: '🎯 快速选择预设场景',
        custom_scenario: '-- 自定义参数 --',
        
        // Inputs
        prob_card_title: '死亡概率',
        prob_label: '概率值',
        prob_ph: '如: 0.00000001',
        time_unit_label: '时间单位',
        prob_error: '请输入有效的概率值（0 < p < 1）',
        
        money_card_title: '收益设置',
        money_label: '金额',
        money_ph: '如: 10000',
        
        count_card_title: '模拟人数',
        count_label: '人数',
        count_ph: '1 - 10亿',
        count_error: '请输入有效的人数（1 - 10亿）',
        
        start_sim: '🚀 开始模拟',
        math_principle: '📐 数学原理：',
        math_desc: '基于几何分布，期望存活时间 = 1/概率。',
        
        // Risk Comparison
        risk_title: '⚠️ 风险等价参考',
        risk_near: '这个风险水平接近 <strong>{name}</strong> 的年化风险',
        risk_times: '这个风险是 <strong>{name}</strong> 的约 <strong>{ratio}倍</strong>',
        risk_fraction: '这个风险是 <strong>{name}</strong> 的约 <strong>1/{ratio}</strong>',
        
        // Tools
        tools_title: '🧰 分析工具箱',
        tool_sensitivity: '📊 敏感性分析',
        tool_worth: '🤔 风险"值不值"计算器',
        tool_target: '🎯 目标概率计算器',
        tool_tips: '💡 使用小贴士',
        
        // Results
        result_title: '模拟结果',
        stat_count: '模拟人数',
        stat_prob: '死亡概率',
        stat_income: '收益',
        stat_min_time: '最短存活',
        stat_avg_time: '平均存活',
        stat_max_time: '最长存活',
        stat_min_money: '最小财富',
        stat_avg_money: '平均财富',
        stat_max_money: '最大财富',
        stat_mode_money: '财富众数',
        stat_median_money: '财富中位数',
        stat_std_money: '财富标准差',
        
        // Charts & Tables
        chart_bar_title: '📊 生存时间分布',
        chart_line_title: '📈 存活时长分布趋势',
        chart_survival_title: '📉 生存曲线 (Kaplan-Meier风格)',
        click_hint: '👆 点击柱子查看详情',
        table_stage: '生存阶段',
        table_people: '人数',
        table_ratio: '占比',
        table_cum_ratio: '累计占比',
        table_detail: '查看详情 →',
        back_btn: '← 返回总览',
        
        // Features
        feat_percentile: '📊 存活时间百分位',
        feat_milestone: '🏁 存活里程碑',
        
        // History
        hist_title: '📜 历史记录',
        hist_clear: '🗑️ 清空历史',
        hist_empty: '暂无历史记录，运行模拟后自动保存',
        
        // Export
        exp_csv: '📄 导出CSV数据',
        exp_bar: '📊 导出柱状图',
        exp_line: '📈 导出折线图',
        exp_all: '🖼️ 导出全部图表',
        import_data: '📥 导入数据 (CSV)',
        
        // Animation
        anim_title: '🎬 实时模拟动画',
        anim_start: '▶️ 开始',
        anim_pause: '⏸️ 暂停',
        anim_resume: '▶️ 继续',
        anim_reset: '🔄 重置',
        anim_stop: '⏹️ 停止动画',
        anim_alive: '存活人数',
        anim_dead: '死亡人数',
        anim_time: '已过时间',
        anim_wealth: '累计财富',
        anim_speed: '⚡ 动画速度：',
        
        // Challenge
        chal_title: '🎮 挑战模式',
        chal_subtitle: '每个时间单位都是一次生死考验，点击「躲避死神」来求生！',
        chal_start: '⚔️ 开始挑战',
        chal_dodge: '❤️ 躲避死神',
        chal_again: '🔄 再来一次',
        chal_survived: '存活时间',
        chal_wealth: '累计财富',
        chal_dodges: '躲避次数',
        chal_rule: '<strong>游戏规则：</strong>每过一个时间单位，死神就会掷骰子决定你的生死。点击「躲避死神」可以安全度过这一轮。',
        
        // Units
        unit_second: '秒',
        unit_minute: '分钟',
        unit_hour: '小时',
        unit_day: '天',
        unit_week: '周',
        unit_month: '月',
        unit_year: '年',
        per_unit: '每',
        
        // Scenarios
        scen_daily: '日常生活（普通人）',
        scen_motor: '摩托车驾驶员',
        scen_skydiving: '高空跳伞（每次）',
        scen_everest: '珠穆朗玛峰攀登',
        scen_miner: '煤矿工人',
        scen_journalist: '战地记者',
        scen_astro: '宇航员（任务期间）',
        scen_smoke: '长期吸烟者',
        scen_drink: '酒后驾驶（每次）',
        
        // Settings Panel
        set_theme: '🎨 主题',
        set_sound: '🔊 音效',
        set_lang: '🌐 语言 / Language',
        theme_dark: '暗色',
        theme_light: '亮色',
        theme_auto: '自动',
        
        // Misc
        loading: '正在启动计算...',
        processing: '计算中...',
        workers: 'Workers',
        speed: '速度',
        infinity: '无限',
        calc_worth: '💡 计算合理收益',
        calc_prob: '🧮 计算可接受概率',
        calc_time: '🧮 计算最低存活时间',
        target_life_tab: '想活多久？',
        target_wealth_tab: '想赚多少？',
        current_setting: '当前设定：',
        risk_level: '每{unit}有 <strong>{prob}</strong> 的风险，理论平均存活 <strong>{time}</strong>',
        import_fail: '文件解析失败',
        param_header: '=== {title} ==='
    },
    en: {
        title: '💰 Wealth Cost Simulator',
        subtitle: 'Explore the Game of Wealth & Risk · Monte Carlo Simulation',
        badge_perf: '⚡ High Perf',
        share_config: '🔗 Share Config',
        copy_link: '📋 Copy Link',
        link_copied: '✅ Copied!',
        
        settings_title: 'Parameters',
        challenge_mode: '🎮 Challenge Mode',
        challenge_desc: 'Experience it yourself: How long can you survive?',
        anim_mode: '🎬 Animation Mode',
        anim_desc: 'Visualize the simulation process in real-time',
        compare_mode: '📊 Compare Scenarios',
        compare_desc: 'Add multiple scenarios to compare and analyze',
        add_scenario: '+ Add Scenario',
        scenario_selector: '🎯 Presets',
        custom_scenario: '-- Custom --',
        
        prob_card_title: 'Death Probability',
        prob_label: 'Probability',
        prob_ph: 'e.g. 0.00000001',
        time_unit_label: 'Time Unit',
        prob_error: 'Invalid probability (0 < p < 1)',
        
        money_card_title: 'Income Settings',
        money_label: 'Amount',
        money_ph: 'e.g. 10000',
        
        count_card_title: 'Simulation Count',
        count_label: 'Count',
        count_ph: '1 - 1B',
        count_error: 'Invalid count (1 - 1 Billion)',
        
        start_sim: '🚀 Start Simulation',
        math_principle: '📐 Math Principle:',
        math_desc: 'Based on Geometric Distribution, expected life = 1/p.',
        
        risk_title: '⚠️ Risk Comparison',
        risk_near: 'This risk level is close to the annual risk of <strong>{name}</strong>',
        risk_times: 'This risk is about <strong>{ratio}x</strong> that of <strong>{name}</strong>',
        risk_fraction: 'This risk is about <strong>1/{ratio}</strong> of <strong>{name}</strong>',
        
        tools_title: '🧰 Toolbox',
        tool_sensitivity: '📊 Sensitivity Analysis',
        tool_worth: '🤔 "Is it Worth it?" Calc',
        tool_target: '🎯 Target Calculator',
        tool_tips: '💡 Tips',
        
        result_title: 'Results',
        stat_count: 'Simulated',
        stat_prob: 'Death Prob',
        stat_income: 'Income',
        stat_min_time: 'Min Survival',
        stat_avg_time: 'Avg Survival',
        stat_max_time: 'Max Survival',
        stat_min_money: 'Min Wealth',
        stat_avg_money: 'Avg Wealth',
        stat_max_money: 'Max Wealth',
        stat_mode_money: 'Mode Wealth',
        stat_median_money: 'Median Wealth',
        stat_std_money: 'Std Dev Wealth',
        
        chart_bar_title: '📊 Survival Time Distribution',
        chart_line_title: '📈 Survival Duration Trend',
        chart_survival_title: '📉 Survival Curve (Kaplan-Meier)',
        click_hint: '👆 Click bars for details',
        table_stage: 'Stage',
        table_people: 'People',
        table_ratio: 'Ratio',
        table_cum_ratio: 'Cum Ratio',
        table_detail: 'Details →',
        back_btn: '← Back',
        
        feat_percentile: '📊 Survival Percentiles',
        feat_milestone: '🏁 Milestones',
        
        hist_title: '📜 History',
        hist_clear: '🗑️ Clear',
        hist_empty: 'No history yet.',
        
        exp_csv: '📄 Export CSV',
        exp_bar: '📊 Export Bar Chart',
        exp_line: '📈 Export Line Chart',
        exp_all: '🖼️ Export All',
        import_data: '📥 Import Data (CSV)',
        
        anim_title: '🎬 Real-time Animation',
        anim_start: '▶️ Start',
        anim_pause: '⏸️ Pause',
        anim_resume: '▶️ Resume',
        anim_reset: '🔄 Reset',
        anim_stop: '⏹️ Stop',
        anim_alive: 'Alive',
        anim_dead: 'Dead',
        anim_time: 'Time',
        anim_wealth: 'Wealth',
        anim_speed: '⚡ Speed:',
        
        chal_title: '🎮 Challenge Mode',
        chal_subtitle: 'Every moment is a test. Click "Dodge" to survive!',
        chal_start: '⚔️ Start Challenge',
        chal_dodge: '❤️ Dodge Death',
        chal_again: '🔄 Try Again',
        chal_survived: 'Survived',
        chal_wealth: 'Wealth',
        chal_dodges: 'Dodges',
        chal_rule: '<strong>Rules:</strong> Death rolls the dice every time unit. Click "Dodge" to stay safe.',
        
        unit_second: 'Sec',
        unit_minute: 'Min',
        unit_hour: 'Hour',
        unit_day: 'Day',
        unit_week: 'Week',
        unit_month: 'Month',
        unit_year: 'Year',
        per_unit: 'Per ',
        
        scen_daily: 'Daily Life (Average)',
        scen_motor: 'Motorcyclist',
        scen_skydiving: 'Skydiving (per jump)',
        scen_everest: 'Everest Climbing',
        scen_miner: 'Coal Miner',
        scen_journalist: 'War Journalist',
        scen_astro: 'Astronaut (Mission)',
        scen_smoke: 'Heavy Smoker',
        scen_drink: 'Drunk Driving (per trip)',
        
        set_theme: '🎨 Theme',
        set_sound: '🔊 Sound',
        set_lang: '🌐 Language',
        theme_dark: 'Dark',
        theme_light: 'Light',
        theme_auto: 'Auto',
        
        loading: 'Initializing...',
        processing: 'Calculating...',
        workers: 'Workers',
        speed: 'Speed',
        infinity: 'Infinity',
        calc_worth: '💡 Calculate Required Income',
        calc_prob: '🧮 Calc Max Probability',
        calc_time: '🧮 Calc Min Time',
        target_life_tab: 'Target Life?',
        target_wealth_tab: 'Target Wealth?',
        current_setting: 'Current Setting:',
        risk_level: '<strong>{prob}</strong> risk per {unit}, expected survival <strong>{time}</strong>',
        import_fail: 'Failed to parse file',
        param_header: '=== {title} ==='
    },
    ja: {
        title: '💰 富の代償シミュレーター',
        subtitle: '富とリスクのゲームを探索 · モンテカルロシミュレーション',
        badge_perf: '⚡ 高性能版',
        share_config: '🔗 設定を共有',
        copy_link: '📋 リンクをコピー',
        link_copied: '✅ コピーしました!',
        
        settings_title: 'パラメータ設定',
        challenge_mode: '🎮 チャレンジモード',
        challenge_desc: '体験しよう：あなたはどれくらい生き残れる？',
        anim_mode: '🎬 アニメーションモード',
        anim_desc: 'シミュレーション過程をリアルタイムで可視化',
        compare_mode: '📊 シナリオ比較',
        compare_desc: '複数の設定を比較分析',
        add_scenario: '+ 追加',
        scenario_selector: '🎯 プリセット選択',
        custom_scenario: '-- カスタム --',
        
        prob_card_title: '死亡確率',
        prob_label: '確率',
        prob_ph: '例: 0.00000001',
        time_unit_label: '時間単位',
        prob_error: '有効な確率を入力してください（0 < p < 1）',
        
        money_card_title: '収益設定',
        money_label: '金額',
        money_ph: '例: 10000',
        
        count_card_title: 'シミュレーション人数',
        count_label: '人数',
        count_ph: '1 - 10億',
        count_error: '有効な人数を入力してください',
        
        start_sim: '🚀 シミュレーション開始',
        math_principle: '📐 数学的原理：',
        math_desc: '幾何分布に基づき、期待生存時間 = 1/確率。',
        
        risk_title: '⚠️ リスク比較',
        risk_near: 'このリスクレベルは <strong>{name}</strong> の年間リスクに近いです',
        risk_times: 'このリスクは <strong>{name}</strong> の約 <strong>{ratio}倍</strong> です',
        risk_fraction: 'このリスクは <strong>{name}</strong> の約 <strong>1/{ratio}</strong> です',
        
        tools_title: '🧰 ツールボックス',
        tool_sensitivity: '📊 感度分析',
        tool_worth: '🤔 "価値"計算機',
        tool_target: '🎯 目標計算機',
        tool_tips: '💡 ヒント',
        
        result_title: '結果',
        stat_count: '人数',
        stat_prob: '死亡確率',
        stat_income: '収益',
        stat_min_time: '最短生存',
        stat_avg_time: '平均生存',
        stat_max_time: '最長生存',
        stat_min_money: '最小資産',
        stat_avg_money: '平均資産',
        stat_max_money: '最大資産',
        stat_mode_money: '最頻資産',
        stat_median_money: '中央値資産',
        stat_std_money: '資産標準偏差',
        
        chart_bar_title: '📊 生存時間分布',
        chart_line_title: '📈 生存期間トレンド',
        chart_survival_title: '📉 生存曲線 (カプランマイヤー法)',
        click_hint: '👆 クリックで詳細',
        table_stage: '生存段階',
        table_people: '人数',
        table_ratio: '割合',
        table_cum_ratio: '累積割合',
        table_detail: '詳細 →',
        back_btn: '← 戻る',
        
        feat_percentile: '📊 生存時間パーセンタイル',
        feat_milestone: '🏁 生存マイルストーン',
        
        hist_title: '📜 履歴',
        hist_clear: '🗑️ クリア',
        hist_empty: '履歴はありません',
        
        exp_csv: '📄 CSV出力',
        exp_bar: '📊 棒グラフ出力',
        exp_line: '📈 折れ線グラフ出力',
        exp_all: '🖼️ 全て出力',
        import_data: '📥 インポート (CSV)',
        
        anim_title: '🎬 リアルタイムアニメーション',
        anim_start: '▶️ 開始',
        anim_pause: '⏸️ 一時停止',
        anim_resume: '▶️ 再開',
        anim_reset: '🔄 リセット',
        anim_stop: '⏹️ 停止',
        anim_alive: '生存',
        anim_dead: '死亡',
        anim_time: '経過時間',
        anim_wealth: '累積資産',
        anim_speed: '⚡ 速度：',
        
        chal_title: '🎮 チャレンジモード',
        chal_subtitle: '一瞬一瞬が生死の境目。「死神を回避」して生き残れ！',
        chal_start: '⚔️ 挑戦開始',
        chal_dodge: '❤️ 回避する',
        chal_again: '🔄 もう一度',
        chal_survived: '生存時間',
        chal_wealth: '獲得資産',
        chal_dodges: '回避回数',
        chal_rule: '<strong>ルール：</strong>単位時間ごとに死神がサイコロを振ります。回避ボタンで生き残りましょう。',
        
        unit_second: '秒',
        unit_minute: '分',
        unit_hour: '時間',
        unit_day: '日',
        unit_week: '週',
        unit_month: '月',
        unit_year: '年',
        per_unit: '毎',
        
        scen_daily: '日常生活（一般人）',
        scen_motor: 'バイク運転手',
        scen_skydiving: 'スカイダイビング（1回）',
        scen_everest: 'エベレスト登山',
        scen_miner: '炭鉱労働者',
        scen_journalist: '戦場ジャーナリスト',
        scen_astro: '宇宙飛行士（任務中）',
        scen_smoke: 'ヘビースモーカー',
        scen_drink: '飲酒運転（1回）',
        
        set_theme: '🎨 テーマ',
        set_sound: '🔊 効果音',
        set_lang: '🌐 言語 / Language',
        theme_dark: 'ダーク',
        theme_light: 'ライト',
        theme_auto: '自動',
        
        loading: '起動中...',
        processing: '計算中...',
        workers: 'Workers',
        speed: '速度',
        infinity: '無限',
        calc_worth: '💡 必要収益を計算',
        calc_prob: '🧮 許容確率を計算',
        calc_time: '🧮 最低時間を計算',
        target_life_tab: '目標寿命?',
        target_wealth_tab: '目標資産?',
        current_setting: '現在の設定：',
        risk_level: '{unit}ごとに <strong>{prob}</strong> のリスク、理論平均寿命 <strong>{time}</strong>',
        import_fail: 'ファイルの解析に失敗しました',
        param_header: '=== {title} ==='
    }
};

// Get translation helper function
function t(key, params = {}) {
    let text = TRANSLATIONS[currentLang][key] || TRANSLATIONS['zh'][key] || key;
    
    // Replace parameters
    Object.keys(params).forEach(param => {
        text = text.replace(new RegExp(`{${param}}`, 'g'), params[param]);
    });
    
    return text;
}

// Change language function
function changeLanguage(lang) {
    if (!TRANSLATIONS[lang]) return;
    currentLang = lang;
    localStorage.setItem('language', lang);
    
    const dict = TRANSLATIONS[lang];
    
    // Update all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) {
            if (el.tagName === 'INPUT' && el.hasAttribute('placeholder')) {
                el.placeholder = dict[key];
            } else if (el.childNodes.length > 0) {
                let textNode = null;
                el.childNodes.forEach(node => {
                    if (node.nodeType === Node.TEXT_NODE && node.nodeValue.trim() !== '') {
                        textNode = node;
                    }
                });
                
                if (textNode) {
                    textNode.nodeValue = dict[key];
                } else {
                    if (key === 'title' && el.querySelector('.badge')) {
                        el.firstChild.nodeValue = dict[key] + ' ';
                    } else {
                        if (el.children.length > 0) {
                            // Keep children
                        } else {
                            el.innerText = dict[key];
                        }
                    }
                }
            } else {
                el.innerText = dict[key];
            }
        }
    });
    
    // Update badge
    const badge = document.querySelector('.header .badge');
    if (badge) badge.innerText = dict.badge_perf;
    
    // Update unit dropdowns
    const unitSelect = document.getElementById('prob-unit');
    const moneyUnitSelect = document.getElementById('money-unit');
    const targetLifeUnit = document.getElementById('target-life-unit');
    const targetWealthUnit = document.getElementById('target-wealth-unit');
    
    const units = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'];
    const prefix = dict.per_unit || '';
    
    const updateOptions = (select) => {
        if(!select) return;
        Array.from(select.options).forEach(opt => {
            const unitKey = opt.value;
            if (dict['unit_' + unitKey]) {
                opt.text = prefix + dict['unit_' + unitKey];
            }
        });
    };
    
    updateOptions(unitSelect);
    updateOptions(moneyUnitSelect);
    updateOptions(targetLifeUnit);
    updateOptions(targetWealthUnit);
    
    // Update global UNIT_NAMES
    units.forEach(u => {
        if (dict['unit_' + u]) {
            UNIT_NAMES[u] = dict['unit_' + u];
        }
    });
    
    // Update scenario select
    const scenarioSelect = document.getElementById('scenario-select');
    if (scenarioSelect) {
        scenarioSelect.options[0].text = dict.custom_scenario;
        Array.from(scenarioSelect.options).forEach(opt => {
            const key = {
                'daily-life': 'scen_daily',
                'motorcycle': 'scen_motor',
                'skydiving': 'scen_skydiving',
                'everest': 'scen_everest',
                'coal-miner': 'scen_miner',
                'war-journalist': 'scen_journalist',
                'astronaut': 'scen_astro',
                'smoking': 'scen_smoke',
                'drunk-driving': 'scen_drink'
            }[opt.value];
            if (key && dict[key]) {
                opt.text = dict[key];
            }
        });
    }
    
    // Trigger dynamic content updates
    if (typeof updateExpectedInfo === 'function') updateExpectedInfo();
    if (typeof updateSensitivity === 'function') updateSensitivity();
    
    if (simData) {
        updateStats(simData.count, simData.totalSeconds, simData.minSeconds, simData.maxSeconds, 
                   simData.moneyPerUnit, simData.moneyUnitSeconds,
                   simData.origProb, simData.probUnit, UNIT_TO_SECONDS[simData.probUnit], simData.money, simData.moneyUnit);
        showMainChart(); 
    }
    
    // Update main button
    const mainBtn = document.getElementById('start-btn');
    if (typeof animationMode !== 'undefined' && animationMode) {
        mainBtn.innerText = typeof animationRunning !== 'undefined' && animationRunning ? dict.anim_stop : dict.anim_start;
    } else if (typeof challengeMode !== 'undefined' && challengeMode) {
        mainBtn.innerText = typeof challengeRunning !== 'undefined' && challengeRunning ? dict.chal_again : dict.chal_start;
    } else {
        mainBtn.innerText = typeof isSimulating !== 'undefined' && isSimulating ? dict.processing : dict.start_sim;
    }
}
