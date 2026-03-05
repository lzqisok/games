// Utility Functions

function formatTime(seconds) {
    if (seconds === 0) return "0秒";
    if (seconds < 60) return Math.floor(seconds) + "秒";
    if (seconds < 3600) return (seconds/60).toFixed(1) + "分钟";
    if (seconds < SEC_DAY) return (seconds/3600).toFixed(1) + "小时";
    
    const years = Math.floor(seconds / SEC_YEAR);
    const days = Math.floor((seconds % SEC_YEAR) / SEC_DAY);
    
    if (years > 0) return days > 0 ? years + "年" + days + "天" : years + "年";
    return days + "天";
}

function formatTimeShort(seconds) {
    if (seconds < 60) return Math.round(seconds) + "秒";
    if (seconds < 3600) return Math.round(seconds/60) + "分";
    if (seconds < SEC_DAY) return (seconds/3600).toFixed(1) + "时";
    if (seconds < SEC_YEAR) return Math.round(seconds/SEC_DAY) + "天";
    return (seconds/SEC_YEAR).toFixed(1) + "年";
}

function formatLargeNumber(num) {
    if (num >= 1e8) return (num / 1e8).toFixed(2) + '亿';
    if (num >= 1e4) return (num / 1e4).toFixed(2) + '万';
    return num.toLocaleString();
}

function formatMoneySimple(money) {
    if (money >= 1e12) return (money / 1e12).toFixed(1) + '万亿';
    if (money >= 1e8) return (money / 1e8).toFixed(1) + '亿';
    if (money >= 1e4) return (money / 1e4).toFixed(1) + '万';
    return money.toLocaleString();
}

function formatMoneyFloat(money) {
    if (!isFinite(money) || isNaN(money)) return "¥ 0";
    if (money < 0) return "¥ 0";
    
    if (money >= 1e24) return "¥ " + (money / 1e24).toFixed(2) + " 秭";
    if (money >= 1e20) return "¥ " + (money / 1e20).toFixed(2) + " 垓";
    if (money >= 1e16) return "¥ " + (money / 1e16).toFixed(2) + " 京";
    if (money >= 1e12) return "¥ " + (money / 1e12).toFixed(2) + " 万亿";
    if (money >= 1e8) return "¥ " + (money / 1e8).toFixed(2) + " 亿";
    if (money >= 1e4) return "¥ " + (money / 1e4).toFixed(2) + " 万";
    if (money >= 1) return "¥ " + money.toFixed(2);
    return "¥ " + money.toFixed(4);
}

function formatProbability(prob) {
    if (prob >= 0.01) return (prob * 100).toFixed(2) + '%';
    const inverse = Math.round(1 / prob);
    return formatCompactNumber(inverse) + '分之1';
}

function formatCompactNumber(num) {
    if (num >= 1e8) {
        const val = num / 1e8;
        return (val % 1 === 0 ? val : val.toFixed(1)) + '亿';
    }
    if (num >= 1e4) {
        const val = num / 1e4;
        return (val % 1 === 0 ? val : val.toFixed(1)) + '万';
    }
    return num.toString();
}

function formatTimeDetail(seconds, minUnitSeconds = 1) {
    if (seconds === Infinity) return "无限";
    
    if (seconds < 60) {
        if (Math.abs(seconds - Math.round(seconds)) < 0.001) return Math.round(seconds) + "秒";
        return seconds.toFixed(2) + "秒";
    }

    seconds = Math.floor(seconds);

    const years = Math.floor(seconds / SEC_YEAR);
    seconds %= SEC_YEAR;
    
    const months = Math.floor(seconds / SEC_MONTH);
    seconds %= SEC_MONTH;
    
    const days = Math.floor(seconds / SEC_DAY);
    seconds %= SEC_DAY;
    
    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;
    
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    let result = "";
    if (years > 0) result += years + "年";
    if (months > 0) result += months + "月";
    if (days > 0) result += days + "天";
    if (hours > 0) result += hours + "时";
    if (minutes > 0) result += minutes + "分";
    if (secs > 0) result += secs + "秒";
    
    return result || "0秒";
}

