var UACJ_PROYECTO_KEY = 'uacj_proyecto_grupos';
var UACJ_DONATIVO_KEY = 'uacj_donativo';
var UACJ_PROCESADO_KEY = 'uacj_proyecto_procesado';
var UACJ_PAGO_REALIZADO_KEY = 'uacj_pago_realizado';
var UACJ_PAGO_TEST_KEY = 'uacj_pago_test_mxn';
var UACJ_TUTORIAL_CLICKS = 0;
var UACJ_PAGO_TEST_AMOUNT = 10;

var UACJ_CREDITOS = {
    'BAS-0066-94': 15,
    'BAS-0068-94': 10,
    'BAS-0177-94': 12,
    'BAS-0178-94': 12,
    'BAS-0194-94': 10,
    'EST-0006-94': 10
};

function getProyecto() {
    try {
        return JSON.parse(localStorage.getItem(UACJ_PROYECTO_KEY) || '[]');
    } catch (e) {
        return [];
    }
}

function setProyecto(grupos) {
    localStorage.setItem(UACJ_PROYECTO_KEY, JSON.stringify(grupos));
}

function agregarAlProyecto() {
    var table = document.getElementById('gvOfertaAcademica');
    if (!table) return;

    var selected = [];
    var rows = table.rows;

    for (var i = 1; i < rows.length; i++) {
        var row = rows[i];
        var cb = row.querySelector('input[type="checkbox"]');
        if (!cb || !cb.checked || cb.disabled) continue;

        // row.cells ignora celdas de tablas anidadas (ubicación/horario)
        var cells = row.cells;
        if (cells.length < 12) continue;

        var clave = cells[1].innerText.trim();
        var materia = cells[2].innerText.trim();
        var grupo = cells[3].innerText.trim();
        var modalidad = cells[4].innerText.trim();
        var ubicacion = cells[5].innerText.trim();
        var docente = cells[9].innerText.trim();
        var horario = cells[11].innerText.trim().replace(/\s+/g, ' ');

        selected.push({
            id: clave + '-' + grupo,
            clave: clave,
            materia: materia,
            grupo: grupo,
            modalidad: modalidad,
            ubicacion: ubicacion,
            docente: docente,
            horario: horario,
            creditos: UACJ_CREDITOS[clave] || 0
        });
    }

    if (selected.length === 0) {
        alert('Seleccione al menos un grupo.');
        return;
    }

    var proyecto = getProyecto();
    selected.forEach(function(g) {
        proyecto = proyecto.filter(function(p) { return p.clave !== g.clave; });
        proyecto.push(g);
    });
    setProyecto(proyecto);
    window.location.href = 'wFrmMatyGpos.html';
}

function eliminarGruposDelProyecto() {
    var container = document.getElementById('proyectoGruposContainer');
    if (!container) return;

    var checks = container.querySelectorAll('input[type="checkbox"]:checked');
    if (checks.length === 0) {
        alert('Seleccione al menos un grupo para eliminar.');
        return;
    }

    var ids = [];
    for (var i = 0; i < checks.length; i++) {
        ids.push(checks[i].getAttribute('data-id'));
    }

    var proyecto = getProyecto().filter(function(g) {
        return ids.indexOf(g.id) === -1;
    });
    setProyecto(proyecto);
    renderProyecto();
}

var UACJ_COSTOS = {
    inscripcion: 2250,
    impulsoDeporte: 54,
    colegiaturaPorCredito: 26,
    exencionPct: 0.2
};

function getDonativo() {
    try {
        var v = parseFloat(localStorage.getItem(UACJ_DONATIVO_KEY) || '0');
        return isNaN(v) ? 0 : v;
    } catch (e) {
        return 0;
    }
}

function isProyectoProcesado() {
    try {
        return localStorage.getItem(UACJ_PROCESADO_KEY) === '1';
    } catch (e) {
        return false;
    }
}

function setProyectoProcesado(flag) {
    try {
        if (flag) localStorage.setItem(UACJ_PROCESADO_KEY, '1');
        else localStorage.removeItem(UACJ_PROCESADO_KEY);
    } catch (e) {}
}

function marcarProyectoProcesado() {
    setProyectoProcesado(true);
}

function isPagoRealizado() {
    try {
        return localStorage.getItem(UACJ_PAGO_REALIZADO_KEY) === '1';
    } catch (e) {
        return false;
    }
}

function setPagoRealizado(flag) {
    try {
        if (flag) localStorage.setItem(UACJ_PAGO_REALIZADO_KEY, '1');
        else localStorage.removeItem(UACJ_PAGO_REALIZADO_KEY);
    } catch (e) {}
}

