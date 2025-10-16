// =================================================================================================
// ARCHIVO: script.js
// FUNCIÓN: Lógica principal del Tablero Web EcoSTEM (Persistencia, I18N, Datos, Gráficos, Exportación)
// =================================================================================================

// =============================
// I. CONFIGURACIÓN E I18N
// =============================

// Diccionario de Traducciones
const I18N = {
    es: {
        title: "EcoSTEM",
        subtitle: "Registro y Análisis de Residuos Escolares",
        badge: "Módulo STEM",
        toggleTheme: "Tema: Oscuro",
        quickEntry: "Registro Rápido",
        date: "Fecha",
        group: "Grupo/Curso",
        category: "Categoría",
        amount: "Cantidad (unidades)",
        recyclable: "Reciclable",
        organic: "Orgánico",
        nonrecyclable: "No reciclable",
        hazardous: "Peligroso",
        add: "Agregar",
        import: "Importar CSV/JSON",
        tplCsv: "Descargar Plantilla CSV",
        exportCsv: "Exportar CSV",
        exportXlsx: "Exportar XLSX",
        exportPdf: "Exportar PDF",
        wipe: "Borrar Todo",
        stats: {
            records: "Total de Registros",
            units: "Unidades Totales",
            top: "Categoría Dominante",
            groups: "Grupos Participantes"
        },
        viz: "Visualizaciones Dinámicas",
        dlBar: "Descargar Barras (PNG)",
        dlPie: "Descargar Torta (PNG)",
        vizNote: "Gráficos actualizados en tiempo real al agregar/eliminar datos.",
        footer: "EcoSTEM | Proyecto de Módulo STEM | Licencia MIT. ¡Replica, mejora y comparte!",
        branding: "Identidad Visual (Branding)",
        brandingNote: "Coloca logo_institucion.png y foto_equipo.png en la raíz del proyecto para que aparezcan automáticamente. Usa los botones para cargar imágenes locales (solo se guardan en tu navegador).",
        resetLogo: "Restablecer Logo",
        resetPhoto: "Restablecer Foto",
        sounds: "Sonidos",
        soundsOn: "Sonidos: ON",
        soundsOff: "Sonidos: OFF"
    },
    en: {
        title: "EcoSTEM",
        subtitle: "School Waste Tracking and Analysis",
        badge: "STEM Module",
        toggleTheme: "Theme: Dark",
        quickEntry: "Quick Entry",
        date: "Date",
        group: "Group/Class",
        category: "Category",
        amount: "Amount (units)",
        recyclable: "Recyclable",
        organic: "Organic",
        nonrecyclable: "Non-Recyclable",
        hazardous: "Hazardous",
        add: "Add",
        import: "Import CSV/JSON",
        tplCsv: "Download CSV Template",
        exportCsv: "Export CSV",
        exportXlsx: "Export XLSX",
        exportPdf: "Export PDF",
        wipe: "Wipe All Data",
        stats: {
            records: "Total Records",
            units: "Total Units",
            top: "Dominant Category",
            groups: "Participating Groups"
        },
        viz: "Dynamic Visualizations",
        dlBar: "Download Bar (PNG)",
        dlPie: "Download Pie (PNG)",
        vizNote: "Charts updated in real-time when adding/deleting data.",
        footer: "EcoSTEM | STEM Module Project | MIT License. Fork, improve, and share!",
        branding: "Visual Identity (Branding)",
        brandingNote: "Place logo_institucion.png and foto_equipo.png in the project root to display automatically. Use the buttons to upload local images (only saved in your browser).",
        resetLogo: "Reset Logo",
        resetPhoto: "Reset Photo",
        sounds: "Sounds",
        soundsOn: "Sounds: ON",
        soundsOff: "Sounds: OFF"
    }
};

// =============================
// II. ESTADO GLOBAL Y PERSISTENCIA
// =============================

let appState = {
    data: [],
    theme: localStorage.getItem('theme') || 'light', // 'light' o 'dark'
    lang: localStorage.getItem('lang') || 'es',      // 'es' o 'en'
    soundOn: localStorage.getItem('soundOn') === 'true' || true, // Sonidos ON por defecto
    logoBase64: localStorage.getItem('logoBase64') || null,
    photoBase64: localStorage.getItem('photoBase64') || null
};

