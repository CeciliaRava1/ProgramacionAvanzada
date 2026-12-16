import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  validarSerie, validarCantidadDeSeries, validarEntrenamiento, construirCuerpoDeRegistro, construirCuerpoDeModificacion,
  reubicarErroresDeCampo, formatearSerie, interpretarNumero, borradorDeSerieRegistrada,
} from '../src/entrenamientos/series-realizadas.ts';
import { borradoresDelDia, borradoresDelEntrenamiento, resumenDePrescripcion } from '../src/entrenamientos/borradores-de-entrenamiento.ts';

const serie = (repeticiones, pesoKg, rir, duracionEnSegundos = '') => ({ repeticiones, pesoKg, rir, duracionEnSegundos });
const sugerencia = serie('', '', '');
const porRepeticiones = { id: 7, nombre: 'Press', tipoDeMedicion: 'repeticiones', prescripcion: '3 × 10 rep', sugerencia, incluido: true, series: [serie('10', '20', '2')] };
const porTiempo = { id: 8, nombre: 'Plancha', tipoDeMedicion: 'duracion', prescripcion: '3 × 30 s', sugerencia, incluido: true, series: [serie('', '', '1', '30')] };

test('por repeticiones: repeticiones 0 a 20, peso obligatorio 0 a 300 kg con dos decimales y RIR opcional 0 a 8 (US-37)', () => {
  for (const [reps, peso, rir] of [['0', '0', '0'], ['20', '300', '8'], ['10', '50', ''], ['10', '12,5', '2'], ['10', '12.25', '2']]) {
    assert.deepEqual(validarSerie('repeticiones', serie(reps, peso, rir)), {}, `${reps} ${peso} ${rir}`);
  }
  for (const [reps, peso, rir, campo] of [
    ['-1', '50', '2', 'repeticiones'], ['21', '50', '2', 'repeticiones'], ['8.5', '50', '2', 'repeticiones'], ['', '50', '2', 'repeticiones'],
    ['10', '-1', '2', 'pesoKg'], ['10', '301', '2', 'pesoKg'], ['10', '12.345', '2', 'pesoKg'], ['10', '', '2', 'pesoKg'],
    ['10', '50', '9', 'rir'], ['10', '50', '-1', 'rir'], ['10', '50', 'dos', 'rir'],
  ]) assert.ok(validarSerie('repeticiones', serie(reps, peso, rir))[campo], `${reps} ${peso} ${rir}`);
  assert.equal(validarSerie('repeticiones', serie('21', '50', '2')).repeticiones, 'Ingresá repeticiones entre 0 y 20.');
});

test('por tiempo: duración 5 a 60 s y RIR, sin peso ni repeticiones', () => {
  assert.deepEqual(validarSerie('duracion', serie('', '', '0', '5')), {});
  assert.deepEqual(validarSerie('duracion', serie('', '', '8', '60')), {});
  assert.deepEqual(validarSerie('duracion', serie('99', '999', '2', '30')), {}, 'los campos de la otra medición no se validan ni se envían');
  for (const segundos of ['4', '61', '30.5', '']) assert.equal(validarSerie('duracion', serie('', '', '2', segundos)).duracionEnSegundos, 'Ingresá una duración entre 5 y 60 s.');
});

test('cada ejercicio registra entre 1 y 5 series', () => {
  for (const cantidad of [1, 5]) assert.equal(validarCantidadDeSeries(cantidad), undefined);
  for (const cantidad of [0, 6, 1.5]) assert.equal(validarCantidadDeSeries(cantidad), 'Registrá entre 1 y 5 series.');
});

test('el formulario exige al menos un ejercicio hecho y usa las claves del servidor', () => {
  assert.deepEqual(validarEntrenamiento([porRepeticiones, porTiempo]), {});
  assert.ok(validarEntrenamiento([{ ...porRepeticiones, incluido: false }]).ejercicios);
  assert.deepEqual(validarEntrenamiento([{ ...porRepeticiones, incluido: false, series: [] }, porTiempo]), {}, 'los omitidos no se validan');
  assert.deepEqual(Object.keys(validarEntrenamiento([porRepeticiones, { ...porTiempo, series: [serie('', '', '9', '30'), serie('', '', '1', '61')] }])),
    ['ejercicios.1.series.0.rir', 'ejercicios.1.series.1.duracionEnSegundos']);
  assert.ok(validarEntrenamiento([{ ...porRepeticiones, series: Array(6).fill(serie('10', '20', '2')) }])['ejercicios.0.series']);
});

test('el registro envía solo los ejercicios hechos y, por tipo, solo sus campos', () => {
  assert.deepEqual(construirCuerpoDeRegistro(2, [{ ...porRepeticiones, incluido: false }, porTiempo, { ...porRepeticiones, id: 9, series: [serie('8', '12,5', '1')] }]), {
    dia: 2,
    ejercicios: [
      { ejercicioDeRutinaId: 8, series: [{ duracionEnSegundos: 30, rir: 1 }] },
      { ejercicioDeRutinaId: 9, series: [{ repeticiones: 8, pesoKg: 12.5, rir: 1 }] },
    ],
  });
});