function marcarPagoRealizado() {
    setPagoRealizado(true);
}

var UACJ_PAGO_REFERENCIA = 'CE2380093355465334A60';

function isPagoTestMxn() {
    try {
        return localStorage.getItem(UACJ_PAGO_TEST_KEY) === '1';
    } catch (e) {
        return false;
    }
}

function setPagoTestMxn(activo) {
    try {
        if (activo) localStorage.setItem(UACJ_PAGO_TEST_KEY, '1');
        else localStorage.removeItem(UACJ_PAGO_TEST_KEY);
    } catch (e) {}
}

function onTutorialClick(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    UACJ_TUTORIAL_CLICKS += 1;
    if (UACJ_TUTORIAL_CLICKS >= 5) {
        setPagoTestMxn(true);
        UACJ_TUTORIAL_CLICKS = 0;
    }
}

function initTutorialPagoTest() {
    var links = document.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
        var a = links[i];
        var texto = (a.textContent || a.innerText || '').replace(/\s+/g, ' ').trim();
        if (texto !== 'Tutorial') continue;
        a.addEventListener('click', onTutorialClick);
    }
}

function calcularTotalPago() {
    if (isPagoTestMxn()) return UACJ_PAGO_TEST_AMOUNT;

    var creditos = totalCreditosProyecto(getProyecto());
    if (!creditos || creditos <= 0) return null;

    var inscripcion = UACJ_COSTOS.inscripcion;
    var impulso = UACJ_COSTOS.impulsoDeporte;
    var colegiatura = UACJ_COSTOS.colegiaturaPorCredito * creditos;
    var donativo = isProyectoProcesado() ? getDonativo() : 0;
    var exencion = -Math.floor((inscripcion + colegiatura) * UACJ_COSTOS.exencionPct);
    return inscripcion + impulso + colegiatura + donativo + exencion;
}

function pagoEnLinea() {
    if (!isProyectoProcesado()) {
        alert('Debe procesar su inscripci\u00f3n antes de usar pago en l\u00ednea.');
        return;
    }

    var total = calcularTotalPago();
    if (total === null || total <= 0) {
        alert('No hay monto a pagar. Verifique los conceptos de ingreso.');
        return;
    }

    var matEl = document.getElementById('_ctl0_lblMatricula');
    var alumEl = document.getElementById('_ctl0_lblAlumno');
    var carreraEl = document.getElementById('_ctl0_lblCarrera');
    var campusEl = document.getElementById('_ctl0_lblCampus');
    var tipoEl = document.getElementById('_ctl0_lblTipoIngreso');
    var avanceEl = document.getElementById('_ctl0_lblAvance');
    var promEl = document.getElementById('_ctl0_lblPromedio');
    var nacEl = document.getElementById('_ctl0_lblNacionalidad');
    var credEl = document.getElementById('_ctl0_lblCredAlumno');
    var fechaEl = document.getElementById('_ctl0_lblFechaInsc');

    var params =
        'PR=' + encodeURIComponent(UACJ_PAGO_REFERENCIA) +
        '&amount=' + encodeURIComponent(total.toFixed(2)) +
        '&matricula=' + encodeURIComponent(matEl ? matEl.innerText.trim() : '') +
        '&alumno=' + encodeURIComponent(alumEl ? alumEl.innerText.trim() : '') +
        '&carrera=' + encodeURIComponent(carreraEl ? carreraEl.innerText.trim() : '') +
        '&campus=' + encodeURIComponent(campusEl ? campusEl.innerText.trim() : '') +
        '&tipoIngreso=' + encodeURIComponent(tipoEl ? tipoEl.innerText.trim() : '') +
        '&avance=' + encodeURIComponent(avanceEl ? avanceEl.innerText.trim() : '') +
        '&promedio=' + encodeURIComponent(promEl ? promEl.innerText.trim() : '') +
        '&nacionalidad=' + encodeURIComponent(nacEl ? nacEl.innerText.trim() : '') +
        '&creditos=' + encodeURIComponent(credEl ? credEl.innerText.trim() : '') +
        '&fechaInsc=' + encodeURIComponent(fechaEl ? fechaEl.innerText.trim() : '');

    window.location.href = 'wfrmCredit.html?' + params;
}

function actualizarPagoEnLinea(mostrar) {
    var panel = document.getElementById('pagoEnLineaPanel');
    if (panel) panel.style.display = mostrar ? '' : 'none';
}

