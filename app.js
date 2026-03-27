// InstaGrow AI: Application Controller
(function() {
    if (window.INSTAGROW_APP_INITED) return;
    window.INSTAGROW_APP_INITED = true;

    // Data Keys
    const KEYS = {
        AUTH: 'instagrow_v21_auth',
        USER: 'instagrow_v21_user',
        METRICS: 'instagrow_real_metrics'
    };

    const Auth = {
        isLogged: () => {
            try { return localStorage.getItem(KEYS.AUTH) === 'true' || window._tempAuth === true; } catch(e) { return window._tempAuth === true; }
        },
        login: (user = '@seu_perfil') => {
            try { localStorage.setItem(KEYS.AUTH, 'true'); localStorage.setItem(KEYS.USER, user); } catch(e) {}
            window._tempAuth = true;
            UI.syncUI();
            UI.showToast(`Conectado como ${user}`);
            UI.loadDashboard();
        },
        logout: () => {
            try { localStorage.removeItem(KEYS.AUTH); localStorage.removeItem(KEYS.USER); } catch(e) {}
            window._tempAuth = false;
            UI.syncUI();
            UI.showToast("Sessão encerrada");
        },
        getUser: () => localStorage.getItem(KEYS.USER) || '@perfil'
    };

    const UI = {
        init: function() {
            this.bindEvents();
            this.syncUI();
            if (Auth.isLogged()) this.loadDashboard();
            if (window.lucide) lucide.createIcons();
            setTimeout(() => document.body.classList.add('app-ready'), 100);
        },

        syncUI: function() {
            const lsec = document.getElementById('login-section');
            const gsec = document.getElementById('logged-section');
            const uDisplay = document.getElementById('username-display');
            if (Auth.isLogged()) {
                if (lsec) lsec.style.display = 'none';
                if (gsec) gsec.style.setProperty('display', 'flex', 'important');
                if (uDisplay) uDisplay.innerText = Auth.getUser();
            } else {
                if (lsec) lsec.style.display = 'block';
                if (gsec) gsec.style.display = 'none';
            }
        },

        showToast: function(msg) {
            const tc = document.getElementById('toast-container');
            if (!tc) return;
            const t = document.createElement('div');
            t.className = 'toast';
            t.innerHTML = `<i data-lucide="info"></i><span>${msg}</span>`;
            tc.appendChild(t);
            if (window.lucide) lucide.createIcons();
            setTimeout(() => { t.style.opacity='0'; setTimeout(()=>t.remove(), 500); }, 3500);
        },

        bindEvents: function() {
            // Modals
            const connect = document.getElementById('connectIgBtn');
            if (connect) connect.onclick = () => document.getElementById('loginModal').classList.add('active');
            
            document.querySelectorAll('.close-modal, .close-logout-modal, #cancelLogoutBtn').forEach(b => {
                b.onclick = () => {
                    document.getElementById('loginModal').classList.remove('active');
                    document.getElementById('logoutModal').classList.remove('active');
                };
            });

            // Login
            const lSub = document.getElementById('loginSubmitBtn');
            if (lSub) lSub.onclick = () => {
                const u = document.getElementById('igUsername').value || '@leandro_marketing';
                lSub.innerText = "Sincronizando..."; lSub.disabled = true;
                setTimeout(() => {
                    Auth.login(u);
                    document.getElementById('loginModal').classList.remove('active');
                    lSub.innerText = "Entrar"; lSub.disabled = false;
                }, 1000);
            };

            // Calibration (Settings)
            const saveCal = document.getElementById('saveCalibrationBtn');
            if (saveCal) saveCal.onclick = () => this.saveCalibration();

            const resCal = document.getElementById('resetCalibrationBtn');
            if (resCal) resCal.onclick = () => {
                localStorage.removeItem(KEYS.METRICS);
                this.showToast("Dados resetados. Usando padrões de simulação.");
                this.loadDashboard();
            };

            // Sidebar Nav
            document.querySelectorAll('.nav-item').forEach(btn => {
                btn.onclick = () => {
                    const vid = btn.getAttribute('data-view');
                    if (!vid) return;
                    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                    btn.classList.add('active');
                    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
                    
                    const t = document.getElementById('view-' + (['insights', 'settings', 'overview'].includes(vid) ? vid : 'details'));
                    if (t) {
                        t.classList.add('active');
                        if (vid === 'overview') this.loadDashboard();
                        else if (vid === 'insights') this.renderInsights();
                        else if (vid === 'settings') this.fillCalibrationForm();
                        else this.renderReport(vid);
                    }
                };
            });

            // Logout
            const lBtn = document.getElementById('logoutBtn');
            if (lBtn) lBtn.onclick = (e) => { e.stopPropagation(); document.getElementById('logoutModal').classList.add('active'); };
            const confL = document.getElementById('confirmLogoutBtn');
            if (confL) confL.onclick = () => Auth.logout();

            const pdf = document.getElementById('exportPdfBtn');
            if (pdf) pdf.onclick = () => this.exportPDF();
        },

        saveCalibration: function() {
            const data = {
                followers: document.getElementById('input-followers').value,
                reach: document.getElementById('input-reach').value,
                eng: document.getElementById('input-eng').value,
                stories: document.getElementById('input-stories').value,
                goal: document.getElementById('input-goal').value
            };
            localStorage.setItem(KEYS.METRICS, JSON.stringify(data));
            this.showToast("Calibragem salva! Atualizando Dashboard...");
            this.loadDashboard();
        },

        fillCalibrationForm: function() {
            const saved = localStorage.getItem(KEYS.METRICS);
            if (!saved) return;
            const d = JSON.parse(saved);
            document.getElementById('input-followers').value = d.followers || '';
            document.getElementById('input-reach').value = d.reach || '';
            document.getElementById('input-eng').value = d.eng || '';
            document.getElementById('input-stories').value = d.stories || '';
            document.getElementById('input-goal').value = d.goal || '';
        },

        loadDashboard: function() {
            const saved = localStorage.getItem(KEYS.METRICS);
            let d = { followers: '12.540', reach: '85.2k', eng: '4.2%', stories: '3.1k' };

            if (saved) {
                const r = JSON.parse(saved);
                if (r.followers) d.followers = Number(r.followers).toLocaleString();
                if (r.reach) d.reach = r.reach >= 1000 ? (r.reach/1000).toFixed(1) + 'k' : r.reach;
                if (r.eng) d.eng = r.eng + '%';
                if (r.stories) d.stories = r.stories >= 1000 ? (r.stories/1000).toFixed(1) + 'k' : r.stories;
            }

            document.getElementById('kpi-followers').innerText = d.followers;
            document.getElementById('kpi-reach').innerText = d.reach;
            document.getElementById('kpi-eng').innerText = d.eng;
            document.getElementById('kpi-stories').innerText = d.stories;

            this.initCharts(saved ? JSON.parse(saved) : null);
        },

        initCharts: function(custom) {
            const g = document.getElementById('growthChart')?.getContext('2d');
            const e = document.getElementById('engagementChart')?.getContext('2d');
            if (!g || !e || typeof Chart === 'undefined') return;
            
            if (window._g) window._g.destroy(); 
            if (window._e) window._e.destroy();

            // Growth Chart
            let gData = [12100, 12250, 12200, 12380, 12450, 12420, 12540];
            if (custom && custom.followers) {
                const base = Number(custom.followers);
                gData = [base - 200, base - 150, base - 180, base - 100, base - 50, base - 20, base];
            }

            window._g = new Chart(g, {
                type: 'line', data: { labels: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], datasets: [{ label: 'Seguidores', data: gData, borderColor: '#E1306C', tension: 0.4, fill: true, backgroundColor: 'rgba(225, 48, 108, 0.1)' }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
            });

            // Engagement Circle
            window._e = new Chart(e, {
                type: 'doughnut', data: { labels: ['Likes', 'Comments', 'Shares'], datasets: [{ data: [60, 25, 15], backgroundColor: ['#E1306C', '#833AB4', '#FCAF45'] }] },
                options: { responsive: true, cutout: '75%', plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', boxWidth: 10 } } } }
            });
        },

        renderInsights: function() {
            const c = document.getElementById('view-insights');
            const circle = c.querySelector('.circle');
            if (circle) {
                const score = Math.floor(Math.random() * 10) + 84;
                circle.style.strokeDasharray = `${score}, 100`;
                c.querySelector('.number').innerText = score;
            }
        },

        renderReport: function(t) {
            const mt = { daily: 'Diário', weekly: 'Semanal', monthly: 'Mensal', yearly: 'Anual' };
            const cont = document.getElementById('detail-content');
            const tit = document.getElementById('detail-title');
            if (!cont || !tit) return;
            tit.innerText = `Relatório ${mt[t]}`;
            cont.innerHTML = `<div class="report-summary glass animate-slide-up" style="padding: 32px; grid-column: span 2; border-left: 4px solid var(--accent-red);"><h3>Métricas Reais: Período ${mt[t]}</h3><p style="margin-top: 10px;">A IA processou seus dados salvos e recomenda focar em Stories para manter seu engajamento em alta.</p></div>`;
            if (window.lucide) lucide.createIcons();
        },

        exportPDF: function() {
            const b = document.getElementById('exportPdfBtn'); b.innerText = 'Processando...';
            html2canvas(document.body, { scale: 1.5 }).then(canvas => {
                const pdf = new jspdf.jsPDF('p', 'mm', 'a4');
                pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297);
                pdf.save('InstaGrow_AI_Relatorio.pdf');
                b.innerHTML = '<i data-lucide="download"></i> Gerar PDF';
                if (window.lucide) lucide.createIcons();
            });
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', UI.init.bind(UI));
    else UI.init();
})();
