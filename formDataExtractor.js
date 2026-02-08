// Form data extraction helper

import { toUpper } from './helpers/validators.js';
import { FIELD_MAPPING } from './constants.js';

/**
 * Extracts and transforms form data from request body
 * @param {Object} reqBody - Express request body
 * @returns {Object} Extracted form data
 */
export const extractFormData = (reqBody) => {
  const extract = (section) => {
    const fields = FIELD_MAPPING[section];
    const data = {};
    
    for (const [key, formField] of Object.entries(fields)) {
      const value = reqBody[formField];
      
      if (!value) {
        data[key] = null;
        continue;
      }

      if (key === 'estadoCivil') {
        data[key] = value;
      } else if (key === 'dni' || key === 'cuil') {
        data[key] = value.trim();
      } else if (key === 'domicilio') {
        data[key] = toUpper(value);
      } else {
        data[key] = toUpper(value);
      }
    }
    
    return data;
  };

  return {
    vehiculo: extract('vehiculo'),
    vendedor: extract('vendedor'),
    comprador: extract('comprador'),
    conyuge: reqBody.tieneConyuge === 'SI' ? extract('conyuge') : null
  };
};

/**
 * Formats person data for PDF
 * @param {Object} data - Person data
 * @returns {Object|null} Formatted person data or null
 */
export const formatPersonData = (data) => {
  if (!data || !data.nombre || !data.apellido) {
    return null;
  }

  return {
    nombre: `${data.nombre} ${data.apellido}`.trim(),
    dni: data.dni,
    cuil: data.cuil,
    domicilio: data.domicilio,
    estadoCivil: data.estadoCivil
  };
};