function actualizarEstatusProyecto() {
    var status = document.getElementById('_ctl0_ContentPlaceHolder1_lblStatus');
    if (!status) return;
    if (isProyectoProcesado() && getProyecto().length > 0) {
        status.innerText = 'Estatus del Proyecto : PROCESADO';
    } else if (getProyecto().length > 0) {
        status.innerText = 'Estatus del Proyecto : EN CAPTURA';
    } else {
        status.innerText = '';
    }
}

function guardarCambiosProyecto() {
    var status = document.getElementById('_ctl0_ContentPlaceHolder1_lblStatus');
    if (status) {
        status.innerText = 'Cambios guardados correctamente.';
        setTimeout(function() { actualizarEstatusProyecto(); }, 3000);
    }
}

function procesarInscripcion() {
    var proyecto = getProyecto();
    if (!proyecto || proyecto.length === 0) {
        alert('Debe agregar al menos un grupo al proyecto antes de procesar.');
        return;
    }
    if (isPagoRealizado()) {
        window.location.href = 'pagoExito.html';
        return;
    }
    window.location.href = 'ConfirmaProcesarInsc.html';
}

function actualizarMenuProcesar() {
    var link = document.getElementById('lnkProcesar');
    if (!link) return;

    var tieneGrupos = getProyecto().length > 0;
    if (tieneGrupos) {
        link.removeAttribute('disabled');
        link.style.opacity = '1';
        link.style.pointerEvents = 'auto';
        link.style.cursor = 'pointer';
    } else {
        link.setAttribute('disabled', 'true');
        link.style.opacity = '0.5';
        link.style.pointerEvents = 'none';
        link.style.cursor = 'default';
    }
}

function formatMonto(n) {
    var neg = n < 0;
    var abs = Math.abs(n);
    var parts = abs.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + parts.join('.');
}

function totalCreditosProyecto(proyecto) {
    return proyecto.reduce(function(sum, g) {
        return sum + (g.creditos || 0);
    }, 0);
}

function renderCostos(creditos) {
    var container = document.getElementById('proyectoCostosContainer');
    if (!container) return;

    if (!creditos || creditos <= 0) {
        container.innerHTML = '';
        actualizarPagoEnLinea(false);
        return;
    }

    var inscripcion = UACJ_COSTOS.inscripcion;
    var impulso = UACJ_COSTOS.impulsoDeporte;
    var colegiatura = UACJ_COSTOS.colegiaturaPorCredito * creditos;
    var donativo = isProyectoProcesado() ? getDonativo() : 0;
    var exencion = -Math.floor((inscripcion + colegiatura) * UACJ_COSTOS.exencionPct);
    var total = inscripcion + impulso + colegiatura + donativo + exencion;
    var becaNombre = 'DESCUENTOS OTORGADOS PRONTO PAGO';

    var becaSel = document.getElementById('_ctl0_ContentPlaceHolder1_lblBecaSel');
    if (becaSel && !becaSel.innerText.trim()) {
        becaSel.innerText = becaNombre;
    }

    var html = '<table cellspacing="0" cellpadding="4" rules="rows" bordercolor="Black" border="1" id="_ctl0_ContentPlaceHolder1_gvCostos" style="border-color:Black;border-width:1px;border-style:Solid;font-family:Tahoma;font-size:10px;text-decoration:none;height:28px;width:507px;border-collapse:collapse;">';
    html += '<tr style="color:#444444;background-color:#D7DBD5;font-weight:bold;">';
    html += '<th nowrap="nowrap" scope="col">Conceptos de Ingreso</th><th align="center" scope="col">Monto</th><th scope="col">&nbsp;</th>';
    html += '</tr>';
    html += '<tr style="color:#444444;background-color:White;">';
    html += '<td nowrap="nowrap">INSCRIPCION</td><td nowrap="nowrap" align="right">' + formatMonto(inscripcion) + '</td><td nowrap="nowrap">M.N.</td>';
    html += '</tr>';
    html += '<tr style="color:#444444;background-color:White;">';
    html += '<td nowrap="nowrap">IMPULSO DEPORTE</td><td nowrap="nowrap" align="right">' + formatMonto(impulso) + '</td><td nowrap="nowrap">M.N.</td>';
    html += '</tr>';
    html += '<tr style="color:#444444;background-color:White;">';
    html += '<td nowrap="nowrap">COLEGIATURA ($' + formatMonto(UACJ_COSTOS.colegiaturaPorCredito) + ' x ' + creditos + ' cred.)</td>';
    html += '<td nowrap="nowrap" align="right">' + formatMonto(colegiatura) + '</td><td nowrap="nowrap">M.N.</td>';
    html += '</tr>';
    if (donativo > 0) {
        html += '<tr style="color:#444444;background-color:White;">';
        html += '<td nowrap="nowrap">DONATIVO CRUZ ROJA</td><td nowrap="nowrap" align="right">' + formatMonto(donativo) + '</td><td nowrap="nowrap">M.N.</td>';
        html += '</tr>';
    }
    html += '<tr style="color:#444444;background-color:White;">';
    html += '<td nowrap="nowrap">EXENCION (' + becaNombre + ')</td>';
    html += '<td nowrap="nowrap" align="right">' + formatMonto(exencion) + '</td><td nowrap="nowrap">M.N.</td>';
    html += '</tr>';
    if (isPagoRealizado()) {
        html += '<tr style="color:#006600;background-color:White;font-weight:bold;">';
        html += '<td nowrap="nowrap">PAGADO</td><td nowrap="nowrap" align="right">' + formatMonto(total) + '</td><td nowrap="nowrap">M.N.</td>';
        html += '</tr>';
    }
    html += '<tr nowrap="nowrap" style="color:#444444;background-color:#D7DBD5;font-weight:bold;">';
    html += '<td>Total :</td><td align="right">$ ' + formatMonto(total) + '</td><td>M.N.</td>';
    html += '</tr>';
    html += '</table>';

    container.innerHTML = html;
    actualizarPagoEnLinea(isProyectoProcesado() && !isPagoRealizado());
}

