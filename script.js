const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz7FMD7ojEY-h6SngJvvH9Judj4sfCY6YXYR5MfI5yy7NQdY2Xht5XgyOd045AoMSyiUA/exec';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';
//const SCRIPT_URL = 'TU_URL_DE_APPS_SCRIPT';

let currentFile = null;

// --- Elementos UI ---
const views = document.querySelectorAll('.view');
const navButtons = {
    navDashboard: 'viewDashboard',
    navIngresar: 'viewIngresar',
    navLista: 'viewLista'
};

// --- Cambio de Vistas ---
Object.keys(navButtons).forEach(id => {
    document.getElementById(id).addEventListener('click', () => {
        views.forEach(v => v.classList.add('hidden'));
        document.getElementById(navButtons[id]).classList.remove('hidden');
        if(id === 'navLista') loadData();
        if(id === 'navDashboard') updateDashboard();
    });
});

// --- Lógica de Categorías Dinámicas (Idea.txt) ---
const flujoSelect = document.getElementById('flujo');
const catList = document.getElementById('catList');

const opciones = {
    Gasto: {
        cats: ['Vivienda', 'Alimentacion', 'Transporte', 'Ocio', 'Salud'],
        tipos: ['Necesidad', 'Deseo']
    },
    Ingreso: {
        cats: ['1era Quincena', '2da Quincena', 'Negocios', 'Otros'],
        tipos: ['Ingreso necesario']
    },
    Ahorro: {
        cats: ['Ahorro'],
        tipos: ['Ahorro necesario', 'Ahorro libre']
    }
};

flujoSelect.addEventListener('change', updateFields);

function updateFields() {
    const val = flujoSelect.value;
    const catInput = document.getElementById('categoria');
    const tipoSelect = document.getElementById('tipo_gasto');
    const metodoList = document.getElementById('metodoList');

    // Configuración según Idea.txt
    if (val === 'Gasto') {
        catList.innerHTML = ['Vivienda','Alimentacion','Transporte','Ocio/Salidas','Servicios','Salud','Otros'].map(c => `<option value="${c}">`).join('');
        tipoSelect.innerHTML = '<option value="Necesidad">Necesidad</option><option value="Deseo">Deseo</option>';
        metodoList.innerHTML = '<option value="Efectivo"><option value="Tarjeta"><option value="Transferencia">';
    } else if (val === 'Ingreso') {
        catList.innerHTML = ['1era Quincena','2da Quincena','Indrive','Otros','Negocios'].map(c => `<option value="${c}">`).join('');
        tipoSelect.innerHTML = '<option value="Ingreso necesario">Ingreso necesario</option>';
        metodoList.innerHTML = '<option value="Efectivo"><option value="Tarjeta"><option value="Transferencia">';
    } else if (val === 'Ahorro') {
        catList.innerHTML = '<option value="Ahorro">';
        catInput.value = "Ahorro";
        tipoSelect.innerHTML = '<option value="Ahorro necesario">Ahorro necesario</option><option value="Ahorro libre">Ahorro libre</option>';
        metodoList.innerHTML = '<option value="Efectivo"><option value="Tarjeta">';
    }
}

// --- Manejo de Imagen (Como en script.js original) ---
document.getElementById('foto').addEventListener('change', async (e) => {
    currentFile = e.target.files[0];
    if (currentFile) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            document.getElementById('preview').innerHTML = `<img src="${ev.target.result}" class="h-32 rounded-lg shadow-sm">`;
        };
        reader.readAsDataURL(currentFile);
    }
});

// --- Envío de Datos (Lógica Robusta de Apps Script.txt) ---
document.getElementById('moneyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnGuardar');
    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
        let base64Image = "";
        if (currentFile) {
            const compressedBlob = await compressImage(currentFile);
            base64Image = await blobToBase64(compressedBlob);
        }

        const formData = new URLSearchParams();
        formData.append('FECHA', document.getElementById('fecha').value);
        formData.append('CONCEPTO', document.getElementById('concepto').value);
        formData.append('MONTO', document.getElementById('monto').value);
        formData.append('CATEGORIA', document.getElementById('categoria').value);
        formData.append('METODO_PAGO', document.getElementById('metodo_pago').value); // Nuevo campo
        formData.append('TIPO_GASTO', document.getElementById('tipo_gasto').value);   // Nuevo campo
        formData.append('FLUJO', flujoSelect.value);
        formData.append('FOTO_BASE64', base64Image);

        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            body: formData,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });

        const result = await response.json();
        if (result.success) {
            alert('¡Guardado correctamente!');
            e.target.reset();
            document.getElementById('preview').innerHTML = '';
        }
    } catch (error) {
        console.error(error);
        alert('Error al guardar. Revisa la consola.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Guardar Registro';
    }
});

