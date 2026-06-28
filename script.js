// Base de dados simulada salva localmente
let records = JSON.parse(localStorage.getItem('glycemia_records')) || [
    { value: 120, period: "Jejum", date: "22/05" },
    { value: 165, period: "Pós-Almoço", date: "22/05" },
    { value: 105, period: "Pré-Jantar", date: "22/05" }
];

let profile = JSON.parse(localStorage.getItem('user_profile')) || {
    target: 100,
    sensitivity: 50,
    carbRatio: 15
};

let chartInstance = null;

// Execuções ao iniciar a aplicação
document.addEventListener("DOMContentLoaded", () => {
    checkUserSession();
});

// --- SISTEMA DE AUTENTICAÇÃO ---
function toggleAuthMode(isRegister) {
    const subtitle = document.getElementById('auth-subtitle');
    const regForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');

    if (isRegister) {
        subtitle.innerText = "Crie sua conta para começar o monitoramento";
        regForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
    } else {
        subtitle.innerText = "Entre com suas credenciais cadastradas";
        regForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    if (!email || !password) return;

    // Salva o cadastro no banco local (localStorage)
    const userAccount = { email, password: btoa(password) }; // btoa oculta a senha em texto plano
    localStorage.setItem('user_account', JSON.stringify(userAccount));
    localStorage.setItem('session_active', email);

    document.getElementById('register-form').reset();
    enterApp(email);
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const savedAccount = JSON.parse(localStorage.getItem('user_account'));

    if (savedAccount && savedAccount.email === email && btoa(password) === savedAccount.password) {
        localStorage.setItem('session_active', email);
        document.getElementById('login-form').reset();
        enterApp(email);
    } else {
        alert("E-mail ou senha incorretos! Tente novamente ou cadastre uma nova conta.");
    }
}

function checkUserSession() {
    const activeSession = localStorage.getItem('session_active');
    if (activeSession) {
        enterApp(activeSession);
    } else {
        // Exibe a tela de login se não houver sessão ativa
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('app-main-layout').classList.add('hidden');
    }
}

function enterApp(userEmail) {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-main-layout').classList.remove('hidden');
    document.getElementById('user-display-email').innerText = userEmail;

    // Inicia os recursos do front-end logado
    setTimeout(() => {
        updateChart();
        loadProfileValues();
        runPredictiveIA();
    }, 50);
}

function handleLogout() {
    localStorage.removeItem('session_active');
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('app-main-layout').classList.add('hidden');
    
    // Reseta o estado dos botões da sidebar para o padrão
    document.querySelectorAll('.menu-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('btn-nav-dashboard').classList.add('active');
    document.querySelectorAll('.app-section').forEach(sec => sec.classList.add('hidden'));
    document.getElementById('section-dashboard').classList.remove('hidden');
}


// --- MECANISMO INTERNO DA SPA (Navegação sem Recarregar) ---
function switchSection(sectionId) {
    document.querySelectorAll('.app-section').forEach(sec => sec.classList.add('hidden'));
    document.querySelectorAll('.menu-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(`section-${sectionId}`).classList.remove('hidden');
    
    // Trata botões ativos dinamicamente
    const currentBtn = document.getElementById(`btn-nav-${sectionId}`);
    if (currentBtn) currentBtn.classList.add('active');

    if(sectionId === 'dashboard') {
        updateChart();
    }
    if(sectionId === 'ia') {
        runPredictiveIA();
    }
}

// --- FUNÇÕES DE MONITORAMENTO GLICÊMICO ---
function saveGlycemia(e) {
    e.preventDefault();
    const value = parseInt(document.getElementById('glycemia-value').value);
    const period = document.getElementById('glycemia-period').value;
    const time = new Date().toLocaleDateString('pt-BR', {day: 'numeric', month: 'numeric'});

    const newRecord = { value, period, date: time };
    records.push(newRecord);
    localStorage.setItem('glycemia_records', JSON.stringify(records));

    document.getElementById('glycemia-form').reset();
    
    updateChart();
    checkCriticalLevels(value);
    runPredictiveIA();
}

function checkCriticalLevels(value) {
    const modal = document.getElementById('alert-modal');
    const title = document.getElementById('alert-title');
    const message = document.getElementById('alert-message');

    if (value < 70) {
        title.innerText = "🚨 Alerta de Hipoglicemia!";
        message.innerHTML = `Sua glicemia está em <strong>${value} mg/dL</strong>.<br><br>Consuma imediatamente 15g de carboidrato rápido (ex: 1 colher de sopa de açúcar na água ou 150ml de suco de laranja). Aguarde 15 minutos e meça novamente.`;
        modal.classList.remove('hidden');
    } else if (value > 250) {
        title.innerText = "🚨 Alerta de Hiperglicemia!";
        message.innerHTML = `Sua glicemia está alta: <strong>${value} mg/dL</strong>.<br><br>Considere a correção vacinal por insulina conforme orientação médica, beba bastante água e monitore a presença de sintomas como náuseas ou fadiga extrema.`;
        modal.classList.remove('hidden');
    }
}

function closeModal() {
    document.getElementById('alert-modal').classList.add('hidden');
}

function updateChart() {
    const canvasElement = document.getElementById('glycemiaChart');
    if (!canvasElement) return;

    const ctx = canvasElement.getContext('2d');
    const labels = records.map(r => `${r.date} (${r.period})`);
    const dataValues = records.map(r => r.value);

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Nível de Glicemia (mg/dL)',
                data: dataValues,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                borderWidth: 3,
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { min: 40, max: 300 }
            }
        }
    });
}