function formatSmartInterval(minSec, maxSec, unit) {
    return formatSmartTime(minSec, unit) + '-' + formatSmartTime(maxSec, unit);
}

function formatSmartTime(seconds, originalUnit) {
    const minUnitSec = UNIT_TO_SECONDS[originalUnit] || 1;
    const unitName = UNIT_NAMES[originalUnit] || '秒';
    
    if (seconds <= 0) return '0' + unitName;
    
    const units = seconds / minUnitSec;
    
    if (units <= 100 && Math.abs(units - Math.round(units)) < 0.001) {
        return Math.round(units) + unitName;
    }
    
    if (seconds >= SEC_YEAR) {
        const years = Math.floor(seconds / SEC_YEAR);
        const remainder = seconds % SEC_YEAR;
        
        if (remainder >= SEC_MONTH) {
            const months = Math.floor(remainder / SEC_MONTH);
            return years + '年' + months + '月';
        }
        if (remainder >= SEC_DAY && minUnitSec <= SEC_DAY) {
            const days = Math.floor(remainder / SEC_DAY);
            return years + '年' + days + '天';
        }
        return years + '年';
    }
    
    if (seconds >= SEC_MONTH) {
        const months = Math.floor(seconds / SEC_MONTH);
        const remainder = seconds % SEC_MONTH;
        
        if (remainder >= SEC_DAY && minUnitSec <= SEC_DAY) {
            const days = Math.floor(remainder / SEC_DAY);
            return months + '月' + days + '天';
        }
        return months + '月';
    }
    
    if (minUnitSec === 604800 && seconds >= 604800) {
        return Math.floor(seconds / 604800) + '周';
    }
    
    if (seconds >= SEC_DAY) {
        const days = Math.floor(seconds / SEC_DAY);
        const remainder = seconds % SEC_DAY;
        
        if (remainder >= 3600 && minUnitSec <= 3600) {
            const hours = Math.floor(remainder / 3600);
            return days + '天' + hours + '小时';
        }
        return days + '天';
    }
    
    if (seconds >= 3600) {
        const hours = Math.floor(seconds / 3600);
        const remainder = seconds % 3600;
        
        if (remainder >= 60 && minUnitSec <= 60) {
            const mins = Math.floor(remainder / 60);
            return hours + '小时' + mins + '分钟';
        }
        return hours + '小时';
    }
    
    if (seconds >= 60) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.round(seconds % 60);
        
        if (secs > 0 && minUnitSec <= 1) {
            return mins + '分钟' + secs + '秒';
        }
        return mins + '分钟';
    }
    
    return Math.round(seconds) + '秒';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Toast notification
function showToast(message, duration = 3000) {
    const oldToast = document.querySelector('.toast-notification');
    if (oldToast) {
        oldToast.classList.remove('show');
        setTimeout(() => oldToast.remove(), 300);
    }

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `<span>🔔</span><span>${message}</span>`;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentElement) toast.remove();
        }, 300);
    }, duration);
}

// Input validation
function getValidProbability() {
    const prob = parseFloat(document.getElementById('probability-input').value.trim());
    if (isNaN(prob) || prob <= 0 || prob >= 1) {
        document.getElementById('prob-error').style.display = 'block';
        return null;
    }
    document.getElementById('prob-error').style.display = 'none';
    return prob;
}

function getValidMoney() {
    const money = parseFloat(document.getElementById('money-input').value.trim());
    return isNaN(money) || money <= 0 ? 1e8 : money;
}

function getValidCount() {
    const count = parseInt(document.getElementById('count-input').value.trim());
    if (isNaN(count) || count < 1 || count > 1e9) {
        document.getElementById('count-error').style.display = 'block';
        return null;
    }
    document.getElementById('count-error').style.display = 'none';
    return count;
}

// Preset functions
function setPresetProb(value) {
    document.getElementById('probability-input').value = value;
    document.getElementById('prob-error').style.display = 'none';
    updateExpectedInfo();
}

function setPresetMoney(value) {
    document.getElementById('money-input').value = value;
}

function setPresetCount(value) {
    document.getElementById('count-input').value = value;
    document.getElementById('count-error').style.display = 'none';
}
