// Variables globales
const API_BASE_URL = 'http://localhost:3000/api'; // Cambia esto por tu URL de producción
let equipos = [];
let mantenimientos = [];
let reportes = [];
let chartInstance = null;

// Elementos del DOM
const sectionTitle = document.getElementById('section-title');
const navItems = document.querySelectorAll('.nav-item');
const contentSections = document.querySelectorAll('.content-section');
const modals = document.querySelectorAll('.modal');
const closeButtons = document.querySelectorAll('.close');

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initModals();
    initButtons();
    initForms();
    
    // Cargar datos iniciales
    loadDashboardData();
});

// Navegación
function initNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const sectionId = this.getAttribute('data-section');
            
            // Actualizar navegación activa
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            // Mostrar sección correspondiente
            contentSections.forEach(section => {
                section.classList.remove('active');
                if (section.id === `${sectionId}-section`) {
                    section.classList.add('active');
                    sectionTitle.textContent = getSectionTitle(sectionId);
                    
                    // Cargar datos de la sección
                    switch(sectionId) {
                        case 'equipos':
                            loadEquipos();
                            break;
                        case 'mantenimientos':
                            loadMantenimientos();
                            break;
                        case 'reportes':
                            loadReportes();
                            break;
                    }
                }
            });
        });
    });
}

function getSectionTitle(sectionId) {
    const titles = {
        'dashboard': 'Dashboard',
        'equipos': 'Gestión de Equipos',
        'mantenimientos': 'Gestión de Mantenimientos',
        'reportes': 'Gestión de Reportes'
    };
    return titles[sectionId] || 'Dashboard';
}

// Modales
function initModals() {
    // Botones para abrir modales
    document.getElementById('new-equipo-btn').addEventListener('click', () => openModal('equipo'));
    document.getElementById('add-equipo').addEventListener('click', () => openModal('equipo'));
    document.getElementById('add-mantenimiento').addEventListener('click', () => openModal('mantenimiento'));
    document.getElementById('add-reporte').addEventListener('click', () => openModal('reporte'));
    
    // Cerrar modales
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modal = this.closest('.modal');
            modal.classList.remove('active');
        });
    });
    
    // Cerrar modal al hacer clic fuera
    modals.forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });
}

function openModal(modalType, data = null) {
    const modal = document.getElementById(`modal-${modalType}`);
    const title = modal.querySelector('h3');
    
    switch(modalType) {
        case 'equipo':
            title.textContent = data ? 'Editar Equipo' : 'Nuevo Equipo';
            if (data) {
                document.getElementById('equipo-id').value = data.id;
                document.getElementById('nombre').value = data.nombre;
                document.getElementById('tipo').value = data.tipo;
                document.getElementById('ubicacion').value = data.ubicacion;
                document.getElementById('estado').value = data.estado;
                document.getElementById('descripcion').value = data.descripcion || '';
            } else {
                document.getElementById('equipo-form').reset();
            }
            break;
            
        case 'mantenimiento':
            title.textContent = data ? 'Editar Mantenimiento' : 'Nuevo Mantenimiento';
            loadEquiposForSelect('equipo-select');
            if (data) {
                document.getElementById('mantenimiento-id').value = data.id;
                document.getElementById('equipo-select').value = data.equipoId;
                document.getElementById('tipo-mantenimiento').value = data.tipo;
                document.getElementById('tecnico').value = data.tecnico;
                document.getElementById('fecha-programada').value = data.fechaProgramada;
                document.getElementById('descripcion-mantenimiento').value = data.descripcion;
            } else {
                document.getElementById('mantenimiento-form').reset();
            }
            break;
            
        case 'reporte':
            title.textContent = data ? 'Editar Reporte' : 'Nuevo Reporte';
            loadEquiposForSelect('equipo-reporte');
            if (data) {
                document.getElementById('reporte-id').value = data.id;
                document.getElementById('equipo-reporte').value = data.equipoId;
                document.getElementById('tipo-reporte').value = data.tipo;
                document.getElementById('prioridad').value = data.prioridad;
                document.getElementById('descripcion-reporte').value = data.descripcion;
            } else {
                document.getElementById('reporte-form').reset();
            }
            break;
    }
    
    modal.classList.add('active');
}