// Datos de semilla para el primer arranque
const SEED_DATA = [
    { date: "2025-10-10", group: "7A", category: "Reciclable", amount: 32 },
    { date: "2025-10-10", group: "7A", category: "Orgánico", amount: 15 },
    { date: "2025-10-10", group: "7B", category: "No reciclable", amount: 8 },
    { date: "2025-10-11", group: "7B", category: "Reciclable", amount: 21 },
    { date: "2025-10-11", group: "7C", category: "Peligroso", amount: 2 },
    { date: "2025-10-12", group: "7C", category: "Orgánico", amount: 25 },
];

/** Carga los datos desde localStorage o usa los datos de semilla. */
function loadData() {
    const storedData = localStorage.getItem('ecoSTEMData');
    if (storedData) {
        appState.data = JSON.parse(storedData);
    } else {
        // Sembrar datos por primera vez
        appState.data = SEED_DATA;
        saveData();
    }
}

/** Guarda los datos actuales en localStorage. */
function saveData() {
    localStorage.setItem('ecoSTEMData', JSON.stringify(appState.data));
}

// =============================
// III. UTILIDADES Y UX
// =============================

/**
 * Aplica el diccionario I18N a todos los elementos con data-i18n.
 * @param {string} lang - 'es' o 'en'
 */
function applyI18N(lang = appState.lang) {
    const dict = I18N[lang] || I18N.es;

    // Elementos con data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        let value = key.split('.').reduce((o, i) => o[i], dict);

        if (el.tagName === 'INPUT' && el.hasAttribute('placeholder')) {
            el.placeholder = value;
        } else if (el.tagName === 'OPTION') {
             // Solo actualiza si tiene data-i18n (para opciones de categoría)
            el.textContent = value;
        } else {
            el.textContent = value;
        }
    });

    // Actualizar el texto del botón de tema y sonido
    updateThemeToggleText();
    updateSoundToggleText();
    
    // Si los gráficos existen, redibujar con nuevas leyendas
    if (window.barChartInstance && window.pieChartInstance) {
        updateCharts();
    }

    // Actualizar la tabla si es necesario (ej: encabezados de columna)
    renderTable();

    // Persistir el idioma
    localStorage.setItem('lang', lang);
    appState.lang = lang;
}

/**
 * Alterna el tema (claro/oscuro) y actualiza localStorage.
 */
function toggleTheme() {
    appState.theme = appState.theme === 'light' ? 'dark' : 'light';
    document.body.classList.toggle('dark-mode', appState.theme === 'dark');
    localStorage.setItem('theme', appState.theme);

    updateThemeToggleText();

    // Redibujar gráficos para aplicar nuevo color de texto/ejes
    if (window.barChartInstance && window.pieChartInstance) {
        updateCharts();
    }
}

/** Actualiza el texto del botón de tema según el idioma y estado. */
function updateThemeToggleText() {
    const themeToggle = document.getElementById('themeToggle');
    const currentDict = I18N[appState.lang];
    if (appState.theme === 'dark') {
        themeToggle.textContent = currentDict.toggleTheme.replace('Oscuro', 'Claro').replace('Dark', 'Light');
    } else {
        themeToggle.textContent = currentDict.toggleTheme.replace('Claro', 'Oscuro').replace('Light', 'Dark');
    }
}

/** Alterna el estado de los sonidos y actualiza el texto del botón. */
function toggleSound() {
    appState.soundOn = !appState.soundOn;
    localStorage.setItem('soundOn', appState.soundOn);
    updateSoundToggleText();
}

/** Actualiza el texto del botón de sonido. */
function updateSoundToggleText() {
    const soundToggle = document.getElementById('soundToggle');
    const currentDict = I18N[appState.lang];
    soundToggle.textContent = appState.soundOn ? currentDict.soundsOn : currentDict.soundsOff;
}

/**
 * Reproduce un sonido sutil si está activado.
 * @param {string} id - ID del elemento <audio> (e.g., 'sndClick')
 */
function playSound(id) {
    if (appState.soundOn) {
        const audio = document.getElementById(id);
        if (audio) {
            audio.muted = false; // Desmutear antes de reproducir
            audio.currentTime = 0; // Reiniciar
            audio.volume = 0.3; // Volumen moderado
            audio.play().catch(e => console.log("Sound play prevented: ", e));
        }
    } else {
        // Asegurar que estén muteados si el toggle está en OFF
        document.querySelectorAll('audio').forEach(a => a.muted = true);
    }
}