// --- CALCULADORA DE INSULINA ---
function calculateInsulin(e) {
    e.preventDefault();
    const currentGlycemia = parseInt(document.getElementById('calc-glycemia').value);
    const totalCarbs = parseInt(document.getElementById('calc-carbs').value);

    let correctionDose = 0;
    if (currentGlycemia > profile.target) {
        correctionDose = (currentGlycemia - profile.target) / profile.sensitivity;
    }

    const carbDose = totalCarbs / profile.carbRatio;
    const totalDose = correctionDose + carbDose;

    document.getElementById('total-units').innerText = totalDose.toFixed(1);
    document.getElementById('calc-breakdown').innerHTML = `
        Fórmula Aplicada:<br>
        • Dose para Carboidratos: ${carbDose.toFixed(1)} UI<br>
        • Dose para Correção: ${correctionDose.toFixed(1)} UI
    `;
    
    document.getElementById('calc-result').classList.remove('hidden');
}

// --- ALGORITMO IA PREDITIVO (TANDEM CONTROL-IQ STYLE) ---
function runPredictiveIA() {
    const statusBox = document.getElementById('ia-status-box');
    const arrow = document.getElementById('ia-trend-arrow');
    const title = document.getElementById('ia-status-title');
    const insights = document.getElementById('ia-insights');

    if (!statusBox) return;

    if (records.length < 2) {
        title.innerText = "Coletando Dados";
        insights.innerText = "Aguardando mais registros históricos de glicemia para traçar vetores de tendência preditiva.";
        return;
    }

    const ultimo = records[records.length - 1].value;
    const penultimo = records[records.length - 2].value;
    const variacao = ultimo - penultimo;

    if (variacao <= -30) {
        statusBox.className = "ia-status-danger";
        arrow.innerText = "⬇️📉";
        title.innerText = "Tendência de Queda Acentuada";
        insights.innerHTML = `A IA identificou uma queda brusca de <strong>${Math.abs(variacao)} mg/dL</strong> em relação ao período anterior.<br><br><strong>Ação Preventiva IA:</strong> Reduza riscos de hipoglicemia. Se for aplicar insulina rápida agora, converse com seu médico sobre reduzir a dosagem do bolo alimentar ou realize um pequeno lanche preventivo.`;
    } 
    else if (variacao >= 40) {
        statusBox.className = "ia-status-danger";
        arrow.innerText = "⬆️📈";
        title.innerText = "Tendência de Alta Acentuada";
        insights.innerHTML = `A IA detectou uma subida muito rápida de <strong>${variacao} mg/dL</strong> no histórico recente.<br><br><strong>Ação Preventiva IA:</strong> Risco iminente de hiperglicemia sustentada. Verifique se houve subestimação na contagem de carboidratos da última refeição e utilize a calculadora para verificar uma dose de correção adequada de forma segura.`;
    } 
    else if (variacao < 0 && variacao > -30) {
        statusBox.className = "ia-status-normal";
        arrow.innerText = "↘️";
        title.innerText = "Tendência Estável em Declínio Leve";
        insights.innerText = "Sua curva está descendo de forma suave e controlada. O algoritmo prevê que seus níveis continuarão na zona de segurança metabólica pelas próximas duas horas.";
    } 
    else if (variacao > 0 && variacao < 40) {
        statusBox.className = "ia-status-normal";
        arrow.innerText = "↗️";
        title.innerText = "Tendência Estável em Elevação Leve";
        insights.innerText = "Curva com leve inclinação para cima, típica de absorção pós-prandial regular. O sistema indica estabilização segura e contínua.";
    } 
    else {
        statusBox.className = "ia-status-normal";
        arrow.innerText = "➡️";
        title.innerText = "Linha de Base Estabilizada";
        insights.innerText = "Glicemia perfeitamente linear e constante. Excelente estabilidade clínica demonstrada nos últimos intervalos monitorados.";
    }
}

// --- ESPAÇO DA COMUNIDADE ---
function addPost(e) {
    e.preventDefault();
    const txt = document.getElementById('post-text').value;
    const feed = document.getElementById('forum-posts');

    const postElement = document.createElement('div');
    postElement.className = 'post-card';
    postElement.innerHTML = `
        <h4>Você (Usuário) <span class="post-time">Agora mesmo</span></h4>
        <p>${txt}</p>
    `;

    feed.prepend(postElement);
    document.getElementById('post-text').value = '';
}

// --- CONFIGURAÇÕES DO PERFIL MÉDICO ---
function loadProfileValues() {
    const targetInput = document.getElementById('target-glycemia');
    if (!targetInput) return;

    targetInput.value = profile.target;
    document.getElementById('sensitivity-factor').value = profile.sensitivity;
    document.getElementById('carb-ratio').value = profile.carbRatio;
}

function saveProfile(e) {
    e.preventDefault();
    profile.target = parseInt(document.getElementById('target-glycemia').value);
    profile.sensitivity = parseInt(document.getElementById('sensitivity-factor').value);
    profile.carbRatio = parseInt(document.getElementById('carb-ratio').value);

    localStorage.setItem('user_profile', JSON.stringify(profile));
    alert("Parâmetros médicos salvos com sucesso!");
    runPredictiveIA(); 
}