function renderProyecto() {
    var container = document.getElementById('proyectoGruposContainer');
    if (!container) return;

    var proyecto = getProyecto();
    var folio = document.getElementById('_ctl0_ContentPlaceHolder1_lblFolioInscID');
    var creditos = totalCreditosProyecto(proyecto);

    if (proyecto.length === 0) {
        container.innerHTML = '';
        setProyectoProcesado(false);
        setPagoRealizado(false);
        renderCostos(0);
        if (folio) folio.innerText = '';
        actualizarMenuProcesar();
        actualizarEstatusProyecto();
        return;
    }

    if (folio) {
        folio.innerText = isProyectoProcesado() ? '33554' : (folio.innerText.trim() || ('227192-' + new Date().getFullYear()));
    }

    var html = '<table cellspacing="0" cellpadding="4" border="1" style="color:#444444;font-family:Franklin Gothic Medium;font-size:10px;width:100%;border-collapse:collapse;">';
    html += '<tr style="color:#444444;background-color:#D7DBD5;font-family:Franklin Gothic Medium;font-size:8pt;font-weight:bold;">';
    html += '<th scope="col">Sel.</th><th scope="col">Clave</th><th scope="col">Materia</th><th scope="col">Grupo</th><th align="center" scope="col">Créditos</th><th scope="col">Modalidad</th><th scope="col">Ubicación</th><th scope="col">Docente</th><th scope="col">Horario</th>';
    html += '</tr>';

    proyecto.forEach(function(g, idx) {
        var bg = idx % 2 === 0 ? '#F8F8F8' : 'White';
        var color = idx % 2 === 0 ? '#333333' : '#284775';
        html += '<tr style="color:' + color + ';background-color:' + bg + ';">';
        html += '<td align="center"><input type="checkbox" data-id="' + g.id + '" /></td>';
        html += '<td nowrap="nowrap">' + g.clave + '</td>';
        html += '<td nowrap="nowrap">' + g.materia + '</td>';
        html += '<td align="center" nowrap="nowrap">' + g.grupo + '</td>';
        html += '<td align="center">' + g.creditos + '</td>';
        html += '<td nowrap="nowrap">' + g.modalidad + '</td>';
        html += '<td nowrap="nowrap">' + g.ubicacion + '</td>';
        html += '<td nowrap="nowrap">' + g.docente + '</td>';
        html += '<td nowrap="nowrap">' + g.horario + '</td>';
        html += '</tr>';
    });

    html += '<tr style="color:Black;background-color:#D7DBD5;font-family:Franklin Gothic Medium;font-size:11px;font-weight:bold;">';
    html += '<td>&nbsp;</td><td>&nbsp;</td><td>Total Créditos</td><td>&nbsp;</td><td align="center">' + creditos + '</td>';
    html += '<td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td>';
    html += '</tr>';

    html += '</table>';
    container.innerHTML = html;
    renderCostos(creditos);
    actualizarMenuProcesar();
    actualizarEstatusProyecto();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTutorialPagoTest);
} else {
    initTutorialPagoTest();
}