// =============================
// IV. LÓGICA DE DATOS Y ESTADÍSTICAS
// =============================

/**
 * Convierte una imagen a Base64.
 * @param {File} file - Objeto File de la imagen.
 * @returns {Promise<string>} - Promesa que resuelve a la cadena Base64.
 */
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

/** Carga y muestra las imágenes de identidad visual desde localStorage o la raíz. */
function loadBrandingImages() {
    const logoEl = document.getElementById('instLogo');
    const photoEl = document.getElementById('teamPhoto');
    const logoThumb = document.getElementById('logoThumb');
    const photoThumb = document.getElementById('photoThumb');

    // Cargar logo
    if (appState.logoBase64) {
        logoEl.src = appState.logoBase64;
        logoThumb.src = appState.logoBase64;
        logoEl.classList.remove('hidden');
        logoThumb.classList.remove('hidden');
    } else {
        // Si no hay Base64, usar la ruta por defecto (logo_institucion.png) y CSS oculta si falla
        logoEl.src = 'logo_institucion.png';
        logoThumb.classList.add('hidden');
    }

    // Cargar foto
    if (appState.photoBase64) {
        photoEl.src = appState.photoBase64;
        photoThumb.src = appState.photoBase64;
        photoEl.classList.remove('hidden');
        photoThumb.classList.remove('hidden');
    } else {
        // Si no hay Base64, usar la ruta por defecto (foto_equipo.png) y CSS oculta si falla
        photoEl.src = 'foto_equipo.png';
        photoThumb.classList.add('hidden');
    }
}

/**
 * Calcula y actualiza las estadísticas del tablero.
 * @returns {object} - Objeto con las métricas calculadas.
 */
function computeStats() {
    const stats = {
        records: appState.data.length,
        units: 0,
        categoryCounts: {},
        groups: new Set()
    };
    
    // Categorías en el idioma actual (para mapeo de etiquetas)
    const categoryLabels = {
        [I18N.es.recyclable]: 'Reciclable',
        [I18N.es.organic]: 'Orgánico',
        [I18N.es.nonrecyclable]: 'No reciclable',
        [I18N.es.hazardous]: 'Peligroso',
        [I18N.en.recyclable]: 'Reciclable',
        [I18N.en.organic]: 'Orgánico',
        [I18N.en.nonrecyclable]: 'No reciclable',
        [I18N.en.hazardous]: 'Peligroso',
        'Reciclable': 'Reciclable', // Fallback
        'Orgánico': 'Orgánico',
        'No reciclable': 'No reciclable',
        'Peligroso': 'Peligroso',
    };

    appState.data.forEach(item => {
        stats.units += item.amount;
        const normalizedCategory = categoryLabels[item.category] || item.category;

        stats.categoryCounts[normalizedCategory] = (stats.categoryCounts[normalizedCategory] || 0) + item.amount;
        if (item.group) {
            stats.groups.add(item.group);
        }
    });

    let topCategory = 'N/A';
    let maxUnits = 0;
    
    // Determinar la categoría dominante
    for (const cat in stats.categoryCounts) {
        if (stats.categoryCounts[cat] > maxUnits) {
            maxUnits = stats.categoryCounts[cat];
            topCategory = cat;
        }
    }

    // Traducción de la categoría dominante
    const currentDict = I18N[appState.lang];
    const topCategoryTranslated = Object.keys(currentDict)
        .filter(key => ['recyclable', 'organic', 'nonrecyclable', 'hazardous'].includes(key))
        .find(key => categoryLabels[currentDict[key]] === topCategory);

    stats.topCategory = topCategoryTranslated ? currentDict[topCategoryTranslated] : topCategory;

    // Actualizar el DOM
    document.getElementById('statRecords').textContent = stats.records;
    document.getElementById('statUnits').textContent = stats.units.toLocaleString();
    const statTopEl = document.getElementById('statTop');
    statTopEl.textContent = stats.topCategory;
    
    // Animación de resalte para la categoría dominante
    const dominantCard = document.querySelector('.dominant-card');
    dominantCard.classList.remove('animate');
    void dominantCard.offsetWidth; // truco para reiniciar animación
    if (topCategory !== 'N/A') {
        dominantCard.classList.add('animate');
    }

    // Actualizar Grupos
    const statGroupsEl = document.getElementById('statGroups');
    statGroupsEl.innerHTML = '';
    if (stats.groups.size > 0) {
        Array.from(stats.groups).sort().forEach(group => {
            const span = document.createElement('span');
            span.textContent = group;
            statGroupsEl.appendChild(span);
        });
    } else {
        statGroupsEl.textContent = 'N/A';
    }

    return stats;
}

