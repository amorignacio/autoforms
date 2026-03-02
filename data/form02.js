/**
 * FORM 02 - LEGAL ORDER/SEIZURE FORM (2 PAGES)
 * Page 1 fields and Page 2 fields defined for form02
 * Coordinates left as placeholders (x:0,y:0) to be filled later.
 */

// ============= HOJA 1 (PAGE 1) =============
export const hoja1 = {
  template: 'form02_hoja1.pdf',

  fields: {
    // Solicitud / contrato
    codRegistro: { type: 'text', required: false },
    nroArancel: { type: 'text', required: false },
    montoArancel: { type: 'number', required: false },
    tipoSolicitud: { type: 'radio', required: true, options: ['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20'] },
    declaraciones: { type: 'text', required: false },

    // Solicitante y Apoderado (nombres completos)
    apellidoNombreSolicitante: { type: 'text', required: true },
    apellidoNombreApoderado: { type: 'text', required: true },

    // Documento Solicitante
    solicitanteDocumentoTipo: { type: 'checkbox', required: true, options: ['DNI','LE','LC','CI','PASAPORTE'] },
    solicitanteNumeroDocumento: { type: 'text', required: true },
    solicitanteAutoridadDocumento: { type: 'text', required: false },

    // Vehículo (hoja1)
    dominioAuto: { type: 'text', required: true },
    marcaAuto: { type: 'text', required: false },
    tipoAuto: { type: 'text', required: false },
    modeloAuto: { type: 'text', required: false },
    marcaMotor: { type: 'text', required: false },
    nroMotor: { type: 'text', required: false },
    marcaChasis: { type: 'text', required: false },
    nroChasis: { type: 'text', required: false }
  },

  coords: {
    codRegistro: { x: 50, y: 700 },
    nroArancel: { x: 50, y: 680 },
    montoArancel: { x: 50, y: 660 },
    tipoSolicitud: { x: 50, y: 640 },
    declaraciones: { x: 50, y: 620 },
    apellidoNombreSolicitante: { x: 50, y: 600 },
    apellidoNombreApoderado: { x: 50, y: 580 },
    solicitanteDocumentoTipo: { x: 50, y: 560 },
    solicitanteNumeroDocumento: { x: 50, y: 540 },
    solicitanteAutoridadDocumento: { x: 50, y: 520 },
    dominioAuto: { x: 50, y: 500 },
    marcaAuto: { x: 50, y: 480 },
    tipoAuto: { x: 50, y: 460 },
    modeloAuto: { x: 50, y: 440 },
    marcaMotor: { x: 50, y: 420 },
    nroMotor: { x: 50, y: 400 },
    marcaChasis: { x: 50, y: 380 },
    nroChasis: { x: 50, y: 360 }
  }
};

// ============= HOJA 2 (PAGE 2) =============
export const hoja2 = {
  template: 'form02_hoja2.pdf',

  fields: {
    diaOrdenMedida: { type: 'number', required: true },
    mesOrdenMedida: { type: 'number', required: true },
    anoOrdenMedida: { type: 'number', required: true },

    diaLevantamientoMedida: { type: 'number', required: false },
    mesLevantamientoMedida: { type: 'number', required: false },
    anoLevantamientoMedida: { type: 'number', required: false },

    juzgadoMedida: { type: 'text', required: true },
    secretariaMedida: { type: 'text', required: false },

    apellidoNombreTitular: { type: 'text', required: false },
    condominioEmbargado: { type: 'text', required: false },
    titularDocumentoTipo: { type: 'checkbox', required: false, options: ['DNI','LE','LC','CI','PASAPORTE'] },
    titularNumeroDocumento: { type: 'text', required: false },
    titularAutoridadDocumento: { type: 'text', required: false },
    titularPersoneria: { type: 'text', required: false },
    titularNroInscripcion: { type: 'text', required: false },
    diaInscripcion: { type: 'number', required: false },
    mesInscripcion: { type: 'number', required: false },
    anoInscripcion: { type: 'number', required: false },

    apellidoNombreVendedor: { type: 'text', required: true },
    fechaTransferencia: { type: 'date', required: true },

    nroRPAMotor: { type: 'text', required: false },
    nroRPAChasis: { type: 'text', required: false },

    observaciones: { type: 'text', required: false }
  },

  coords: {
    diaOrdenMedida: { x: 50, y: 700 },
    mesOrdenMedida: { x: 50, y: 680 },
    anoOrdenMedida: { x: 50, y: 660 },
    diaLevantamientoMedida: { x: 50, y: 640 },
    mesLevantamientoMedida: { x: 50, y: 620 },
    anoLevantamientoMedida: { x: 50, y: 600 },
    juzgadoMedida: { x: 50, y: 580 },
    secretariaMedida: { x: 50, y: 560 },
    apellidoNombreTitular: { x: 50, y: 540 },
    condominioEmbargado: { x: 50, y: 520 },
    titularDocumentoTipo: { x: 50, y: 500 },
    titularNumeroDocumento: { x: 50, y: 480 },
    titularAutoridadDocumento: { x: 50, y: 460 },
    titularPersoneria: { x: 50, y: 440 },
    titularNroInscripcion: { x: 50, y: 420 },
    diaInscripcion: { x: 50, y: 400 },
    mesInscripcion: { x: 50, y: 380 },
    anoInscripcion: { x: 50, y: 360 },
    apellidoNombreVendedor: { x: 50, y: 340 },
    fechaTransferencia: { x: 50, y: 320 },
    nroRPAMotor: { x: 50, y: 300 },
    nroRPAChasis: { x: 50, y: 280 },
    observaciones: { x: 50, y: 260 }
  }
};