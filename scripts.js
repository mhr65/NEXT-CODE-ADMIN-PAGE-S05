/* ================================
   Admin Dashboard — NextCode
   Modo visual Clove / Valorant
   Arquivo Único: scripts.js
================================= */

// Helpers
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const ID = () => `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

// Toast System
let toastTimer;
function showToast(msg, type = "success") {
  const toast = $("#toast");
  toast.className = `show ${type}`;
  toast.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.className = toast.className.replace("show", "");
  }, 3000);
}

// Add loading state to button (Não está em uso, mas mantido para reuso)
function setLoading(btn, state = true) {
  if (state) {
    btn.dataset.oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Aguarde...";
  } else {
    btn.textContent = btn.dataset.oldText || btn.textContent;
    btn.disabled = false;
  }
}

// Modal System (US 1, 2, 3)
function closeModal() {
  $("#modal").classList.add("hidden");
  $("#modal-backdrop").classList.add("hidden");
  $("#modal-body").innerHTML = "";
}

function openModal(title, contentHtml, onConfirm, confirmText = 'Salvar') {
    // US 1, 2, 3: Formulários de criação/edição via modal
    const modalTitle = document.createElement('h3');
    modalTitle.textContent = title;
    
    $("#modal-body").innerHTML = '';
    $("#modal-body").appendChild(modalTitle);
    
    const contentDiv = document.createElement('div');
    contentDiv.innerHTML = contentHtml;
    $("#modal-body").appendChild(contentDiv);
    
    // Add Confirm/Cancel buttons
    let actionButtons = `<button class="btn small" onclick="closeModal()">Cancelar</button>`;
    if(onConfirm) {
        actionButtons += `<button class="btn" id="modalConfirmBtn">${confirmText}</button>`;
    }
    
    const footerDiv = document.createElement('div');
    footerDiv.style.cssText = "display:flex; justify-content:flex-end; gap:10px; margin-top:20px";
    footerDiv.innerHTML = actionButtons;
    $("#modal-body").appendChild(footerDiv);

    if (onConfirm) {
        $("#modalConfirmBtn").addEventListener("click", onConfirm);
    }
    
    $("#modal").classList.remove("hidden");
    $("#modal-backdrop").classList.remove("hidden");
}

/* ================================
   Storage Inicial e Persistência
================================= */
const store = {
  courses: JSON.parse(localStorage.getItem('adm_courses') || 'null'),
  challenges: JSON.parse(localStorage.getItem('adm_challenges') || 'null'),
  users: JSON.parse(localStorage.getItem('adm_users') || 'null'),
  logs: JSON.parse(localStorage.getItem('adm_logs') || 'null'),
};

function seedData() {
    if (!store.courses || store.courses.length === 0) {
      store.courses = [
        {id: ID(), title: "JavaScript Básico", published: true, enrollments: 120, created_at: new Date().toISOString()},
        {id: ID(), title: "Python para Web", published: true, enrollments: 85, created_at: new Date().toISOString()},
        {id: ID(), title: "React.js Hooks", published: false, enrollments: 40, created_at: new Date().toISOString()}
      ];
      localStorage.setItem('adm_courses', JSON.stringify(store.courses));
    }
    if (!store.challenges || store.challenges.length === 0) {
      store.challenges = [
        {id: ID(), title: "Soma de arrays", level: "fácil", tests: [{}], published: true},
        {id: ID(), title: "Busca binária", level: "intermediário", tests: [{}], published: true},
        {id: ID(), title: "Algoritmo de Hash", level: "avançado", tests: [{}], published: true},
      ];
      localStorage.setItem('adm_challenges', JSON.stringify(store.challenges));
    }
    if (!store.users || store.users.length === 0) {
      store.users = [
        {id: ID(), name: "Alice", email: "alice@ex.com", status: "active", role: "student", created_at: new Date().toISOString()},
        {id: ID(), name: "Carlos (Instrutor)", email: "carlos@ex.com", status: "active", role: "instructor", created_at: new Date().toISOString()},
        {id: ID(), name: "Bob (Bloqueado)", email: "bob@ex.com", status: "blocked", role: "student", created_at: new Date().toISOString()}
      ];
      localStorage.setItem('adm_users', JSON.stringify(store.users));
    }
    if (!store.logs || store.logs.length === 0) {
      store.logs = [
        {id: ID(), type: "info", message: "Sistema iniciado", created_at: new Date().toISOString()}
      ];
      localStorage.setItem('adm_logs', JSON.stringify(store.logs));
    }
}
seedData();

const SYS_CONFIG_KEY = 'adm_sys_config';
let systemConfig = JSON.parse(localStorage.getItem(SYS_CONFIG_KEY)) || { maintenanceMode: false, lastMaintenance: new Date().toISOString() };
function saveSysConfig() { localStorage.setItem(SYS_CONFIG_KEY, JSON.stringify(systemConfig)); }

// Persistência
function save(key) {
  localStorage.setItem(`adm_${key}`, JSON.stringify(store[key]));
}
function pushLog(type, message) {
  const l = {id: ID(), type, message, created_at: new Date().toISOString()};
  store.logs.unshift(l);
  save('logs');
  renderLogs();
}

/* ================================
   Dashboard (US 5)
================================= */
let chartEnrollments = null, chartUsers = null;

function animateKPI(element, finalValue) {
  let current = 0;
  const increment = Math.ceil(finalValue / 30);
  const interval = setInterval(() => {
    current += increment;
    if (current >= finalValue) {
      current = finalValue;
      clearInterval(interval);
    }
    element.textContent = current;
  }, 30);
}

function renderDashboard() {
  // US 5: Estatísticas de cursos e desempenho dos usuários
  animateKPI($("#kpi-courses"), store.courses.filter(c => c.published).length);
  animateKPI($("#kpi-users"), store.users.length);
  animateKPI($("#kpi-challenges"), store.challenges.length);

  // Chart 1: Inscrições por curso
  const labels = store.courses.map(c => c.title);
  const data = store.courses.map(c => c.enrollments || 0);

  const ctxEnrollments = $("#chart-enrollments");
  if (ctxEnrollments) {
      if (chartEnrollments) chartEnrollments.destroy();
      chartEnrollments = new Chart(ctxEnrollments, {
        type: "bar",
        data: {labels, datasets: [{label: "Inscrições", data, backgroundColor: "rgba(192,60,255,0.6)"}]},
        options: {responsive: true, maintainAspectRatio: false, scales: {y: {beginAtZero: true}}}
      });
  }

  // Chart 2: Métricas de usuário (Mock)
  const days = Array.from({length: 7}, (_, i) => `D-${6 - i}`);
  const values = days.map(() => Math.floor(Math.random() * 20) + 8); // Mocked activity (US 5)

  const ctxUsers = $("#chart-users");
  if (ctxUsers) {
      if (chartUsers) chartUsers.destroy();
      chartUsers = new Chart(ctxUsers, {
        type: "line",
        data: {labels: days, datasets: [{label: "Atividades (US 5)", data: values, borderColor: "rgba(138,248,255,0.9)", fill: false, tension: 0.3}]},
        options: {responsive: true, maintainAspectRatio: false, scales: {y: {beginAtZero: true}}}
      });
  }

  renderLogs();
}

/* ================================
   Logs (US 4)
================================= */
function renderLogs() {
  // Logs recentes para o dashboard
  const logsList = $("#logs-list");
  if (logsList) {
      logsList.innerHTML = store.logs
        .slice(0, 5) // Display fewer logs on dashboard
        .map(l => `<li>[${new Date(l.created_at).toLocaleTimeString()}] <strong>${l.type.toUpperCase()}</strong>: ${l.message}</li>`)
        .join("");
  }
  
  // US 4: Logs do sistema (completo)
  const systemLogs = $("#system-logs");
  if (systemLogs) {
      systemLogs.innerHTML = store.logs
        .map(l => `<li>[${new Date(l.created_at).toLocaleString()}] <strong>${l.type.toUpperCase()}</strong>: ${l.message}</li>`)
        .join("");
  }
}


/* ================================
   1. Gerenciamento de Cursos (US 1)
================================= */
function renderCourses(query = '') {
  const tableBody = $("#table-courses tbody");
  if (!tableBody) return;
    
  tableBody.innerHTML = '';
  const q = query.toLowerCase();

  const filtered = store.courses.filter(c => 
    c.title.toLowerCase().includes(q)
  );

  if (filtered.length === 0 && q) {
      tableBody.innerHTML = `<tr><td colspan="4" class="subtle" style="text-align:center">Nenhum curso encontrado.</td></tr>`;
      return;
  }

  filtered.forEach(c => {
    const row = tableBody.insertRow();
    row.innerHTML = `
      <td>${c.title}</td>
      <td>
        <span class="tag ${c.published ? 'success' : 'warn'}">${c.published ? 'Sim' : 'Não'}</span>
      </td>
      <td>${c.enrollments || 0}</td>
      <td>
        <button class="btn small" onclick="openCourseModal('${c.id}')"><i class="fa-solid fa-pen"></i> Editar</button>
        <button class="btn small" onclick="togglePublishCourse('${c.id}')">${c.published ? '<i class="fa-solid fa-eye-slash"></i> Despublicar' : '<i class="fa-solid fa-eye"></i> Publicar'}</button>
        <button class="btn small" style="background:var(--error)" onclick="deleteCourse('${c.id}')"><i class="fa-solid fa-trash"></i> Excluir</button>
      </td>
    `;
  });
}

function openCourseModal(courseId) {
    const course = courseId ? store.courses.find(c => c.id === courseId) : {};
    const title = courseId ? `Editar Curso: ${course.title}` : 'Criar Novo Curso (US 1)';
    
    const content = `
        <form id="courseForm">
            <input type="hidden" name="id" value="${course.id || ''}">
            <div class="form-col">
                <label>Título: <input name="title" value="${course.title || ''}" required /></label>
                <label>Inscrições (Mock): <input name="enrollments" type="number" value="${course.enrollments || 0}" required /></label>
                <label style="display:flex; gap:10px; align-items:center;">Publicado: <input type="checkbox" name="published" ${course.published ? 'checked' : ''} style="width: auto;" /></label>
            </div>
        </form>`;
        
    openModal(title, content, saveCourse, 'Salvar Curso');
}

function saveCourse() {
    const form = $("#courseForm");
    const data = Object.fromEntries(new FormData(form).entries());
    
    if(!data.title || !data.enrollments) { // US 1: Bloquear campos vazios
        showToast('Erro: Título e Inscrições são obrigatórios.', 'error');
        return;
    }
    
    data.published = form.querySelector('[name="published"]').checked;
    
    if(data.id) {
        // Editar curso existente (US 1)
        const index = store.courses.findIndex(c => c.id === data.id);
        if(index !== -1) {
            store.courses[index] = {...store.courses[index], ...data, enrollments: parseInt(data.enrollments)};
        }
        pushLog('update', `Curso "${data.title}" atualizado.`);
        showToast('Curso atualizado!');
    } else {
        // Criar curso com dados válidos (US 1)
        const newCourse = {
            id: ID(),
            title: data.title,
            published: data.published,
            enrollments: parseInt(data.enrollments) || 0,
            created_at: new Date().toISOString()
        };
        store.courses.push(newCourse);
        pushLog('create', `Novo curso "${newCourse.title}" criado.`);
        showToast('Novo curso criado!');
    }
    
    save('courses');
    renderCourses();
    closeModal();
}

function deleteCourse(courseId) {
    const course = store.courses.find(c => c.id === courseId);
    if(confirm(`Tem certeza que deseja EXCLUIR permanentemente o curso "${course.title}"? (US 1 - Excluir curso)`)) {
        store.courses = store.courses.filter(c => c.id !== courseId);
        save('courses');
        renderCourses();
        pushLog('delete', `Curso "${course.title}" excluído.`);
        showToast('Curso excluído com sucesso!');
    }
}

function togglePublishCourse(courseId) {
    const course = store.courses.find(c => c.id === courseId);
    if (course) {
        course.published = !course.published;
        save('courses');
        renderCourses();
        const action = course.published ? 'publicado' : 'despublicado';
        pushLog('update', `Curso "${course.title}" ${action}.`);
        showToast(`Curso ${action}.`);
    }
}


/* ================================
   2. Publicação de Desafios (US 2)
================================= */
function renderChallenges(query = '') {
    const tableBody = $("#table-challenges tbody");
    if (!tableBody) return;

    tableBody.innerHTML = '';
    const q = query.toLowerCase();

    const filtered = store.challenges.filter(c => 
        c.title.toLowerCase().includes(q) || c.level.toLowerCase().includes(q)
    );

    if (filtered.length === 0 && q) {
        tableBody.innerHTML = `<tr><td colspan="4" class="subtle" style="text-align:center">Nenhum desafio encontrado.</td></tr>`;
        return;
    }

    filtered.forEach(c => {
        const row = tableBody.insertRow();
        row.innerHTML = `
            <td>${c.title}</td>
            <td><span class="tag ${c.level}">${c.level.toUpperCase()}</span></td>
            <td>${c.tests.length}</td>
            <td>
                <button class="btn small" onclick="openChallengeModal('${c.id}')"><i class="fa-solid fa-pen"></i> Editar</button>
                <button class="btn small" style="background:var(--error)" onclick="deleteChallenge('${c.id}')"><i class="fa-solid fa-trash"></i> Excluir</button>
            </td>
        `;
    });
}

function openChallengeModal(challengeId) {
    const challenge = challengeId ? store.challenges.find(c => c.id === challengeId) : {};
    const title = challengeId ? `Editar Desafio: ${challenge.title}` : 'Criar Novo Desafio (US 2)';
    const levels = ['fácil', 'intermediário', 'avançado'];
    
    const content = `
        <form id="challengeForm">
            <input type="hidden" name="id" value="${challenge.id || ''}">
            <div class="form-col">
                <label>Título: <input name="title" value="${challenge.title || ''}" required /></label>
                <label>Nível: 
                    <select name="level" required>
                        ${levels.map(l => `<option value="${l}" ${challenge.level === l ? 'selected' : ''}>${l.charAt(0).toUpperCase() + l.slice(1)}</option>`).join('')}
                    </select>
                </label>
                <label>Testes (Mock): <input name="tests" type="number" value="${challenge.tests ? challenge.tests.length : 1}" min="1" required /></label>
            </div>
        </form>`;
        
    openModal(title, content, saveChallenge, 'Salvar Desafio');
}

function saveChallenge() {
    const form = $("#challengeForm");
    const data = Object.fromEntries(new FormData(form).entries());
    
    if(!data.title || !data.level || !data.tests || parseInt(data.tests) < 1) {
        // US 2: Bloquear informações incompletas
        showToast('Erro: Título, Nível e Testes são obrigatórios.', 'error');
        return;
    }
    
    const numTests = parseInt(data.tests);
    
    if(data.id) {
        // Editar desafio existente (US 2)
        const index = store.challenges.findIndex(c => c.id === data.id);
        if(index !== -1) {
            const currentTests = store.challenges[index].tests;
            const newTests = Array.from({length: numTests}, (_, i) => currentTests[i] || {input: `Teste ${i+1}`});
            store.challenges[index] = {...store.challenges[index], ...data, tests: newTests};
        }
        pushLog('update', `Desafio "${data.title}" atualizado.`);
        showToast('Desafio atualizado!');
    } else {
        // Publicar desafio (US 2)
        const newChallenge = {
            id: ID(),
            title: data.title,
            level: data.level,
            tests: Array.from({length: numTests}, () => ({input: 'mock test'})), // Simula criação de testes
            published: true 
        };
        store.challenges.push(newChallenge);
        pushLog('create', `Novo desafio "${newChallenge.title}" publicado.`);
        showToast('Novo desafio criado e publicado!');
    }
    
    save('challenges');
    renderChallenges();
    closeModal();
}

function deleteChallenge(challengeId) {
    const challenge = store.challenges.find(c => c.id === challengeId);
    if(confirm(`Tem certeza que deseja excluir o desafio "${challenge.title}"?`)) {
        store.challenges = store.challenges.filter(c => c.id !== challengeId);
        save('challenges');
        renderChallenges();
        pushLog('delete', `Desafio "${challenge.title}" excluído.`);
        showToast('Desafio excluído com sucesso!');
    }
}

/* ================================
   3. Gerenciar Perfis de Usuário (US 3)
================================= */
function renderUsers(query = '') {
    const tableBody = $("#table-users tbody");
    if (!tableBody) return;

    tableBody.innerHTML = '';
    const q = query.toLowerCase();

    const filtered = store.users.filter(u => 
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );

    if (filtered.length === 0 && q) {
        tableBody.innerHTML = `<tr><td colspan="5" class="subtle" style="text-align:center">Nenhum usuário encontrado.</td></tr>`;
        return;
    }

    filtered.forEach(u => {
        const isBanned = u.status === 'banned';
        const isBlocked = u.status === 'blocked';
        const statusText = isBanned ? 'BANIDO' : (isBlocked ? 'BLOQUEADO' : 'Ativo');
        const statusClass = isBanned ? 'error' : (isBlocked ? 'warn' : 'success');

        const row = tableBody.insertRow();
        row.innerHTML = `
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td><span class="tag ${statusClass}">${statusText}</span></td>
            <td>${u.role.toUpperCase()}</td>
            <td>
                <button class="btn small" onclick="openUserModal('${u.id}')"><i class="fa-solid fa-pen"></i> Editar</button>
                <button class="btn small" onclick="toggleUserStatus('${u.id}')">${isBlocked ? '<i class="fa-solid fa-unlock"></i> Desbloq' : '<i class="fa-solid fa-lock"></i> Bloquear'}</button>
                <button class="btn small" style="background:var(--error)" onclick="banUser('${u.id}')"><i class="fa-solid fa-user-slash"></i> Banir</button>
            </td>
        `;
    });
}

function openUserModal(userId) {
    const user = userId ? store.users.find(u => u.id === userId) : {};
    const title = userId ? `Editar Usuário: ${user.name}` : 'Criar Novo Usuário (US 3)';
    const roles = ['student', 'instructor', 'admin'];
    
    const content = `
        <form id="userForm">
            <input type="hidden" name="id" value="${user.id || ''}">
            <div class="form-col">
                <label>Nome: <input name="name" value="${user.name || ''}" required /></label>
                <label>Email: <input name="email" type="email" value="${user.email || ''}" required /></label>
                <label>Permissão (Role): 
                    <select name="role" required>
                        ${roles.map(r => `<option value="${r}" ${user.role === r ? 'selected' : ''}>${r.charAt(0).toUpperCase() + r.slice(1)}</option>`).join('')}
                    </select>
                </label>
                ${userId ? '<label>Redefinir Senha: <input name="password" type="password" placeholder="Deixe em branco para manter a atual" /></label>' : ''}
            </div>
            ${userId ? `<hr style="margin: 20px 0; border-color: rgba(255,255,255,0.05)"><p class="subtle"><i class="fa-solid fa-history"></i> Histórico: 4 cursos concluídos, 80% de precisão. (US 3)</p>` : ''}
        </form>`;
        
    openModal(title, content, saveUser, 'Salvar Usuário');
}

function saveUser() {
    const form = $("#userForm");
    const data = Object.fromEntries(new FormData(form).entries());
    
    if(!data.name || !data.email || !data.role) { // US 3: Dados obrigatórios
        showToast('Erro: Nome, Email e Permissão são obrigatórios.', 'error');
        return;
    }
    
    if(data.id) {
        // Editar informações e permissões (US 3)
        const index = store.users.findIndex(u => u.id === data.id);
        if(index !== -1) {
            store.users[index] = {...store.users[index], ...data};
            // Mock redefinição de senha
            if(data.password) pushLog('action', `Senha do usuário "${data.name}" redefinida. (US 3)`);
        }
        pushLog('update', `Usuário "${data.name}" atualizado.`);
        showToast('Usuário atualizado!');
    } else {
        // Criar novo perfil de usuário (US 3)
        const newUser = {
            id: ID(),
            name: data.name,
            email: data.email,
            status: 'active',
            role: data.role,
            created_at: new Date().toISOString()
        };
        store.users.push(newUser);
        pushLog('create', `Novo usuário "${newUser.name}" criado.`);
        showToast('Novo usuário criado!');
    }
    
    save('users');
    renderUsers();
    closeModal();
}

function toggleUserStatus(userId) {
    const user = store.users.find(u => u.id === userId);
    if (user) {
        const isBlocked = user.status === 'blocked';
        const newStatus = isBlocked ? 'active' : 'blocked';
        const action = isBlocked ? 'desbloquear' : 'bloquear';

        if(confirm(`Tem certeza que deseja ${action} o usuário ${user.name}? (US 3 - Exigir confirmação)`)) {
            user.status = newStatus;
            save('users');
            renderUsers();
            pushLog('action', `Usuário "${user.name}" ${action}do.`);
            showToast(`Usuário ${action}do!`);
        }
    }
}

function banUser(userId) {
    const user = store.users.find(u => u.id === userId);
    if (user) {
        if(confirm(`ATENÇÃO! Tem certeza que deseja BANIR PERMANENTEMENTE o usuário ${user.name}? Esta ação não pode ser desfeita. (US 3 - Exigir confirmação)`)) {
            user.status = 'banned';
            save('users');
            renderUsers();
            pushLog('action', `Usuário "${user.name}" BANIDO. (US 3)`);
            showToast('Usuário banido permanentemente!', 'error');
        }
    }
}


/* ================================
   4. Gerenciar o Sistema (US 4)
================================= */
function renderSystem() {
    // US 4: Exibir status geral de funcionamento
    const statusText = systemConfig.maintenanceMode ? 'Em Manutenção' : 'Operacional';
    const statusIcon = systemConfig.maintenanceMode ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-check-circle';
    const statusColor = systemConfig.maintenanceMode ? 'var(--warn)' : 'var(--success)';

    $("#system-status").innerHTML = `<i class="${statusIcon}" style="color:${statusColor}"></i> <strong style="color:${statusColor}">${statusText}</strong>`;
    
    // US 4: Carregar config
    const cfgMaintenance = $("#cfg-maintenance");
    if (cfgMaintenance) cfgMaintenance.checked = systemConfig.maintenanceMode;
    
    // US 4: Exibir logs
    renderLogs();
}

function saveSystemConfig() {
    systemConfig.maintenanceMode = $("#cfg-maintenance").checked;
    saveSysConfig(); // US 4: Aplicar e salvar alterações de configurações
    pushLog('config', `Configurações de sistema salvas. Manutenção: ${systemConfig.maintenanceMode ? 'ON' : 'OFF'} (US 4)`);
    renderSystem();
    showToast('Configurações salvas!');
}

function runMaintenance() {
    const btn = $("#btn-run-maintenance");
    setLoading(btn, true);
    setTimeout(() => {
        setLoading(btn, false);
        systemConfig.lastMaintenance = new Date().toISOString();
        saveSysConfig();
        pushLog('system', 'Manutenção executada. Servidores atualizados (US 4).');
        renderSystem();
        showToast('Manutenção concluída!', 'info');
    }, 2000);
}


/* ================================
   Inicialização e Event Listeners (FIX: Garante que o DOM está pronto)
================================= */
document.addEventListener('DOMContentLoaded', () => {

    // 1. Inicialização da Navegação
    const navItems = $$(".nav-menu li");
    navItems.forEach(item => {
      item.addEventListener("click", () => {
        navItems.forEach(i => i.classList.remove("active"));
        item.classList.add("active");

        const route = item.dataset.route;
        $$(".view").forEach(v => {
          v.classList.toggle("active", v.id === `view-${route}`);
        });
        
        // Trigger render function for the view
        if (route === 'dashboard') renderDashboard();
        if (route === 'courses') renderCourses();
        if (route === 'challenges') renderChallenges();
        if (route === 'users') renderUsers();
        if (route === 'system') renderSystem();
      });
    });

    // 2. Event Listeners Globais
    const closeModalBtn = $("#close-modal");
    if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
    const modalBackdrop = $("#modal-backdrop");
    if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);
    const toggleNavBtn = $("#btn-toggle-nav");
    if (toggleNavBtn) toggleNavBtn.addEventListener("click", () => {
        $(".sidebar").classList.toggle("collapsed");
    });

    // KPI Clicável
    $$(".kpi-card").forEach(card => {
        card.addEventListener("click", () => {
            const route = card.dataset.route;
            $(`.nav-menu li[data-route="${route}"]`).click();
        });
    });

    // 3. Event Listeners por View (CRUD e Sistema)
    const filterCourse = $("#filter-course");
    if(filterCourse) filterCourse.addEventListener("input", (e) => renderCourses(e.target.value));
    const btnNewCourse = $("#btn-new-course");
    if(btnNewCourse) btnNewCourse.addEventListener("click", () => openCourseModal());

    const filterChallenge = $("#filter-challenge");
    if(filterChallenge) filterChallenge.addEventListener("input", (e) => renderChallenges(e.target.value));
    const btnNewChallenge = $("#btn-new-challenge");
    if(btnNewChallenge) btnNewChallenge.addEventListener("click", () => openChallengeModal());

    const filterUser = $("#filter-user");
    if(filterUser) filterUser.addEventListener("input", (e) => renderUsers(e.target.value));
    const btnNewUser = $("#btn-new-user");
    if(btnNewUser) btnNewUser.addEventListener("click", () => openUserModal());

    const btnSaveConfig = $("#btn-save-config");
    if(btnSaveConfig) btnSaveConfig.addEventListener("click", saveSystemConfig);
    const btnRunMaintenance = $("#btn-run-maintenance");
    if(btnRunMaintenance) btnRunMaintenance.addEventListener("click", runMaintenance);

    const refreshData = $("#refresh-data");
    if(refreshData) refreshData.addEventListener("click", () => {
      renderDashboard();
      renderCourses();
      renderChallenges();
      renderUsers();
      renderSystem();
      showToast("Dados atualizados!");
    });

    const refreshChart = $("#refresh-chart");
    if(refreshChart) refreshChart.addEventListener("click", () => {
      renderDashboard(); // US 5: Atualizar dados em tempo real (simulado)
      showToast("Métricas atualizadas!");
    });
    
    const downloadReport = $("#download-report");
    if(downloadReport) downloadReport.addEventListener("click", () => {
      let csv = 'curso,inscricoes,publicado,created_at\n';
      store.courses.forEach(c => {
        csv += `"${c.title.replace(/"/g,'""')}",${c.enrollments||0},${c.published},${c.created_at}\n`;
      });
      const blob = new Blob([csv], {type: "text/csv"});
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `relatorio_cursos_${new Date().toISOString().slice(0,10)}.csv`;
      link.click();
      pushLog('info', 'Relatório de cursos exportado (CSV).');
      showToast("Relatório de cursos exportado (US 1, US 5)!");
    });

    // 4. Chamar as funções iniciais no carregamento (Renderização inicial)
    // Clicar no primeiro item do menu para carregar a dashboard (Visão Geral)
    const activeNavItem = $(".nav-menu li.active");
    if (activeNavItem) {
        // Simula o clique para renderizar o conteúdo da dashboard imediatamente.
        activeNavItem.click();
    } else {
        renderDashboard(); // Fallback se não houver item ativo
        renderCourses();
        renderChallenges();
        renderUsers();
        renderSystem();
    }
});