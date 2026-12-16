// Genera reportes de PRUEBA (datos ficticios) con el mismo formato que los reales.
// Uso: node test/datos_ejemplo.js <carpeta_salida>
// Crea: operación mensual/diaria y rellamadas por campaña, y tres reportes de oportunidades
// (CT, Repetidor, Docsis) con el MISMO nombre de archivo en subcarpetas distintas.
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const out = process.argv[2];
if (!out) { console.error('Indica la carpeta de salida'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

let semilla = 7;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const serial = (y, m, d, h = 0) => (Date.UTC(y, m - 1, d, h) / 86400000) + 25569;
const guardar = (nombre, filas, hoja = 'Export') => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), hoja);
  XLSX.writeFile(wb, path.join(out, nombre));
};
const CAMPS = { premium: 'CLARO PREMIUM', fullclaro: 'FULL CLARO' };
const HOPS = ['Trans. Recibidas', 'Trafico_Dim', 'Var.Traf', 'Hrs_Reales', 'Horas_Dim', '% Cumpl.RQ', '% Cumpl.RQ T.', 'TMG Real', 'TMG Dim', 'Desviación TMG', 'Var.TMG', 'Trans. Atend. Umbral', 'NS', 'Trans. Aband.', '% Aband.', 'Intervalos_Aprob', 'Val_Intervalo', 'Adh x Franja'];
const filaOps = (rec, nsObj, tmg) => {
  const dim = Math.round(rec * (0.9 + azar() * 0.2)), hrs = rec * 0.33, hrsDim = hrs / (0.75 + azar() * 0.25);
  const umbral = Math.round(rec * nsObj), aband = Math.round(rec * (1 - nsObj) * 0.5);
  return [rec, dim, rec / dim - 1, hrs, hrsDim, hrs / hrsDim, hrs / hrsDim, tmg, 648, tmg - 648, tmg / 648 - 1, umbral, umbral / rec, aband, aband / rec, 20, 48, 20 / 48];
};

for (const [c, nombre] of Object.entries(CAMPS)) {
  const base = c === 'premium' ? 250 : 650;
  const mensual = [['Periodo', ...HOPS]];
  for (let m = 6; m <= 12; m++) mensual.push([`2026${String(m).padStart(2, '0')}`, ...filaOps(base * 28, 0.55 + azar() * 0.3, 850 + azar() * 150)]);
  mensual.push([], [`Filtros aplicados: \nCENTRO_OPERACIONES es LINCE\nSUB_CAMPAÑA2 es ${nombre}\nVal_Intervalo es 1`]);
  guardar(`ops_mensual_${c}.xlsx`, mensual);

  const diario = [['Fecha', ...HOPS]];
  for (let d = 1; d <= 14; d++) diario.push([serial(2026, 12, d), ...filaOps(Math.round(base * (0.8 + azar() * 0.4)), 0.4 + azar() * 0.5, 820 + azar() * 200)]);
  diario.push([], [`Filtros aplicados: \nPeriodo es 202612\nCENTRO_OPERACIONES es LINCE\nSUB_CAMPAÑA2 es ${nombre}\nVal_Intervalo es 1`]);
  guardar(`ops_diario_${c}.xlsx`, diario);

  for (const [mes, dias] of [['202611', 30], ['202612', 14]]) {
    const rell = [['FECHA - Día', 'Rellamadas', 'Llamadas Atendidas Rellamadas', '% Rellamadas Dia + 1 + Intentos (Promedio Simple)']];
    for (let d = 1; d <= dias; d++) { const at = Math.round(base * 0.8), r = Math.round(at * (0.15 + azar() * 0.12)); rell.push([d, r, at, r / at]); }
    rell.push([], [`Filtros aplicados: \nPERIODO es ${mes}\nSUB_CAMPANIA es ${nombre}`]);
    guardar(`rellamadas_${c}_${mes}.xlsx`, rell);
  }
}

// Oportunidades: mismo nombre de archivo; cada tipo agrega sus columnas propias
const OFERTAS = {
  ct: { cumplida: 'MIGRACIÓN DE TECNOLOGÍA', tasa: 0.27 },
  rep: { cumplida: 'ACCESORIOS FIJOS', tasa: 0.18, extra: ['customer_para_prestamo'] },
  docsis: { cumplida: 'SOLICITUD DE MANTENIMIENTO PARA ASISTENCIA TÉCNICA', tasa: 0.35, extra: ['customer_aplica_docsis', 'estado_sot'] },
};
const PERDIDAS = ['POSTVENTA', 'DEVOLUCIÓN DE LLAMADA', 'DESISTIMIENTO DE CANCELACIÓN', 'FACTURACIÓN', 'SOLICITUDES TÉCNICAS'];
const H = ['asesor', 'dia_registro', 'nro_interaccion', 'campana_fija', 'cargo', 'bpo', 'clase', 'subclase', 'oportunidad', 'customer_id', 'linea', 'fecha_hora', 'customer_movil'];
for (const [of, cfg] of Object.entries(OFERTAS)) {
  const filas = [[...H, ...(cfg.extra || [])]];
  const SOT = ['ATENDIDO', 'ATENDIDO', 'ATENDIDO', 'PENDIENTE', 'RECHAZADO'];
  let n = 0;
  for (const mes of [11, 12]) for (let d = 1; d <= (mes === 11 ? 30 : 14); d++) for (let k = 0; k < 18; k++) {
    const prem = azar() < 0.3, h = 8 + Math.floor(azar() * 14), ok = azar() < cfg.tasa * (h < 13 ? 1.2 : 0.8);
    filas.push([`E30${String(1000 + Math.floor(azar() * 30))}`, serial(2026, mes, d), String(4500000000 + ++n),
      prem ? 'Atención Premium (IN)' : 'Atención Especial Full Claro', prem ? 'Asesor Clientes Premium Mdy' : 'Asesor Full Claro Black Mdy', 'Mdy',
      'VARIACIÓN - ESTADO DEL SERVICIO/CLIENTE', ok ? cfg.cumplida : PERDIDAS[Math.floor(azar() * PERDIDAS.length)],
      ok ? 'OPORTUNIDAD CUMPLIDA' : 'OPORTUNIDAD DESPERDICIADA', 10000000 + n, null, serial(2026, mes, d, h) + azar() / 48, null,
      ...(of === 'rep' ? [20000000 + n] : of === 'docsis' ? [30000000 + n, ok ? SOT[Math.floor(azar() * SOT.length)] : null] : [])]);
  }
  const dir = path.join(out, of);
  fs.mkdirSync(dir, { recursive: true });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), 'BASE');
  XLSX.writeFile(wb, path.join(dir, 'OPORTUNIDADES_FC_PREMIUM_MDY.xlsx')); // mismo nombre para los tres
}
console.log('Reportes de prueba creados en', out);