// Botones
function initButtons() {
    // Botones de refresh
    document.getElementById('refresh-equipos').addEventListener('click', loadEquipos);
    document.getElementById('refresh-mantenimientos').addEventListener('click', loadMantenimientos);
    document.getElementById('refresh-reportes').addEventListener('click', loadReportes);
    
    // Tabs de mantenimientos
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            loadMantenimientos(this.getAttribute('data-tab'));
        });
    });
}

// Formularios
function initForms() {
    // Formulario de equipo
    document.getElementById('equipo-form').addEventListener('submit', function(e) {
        e.preventDefault();
        saveEquipo();
    });
    
    // Formulario de mantenimiento
    document.getElementById('mantenimiento-form').addEventListener('submit', function(e) {
        e.preventDefault();
        saveMantenimiento();
    });
    
    // Formulario de reporte
    document.getElementById('reporte-form').addEventListener('submit', function(e) {
        e.preventDefault();
        saveReporte();
    });
}

// Funciones de API
async function fetchData(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Error en la respuesta del servidor');
        return await response.json();
    } catch (error) {
        console.error('Error fetching data:', error);
        showNotification('Error al cargar los datos', 'error');
        return null;
    }
}

async function postData(url, data) {
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (error) {
        console.error('Error posting data:', error);
        showNotification('Error al guardar los datos', 'error');
        return null;
    }
}

async function putData(url, data) {
    try {
        const response = await fetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (error) {
        console.error('Error updating data:', error);
        showNotification('Error al actualizar los datos', 'error');
        return null;
    }
}

async function deleteData(url) {
    try {
        const response = await fetch(url, {
            method: 'DELETE'
        });
        return await response.json();
    } catch (error) {
        console.error('Error deleting data:', error);
        showNotification('Error al eliminar los datos', 'error');
        return null;
    }
}

// Dashboard
async function loadDashboardData() {
    // Cargar estadísticas
    const equiposData = await fetchData(`${API_BASE_URL}/equipos`);
    if (equiposData) {
        document.getElementById('total-equipos').textContent = equiposData.length;
        const criticos = equiposData.filter(e => e.estado === 'critico').length;
        document.getElementById('equipos-criticos').textContent = criticos;
    }
    
    const mantenimientosData = await fetchData(`${API_BASE_URL}/mantenimientos/estado/pendientes`);
    if (mantenimientosData) {
        document.getElementById('mantenimientos-pendientes').textContent = mantenimientosData.length;
    }
    
    const reportesData = await fetchData(`${API_BASE_URL}/reportes`);
    if (reportesData) {
        document.getElementById('reportes-totales').textContent = reportesData.length;
    }
    
    // Cargar gráfico
    loadEquiposChart();
    
    // Cargar mantenimientos recientes
    loadRecentMantenimientos();
}

function loadEquiposChart() {
    const ctx = document.getElementById('equipos-chart').getContext('2d');
    
    if (chartInstance) {
        chartInstance.destroy();
    }
    
    // Datos de ejemplo
    chartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Activos', 'Inactivos', 'En Mantenimiento'],
            datasets: [{
                data: [12, 3, 5],
                backgroundColor: [
                    '#4CAF50',
                    '#F44336',
                    '#FF9800'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                }
            }
        }
    });
}

async function loadRecentMantenimientos() {
    const mantenimientos = await fetchData(`${API_BASE_URL}/mantenimientos`);
    if (mantenimientos) {
        const recentList = document.getElementById('recent-mantenimientos');
        recentList.innerHTML = '';
        
        mantenimientos.slice(0, 5).forEach(mant => {
            const item = document.createElement('div');
            item.className = 'recent-item';
            item.innerHTML = `
                <div class="recent-item-header">
                    <strong>${mant.equipoNombre || 'Equipo'}</strong>
                    <span class="badge ${mant.estado === 'completado' ? 'estado-activo' : 'estado-mantenimiento'}">
                        ${mant.estado}
                    </span>
                </div>
                <div class="recent-item-body">
                    <p>${mant.descripcion?.substring(0, 50)}...</p>
                    <small>${mant.fechaProgramada} - ${mant.tecnico}</small>
                </div>
            `;
            recentList.appendChild(item);
        });
    }
}

