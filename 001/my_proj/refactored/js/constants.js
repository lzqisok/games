// Constants and Configuration

const UNIT_TO_SECONDS = {
    second: 1, minute: 60, hour: 3600, day: 86400,
    week: 604800, month: 2592000, year: 31536000
};

const UNIT_NAMES = {
    second: '秒', minute: '分钟', hour: '小时',
    day: '天', week: '周', month: '月', year: '年'
};

const SEC_DAY = 86400;
const SEC_MONTH = 2592000;
const SEC_YEAR = 31536000;
const SUB_BIN_COUNT = 10;

const WORKER_COUNT = Math.min(navigator.hardwareConcurrency || 4, 16);

// Chart colors
const COLORS = [
    '#f87171', '#fb923c', '#fbbf24', '#a3e635', 
    '#4ade80', '#2dd4bf', '#22d3ee', '#60a5fa',
    '#818cf8', '#a78bfa', '#e879f9', '#f472b6'
];

// Scenario colors for multi-scenario comparison
const SCENARIO_COLORS = [
    { main: '#60a5fa', light: 'rgba(96, 165, 250, 0.7)', name: '蓝色' },
    { main: '#f87171', light: 'rgba(248, 113, 113, 0.7)', name: '红色' },
    { main: '#4ade80', light: 'rgba(74, 222, 128, 0.7)', name: '绿色' },
    { main: '#fbbf24', light: 'rgba(251, 191, 36, 0.7)', name: '黄色' },
    { main: '#a78bfa', light: 'rgba(167, 139, 250, 0.7)', name: '紫色' },
];

// Preset scenarios
const PRESET_SCENARIOS = {
    'daily-life': {
        name: '日常生活（普通人）',
        probability: 0.0001,
        unit: 'year',
        money: 0,
        description: '普通人日常生活的意外死亡风险，约为万分之一/年。这是大多数人不从事高风险活动时的基准风险水平。'
    },
    'motorcycle': {
        name: '摩托车驾驶员',
        probability: 0.0005,
        unit: 'year',
        money: 50000,
        description: '每年骑摩托车通勤的死亡风险约为5/万，是普通人的5倍。节省的通勤时间和费用是否值得这个风险？'
    },
    'skydiving': {
        name: '高空跳伞（每次）',
        probability: 0.0001,
        unit: 'second',
        money: 500,
        description: '每次跳伞约60秒，死亡概率约1/10000。每秒的刺激背后是万分之一的生命风险。'
    },
    'everest': {
        name: '珠穆朗玛峰攀登',
        probability: 0.01,
        unit: 'month',
        money: 500000,
        description: '攀登珠峰的死亡率约1%，攀登周期约1-2个月。登顶的荣耀与百分之一的死亡风险，值得吗？'
    },
    'coal-miner': {
        name: '煤矿工人',
        probability: 0.0003,
        unit: 'year',
        money: 120000,
        description: '煤矿行业年均死亡率约3/万，是普通职业的3倍。额外的收入是否足以补偿这个风险？'
    },
    'war-journalist': {
        name: '战地记者',
        probability: 0.02,
        unit: 'year',
        money: 500000,
        description: '战区工作的记者年均死亡风险约2%。追求真相的代价是每年2%的生命危险。'
    },
    'astronaut': {
        name: '宇航员（任务期间）',
        probability: 0.03,
        unit: 'year',
        money: 2000000,
        description: 'NASA统计的任务期间死亡率约3%。探索太空的壮举背后是极高的职业风险。'
    },
    'smoking': {
        name: '长期吸烟者',
        probability: 0.005,
        unit: 'year',
        money: 0,
        description: '长期吸烟使年死亡风险增加约0.5%。每天一包烟的"享受"换来的是显著缩短的预期寿命。'
    },
    'drunk-driving': {
        name: '酒后驾驶（每次）',
        probability: 0.00001,
        unit: 'second',
        money: 100,
        description: '酒后驾驶每次出行的事故死亡风险大幅上升。省下的打车费是否值得拿生命冒险？'
    }
};

const MAX_SCENARIOS = 5;