/** Renderiza la tabla de datos usando DocumentFragment para eficiencia. */
function renderTable() {
    const dataBody = document.getElementById('dataBody');
    const fragment = document.createDocumentFragment();
    const categoryLabels = I18N[appState.lang];
    
    // Mapeo inverso de categorías para la traducción
    const categoryMap = {
        'Reciclable': categoryLabels.recyclable,
        'Orgánico': categoryLabels.organic,
        'No reciclable': categoryLabels.nonrecyclable,
        'Peligroso': categoryLabels.hazardous
    };

    dataBody.innerHTML = ''; // Limpiar tabla
    
    appState.data.forEach((item, index) => {
        const row = document.createElement('tr');
        row.classList.add('new-row-slide');
        row.dataset.index = index; // Guardar el índice para eliminación

        const translatedCategory = categoryMap[item.category] || item.category;

        row.innerHTML = `
            <td>${item.date}</td>
            <td>${item.group || '-'}</td>
            <td>${translatedCategory}</td>
            <td>${item.amount.toLocaleString()}</td>
            <td><button class="delete-btn" data-index="${index}">Eliminar</button></td>
        `;
        fragment.appendChild(row);
    });

    dataBody.appendChild(fragment);

    // Adjuntar evento de eliminación a la tabla
    dataBody.removeEventListener('click', handleTableClick); // Eliminar listener anterior
    dataBody.addEventListener('click', handleTableClick);
}

/** Maneja los clics en la tabla para eliminar filas. */
function handleTableClick(event) {
    if (event.target.classList.contains('delete-btn')) {
        const index = parseInt(event.target.dataset.index);
        deleteRecord(index);
    }
}

/**
 * Elimina un registro por su índice.
 * @param {number} index - Índice del registro a eliminar.
 */
function deleteRecord(index) {
    if (confirm(I18N[appState.lang].wipe ? "Seguro que desea eliminar este registro?" : "Are you sure you want to delete this record?")) {
        // Usar splice para eliminar el elemento por su índice
        appState.data.splice(index, 1);
        
        saveData();
        renderAll();
        playSound('sndDelete');
    }
}

/**
 * Agrega un nuevo registro desde el formulario.
 * @param {Event} e - Evento de submit.
 */
function addRecord(e) {
    e.preventDefault();
    
    const date = document.getElementById('inputDate').value;
    const group = document.getElementById('inputGroup').value.trim() || '-';
    const category = document.getElementById('inputCategory').value;
    const amount = parseInt(document.getElementById('inputAmount').value);

    // Validaciones
    if (!date || !category || isNaN(amount) || amount <= 0) {
        alert("Por favor, complete todos los campos requeridos con valores válidos (Cantidad > 0).");
        return;
    }

    const newRecord = { date, group, category, amount };
    appState.data.push(newRecord);

    saveData();
    renderAll();
    playSound('sndClick');

    // Limpiar formulario (excepto fecha y grupo para entrada rápida)
    document.getElementById('inputCategory').value = '';
    document.getElementById('inputAmount').value = '';
}

/** Función principal que renderiza toda la UI. */
function renderAll() {
    renderTable();
    const stats = computeStats();
    updateCharts(stats);
}

// =============================
// V. GRÁFICOS (Chart.js)
// =============================

let barChartInstance;
let pieChartInstance;

/**
 * Obtiene la configuración de los gráficos, incluyendo colores dinámicos.
 * @param {object} stats - Métrica de estadísticas (de computeStats)
 * @returns {object} - Objeto con los datos y opciones para Chart.js
 */
