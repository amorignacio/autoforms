import { 
  PATTERNS, 
  MENSAJES_ERROR 
} from '../constants.js';

// Convert value to uppercase and trim
export function toUpper(value) {
  return value ? value.toString().toUpperCase().trim() : '';
}

// Check if value contains only numbers
export function soloNumeros(value) {
  return PATTERNS.SOLO_NUMEROS.test(value);
}

// Check if value contains only letters and spaces
export function soloLetras(value) {
  return PATTERNS.SOLO_LETRAS.test(value);
}

// Validate DNI format and length
export function validarDNI(dni) {
  return soloNumeros(dni) && 
         dni.length >= PATTERNS.DNI_LENGTH.min && 
         dni.length <= PATTERNS.DNI_LENGTH.max;
}

// Validate CUIL format and length
export function validarCUIL(cuil) {
  return soloNumeros(cuil) && 
         cuil.length >= PATTERNS.CUIL_LENGTH.min && 
         cuil.length <= PATTERNS.CUIL_LENGTH.max;
}

// Validate license plate format
export function validarPatente(patente) {
  return PATTERNS.PATENTE.test(patente);
}

/**
 * Validate person data (name, DNI, CUIL, address, marital status)
 * @throws {Error} If validation fails
 */
export function validarPersona({
  rol,
  nombre,
  apellido,
  dni,
  cuil,
  domicilio,
  estadoCivil
}) {
  if (!soloLetras(nombre) || !soloLetras(apellido)) {
    throw new Error(MENSAJES_ERROR.NOMBRE_INVALIDO.replace('{rol}', rol));
  }

  if (!validarDNI(dni)) {
    throw new Error(MENSAJES_ERROR.DNI_INVALIDO.replace('{rol}', rol));
  }

  if (!validarCUIL(cuil)) {
    throw new Error(MENSAJES_ERROR.CUIL_INVALIDO.replace('{rol}', rol));
  }

  if (!domicilio || domicilio.trim().length < PATTERNS.DOMICILIO_MIN_LENGTH) {
    throw new Error(MENSAJES_ERROR.DOMICILIO_INVALIDO.replace('{rol}', rol));
  }

  if (!estadoCivil) {
    throw new Error(MENSAJES_ERROR.ESTADO_CIVIL_REQUERIDO.replace('{rol}', rol));
  }
}