test('la modificación envía solo series, sin día, con el ejercicio del entrenamiento', () => {
  assert.deepEqual(construirCuerpoDeModificacion([porRepeticiones]), {
    ejercicios: [{ ejercicioDeEntrenamientoId: 7, series: [{ repeticiones: 10, pesoKg: 20, rir: 2 }] }],
  });
});

test('los errores del servidor se ubican en el ejercicio del formulario aunque haya omitidos', () => {
  const ejercicios = [{ ...porRepeticiones, incluido: false }, porTiempo, porRepeticiones];
  assert.deepEqual(reubicarErroresDeCampo({ 'ejercicios.0.series.0.rir': 'a', 'ejercicios.1.series': 'b', dia: 'c', ejercicios: 'd' }, ejercicios), {
    'ejercicios.1.series.0.rir': 'a', 'ejercicios.2.series': 'b', dia: 'c', ejercicios: 'd',
  });
});

test('formatea series realizadas y prescripciones para el historial', () => {
  assert.equal(formatearSerie('repeticiones', { numero: 1, repeticiones: 10, duracionEnSegundos: null, pesoKg: 20, rir: 2 }), 'Serie 1: 10 rep · 20 kg · RIR 2');
  assert.equal(formatearSerie('repeticiones', { numero: 2, repeticiones: 8, duracionEnSegundos: null, pesoKg: 12.5, rir: 0 }), 'Serie 2: 8 rep · 12,5 kg · RIR 0');
  assert.equal(formatearSerie('duracion', { numero: 1, repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: 2 }), 'Serie 1: 30 s · RIR 2');
  assert.equal(resumenDePrescripcion('repeticiones', { series: 3, repeticiones: 10, duracionEnSegundos: null, pesoKg: null, rir: 2 }), '3 × 10 rep · RIR 2');
  assert.equal(resumenDePrescripcion('duracion', { series: 2, repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: null }), '2 × 30 s');
});

test('interpreta números escritos por el alumno', () => {
  assert.equal(interpretarNumero(' 12,5 '), 12.5);
  for (const texto of ['', ' ', 'abc', '1e2', '0x10', '1.']) assert.ok(Number.isNaN(interpretarNumero(texto)), texto);
});

test('el registro arma tantas filas como series prescritas del día, precargadas con lo indicado; la modificación precarga lo registrado', () => {
  const ejercicio = { id: 6, nombre: 'Press de banca', parteDelCuerpo: 'Pecho', equipamiento: 'Barra', musculoObjetivo: 'Pectorales', instrucciones: 'x' };
  const elemento = { id: 7, rutinaId: 5, ejercicioId: 6, ejercicio, dia: 1, tipoDeMedicion: 'repeticiones', cantidadDeSeries: 3, repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 40, descansoEnSegundos: 90, rirRecomendado: 2 };
  const [borrador, ...resto] = borradoresDelDia([elemento, { ...elemento, id: 8, dia: 2 }], 1);
  assert.equal(resto.length, 0);
  assert.equal(borrador.id, 7); assert.equal(borrador.incluido, true); assert.equal(borrador.series.length, 3);
  assert.deepEqual(borrador.series[0], { repeticiones: '8', duracionEnSegundos: '', pesoKg: '40', rir: '2' });
  assert.deepEqual(borrador.sugerencia, { repeticiones: '8', duracionEnSegundos: '', pesoKg: '40', rir: '2' });
  const registrada = { numero: 1, repeticiones: 10, duracionEnSegundos: null, pesoKg: 20, rir: 2 };
  assert.deepEqual(borradorDeSerieRegistrada(registrada), { repeticiones: '10', duracionEnSegundos: '', pesoKg: '20', rir: '2' });
  const [modificable] = borradoresDelEntrenamiento({ id: 3, planId: 2, planNombre: 'Plan', dia: 1, fecha: '2026-12-01', ejercicios: [
    { id: 11, ejercicioId: 6, nombre: 'Press', tipoDeMedicion: 'repeticiones', prescripcion: { series: 3, repeticiones: 8, duracionEnSegundos: null, pesoKg: null, rir: 2 }, series: [registrada] },
  ] });
  assert.equal(modificable.id, 11); assert.deepEqual(modificable.series, [borradorDeSerieRegistrada(registrada)]);
});

test('una serie sin RIR se envía con RIR nulo, se muestra sin RIR y se vuelve a editar vacía', () => {
  const ejercicio = { ...porRepeticiones, series: [serie('0', '40', '')] };
  assert.deepEqual(validarEntrenamiento([ejercicio]), {});
  assert.deepEqual(construirCuerpoDeRegistro(1, [ejercicio]).ejercicios[0].series, [{ repeticiones: 0, pesoKg: 40, rir: null }]);
  const registrada = { numero: 1, repeticiones: 0, duracionEnSegundos: null, pesoKg: 40, rir: null };
  assert.equal(formatearSerie('repeticiones', registrada), 'Serie 1: 0 rep · 40 kg');
  assert.equal(borradorDeSerieRegistrada(registrada).rir, '');
});