// --- Variables Globales para Caché ---
let datosCache = [];

// --- Función Principal de Carga (Invocada por el Nav) ---
async function loadData() {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '<tr><td colspan="5" class="text-center py-4">Cargando datos...</td></tr>';
    
    try {
        const resp = await fetch(`${SCRIPT_URL}?accion=obtenerDatos`);
        const result = await resp.json(); //[cite: 27, 40]
        
        if (result.success) {
            datosCache = result.datos; //[cite: 40]
            llenarSelectCategorias(datosCache);
            aplicarFiltros(); // Render inicial
            updateDashboard(); // <--- Llamada añadida para actualizar métricas al cargar
        }
    } catch (error) {
        console.error("Error cargando datos:", error);
        tableBody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-red-500">Error al conectar con el servidor.</td></tr>';
    }

}
// Asegúrate que tu función en Apps Script se vea así:
function obtenerDatos() {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    const data = sheet.getDataRange().getDisplayValues();
    const headers = data[0];
    const rows = data.slice(1);
    const registros = rows.map(r => {
        let obj = {};
        headers.forEach((h, i) => {
        // Normaliza el nombre: quita espacios, tildes y lo pone en mayúsculas
        let key = h.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ /g, "_");
        obj[key] = r[i];
        });
        return obj;
    });
    return ContentService.createTextOutput(JSON.stringify({ "success": true, "datos": registros }))
        .setMimeType(ContentService.MimeType.JSON);
}
// --- Lógica de Filtros en Tiempo Real ---
const inputsFiltro = ['filterConcepto', 'filterMes', 'filterCategoria', 'filterMetodo', 'filterFlujo'];
inputsFiltro.forEach(id => {
    document.getElementById(id).addEventListener('input', aplicarFiltros);
});

// --- Eventos de Botones ---
document.getElementById('btnBuscar').addEventListener('click', aplicarFiltros);