function getChartConfig(stats) {
    const labels = Object.keys(stats.categoryCounts);
    const data = Object.values(stats.categoryCounts);

    // Colores base para las categorías
    const colors = {
        'Reciclable': '#3498db', // Azul para Reciclable
        'Orgánico': '#2ecc71',   // Verde para Orgánico
        'No reciclable': '#e74c3c', // Rojo para No reciclable
        'Peligroso': '#f39c12'   // Naranja para Peligroso
    };

    // Mapear colores a las etiquetas actuales
    const backgroundColors = labels.map(label => colors[label] || '#95a5a6');
    const borderColors = backgroundColors.map(color => color);

    // Obtener colores del tema para texto y ejes
    const isDark = appState.theme === 'dark';
    const textColor = isDark ? 'white' : 'black';
    const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
    
    // Traducción de las etiquetas de categorías para el gráfico
    const currentDict = I18N[appState.lang];
    const translatedLabels = labels.map(label => {
        switch(label) {
            case 'Reciclable': return currentDict.recyclable;
            case 'Orgánico': return currentDict.organic;
            case 'No reciclable': return currentDict.nonrecyclable;
            case 'Peligroso': return currentDict.hazardous;
            default: return label;
        }
    });

    const commonOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: textColor
                }
            }
        },
        animation: {
            duration: 500,
            easing: 'easeInOutQuad'
        }
    };

    // Configuración para el gráfico de barras
    const barConfig = {
        type: 'bar',
        data: {
            labels: translatedLabels,
            datasets: [{
                label: currentDict.amount,
                data: data,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 1
            }]
        },
        options: {
            ...commonOptions,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                },
                x: {
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                }
            }
        }
    };

    // Configuración para el gráfico de torta
    const pieConfig = {
        type: 'doughnut',
        data: {
            labels: translatedLabels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderColor: 'var(--panel)', // Color de borde del panel para efecto 3D
                borderWidth: 2
            }]
        },
        options: {
            ...commonOptions,
            plugins: {
                ...commonOptions.plugins,
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed !== null) {
                                label += context.parsed.toLocaleString() + ' (' + context.dataset.data.map(d => d).reduce((a, b) => a + b, 0) + ' total)';
                            }
                            return label;
                        }
                    }
                }
            }
        }
    };

    return { barConfig, pieConfig };
}

/** Inicializa o actualiza los gráficos. */
function updateCharts(stats = computeStats()) {
    const { barConfig, pieConfig } = getChartConfig(stats);
    
    // Gráfico de Barras
    const barCtx = document.getElementById('barChart').getContext('2d');
    if (barChartInstance) {
        barChartInstance.data = barConfig.data;
        barChartInstance.options = barConfig.options;
        barChartInstance.update();
    } else {
        barChartInstance = new Chart(barCtx, barConfig);
    }

    // Gráfico de Torta
    const pieCtx = document.getElementById('pieChart').getContext('2d');
    if (pieChartInstance) {
        pieChartInstance.data = pieConfig.data;
        pieChartInstance.options = pieConfig.options;
        pieChartInstance.update();
    } else {
        pieChartInstance = new Chart(pieCtx, pieConfig);
    }
}

/**
 * Descarga el gráfico como imagen PNG.
 * @param {string} chartId - ID del elemento canvas (e.g., 'barChart')
 */
function downloadChart(chartId) {
    const canvas = document.getElementById(chartId);
    if (!canvas) return;

    // Obtener la instancia de Chart.js
    const chartInstance = chartId === 'barChart' ? barChartInstance : pieChartInstance;
    
    if (chartInstance) {
        // Crear un canvas temporal para el fondo blanco/oscuro
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const ctx = tempCanvas.getContext('2d');

        // Establecer el color de fondo (claro u oscuro)
        const bgColor = appState.theme === 'dark' ? '#212f3d' : '#ffffff'; 
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

        // Dibujar el gráfico sobre el fondo
        ctx.drawImage(canvas, 0, 0);

        // Descargar la imagen
        const link = document.createElement('a');
        link.href = tempCanvas.toDataURL('image/png');
        link.download = `EcoSTEM_${chartId.replace('Chart', '')}.png`;
        link.click();
        
        playSound('sndClick');
    }
}


// =============================
// VI. IMPORTACIÓN / EXPORTACIÓN
// =============================

/**
 * Exporta los datos a un archivo CSV.
 */
