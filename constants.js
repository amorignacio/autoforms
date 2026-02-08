/**
 * Application constants
 */

export const PATTERNS = {
  PATENTE: /^[A-Z0-9]{6,7}$/,
  SOLO_NUMEROS: /^[0-9]+$/,
  SOLO_LETRAS: /^[A-ZÁÉÍÓÚÑ\s]+$/,
  DNI_LENGTH: { min: 7, max: 8 },
  CUIL_LENGTH: { min: 10, max: 11 },
  DOMICILIO_MIN_LENGTH: 3
};

export const ROLES = {
  VENDEDOR: 'vendedor',
  COMPRADOR: 'comprador',
  CONYUGE: 'cónyuge'
};

export const FIELD_MAPPING = {
  vehiculo: {
    patente: 'vehiculo_patente',
    chasis: 'vehiculo_chasis',
    motor: 'vehiculo_motor'
  },
  vendedor: {
    nombre: 'vendedor_nombre',
    apellido: 'vendedor_apellido',
    dni: 'vendedor_dni',
    cuil: 'vendedor_cuil',
    domicilio: 'vendedor_domicilio',
    estadoCivil: 'vendedor_estadoCivil'
  },
  comprador: {
    nombre: 'comprador_nombre',
    apellido: 'comprador_apellido',
    dni: 'comprador_dni',
    cuil: 'comprador_cuil',
    domicilio: 'comprador_domicilio',
    estadoCivil: 'comprador_estadoCivil'
  },
  conyuge: {
    nombre: 'conyuge_nombre',
    apellido: 'conyuge_apellido',
    dni: 'conyuge_dni',
    cuil: 'conyuge_cuil',
    domicilio: 'conyuge_domicilio',
    estadoCivil: 'conyuge_estadoCivil'
  }
};

export const MENSAJES_ERROR = {
  PATENTE_INVALIDA: 'La patente debe tener entre 6 y 7 caracteres alfanuméricos',
  NOMBRE_INVALIDO: 'El nombre y apellido del {rol} debe contener solo letras',
  DNI_INVALIDO: 'El DNI del {rol} debe tener entre 7 y 8 dígitos',
  CUIL_INVALIDO: 'El CUIL/CUIT del {rol} debe tener entre 10 y 11 dígitos',
  DOMICILIO_INVALIDO: 'El domicilio del {rol} es obligatorio y debe tener al menos 3 caracteres',
  ESTADO_CIVIL_REQUERIDO: 'Debe seleccionar el estado civil del {rol}',
  FORMULARIO_NO_VALIDO: 'Formulario no válido',
  TIENECONYUGE_INVALIDO: 'El campo "tieneConyuge" debe ser SI o NO'
};