document.getElementById('btnLimpiar').addEventListener('click', () => {
    document.getElementById('filterConcepto').value = '';
    document.getElementById('filterMes').value = '';
    document.getElementById('filterCategoria').value = '';
    document.getElementById('filterMetodo').value = '';
    document.getElementById('filterFlujo').value = '';
    aplicarFiltros(); // Recarga la tabla completa
});
// --- Lógica de Filtros Robusta ---
function aplicarFiltros() {
    const qConcepto = document.getElementById('filterConcepto').value.toLowerCase().trim();
    const qMes = document.getElementById('filterMes').value; // Formato "YYYY-MM"
    const qCat = document.getElementById('filterCategoria').value;
    const qFlujo = document.getElementById('filterFlujo').value;
    const queryMetodo = document.getElementById('filterMetodo').value;

    const filtrados = datosCache.filter(item => {
        // 1. Normalización de Concepto [cite: 30, 39]
        const concepto = (item["CONCEPTO/DESCRIPCIÓN"] || item["CONCEPTO"] || "").toLowerCase();
        const matchConcepto = concepto.includes(qConcepto);
        const metodo = item["MÉTODO_DE_PAGO"] || "";

        // 2. Normalización de Fecha (Maneja YYYY-MM-DD o DD/MM/YYYY) [cite: 35]
        let matchMes = true;
        if (qMes) {
            const fechaValor = item["FECHA"] || "";
            let mesItem = "";
            
            if (fechaValor.includes('-')) { // Formato YYYY-MM-DD
                mesItem = fechaValor.substring(0, 7); 
            } else if (fechaValor.includes('/')) { // Formato DD/MM/YYYY
                const p = fechaValor.split('/');
                mesItem = `${p[2]}-${p[1].padStart(2, '0')}`;
            }
            matchMes = (mesItem === qMes);
        }

        // 3. Otros filtros [cite: 31, 32]
        const matchCat = !qCat || (item["CATEGORÍA"] || item["CATEGORIA"]) === qCat;
        const matchFlujo = !qFlujo || (item["AHORROGASTOINGRESO"] || item["FLUJO"]) === qFlujo;
        const matchMetodo = !queryMetodo || metodo === queryMetodo;
        return matchConcepto && matchMes && matchCat && matchMetodo && matchFlujo;
    });

    renderTabla(filtrados);
}
// --- Renderizado de Tabla con Nombres de Campos Correctos ---
function renderTabla(datos) {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';

    if (datos.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-gray-400">No se encontraron registros.</td></tr>';
        return;
    }

    datos.forEach(item => {
        const row = document.createElement('tr');
        row.className = "border-b hover:bg-gray-50 transition-colors";
        
        const flujo = item["AHORROGASTOINGRESO"] || "";
        const colorMonto = flujo === 'Ingreso' ? 'text-green-600' : 
                        flujo === 'Ahorro' ? 'text-blue-600' : 'text-red-600';

        row.innerHTML = `
            <td class="px-4 py-3 whitespace-nowrap text-gray-600">${item["FECHA"] || ''}</td>
            <td class="px-4 py-3 font-medium text-gray-800">${item["CONCEPTO/DESCRIPCIÓN"] || ''}</td>
            <td class="px-4 py-3 font-bold ${colorMonto}">Q${parseFloat(item["MONTO"] || 0).toFixed(2)}</td>
            <td class="px-4 py-3">
                <div class="text-[10px] text-gray-400 uppercase leading-none">${item["CATEGORÍA"] || ''}</div>
                <div class="text-xs text-gray-500 font-semibold">${item["MÉTODO_DE_PAGO"] || ''}</div>
            </td>
            <td class="px-4 py-3 text-center">
                ${item["IMAGEN"] && item["IMAGEN"].startsWith('http') ? 
                    `<a href="${item["IMAGEN"]}" target="_blank" class="inline-flex items-center px-2 py-1 bg-indigo-100 text-indigo-700 rounded-md hover:bg-indigo-200 transition">
                        <span class="text-lg">🖼️</span> Ver
                    </a>` : '<span class="text-gray-300">-</span>'}
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// --- Utilidad para llenar categorías únicas ---
function llenarSelectCategorias(datos) {
    const select = document.getElementById('filterCategoria');
    const categorias = [...new Set(datos.map(item => item["CATEGORÍA"]).filter(c => c))];
    select.innerHTML = '<option value="">Todas las categorías</option>' + 
        categorias.map(c => `<option value="${c}">${c}</option>`).join('');
}


// --- Utilidades de imagen ---
async function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (e) => {
            const img = new Image();
            img.src = e.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800;
                let width = img.width, height = img.height;
                if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
                canvas.width = width; canvas.height = height;
                canvas.getContext('2d').drawImage(img, 0, 0, width, height);
                canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.7);
            };
        };
    });
}

// --- Variables para el control de la gráfica ---
let miGrafica = null;

/**
 * Función principal para actualizar el Dashboard
 * Calcula totales y genera la gráfica basada en los datos actuales
 */
// --- Nuevos Eventos para Dashboard ---
document.getElementById('dashFilterMes').addEventListener('change', updateDashboard);
document.getElementById('btnUpdateDash').addEventListener('click', loadData);

// Modifica la función updateDashboard existente con esta lógica:
function updateDashboard() {
    if (!datosCache || datosCache.length === 0) return;

    const qMes = document.getElementById('dashFilterMes').value;

    let totalIngresos = 0, totalGastos = 0, totalAhorros = 0;
    
    // Contadores para métodos de pago
    let m_tarjeta = { monto: 0, cant: 0 };
    let m_transf = { monto: 0, cant: 0 };
    let m_efectivo = { monto: 0, cant: 0 };
    
    // Contadores para tipos de gasto
    let t_necesidad = { monto: 0, cant: 0 };
    let t_deseo = { monto: 0, cant: 0 };

    // Filtrar datos por mes si hay uno seleccionado
    const datosFiltrados = datosCache.filter(item => {
        if (!qMes) return true;
        const fechaValor = item["FECHA"] || "";
        let mesItem = "";
        if (fechaValor.includes('-')) mesItem = fechaValor.substring(0, 7); 
        else if (fechaValor.includes('/')) {
            const p = fechaValor.split('/');
            mesItem = `${p[2]}-${p[1].padStart(2, '0')}`;
        }
        return mesItem === qMes;
    });

    datosFiltrados.forEach(item => {
        const monto = parseFloat(item["MONTO"] || 0);
        const flujo = item["AHORROGASTOINGRESO"] || item["FLUJO"] || "";
        const metodo = (item["MÉTODO_DE_PAGO"] || "").toLowerCase();
        const tipo = (item["TIPO_DE_GASTO"] || item["TIPO_GASTO"] || "").toLowerCase();

        if (flujo === 'Ingreso') totalIngresos += monto;
        else if (flujo === 'Ahorro') totalAhorros += monto;
        else if (flujo === 'Gasto') {
            totalGastos += monto;
            
            // Lógica Métodos de Pago
            if (metodo.includes('tarjeta')) { m_tarjeta.monto += monto; m_tarjeta.cant++; }
            else if (metodo.includes('transferencia')) { m_transf.monto += monto; m_transf.cant++; }
            else if (metodo.includes('efectivo')) { m_efectivo.monto += monto; m_efectivo.cant++; }

            // Lógica Tipos de Gasto
            if (tipo.includes('necesidad')) { t_necesidad.monto += monto; t_necesidad.cant++; }
            else if (tipo.includes('deseo')) { t_deseo.monto += monto; t_deseo.cant++; }
        }
    });

    // Actualizar UI de Totales
    const fmt = (n) => `Q${n.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
    document.getElementById('sumIngresos').textContent = fmt(totalIngresos);
    document.getElementById('sumGastos').textContent = fmt(totalGastos);
    document.getElementById('sumAhorros').textContent = fmt(totalAhorros);
    document.getElementById('sumReal').textContent = fmt(totalIngresos - totalGastos - totalAhorros);

    // Actualizar UI de Métodos
    document.getElementById('statTarjeta').textContent = `${fmt(m_tarjeta.monto)} (${m_tarjeta.cant})`;
    document.getElementById('statTransf').textContent = `${fmt(m_transf.monto)} (${m_transf.cant})`;
    document.getElementById('statEfectivo').textContent = `${fmt(m_efectivo.monto)} (${m_efectivo.cant})`;

    // Actualizar UI de Prioridades
    document.getElementById('statNecesidad').textContent = `${fmt(t_necesidad.monto)} (${t_necesidad.cant})`;
    document.getElementById('statDeseo').textContent = `${fmt(t_deseo.monto)} (${t_deseo.cant})`;

    // Renderizar gráfica con los datos filtrados
    renderizarGraficaCategorias(datosFiltrados);
}

// Modificamos ligeramente renderizarGraficaCategorias para que acepte datos filtrados:
function renderizarGraficaCategorias(datosParaGraficar) {
    const ctx = document.getElementById('chartCategorias').getContext('2d');
    const gastosPorCat = {};
    
    datosParaGraficar.filter(item => (item["AHORROGASTOINGRESO"] || item["FLUJO"]) === 'Gasto').forEach(item => {
        const cat = item["CATEGORÍA"] || item["CATEGORIA"] || "Sin Categoría";
        const monto = parseFloat(item["MONTO"] || 0);
        gastosPorCat[cat] = (gastosPorCat[cat] || 0) + monto;
    });

    if (miGrafica) miGrafica.destroy();

    miGrafica = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(gastosPorCat),
            datasets: [{
                label: 'Gastos por Categoría',
                data: Object.values(gastosPorCat),
                backgroundColor: 'rgba(79, 70, 229, 0.6)',
                borderColor: 'rgba(79, 70, 229, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}

function blobToBase64(blob) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
    });
}

// // Inicializar fecha
// document.getElementById('fecha').valueAsDate = new Date();
// updateFields();
// Inicialización automática al cargar la página
window.addEventListener('load', () => {
    // Establecer el mes actual en el filtro del dashboard por defecto
    const ahora = new Date();
    const mesActual = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
    document.getElementById('dashFilterMes').value = mesActual;
    loadData(); // Carga datos inmediatamente al abrir la app
});