function exportCSV() {
    if (appState.data.length === 0) return alert("No hay datos para exportar.");

    const currentDict = I18N[appState.lang];
    // Encabezados traducidos
    const headers = [currentDict.date, currentDict.group, currentDict.category, currentDict.amount];
    
    // Mapeo inverso para categorías (asegurar el formato de datos sin traducir)
    const categoryMap = {
        [currentDict.recyclable]: 'Reciclable',
        [currentDict.organic]: 'Orgánico',
        [currentDict.nonrecyclable]: 'No reciclable',
        [currentDict.hazardous]: 'Peligroso'
    };

    const csvData = appState.data.map(item => [
        item.date,
        item.group || '', // Asegurar que el grupo vacío sea cadena vacía
        categoryMap[item.category] || item.category, // Usar la clave sin traducir o el valor si no está en el mapa
        item.amount
    ]);

    const csvContent = [headers.join(','), ...csvData.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'ecoSTEM_datos.csv');
    link.click();
    
    playSound('sndExport');
}

/**
 * Exporta los datos a un archivo XLSX (Excel) usando SheetJS.
 */
function exportXLSX() {
    if (appState.data.length === 0) return alert("No hay datos para exportar.");
    
    const currentDict = I18N[appState.lang];
    const headers = [currentDict.date, currentDict.group, currentDict.category, currentDict.amount];
    
    // Mapeo inverso para categorías (usar la categoría en español/inglés para el archivo)
    const categoryMap = {
        [currentDict.recyclable]: 'Reciclable',
        [currentDict.organic]: 'Orgánico',
        [currentDict.nonrecyclable]: 'No reciclable',
        [currentDict.hazardous]: 'Peligroso'
    };

    const dataForSheet = appState.data.map(item => ({
        [currentDict.date]: item.date,
        [currentDict.group]: item.group || '',
        [currentDict.category]: categoryMap[item.category] || item.category, 
        [currentDict.amount]: item.amount
    }));
    
    const ws = XLSX.utils.json_to_sheet(dataForSheet, { header: headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Residuos");
    
    XLSX.writeFile(wb, "ecoSTEM_datos.xlsx");
    
    playSound('sndExport');
}


/**
 * Exporta los datos a un informe PDF (jsPDF + autoTable).
 */
function exportPDF() {
    if (appState.data.length === 0) return alert("No hay datos para exportar.");
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const currentDict = I18N[appState.lang];
    const stats = computeStats();
    
    // === Portada (Página 1) ===

    doc.setFontSize(24);
    doc.setTextColor('#2ecc71');
    doc.text('EcoSTEM - Informe de Residuos Escolares', 15, 20);
    
    doc.setFontSize(14);
    doc.setTextColor('#7f8c8d');
    doc.text(`Generado el: ${new Date().toLocaleDateString(appState.lang)}`, 15, 30);
    doc.line(15, 32, 195, 32); // Separador

    let yOffset = 45;

    // Logo (si existe en localStorage)
    const logoBase64 = appState.logoBase64;
    if (logoBase64) {
        try {
            // Asegurar que solo se intenten formatos soportados
            const format = logoBase64.startsWith('data:image/png') ? 'PNG' : 
                           logoBase64.startsWith('data:image/jpeg') ? 'JPEG' : null;

            if (format) {
                // Dimensiones y Posicionamiento para la esquina superior DERECHA
                const imgWidth = 20;  // Ancho deseado (pequeño)
                const imgHeight = 20; // Alto deseado
                
                // Calcula la posición X restando el margen derecho (15) y el ancho de la imagen
                const xPos = doc.internal.pageSize.getWidth() - 10 - imgWidth; 
                const yPos = 10; // Margen superior

                doc.addImage(logoBase64, format, xPos, yPos, imgWidth, imgHeight); 
            }
        } catch (e) {
            console.error("Error al incrustar logo en PDF:", e);
        }
    }
    
    // Resumen de Métricas
    doc.setFontSize(16);
    doc.setTextColor('#2c3e50');
    doc.text('Resumen de Métricas', 15, yOffset);
    yOffset += 5;
    
    const metricsData = [
        [currentDict.stats.records, stats.records],
        [currentDict.stats.units, stats.units.toLocaleString()],
        [currentDict.stats.top, stats.topCategory],
        [currentDict.stats.groups, Array.from(stats.groups).join(', ')]
    ];
    
    doc.autoTable({
        startY: yOffset + 5,
        head: [['Métrica', 'Valor']],
        body: metricsData,
        theme: 'grid',
        styles: { fontSize: 10, cellPadding: 3 },
        headStyles: { fillColor: [46, 204, 113], textColor: 255 },
        columnStyles: { 0: { fontStyle: 'bold' } },
        didDrawPage: function(data) {
            // Estilo para modo oscuro
            if (appState.theme === 'dark') {
                 doc.setFillColor('#212f3d');
                 doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
                 doc.setTextColor('#ecf0f1');
            }
        }
    });

    yOffset = doc.autoTable.previous.finalY + 15;

    // Gráficos (Convertir a imagen)
    doc.setFontSize(16);
    doc.text('Visualizaciones', 15, yOffset);
    yOffset += 5;

    // Nota: Es crucial que los gráficos se hayan actualizado antes para tener el tema correcto
    const barImg = barChartInstance.toBase64Image();
    const pieImg = pieChartInstance.toBase64Image();
    
    // Incrustar gráfico de Barras
    if (barImg) {
        doc.addImage(barImg, 'PNG', 15, yOffset + 5, 80, 80);
    }
    
    // Incrustar gráfico de Torta
    if (pieImg) {
        doc.addImage(pieImg, 'PNG', 110, yOffset + 5, 80, 80);
    }
    
    // === Tabla de Datos (Página 2) ===

    doc.addPage(); // Nueva página
    
    // Título de la tabla
    doc.setFontSize(22);
    doc.setTextColor('#2ecc71');
    doc.text('Datos de Residuos (Detalle)', 15, 20);

    // Encabezados y mapeo para autoTable
    const headers = [currentDict.date, currentDict.group, currentDict.category, currentDict.amount];
    const categoryMap = {
        'Reciclable': currentDict.recyclable,
        'Orgánico': currentDict.organic,
        'No reciclable': currentDict.nonrecyclable,
        'Peligroso': currentDict.hazardous
    };

    const tableData = appState.data.map(item => [
        item.date,
        item.group || '-',
        categoryMap[item.category] || item.category,
        item.amount.toLocaleString()
    ]);
    
    doc.autoTable({
        head: [headers],
        body: tableData,
        startY: 30,
        theme: 'striped',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [52, 152, 219], textColor: 255, fontStyle: 'bold' },
        didDrawPage: function(data) {
             // Estilo para modo oscuro
            if (appState.theme === 'dark') {
                 doc.setFillColor('#212f3d');
                 doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
                 doc.setTextColor('#ecf0f1');
            }
        }
    });

    doc.save('ecoSTEM_reporte.pdf');
    
    playSound('sndExport');
}

/**
 * Descarga una plantilla CSV con el formato correcto.
 */
function downloadTemplateCSV() {
    const templateContent = [
        "fecha,grupo,categoria,cantidad",
        "2025-10-10,7A,Reciclable,32",
        "2025-10-10,7A,Orgánico,15",
        "2025-10-10,7B,No reciclable,8",
        "2025-10-11,7B,Reciclable,21",
        "2025-10-11,7C,Peligroso,2"
    ].join('\n');

    const blob = new Blob([templateContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'data_template.csv');
    link.click();
    
    playSound('sndClick');
}

/**
 * Importa datos desde un archivo CSV o JSON.
 * @param {Event} e - Evento de cambio del input file.
 */
function importData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const content = event.target.result;
        let newData = [];

        try {
            if (file.name.endsWith('.json')) {
                // Importar JSON
                newData = JSON.parse(content);
            } else if (file.name.endsWith('.csv')) {
                // Importar CSV (usando SheetJS para mejor compatibilidad)
                const workbook = XLSX.read(content, { type: 'string' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                
                // Asumir que la primera fila son encabezados (fecha,grupo,categoria,cantidad)
                if (json.length > 1) {
                    const headers = json[0].map(h => h.toLowerCase().trim());
                    const dateIndex = headers.indexOf('fecha');
                    const groupIndex = headers.indexOf('grupo');
                    const categoryIndex = headers.indexOf('categoria');
                    const amountIndex = headers.indexOf('cantidad');

                    if (dateIndex === -1 || categoryIndex === -1 || amountIndex === -1) {
                        return alert("Error en el formato CSV: Faltan columnas 'fecha', 'categoria' o 'cantidad'.");
                    }

                    // Lista de categorías válidas (en español)
                    const validCategories = ['Reciclable', 'Orgánico', 'No reciclable', 'Peligroso'];

                    newData = json.slice(1).map(row => ({
                        date: row[dateIndex] ? row[dateIndex].toString().substring(0, 10) : '',
                        group: (groupIndex !== -1 && row[groupIndex]) ? row[groupIndex].toString().trim() : '',
                        category: row[categoryIndex] ? row[categoryIndex].toString().trim() : '',
                        amount: parseInt(row[amountIndex]) || 0
                    })).filter(item => 
                        item.date && 
                        validCategories.includes(item.category) && 
                        item.amount > 0
                    );
                }
            } else {
                return alert("Formato de archivo no soportado. Use CSV o JSON.");
            }

            if (newData.length > 0) {
                // Agregar masivamente
                appState.data.push(...newData);
                saveData();
                renderAll();
                alert(`Se importaron ${newData.length} nuevos registros.`);
                playSound('sndClick');
            } else {
                alert("No se encontraron registros válidos para importar.");
            }

        } catch (error) {
            console.error("Error al importar datos:", error);
            alert("Ocurrió un error al procesar el archivo. Verifique el formato.");
        }
    };

    reader.readAsText(file);
    e.target.value = ''; // Resetear el input file
}

/** Limpia todos los datos de la aplicación. */
function wipeAllData() {
    if (confirm(I18N[appState.lang].wipe ? "¡ATENCIÓN! ¿Está seguro de borrar TODOS los datos de residuos de forma PERMANENTE?" : "ATTENTION! Are you sure you want to PERMANENTLY delete ALL waste data?")) {
        appState.data = [];
        saveData();
        renderAll();
        alert("Todos los datos han sido borrados.");
        playSound('sndDelete');
    }
}

// =============================
// VII. INICIALIZACIÓN
// =============================

/** Configura los listeners de eventos. */
function setupEventListeners() {
    // I18N y Tema
    document.getElementById('langSelect').addEventListener('change', (e) => applyI18N(e.target.value));
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('soundToggle').addEventListener('click', toggleSound);

    // Formulario y Acciones
    document.getElementById('dataForm').addEventListener('submit', addRecord);
    document.getElementById('wipeData').addEventListener('click', wipeAllData);
    
    // Importación/Exportación
    document.getElementById('importFile').addEventListener('change', importData);
    document.getElementById('downloadTemplate').addEventListener('click', downloadTemplateCSV);
    document.getElementById('downloadTemplateBottom').addEventListener('click', downloadTemplateCSV);
    document.getElementById('exportCsv').addEventListener('click', exportCSV);
    document.getElementById('exportXlsx').addEventListener('click', exportXLSX);
    document.getElementById('exportPdf').addEventListener('click', exportPDF);
    
    // Descarga de Gráficos
    document.querySelectorAll('[data-chart]').forEach(btn => {
        btn.addEventListener('click', (e) => downloadChart(e.target.dataset.chart));
    });

    // Branding: Carga de Logo/Foto (local)
    document.getElementById('logoUpload').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            appState.logoBase64 = await fileToBase64(file);
            localStorage.setItem('logoBase64', appState.logoBase64);
            loadBrandingImages();
        }
    });
    document.getElementById('photoUpload').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            appState.photoBase64 = await fileToBase64(file);
            localStorage.setItem('photoBase64', appState.photoBase64);
            loadBrandingImages();
        }
    });

    // Branding: Restablecer
    document.getElementById('resetLogo').addEventListener('click', () => {
        localStorage.removeItem('logoBase64');
        appState.logoBase64 = null;
        loadBrandingImages();
    });
    document.getElementById('resetPhoto').addEventListener('click', () => {
        localStorage.removeItem('photoBase64');
        appState.photoBase64 = null;
        loadBrandingImages();
    });
}

/** Ejecuta la inicialización de la aplicación. */
function init() {
    // 1. Cargar Datos y Estado
    loadData();
    
    // 2. Aplicar Tema y Sonido
    document.body.classList.toggle('dark-mode', appState.theme === 'dark');
    document.getElementById('langSelect').value = appState.lang;
    document.querySelectorAll('audio').forEach(a => a.muted = !appState.soundOn);

    // 3. Aplicar I18N y Actualizar textos de control
    applyI18N(appState.lang);
    
    // 4. Cargar Imágenes de Branding
    loadBrandingImages();

    // 5. Renderizar Datos (Tabla, Stats, Gráficos)
    renderAll();

    // 6. Configurar Listeners
    setupEventListeners();
}

// Iniciar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', init);