// Equipos
async function loadEquipos() {
    const equiposData = await fetchData(`${API_BASE_URL}/equipos`);
    if (equiposData) {
        equipos = equiposData;
        renderEquiposTable(equipos);
    }
}

function renderEquiposTable(data) {
    const tbody = document.querySelector('#equipos-table tbody');
    tbody.innerHTML = '';
    
    data.forEach(equipo => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${equipo.id}</td>
            <td>${equipo.nombre}</td>
            <td>${equipo.tipo}</td>
            <td>${equipo.ubicacion}</td>
            <td><span class="estado-badge estado-${equipo.estado}">${equipo.estado}</span></td>
            <td>${equipo.ultimoMantenimiento || 'N/A'}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn action-btn-view" onclick="viewEquipo(${equipo.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn action-btn-edit" onclick="editEquipo(${equipo.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn action-btn-delete" onclick="deleteEquipo(${equipo.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function saveEquipo() {
    const id = document.getElementById('equipo-id').value;
    const equipoData = {
        nombre: document.getElementById('nombre').value,
        tipo: document.getElementById('tipo').value,
        ubicacion: document.getElementById('ubicacion').value,
        estado: document.getElementById('estado').value,
        descripcion: document.getElementById('descripcion').value
    };
    
    let result;
    if (id) {
        result = await putData(`${API_BASE_URL}/equipos/${id}`, equipoData);
    } else {
        result = await postData(`${API_BASE_URL}/equipos`, equipoData);
    }
    
    if (result) {
        document.getElementById('modal-equipo').classList.remove('active');
        showNotification(id ? 'Equipo actualizado correctamente' : 'Equipo creado correctamente', 'success');
        loadEquipos();
        loadDashboardData();
    }
}

async function editEquipo(id) {
    const equipo = equipos.find(e => e.id == id);
    if (equipo) {
        openModal('equipo', equipo);
    }
}

async function deleteEquipo(id) {
    if (confirm('¿Estás seguro de eliminar este equipo?')) {
        const result = await deleteData(`${API_BASE_URL}/equipos/${id}`);
        if (result) {
            showNotification('Equipo eliminado correctamente', 'success');
            loadEquipos();
            loadDashboardData();
        }
    }
}

async function viewEquipo(id) {
    // Aquí puedes implementar la vista detallada del equipo
    alert(`Vista detallada del equipo ${id}`);
}

// Mantenimientos
async function loadMantenimientos(filter = 'todos') {
    let url = `${API_BASE_URL}/mantenimientos`;
    
    if (filter === 'pendientes') {
        url = `${API_BASE_URL}/mantenimientos/estado/pendientes`;
    }
    
    const mantenimientosData = await fetchData(url);
    if (mantenimientosData) {
        mantenimientos = mantenimientosData;
        renderMantenimientosTable(mantenimientos);
    }
}

function renderMantenimientosTable(data) {
    const tbody = document.querySelector('#mantenimientos-table tbody');
    tbody.innerHTML = '';
    
    data.forEach(mant => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${mant.id}</td>
            <td>${mant.equipoNombre || mant.equipoId}</td>
            <td>${mant.tipo}</td>
            <td>${mant.tecnico}</td>
            <td>${mant.fechaProgramada}</td>
            <td><span class="estado-badge ${mant.estado === 'completado' ? 'estado-activo' : 'estado-mantenimiento'}">${mant.estado}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn action-btn-edit" onclick="editMantenimiento(${mant.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn action-btn-delete" onclick="deleteMantenimiento(${mant.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function loadEquiposForSelect(selectId) {
    const equiposData = await fetchData(`${API_BASE_URL}/equipos`);
    const select = document.getElementById(selectId);
    select.innerHTML = '<option value="">Seleccionar equipo</option>';
    
    if (equiposData) {
        equiposData.forEach(equipo => {
            const option = document.createElement('option');
            option.value = equipo.id;
            option.textContent = `${equipo.nombre} (${equipo.tipo})`;
            select.appendChild(option);
        });
    }
}

async function saveMantenimiento() {
    const id = document.getElementById('mantenimiento-id').value;
    const mantenimientoData = {
        equipoId: document.getElementById('equipo-select').value,
        tipo: document.getElementById('tipo-mantenimiento').value,
        tecnico: document.getElementById('tecnico').value,
        fechaProgramada: document.getElementById('fecha-programada').value,
        descripcion: document.getElementById('descripcion-mantenimiento').value,
        estado: 'pendiente'
    };
    
    let result;
    if (id) {
        result = await putData(`${API_BASE_URL}/mantenimientos/${id}`, mantenimientoData);
    } else {
        result = await postData(`${API_BASE_URL}/mantenimientos`, mantenimientoData);
    }
    
    if (result) {
        document.getElementById('modal-mantenimiento').classList.remove('active');
        showNotification(id ? 'Mantenimiento actualizado correctamente' : 'Mantenimiento creado correctamente', 'success');
        loadMantenimientos();
        loadDashboardData();
    }
}

async function editMantenimiento(id) {
    const mantenimiento = mantenimientos.find(m => m.id == id);
    if (mantenimiento) {
        openModal('mantenimiento', mantenimiento);
    }
}

async function deleteMantenimiento(id) {
    if (confirm('¿Estás seguro de eliminar este mantenimiento?')) {
        const result = await deleteData(`${API_BASE_URL}/mantenimientos/${id}`);
        if (result) {
            showNotification('Mantenimiento eliminado correctamente', 'success');
            loadMantenimientos();
        }
    }
}

// Reportes
async function loadReportes() {
    const reportesData = await fetchData(`${API_BASE_URL}/reportes`);
    if (reportesData) {
        reportes = reportesData;
        renderReportesTable(reportes);
    }
}

function renderReportesTable(data) {
    const tbody = document.querySelector('#reportes-table tbody');
    tbody.innerHTML = '';
    
    data.forEach(reporte => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${reporte.id}</td>
            <td>${reporte.equipoNombre || reporte.equipoId}</td>
            <td>${reporte.tipo}</td>
            <td>${reporte.descripcion?.substring(0, 50)}...</td>
            <td>${reporte.fecha}</td>
            <td><span class="estado-badge ${getPrioridadClass(reporte.prioridad)}">${reporte.prioridad}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn action-btn-view" onclick="viewReporte(${reporte.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn action-btn-edit" onclick="editReporte(${reporte.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn action-btn-delete" onclick="deleteReporte(${reporte.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function getPrioridadClass(prioridad) {
    const classes = {
        'baja': 'estado-activo',
        'media': 'estado-mantenimiento',
        'alta': 'estado-inactivo',
        'critica': 'estado-inactivo'
    };
    return classes[prioridad] || '';
}

async function saveReporte() {
    const id = document.getElementById('reporte-id').value;
    const reporteData = {
        equipoId: document.getElementById('equipo-reporte').value,
        tipo: document.getElementById('tipo-reporte').value,
        prioridad: document.getElementById('prioridad').value,
        descripcion: document.getElementById('descripcion-reporte').value,
        fecha: new Date().toISOString().split('T')[0]
    };
    
    let result;
    if (id) {
        result = await putData(`${API_BASE_URL}/reportes/${id}`, reporteData);
    } else {
        result = await postData(`${API_BASE_URL}/reportes`, reporteData);
    }
    
    if (result) {
        document.getElementById('modal-reporte').classList.remove('active');
        showNotification(id ? 'Reporte actualizado correctamente' : 'Reporte creado correctamente', 'success');
        loadReportes();
        loadDashboardData();
    }
}

async function editReporte(id) {
    const reporte = reportes.find(r => r.id == id);
    if (reporte) {
        openModal('reporte', reporte);
    }
}

async function deleteReporte(id) {
    if (confirm('¿Estás seguro de eliminar este reporte?')) {
        const result = await deleteData(`${API_BASE_URL}/reportes/${id}`);
        if (result) {
            showNotification('Reporte eliminado correctamente', 'success');
            loadReportes();
        }
    }
}

async function viewReporte(id) {
    const reporte = reportes.find(r => r.id == id);
    if (reporte) {
        alert(`Reporte: ${reporte.descripcion}`);
    }
}

// Utilidades
function showNotification(message, type = 'info') {
    // Crear notificación
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Estilos para la notificación
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background-color: ${type === 'success' ? '#4CAF50' : '#F44336'};
        color: white;
        border-radius: 5px;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 1001;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remover después de 3 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Añadir estilos de animación para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);