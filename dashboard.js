/**
 * ECORUTA DASHBOARD LOGIC (SPA)
 * Manages views, simulations, and data persistence
 */

document.addEventListener('DOMContentLoaded', () => {
    // Render initial icons (for sidebar and mobile header)
    lucide.createIcons();
    
    // --- AUTH CHECK ---
    const session = JSON.parse(sessionStorage.getItem('ecoruta_session'));
    if (!session || !session.isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }

    // User Data from LocalStorage (persistent stats)
    let userData = JSON.parse(localStorage.getItem('ecoruta_user')) || {
        name: session.name,
        email: session.email,
        ecoTokens: 0,
        scans: 0,
        history: [],
        joinDate: new Date().toLocaleDateString(),
        redeemedRewards: []
    };

    // --- GLOBAL HELPERS ---
    const showToast = (message) => {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<i data-lucide="check-circle"></i> <span>${message}</span>`;
        container.appendChild(toast);
        lucide.createIcons();
        
        requestAnimationFrame(() => toast.classList.add('show'));
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    const getLevelData = (points) => {
        if (points < 500) return { name: "Principiante", current: points, max: 500, levelNum: 1, nextPoints: 500 - points };
        if (points < 2000) return { name: "Intermedio", current: points, max: 2000, levelNum: 2, nextPoints: 2000 - points };
        if (points < 5000) return { name: "Avanzado", current: points, max: 5000, levelNum: 3, nextPoints: 5000 - points };
        return { name: "Eco Maestro", current: points, max: 10000, levelNum: 4, nextPoints: 0 };
    };

    // --- MODAL SYSTEM ---
    const modalOverlay = document.getElementById('profile-modal-overlay');
    const modalTitle = document.getElementById('profile-modal-title');
    const modalBody = document.getElementById('profile-modal-body');
    const modalCloseBtn = document.getElementById('profile-modal-close');

    window.openProfileModal = (title, contentHTML) => {
        if (!modalOverlay) return;
        modalTitle.textContent = title;
        modalBody.innerHTML = contentHTML;
        modalOverlay.classList.add('active');
        lucide.createIcons();
    };

    window.closeProfileModal = () => {
        if (modalOverlay) modalOverlay.classList.remove('active');
    };

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', window.closeProfileModal);
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) window.closeProfileModal();
        });
    }

    // Modal Content Generators
    window.renderModalAchievements = () => {
        const scans = userData.scans;
        const badges = [
            { name: "Primer Paso", icon: "leaf", req: 1 },
            { name: "Reciclador Frecuente", icon: "recycle", req: 5 },
            { name: "Guardián de Plástico", icon: "package", req: 10 },
            { name: "Experto en Vidrio", icon: "glass-water", req: 15 },
            { name: "Héroe Ambiental", icon: "globe", req: 30 },
            { name: "Maestro EcoRuta", icon: "award", req: 50 },
        ];
        
        let html = '<div class="achievement-grid">';
        badges.forEach(b => {
            const isUnlocked = scans >= b.req;
            const color = isUnlocked ? 'var(--primary)' : '#9ca3af';
            html += `
                <div class="badge-item ${isUnlocked ? '' : 'locked'}">
                    <div class="badge-icon" style="background: ${color}"><i data-lucide="${b.icon}"></i></div>
                    <h4>${b.name}</h4>
                    <span style="font-size:10px; color:var(--text-muted); margin-top:4px;">${b.req} scans</span>
                </div>
            `;
        });
        html += '</div>';
        return html;
    };

    window.renderModalRewards = () => {
        if (!userData.redeemedRewards || userData.redeemedRewards.length === 0) {
            return `
                <div style="text-align: center; padding: 40px 0;">
                    <i data-lucide="gift" style="width:64px; height:64px; color:var(--border); margin-bottom:16px;"></i>
                    <p style="color:var(--text-muted); font-size: 14px;">Aún no tienes recompensas canjeadas.</p>
                </div>
            `;
        }
        let html = '';
        userData.redeemedRewards.forEach(r => {
            html += `
                <div class="wallet-card">
                    <div class="wallet-title">${r.title}</div>
                    <div class="wallet-partner">${r.partner} - ${r.date}</div>
                    <div class="wallet-code">${r.code}</div>
                </div>
            `;
        });
        return html;
    };

    window.renderModalStats = () => {
        const scans = Math.max(userData.scans, 1);
        const plastic = Math.ceil(scans * 0.4);
        const glass = Math.floor(scans * 0.3);
        const paper = Math.floor(scans * 0.2);
        const organic = scans - plastic - glass - paper;

        const maxBar = Math.max(scans, 10);
        const data = [
            { label: 'Plástico', val: plastic, color: '#2563EB' },
            { label: 'Vidrio', val: glass, color: '#059669' },
            { label: 'Cartón', val: paper, color: '#D97706' },
            { label: 'Orgánico', val: organic, color: '#78350F' }
        ];

        let html = '<p style="margin-bottom: 20px; color: var(--text-muted); font-size: 13px;">Distribución estimada basada en tus escaneos históricos y nuestro modelo predictivo de consumos locales.</p>';
        data.forEach(d => {
            const pct = Math.min((d.val / maxBar) * 100, 100);
            html += `
                <div class="stat-row">
                    <div class="stat-lbl">${d.label}</div>
                    <div class="stat-bar-bg"><div class="stat-bar-fill" style="width: ${pct}%; background: ${d.color}"></div></div>
                    <div class="stat-val">${d.val}</div>
                </div>
            `;
        });
        return html;
    };

    window.renderModalSettings = () => {
        return `
            <div class="setting-row">
                <div class="setting-info">
                    <h4>Notificaciones Push</h4>
                    <p>Alertas de nuevos cupones y progreso.</p>
                </div>
                <div class="toggle-switch active" onclick="this.classList.toggle('active')"></div>
            </div>
            <div class="setting-row">
                <div class="setting-info">
                    <h4>Modo Oscuro</h4>
                    <p>Apariencia nocturna adaptativa.</p>
                </div>
                <div class="toggle-switch" onclick="this.classList.toggle('active')"></div>
            </div>
            <div class="setting-row">
                <div class="setting-info">
                    <h4>Privacidad del Perfil</h4>
                    <p>Mostrar tu rango global a otros usuarios.</p>
                </div>
                <div class="toggle-switch active" onclick="this.classList.toggle('active')"></div>
            </div>
        `;
    };

    window.renderModalHelp = () => {
        return `
            <div style="margin-bottom: 24px;">
                <h4 style="font-size: 14px; font-weight: 700; color: var(--text-main); margin-bottom: 8px;">¿Cómo gano EcoPuntos?</h4>
                <p style="font-size: 13px; color: var(--text-muted); line-height: 1.5;">Obtienes entre 5 y 15 EcoPuntos cada vez que la IA identifica exitosamente un material reciclable en la sección de escanear.</p>
            </div>
            <div style="margin-bottom: 24px;">
                <h4 style="font-size: 14px; font-weight: 700; color: var(--text-main); margin-bottom: 8px;">¿Tengo que escanear el vale en físico?</h4>
                <p style="font-size: 13px; color: var(--text-muted); line-height: 1.5;">No. Cuando canjeas un descuento en la pestaña Recompensas, tu cupón digital y su código único vivirán aquí en "Mis Recompensas", el cual muestras al cajero.</p>
            </div>
            <div style="background: var(--primary-light); padding: 16px; border-radius: 8px; text-align: center;">
                <i data-lucide="mail" style="color: var(--primary); margin-bottom: 8px;"></i>
                <h4 style="font-size: 14px; font-weight: 700; color: var(--primary-dark); margin-bottom: 4px;">Soporte Técnico</h4>
                <p style="font-size: 12px; color: var(--primary);">Escríbenos a <strong>soporte@ecoruta.do</strong></p>
            </div>
        `;
    };

    // --- DOM ELEMENTS ---
    const contentArea = document.getElementById('dashboard-content');
    const menuItems = document.querySelectorAll('.menu-item[data-view]');
    const logoutBtn = document.getElementById('sidebar-logout');

    // --- ROUTER ---
    const renderView = (viewName) => {
        // Update Active Menu State
        menuItems.forEach(item => {
            item.classList.toggle('active', item.getAttribute('data-view') === viewName);
        });

        // Map view name to render function
        switch(viewName) {
            case 'home': renderHome(); break;
            case 'scan': renderScan(); break;
            case 'rewards': renderRewards(); break;
            case 'map': renderMap(); break;
            case 'profile': renderProfile(); break;
            default: renderHome();
        }
        
        lucide.createIcons();
        window.scrollTo(0,0);
    };

    // --- VIEW RENDERING FUNCTIONS ---

    // 1. HOME VIEW
    const renderHome = () => {
        const co2Saved = (userData.scans * 0.1).toFixed(1);
        
        contentArea.innerHTML = `
            <div class="dash-banner reveal active">
                <h1>¡Hola, ${userData.name.split(' ')[0]}! 🌿</h1>
                <p>Tu impacto ambiental hoy ya está haciendo la diferencia.</p>
            </div>

            <div class="metrics-grid">
                <div class="metric-card">
                    <div class="metric-icon"><i data-lucide="package"></i></div>
                    <div class="metric-info">
                        <h3>Residuos Escaneados</h3>
                        <div class="metric-value" id="count-scans">${userData.scans}</div>
                    </div>
                </div>
                <div class="metric-card">
                    <div class="metric-icon"><i data-lucide="zap"></i></div>
                    <div class="metric-info">
                        <h3>EcoPuntos</h3>
                        <div class="metric-value text-primary" id="count-points">${userData.ecoTokens}</div>
                    </div>
                </div>
                <div class="metric-card">
                    <div class="metric-icon"><i data-lucide="trending-down"></i></div>
                    <div class="metric-info">
                        <h3>CO₂ Ahorrado (kg)</h3>
                        <div class="metric-value">${co2Saved}</div>
                    </div>
                </div>
            </div>

            <div class="section-header">
                <h2>Acciones Rápidas</h2>
            </div>
            <div class="actions-grid">
                <div class="action-card" onclick="document.querySelector('[data-view=\\'scan\\']').click()">
                    <div class="logo-icon"><i data-lucide="camera"></i></div>
                    <div>
                        <h4>Escanear Residuos</h4>
                        <p>Identifica y recicla ahora</p>
                    </div>
                </div>
                <div class="action-card" onclick="document.querySelector('[data-view=\\'map\\']').click()">
                    <div class="logo-icon" style="background: var(--secondary)"><i data-lucide="map-pin"></i></div>
                    <div>
                        <h4>Buscar Centros</h4>
                        <p>Ubica puntos de acopio</p>
                    </div>
                </div>
            </div>

            <div class="section-header">
                <h2>Escaneos Recientes</h2>
            </div>
            <div class="history-card">
                ${userData.history && userData.history.length > 0 
                  ? userData.history.slice(0, 5).map(item => `
                    <div class="history-item">
                        <div class="history-info">
                            <i data-lucide="check-circle" style="color: var(--primary)"></i>
                            <div>
                                <strong>${item.material}</strong>
                                <p style="font-size: 12px; color: var(--text-muted)">${new Date(item.date).toLocaleDateString()}</p>
                            </div>
                        </div>
                        <span class="badge" style="background: var(--primary-light); color: var(--primary)">+10 pts</span>
                    </div>
                  `).join('')
                  : '<p style="padding: 24px; text-align: center; color: var(--text-muted)">Aún no has escaneado ningún residuo.</p>'
                }
            </div>
        `;
    };

    // 2. SCAN VIEW (AI Waste Classifier)
    const renderScan = () => {
        // --- AI CONFIGURATION ---
        const TM_MODEL_URL = ""; // PEGA AQUÍ TU URL DE TEACHABLE MACHINE (Ej: https://teachablemachine.withgoogle.com/models/abcd123/)
        
        const recommendations = {
            "Plástico": {
                desc: "Depositar en el contenedor azul.",
                tip: "Asegúrate de que la botella esté vacía y, si es posible, aplastada para ahorrar espacio.",
                color: "#2563EB",
                icon: "package"
            },
            "Vidrio": {
                desc: "Depositar en el contenedor verde.",
                tip: "Retira las tapas metálicas o corchos. No mezcles con cerámica o cristal roto de ventanas.",
                color: "#059669",
                icon: "glass-water"
            },
            "Papel/Cartón": {
                desc: "Depositar en el contenedor azul/gris.",
                tip: "Dobla las cajas de cartón. Asegúrate de que el papel no esté manchado con grasa de comida.",
                color: "#D97706",
                icon: "file-text"
            },
            "Orgánico": {
                desc: "Depositar en el contenedor marrón.",
                tip: "Ideal para restos de comida, madera o plantas. Puedes usarlo para hacer compostaje casero.",
                color: "#78350F",
                icon: "leaf"
            },
            "Metal": {
                desc: "Depositar en el contenedor amarillo/gris.",
                tip: "Las latas de aluminio y acero son 100% reciclables. Enjuágalas si tienen restos.",
                color: "#4B5563",
                icon: "disc"
            }
        };

        contentArea.innerHTML = `
            <div class="section-header">
                <h2>Escaneo Inteligente con IA</h2>
                <p>Nuestra inteligencia artificial identificará el material y te dirá cómo reciclarlo correctamente.</p>
            </div>

            <div id="scan-main-container" style="max-width: 700px; margin: 0 auto;">
                <!-- Upload Zone -->
                <div id="scan-dropzone" class="auth-card" style="padding: 60px 40px; text-align: center; border: 2px dashed var(--border); cursor: pointer; transition: var(--transition);">
                    <div class="logo-icon" style="margin: 0 auto 24px; width: 80px; height: 80px;">
                        <i data-lucide="upload-cloud" style="width: 40px; height: 40px;"></i>
                    </div>
                    <h3>Sube tu residuo</h3>
                    <p>Arrastra una foto o haz clic para seleccionar</p>
                    <input type="file" id="scan-input" hidden accept="image/*">
                </div>

                <!-- Preview Zone -->
                <div id="scan-preview" style="display: none;" class="auth-card">
                    <div style="position: relative; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
                        <img id="preview-img" style="width: 100%; display: block; filter: brightness(0.9);">
                        <div id="scanning-effect" style="display: none;" class="scan-overlay">
                            <div class="scan-line"></div>
                        </div>
                    </div>
                    <div id="preview-actions" style="display: flex; gap: 16px;">
                        <button id="analyze-btn" class="btn btn-primary" style="flex: 1;">
                            Iniciar Análisis IA <i data-lucide="brain"></i>
                        </button>
                        <button id="reset-scan" class="btn btn-outline">Cambiar imagen</button>
                    </div>

                    <!-- Analyzing Loader -->
                    <div id="scan-loader" style="display: none; text-align: center; padding: 20px 0;">
                        <div class="progress-container" style="margin-bottom: 12px;">
                            <div id="scan-progress" class="progress-bar" style="width: 0%"></div>
                        </div>
                        <p id="loader-text" style="font-weight: 600; color: var(--primary);">Analizando composición molecular...</p>
                    </div>
                </div>

                <!-- Result Card -->
                <div id="scan-result" style="display: none;" class="result-card">
                    <div class="result-image-container">
                        <img id="result-img-preview">
                        <div class="result-badge">+10 EcoPoints</div>
                    </div>
                    <div class="result-body">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px;">
                            <div style="flex: 1;">
                                <h3 id="result-material" style="font-size: 20px; color: var(--text-main); margin-bottom: 12px;">Composición</h3>
                                <div id="multi-class-list" style="display: flex; flex-direction: column; gap: 8px;">
                                    <!-- Dynamic bars inject here -->
                                </div>
                            </div>
                            <div id="result-category-icon" class="logo-icon" style="width: 50px; height: 50px; margin-left:16px;">
                                <i data-lucide="package"></i>
                            </div>
                        </div>

                        <div class="recommendation-box">
                            <i data-lucide="info" style="color: var(--primary); flex-shrink: 0;"></i>
                            <div>
                                <strong id="rec-title">Cómo reciclar:</strong>
                                <p id="rec-text" style="margin-top: 4px; line-height: 1.5;"></p>
                            </div>
                        </div>

                        <div style="display: flex; gap: 16px; margin-top: 32px;">
                            <button id="btn-scan-another" class="btn btn-outline" style="flex: 1; padding: 12px;">
                                <i data-lucide="camera"></i> Escanear otro
                            </button>
                            <button id="btn-view-impact" class="btn btn-primary" style="flex: 1; padding: 12px;">
                                Ver progreso <i data-lucide="arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Logic for Scan
        const dropzone = document.getElementById('scan-dropzone');
        const input = document.getElementById('scan-input');
        const preview = document.getElementById('scan-preview');
        const img = document.getElementById('preview-img');
        const analyzeBtn = document.getElementById('analyze-btn');
        const loader = document.getElementById('scan-loader');
        const progressBar = document.getElementById('scan-progress');
        const loaderText = document.getElementById('loader-text');
        const result = document.getElementById('scan-result');
        const resetBtn = document.getElementById('reset-scan');
        const scanOverlay = document.getElementById('scanning-effect');

        dropzone.addEventListener('click', () => input.click());
        
        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if(file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    img.src = e.target.result;
                    document.getElementById('result-img-preview').src = e.target.result;
                    dropzone.style.display = 'none';
                    preview.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });

        const resetScanView = () => {
            preview.style.display = 'none';
            result.style.display = 'none';
            dropzone.style.display = 'block';
            input.value = '';
            
            // Reestablecer todo el estado de la UI del cargador y botones
            document.getElementById('preview-actions').style.display = 'flex';
            document.getElementById('scan-loader').style.display = 'none';
            document.getElementById('scanning-effect').style.display = 'none';
            document.getElementById('scan-progress').style.width = '0%';
            document.getElementById('loader-text').textContent = '';
        };

        resetBtn.addEventListener('click', resetScanView);
        document.getElementById('btn-scan-another').addEventListener('click', resetScanView);
        document.getElementById('btn-view-impact').addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}) || renderView('home'));

        analyzeBtn.addEventListener('click', async () => {
            document.getElementById('preview-actions').style.display = 'none';
            loader.style.display = 'block';
            scanOverlay.style.display = 'block';

            try {
                progressBar.style.width = '30%';
                loaderText.textContent = "Conectando con Google Gemini 2.5 Flash...";
                
                const base64DataUrl = img.src;
                const base64Parts = base64DataUrl.split(',');
                const mimeType = base64Parts[0].split(':')[1].split(';')[0];
                const base64Data = base64Parts[1];

                const GEMINI_API_KEY = "AIzaSyALb0gwoQRd_xbdKvAK_SfooC_L0RwUUn0";
                const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + GEMINI_API_KEY;

                const requestBody = {
                    "contents": [{
                        "parts": [
                            {"text": "Analiza exhaustivamente la imagen. Determina todos los materiales reciclables presentes y su porcentaje de composición aproximada respecto al total de elementos (ej: si hay mucho cartón y poco plástico). Responde estrictamente y solo con un JSON válido que sea un arreglo de objetos, usando las llaves 'material' y 'percentage'. El valor de 'material' debe ser estritamente UNA de estas seis opciones exactas: Plástico, Vidrio, Papel/Cartón, Orgánico, Metal, No Identificado. El valor de 'percentage' debe ser un número entero del 1 al 100. Asegúrate de retornar formato JSON limpio."},
                            {
                                "inlineData": {
                                    "mimeType": mimeType,
                                    "data": base64Data
                                }
                            }
                        ]
                    }],
                    "generationConfig": {
                        "temperature": 0.1,
                        "responseMimeType": "application/json"
                    }
                };

                progressBar.style.width = '60%';
                loaderText.textContent = "Procesando red neuronal visual para múltiples componentes...";

                const response = await fetch(GEMINI_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestBody)
                });

                if (!response.ok) {
                    const errorDetails = await response.text();
                    throw new Error("HTTP error " + response.status + ": " + errorDetails);
                }

                const responseData = await response.json();
                
                progressBar.style.width = '100%';
                loaderText.textContent = "Análisis desglosado completado";

                setTimeout(() => {
                    preview.style.display = 'none';
                    result.style.display = 'block';
                    
                    let components = [];
                    try {
                        const rawText = responseData.candidates[0].content.parts[0].text;
                        components = JSON.parse(rawText);
                    } catch(e) {
                         components = [{material: "No Identificado", percentage: 100}];
                    }

                    if (!Array.isArray(components) || components.length === 0) {
                         components = [{material: "No Identificado", percentage: 100}];
                    }

                    // Ordenar por porcentaje mayor primero
                    components.sort((a,b) => b.percentage - a.percentage);
                    
                    const topValidCategories = ["Plástico", "Vidrio", "Papel/Cartón", "Orgánico", "Metal"];
                    
                    let mainDetectedCat = components[0].material;
                    if (!topValidCategories.includes(mainDetectedCat)) {
                        let lowerResp = mainDetectedCat.toLowerCase();
                        if (lowerResp.includes("plástico") || lowerResp.includes("plastico") || lowerResp.includes("botella")) mainDetectedCat = "Plástico";
                        else if (lowerResp.includes("vidrio") || lowerResp.includes("cristal")) mainDetectedCat = "Vidrio";
                        else if (lowerResp.includes("papel") || lowerResp.includes("cartón") || lowerResp.includes("carton")) mainDetectedCat = "Papel/Cartón";
                        else if (lowerResp.includes("orgánico") || lowerResp.includes("organico") || lowerResp.includes("comida")) mainDetectedCat = "Orgánico";
                        else if (lowerResp.includes("metal") || lowerResp.includes("lata") || lowerResp.includes("aluminio") || lowerResp.includes("acero")) mainDetectedCat = "Metal";
                        else mainDetectedCat = "No Identificado";
                        components[0].material = mainDetectedCat;
                    }

                    let data = recommendations[mainDetectedCat] || {
                        desc: "Identificación compleja.",
                        tip: "Verifica con tu centro de acopio local cómo procesarlo.",
                        color: "#6b7280", 
                        icon: "help-circle"
                    };

                    // Dibujar Interfaz de Progreso Dinámica
                    const breakdownContainer = document.getElementById('multi-class-list');
                    breakdownContainer.innerHTML = ''; // Limpiar barras viejas
                    
                    components.forEach(comp => {
                        let cName = comp.material;
                        let defaultColor = "#6b7280";
                        if(cName.includes("Plástico") || cName.includes("Plastico")) defaultColor = "#3b82f6";
                        if(cName.includes("Vidrio")) defaultColor = "#10b981";
                        if(cName.includes("Papel") || cName.includes("Cartón")) defaultColor = "#eab308";
                        if(cName.includes("Orgánico") || cName.includes("Organico")) defaultColor = "#84cc16";
                        if(cName.includes("Metal")) defaultColor = "#64748b";
                        let barHtml = `
                        <div style="font-size: 13px; font-weight: 500; display:flex; justify-content:space-between; margin-bottom:2px;">
                            <span>${cName}</span><span>${comp.percentage}%</span>
                        </div>
                        <div style="height: 6px; width: 100%; background: var(--bg-card); border-radius: 4px; overflow: hidden;">
                            <div style="height: 100%; width: ${comp.percentage}%; background: ${defaultColor};"></div>
                        </div>
                        `;
                        breakdownContainer.insertAdjacentHTML('beforeend', barHtml);
                    });

                    // Update UI Result General
                    const iconContainer = document.getElementById('result-category-icon');
                    iconContainer.style.background = data.color + '20'; 
                    iconContainer.style.color = data.color;
                    iconContainer.innerHTML = '<i data-lucide="' + data.icon + '"></i>';

                    document.getElementById('rec-title').textContent = mainDetectedCat + " (" + components[0].percentage + "%)";
                    document.getElementById('rec-text').textContent = data.tip;
                    
                    // Solo otorgar puntos basados en el hallazgo predominante para no desbalancear la gamificación
                    userData.scans++;
                    if (mainDetectedCat !== "No Identificado") {
                        userData.ecoTokens += 10;
                    }
                    userData.history.unshift({
                        material: mainDetectedCat,
                        date: new Date().toISOString(),
                        points: mainDetectedCat !== "No Identificado" ? 10 : 0,
                        confidence: components[0].percentage + "%"
                    });
                    
                    localStorage.setItem('ecoruta_user', JSON.stringify(userData));
                    lucide.createIcons();
                }, 800);
            } catch(error) {
                console.error("Error contactando la API de Gemini:", error);
                
                // Extraer un mensaje amigable o técnico para debuggear
                const errDetail = error.message ? error.message : "Fallo de red.";
                alert("❌ AVISO: El servidor de IA de Google rechazó la solicitud.\\n\\nDetalle Técnico: " + errDetail);
                
                // Reiniciar Vista ante error
                document.getElementById('preview-actions').style.display = 'flex';
                loader.style.display = 'none';
                scanOverlay.style.display = 'none';
                progressBar.style.width = '0%';
            }
        });
    };

    // 3. REWARDS VIEW
    const renderRewards = () => {
        contentArea.innerHTML = `
            <div class="section-header">
                <h2>Mis Recompensas y Beneficios</h2>
                <p>Canjea tus EcoPoints por descuentos exclusivos en los mejores comercios del país.</p>
            </div>

            <div class="rewards-balance" style="display: flex; align-items: center; justify-content: space-between; text-align: left;">
                <div>
                    <h3 style="font-size: 14px; text-transform: uppercase;">Balance Disponible</h3>
                    <div style="font-size: 48px; font-weight: 800; color: var(--primary-dark);">${userData.ecoTokens} <span style="font-size: 24px;">EP</span></div>
                </div>
                <i data-lucide="zap" style="width: 48px; height: 48px; color: var(--primary); opacity: 0.2"></i>
            </div>

            <div class="metrics-grid" style="margin-top: 32px;">
                <div class="reward-card">
                    <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600" class="reward-img">
                    <div class="reward-content">
                        <span class="reward-badge">Supermercados Sirena</span>
                        <h4 class="reward-title">10% Descuento Frutas y Verduras</h4>
                        <p class="reward-desc">Aplica en todas las sucursales presentando tu cupón digital en caja.</p>
                        <div class="reward-footer">
                            <strong style="color: var(--primary); font-size: 18px;">300 EP</strong>
                            <button class="btn btn-primary" onclick="window.redeemReward('Sirena', 300, '10% Descuento Frutas')">Canjear</button>
                        </div>
                    </div>
                </div>

                <div class="reward-card">
                    <img src="https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&q=80&w=600" class="reward-img">
                    <div class="reward-content">
                        <span class="reward-badge">Supermercados Bravo</span>
                        <h4 class="reward-title">Vale RD$250 en Orgánicos</h4>
                        <p class="reward-desc">Obtén un vale de descuento aplicable a toda la sección de productos eco.</p>
                        <div class="reward-footer">
                            <strong style="color: var(--primary); font-size: 18px;">500 EP</strong>
                            <button class="btn btn-primary" onclick="window.redeemReward('Bravo', 500, 'Vale RD$250')">Canjear</button>
                        </div>
                    </div>
                </div>

                <div class="reward-card">
                    <img src="https://images.unsplash.com/photo-1585421514284-efa2087c2bfa?auto=format&fit=crop&q=80&w=600" class="reward-img">
                    <div class="reward-content">
                        <span class="reward-badge">Hipermercados Ole</span>
                        <h4 class="reward-title">15% Dto. Limpieza Bio</h4>
                        <p class="reward-desc">Descuento válido para productos de limpieza biodegradables seleccionados.</p>
                        <div class="reward-footer">
                            <strong style="color: var(--primary); font-size: 18px;">400 EP</strong>
                            <button class="btn btn-primary" onclick="window.redeemReward('Ole', 400, '15% Dto. Limpieza')">Canjear</button>
                        </div>
                    </div>
                </div>
                
                <!-- Beneficios Originales Genéricos -->
                <div class="reward-card">
                    <img src="https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600" class="reward-img">
                    <div class="reward-content">
                        <span class="reward-badge">EcoRuta Merch</span>
                        <h4 class="reward-title">Camiseta Ecológica Algodón</h4>
                        <p class="reward-desc">Camiseta de 100% algodón reciclado con el logo de EcoRuta.</p>
                        <div class="reward-footer">
                            <strong style="color: var(--primary); font-size: 18px;">1500 EP</strong>
                            <button class="btn btn-outline" onclick="window.redeemReward('EcoRuta', 1500, 'Camiseta Ecológica')">Canjear</button>
                        </div>
                    </div>
                </div>

                <div class="reward-card">
                    <img src="https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80&w=600" class="reward-img">
                    <div class="reward-content">
                        <span class="reward-badge">EcoRuta Merch</span>
                        <h4 class="reward-title">Botella Térmica Inoxidable</h4>
                        <p class="reward-desc">Botella de agua de acero inoxidable para reducir el uso de plásticos.</p>
                        <div class="reward-footer">
                            <strong style="color: var(--primary); font-size: 18px;">800 EP</strong>
                            <button class="btn btn-outline" onclick="window.redeemReward('EcoRuta', 800, 'Botella Térmica')">Canjear</button>
                        </div>
                    </div>
                </div>

                <div class="reward-card">
                    <img src="https://images.unsplash.com/photo-1534438097545-a2c22c57f276?auto=format&fit=crop&q=80&w=600" class="reward-img">
                    <div class="reward-content">
                        <span class="reward-badge">Básicos</span>
                        <h4 class="reward-title">Bolsa Reutilizable de Lona</h4>
                        <p class="reward-desc">Bolsa gruesa de lona ideal para hacer tus compras del supermercado.</p>
                        <div class="reward-footer">
                            <strong style="color: var(--primary); font-size: 18px;">300 EP</strong>
                            <button class="btn btn-outline" onclick="window.redeemReward('EcoRuta', 300, 'Bolsa Reutilizable')">Canjear</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        window.redeemReward = (partner, cost, title) => {
            if (userData.ecoTokens >= cost) {
                if (confirm(`¿Canjear ${cost} EP por ${title}?`)) {
                    userData.ecoTokens -= cost;
                    userData.redeemedRewards.push({
                        title: title,
                        partner: partner,
                        date: new Date().toLocaleDateString(),
                        code: 'ECO-' + Math.random().toString(36).substr(2, 8).toUpperCase()
                    });
                    localStorage.setItem('ecoruta_user', JSON.stringify(userData));
                    renderView('rewards'); // Refresh view
                    showToast(`Cupón de ${partner} canjeado con éxito`);
                }
            } else {
                alert('No tienes suficientes EcoPoints para esta recompensa.');
            }
        };
    };

    // 4. MAP VIEW (Google Maps Integration)
    const renderMap = () => {
        contentArea.innerHTML = `
            <div class="section-header">
                <h2>Centros de Reciclaje</h2>
                <p>Ubica los puntos de acopio más cercanos en República Dominicana.</p>
            </div>
            
            <div class="map-wrapper">
                <!-- Search Box -->
                <div class="map-search-container">
                    <i data-lucide="search"></i>
                    <input type="text" id="map-search-input" placeholder="Buscar dirección o ciudad...">
                </div>

                <div id="map"></div>
                <button id="center-map-btn" class="locate-btn">
                    <i data-lucide="map-pin"></i> Centrar en mi ubicación
                </button>
            </div>
            
            <div class="metrics-grid" style="margin-top: 32px;">
                <div class="metric-card">
                    <h4>Punto Verde SD</h4>
                    <p style="font-size: 13px;">Av. Winston Churchill #123</p>
                    <span class="badge" style="background: var(--primary-light); color: var(--primary); align-self: flex-start; margin-top: 8px;">Abierto</span>
                </div>
                <div class="metric-card">
                    <h4>Santiago Sostenible</h4>
                    <p style="font-size: 13px;">Av. Juan Pablo Duarte, Santiago</p>
                    <span class="badge" style="background: var(--primary-light); color: var(--primary); align-self: flex-start; margin-top: 8px;">Abierto</span>
                </div>
                <div class="metric-card">
                    <h4>EcoPunta Cana</h4>
                    <p style="font-size: 13px;">Boulevard Turístico del Este</p>
                    <span class="badge" style="background: var(--primary-light); color: var(--primary); align-self: flex-start; margin-top: 8px;">Nuevo</span>
                </div>
            </div>
        `;

        lucide.createIcons();

        // Initial Map Configuration (Dominican Republic)
        const drCenter = { lat: 18.7357, lng: -70.1627 };
        const mapOptions = {
            zoom: 8,
            center: drCenter,
            styles: [
                { "featureType": "poi.business", "stylers": [{ "visibility": "off" }] },
                { "featureType": "poi.park", "elementType": "labels.text", "stylers": [{ "visibility": "off" }] }
            ],
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false
        };

        const map = new google.maps.Map(document.getElementById("map"), mapOptions);

        // --- SEARCH & AUTOCOMPLETE ---
        const searchInput = document.getElementById('map-search-input');
        const autocomplete = new google.maps.places.Autocomplete(searchInput);
        autocomplete.bindTo('bounds', map);

        let searchMarker = null;

        autocomplete.addListener('place_changed', () => {
            const place = autocomplete.getPlace();
            
            if (!place.geometry || !place.geometry.location) {
                return;
            }

            if (place.geometry.viewport) {
                map.fitBounds(place.geometry.viewport);
            } else {
                map.setCenter(place.geometry.location);
                map.setZoom(15);
            }

            // Mark searched location
            if (searchMarker) searchMarker.setMap(null);
            searchMarker = new google.maps.Marker({
                position: place.geometry.location,
                map: map,
                icon: {
                    path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
                    scale: 6,
                    fillColor: "#2563EB",
                    fillOpacity: 1,
                    strokeWeight: 2,
                    strokeColor: "#ffffff"
                }
            });
        });

        // Data for Recycling Centers
        const recyclingCenters = [
            {
                name: "Punto Verde Santo Domingo",
                pos: { lat: 18.4735, lng: -69.9392 },
                materials: "Plásticos, Cartón, Latas",
                hours: "Lun-Vie: 8:00 AM - 5:00 PM",
                address: "Av. Winston Churchill #123"
            },
            {
                name: "Santiago Sostenible",
                pos: { lat: 19.4517, lng: -70.6970 },
                materials: "Papel, Vidrio, Plásticos",
                hours: "Lun-Sáb: 9:00 AM - 6:00 PM",
                address: "Av. Juan Pablo Duarte, Santiago"
            },
            {
                name: "Reciclaje La Vega",
                pos: { lat: 19.2222, lng: -70.5286 },
                materials: "Metales, Electrónicos",
                hours: "Lun-Vie: 8:00 AM - 4:00 PM",
                address: "C/ Principal, La Vega"
            },
            {
                name: "EcoSan Cristóbal",
                pos: { lat: 18.4167, lng: -70.1083 },
                materials: "Plásticos PET, Aluminio",
                hours: "Diario: 8:00 AM - 8:00 PM",
                address: "Autopista 6 de Noviembre"
            },
            {
                name: "EcoPunta Cana",
                pos: { lat: 18.5601, lng: -68.3725 },
                materials: "Vidrio, Plásticos, Orgánicos",
                hours: "Lun-Dom: 10:00 AM - 7:00 PM",
                address: "Boulevard Turístico del Este"
            }
        ];

        // Custom Green Marker Icon for Centers
        const centerIcon = {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: "#059669",
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
            scale: 10
        };

        const markers = recyclingCenters.map(center => {
            const marker = new google.maps.Marker({
                position: center.pos,
                map: map,
                title: center.name,
                icon: centerIcon,
                animation: google.maps.Animation.DROP
            });

            const infoWindowContent = `
                <div style="max-width: 250px; font-family: 'Inter', sans-serif;">
                    <div class="map-info-title">${center.name}</div>
                    <div class="map-info-details">
                        <strong>📍 Dirección:</strong> ${center.address}<br>
                        <strong>⏰ Horario:</strong> ${center.hours}<br>
                        <strong>♻️ Materiales:</strong> ${center.materials}
                    </div>
                    <span class="map-info-badge">Centro Verificado</span>
                </div>
            `;

            const infoWindow = new google.maps.InfoWindow({
                content: infoWindowContent
            });

            marker.addListener("click", () => {
                infoWindow.open(map, marker);
            });

            return marker;
        });

        // GEOLOCATION LOGIC
        let userMarker = null;

        const centerOnUser = () => {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const pos = {
                            lat: position.coords.latitude,
                            lng: position.coords.longitude,
                        };

                        if (!userMarker) {
                            userMarker = new google.maps.Marker({
                                position: pos,
                                map: map,
                                icon: {
                                    path: google.maps.SymbolPath.CIRCLE,
                                    fillColor: "#2563EB",
                                    fillOpacity: 1,
                                    strokeWeight: 4,
                                    strokeColor: "#ffffff",
                                    scale: 12
                                },
                                title: "Tu ubicación"
                            });
                        } else {
                            userMarker.setPosition(pos);
                        }

                        map.setCenter(pos);
                        map.setZoom(14);
                    },
                    () => {
                        // Suppress error if automatic location fails
                    }
                );
            }
        };

        document.getElementById("center-map-btn").addEventListener("click", centerOnUser);

        // Try to auto-locate on load
        centerOnUser();
    };

    // 5. PROFILE VIEW
    const renderProfile = () => {
        const lvlData = getLevelData(userData.ecoTokens);
        const progressPercent = Math.min((lvlData.current / lvlData.max) * 100, 100);
        const co2Saved = (userData.scans * 0.1).toFixed(1);
        const globalRank = Math.max(1, 1500 - userData.scans * 5 - Math.floor(userData.ecoTokens / 10)); // Simulated rank
        
        contentArea.innerHTML = `
            <div class="profile-hero">
                <div class="profile-avatar-large">
                    ${userData.name.charAt(0)}
                </div>
                <h2 class="profile-name">${userData.name}</h2>
                <div class="profile-email">${userData.email}</div>
                <div class="profile-level-badge">
                    <i data-lucide="award" style="width: 14px; height: 14px;"></i> ${lvlData.name}
                </div>
            </div>

            <div style="font-weight: 800; font-size: 16px; margin-bottom: 12px; color: var(--text-main);">Tu Impacto</div>
            <div class="impact-grid">
                <div class="impact-card blue">
                    <div class="impact-val">${userData.scans}</div>
                    <div class="impact-lbl">Residuos Escaneados</div>
                </div>
                <div class="impact-card green">
                    <div class="impact-val">${userData.ecoTokens}</div>
                    <div class="impact-lbl">EcoPuntos</div>
                </div>
                <div class="impact-card purple">
                    <div class="impact-val">${co2Saved}kg</div>
                    <div class="impact-lbl">CO₂ Ahorrado</div>
                </div>
                <div class="impact-card yellow">
                    <div class="impact-val">#${globalRank}</div>
                    <div class="impact-lbl">Rango Global</div>
                </div>
            </div>

            <div class="member-banner">
                <i data-lucide="leaf" class="member-banner-icon" style="width: 48px; height: 48px;"></i>
                <div class="member-info">
                    <div class="member-lbl">Miembro Desde</div>
                    <div class="member-date">${userData.joinDate || new Date().toLocaleDateString()}</div>
                    <div class="member-progress-bg">
                        <div class="member-progress-fill" style="width: ${progressPercent}%;"></div>
                    </div>
                    <div class="member-next-lvl">Nivel ${lvlData.levelNum} • ${lvlData.nextPoints} puntos al Nivel ${lvlData.levelNum + 1}</div>
                </div>
            </div>

            <div class="profile-list-card">
                <div class="profile-list-title">Actividad</div>
                
                <div class="profile-list-item" onclick="window.openProfileModal('Mis Logros', window.renderModalAchievements())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-yellow"><i data-lucide="award"></i></div>
                        <div class="profile-list-text"><strong>Logros</strong><p>${Math.floor(userData.scans / 2)}/20 desbloqueados</p></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
                <div class="profile-list-item" onclick="window.openProfileModal('Cartera Digital', window.renderModalRewards())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-green"><i data-lucide="gift"></i></div>
                        <div class="profile-list-text"><strong>Mis Recompensas</strong><p>${userData.redeemedRewards ? userData.redeemedRewards.length : 0} cupones listos para usar</p></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
                <div class="profile-list-item" onclick="window.openProfileModal('Estadísticas', window.renderModalStats())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-blue"><i data-lucide="trending-up"></i></div>
                        <div class="profile-list-text"><strong>Estadísticas</strong></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
                <div class="profile-list-item" onclick="window.openProfileModal('Reporte de Impacto', window.renderModalStats())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-purple"><i data-lucide="leaf"></i></div>
                        <div class="profile-list-text"><strong>Reporte de Impacto</strong></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
            </div>

            <div class="profile-list-card">
                <div class="profile-list-title">Configuración</div>
                <div class="profile-list-item" onclick="window.openProfileModal('Configuraciones', window.renderModalSettings())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-purple" style="opacity: 0.8"><i data-lucide="bell"></i></div>
                        <div class="profile-list-text"><strong>Notificaciones</strong><p>Activado</p></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
                <div class="profile-list-item" onclick="window.openProfileModal('Preferencias de Cuenta', window.renderModalSettings())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-gray"><i data-lucide="settings"></i></div>
                        <div class="profile-list-text"><strong>Preferencias</strong></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
                <div class="profile-list-item" onclick="window.openProfileModal('Centro de Ayuda', window.renderModalHelp())">
                    <div class="profile-list-left">
                        <div class="profile-icon pi-blue" style="opacity: 0.8"><i data-lucide="help-circle"></i></div>
                        <div class="profile-list-text"><strong>Ayuda y Soporte</strong></div>
                    </div>
                    <i data-lucide="chevron-right" style="color: var(--text-muted)"></i>
                </div>
            </div>

            <button class="logout-full-btn" id="new-profile-logout">
                <i data-lucide="log-out"></i> Cerrar Sesión
            </button>
        `;

        document.getElementById('new-profile-logout').addEventListener('click', handleLogout);
    };

    // --- RESPONSIVE NAVIGATION LOGIC ---
    const sidebar = document.getElementById('dashboard-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const menuOpen = document.getElementById('mobile-menu-open');
    const topBarAvatar = document.getElementById('top-bar-avatar');

    // Unified Toggle Function
    const toggleSidebar = (show) => {
        if (show === undefined) show = !sidebar.classList.contains('active');
        
        if (show) {
            sidebar.classList.add('active');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent scroll
        } else {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
            document.body.style.overflow = ''; 
        }
    };

    // Listeners
    if (menuOpen) menuOpen.addEventListener('click', () => toggleSidebar(true));
    if (overlay) overlay.addEventListener('click', () => toggleSidebar(false));
    
    // Avatar also opens profile
    if (topBarAvatar) {
        topBarAvatar.addEventListener('click', () => {
            renderView('profile');
            toggleSidebar(false);
        });
    }

    // Sidebar navigation logic (Universal)
    const allNavLinks = document.querySelectorAll('[data-view]');
    allNavLinks.forEach(item => {
        item.addEventListener('click', (e) => {
            // Only prevent default if it's not a direct function calling element
            const view = item.getAttribute('data-view');
            if (view) {
                renderView(view);
                toggleSidebar(false); // Close on mobile navigation
            }
        });
    });

    // --- INITIAL VIEW ---
    renderView('home');

    // --- LOGOUT LOGIC ---
    const handleLogout = () => {
        if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
            sessionStorage.removeItem('ecoruta_session');
            window.location.href = 'login.html';
        }
    };

    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

});
