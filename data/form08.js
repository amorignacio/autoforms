/**
 * FORM 08 - VEHICLE TRANSFER FORM (2 PAGES)
 * Page 1: Contract details, vehicle, buyer information
 * Page 2: Seller and power of attorney details
 */

// ============= HOJA 1 (PAGE 1) =============
export const hoja1 = {
  template: 'form08_hoja1.pdf',

  fields: {
    // ========== CONTRATO ==========
    lugarContrato: { type: 'text', required: true },
    fechaContrato: { type: 'date', required: true },
    precioCompra: { type: 'number', required: true },
    dominio: { type: 'text', required: true },
    codRegistro: { type: 'text', required: false },
    nroArancel: { type: 'text', required: false },
    montoArancel: { type: 'number', required: false },
    porcentajeCompra: { type: 'number', required: false },

    // ========== VEHÍCULO ==========
    dominioAuto: { type: 'text', required: true },
    marcaAuto: { type: 'text', required: true },
    tipoAuto: { type: 'text', required: false },
    modeloAuto: { type: 'text', required: false },
    marcaMotor: { type: 'text', required: false },
    nroMotor: { type: 'text', required: true },
    marcaChasis: { type: 'text', required: false },
    nroChasis: { type: 'text', required: true },
    usoAuto: { type: 'text', required: false },
    fechaDeuda: { type: 'date', required: false },
    importeDeuda: { type: 'number', required: false },
    acreedorDeuda: { type: 'text', required: false },

    // ========== COMPRADOR ==========
    apellidoNombreComprador: { type: 'text', required: true },
    emailComprador: { type: 'text', required: true },
    telefonoComprador: { type: 'text', required: false },
    calleComprador: { type: 'text', required: true },
    nroCalleComprador: { type: 'text', required: true },
    pisoComprador: { type: 'text', required: false },
    dptoComprador: { type: 'text', required: false },
    codigoPostalComprador: { type: 'text', required: true },
    localidadComprador: { type: 'text', required: true },
    departamentoComprador: { type: 'text', required: true },
    provinciaComprador: { type: 'text', required: true },
    profesionComprador: { type: 'text', required: false },
    documentoTipoComprador: { type: 'checkbox', required: true, options: ['DNI', 'LE', 'LC', 'CI', 'PASAPORTE'] },
    nroDocComprador: { type: 'text', required: true },
    autoridadDocComprador: { type: 'text', required: false },
    cuitCuilComprador: { type: 'text', required: true },
    lugarNacimientoComprador: { type: 'text', required: false },
    diaNacimientoComprador: { type: 'number', required: false },
    mesNacimientoComprador: { type: 'number', required: false },
    anoNacimientoComprador: { type: 'number', required: false },
    estadoCivilComprador: { type: 'radio', required: true, options: ['SOLTERO', 'CASADO', 'VIUDO', 'DIVORCIADO'] },
    nroNupciaComprador: { type: 'date', required: false },
    apellidoNombreConyugeComprador: { type: 'text', required: false },
    personeriaComprador: { type: 'text', required: false },
    nroInscripcionComprador: { type: 'text', required: false },
    diaInscripcionComprador: { type: 'number', required: false },
    mesInscripcionComprador: { type: 'number', required: false },
    anoInscripcionComprador: { type: 'number', required: false }
  },

  coords: {
    lugarContrato: { x: 50, y: 700 },
    fechaContrato: { x: 50, y: 680 },
    precioCompra: { x: 50, y: 660 },
    dominio: { x: 50, y: 640 },
    codRegistro: { x: 50, y: 620 },
    nroArancel: { x: 50, y: 600 },
    montoArancel: { x: 50, y: 580 },
    porcentajeCompra: { x: 50, y: 560 },
    dominioAuto: { x: 50, y: 540 },
    marcaAuto: { x: 50, y: 520 },
    tipoAuto: { x: 50, y: 500 },
    modeloAuto: { x: 50, y: 480 },
    marcaMotor: { x: 50, y: 460 },
    nroMotor: { x: 50, y: 440 },
    marcaChasis: { x: 50, y: 420 },
    nroChasis: { x: 50, y: 400 },
    usoAuto: { x: 50, y: 380 },
    fechaDeuda: { x: 50, y: 360 },
    importeDeuda: { x: 50, y: 340 },
    acreedorDeuda: { x: 50, y: 320 },
    apellidoNombreComprador: { x: 50, y: 300 },
    emailComprador: { x: 50, y: 280 },
    telefonoComprador: { x: 50, y: 260 },
    calleComprador: { x: 50, y: 240 },
    nroCalleComprador: { x: 50, y: 220 },
    pisoComprador: { x: 50, y: 200 },
    dptoComprador: { x: 50, y: 180 },
    codigoPostalComprador: { x: 300, y: 700 },
    localidadComprador: { x: 300, y: 680 },
    departamentoComprador: { x: 300, y: 660 },
    provinciaComprador: { x: 300, y: 640 },
    profesionComprador: { x: 300, y: 620 },
    documentoTipoComprador: { x: 300, y: 600 },
    nroDocComprador: { x: 300, y: 580 },
    autoridadDocComprador: { x: 300, y: 560 },
    cuitCuilComprador: { x: 300, y: 540 },
    lugarNacimientoComprador: { x: 300, y: 520 },
    diaNacimientoComprador: { x: 300, y: 500 },
    mesNacimientoComprador: { x: 300, y: 480 },
    anoNacimientoComprador: { x: 300, y: 460 },
    estadoCivilComprador: { x: 300, y: 440 },
    nroNupciaComprador: { x: 300, y: 420 },
    apellidoNombreConyugeComprador: { x: 300, y: 400 },
    personeriaComprador: { x: 300, y: 380 },
    nroInscripcionComprador: { x: 300, y: 360 },
    diaInscripcionComprador: { x: 300, y: 340 },
    mesInscripcionComprador: { x: 300, y: 320 },
    anoInscripcionComprador: { x: 300, y: 300 }
  }
};

// ============= HOJA 2 (PAGE 2) =============
export const hoja2 = {
  template: 'form08_hoja2.pdf',

  fields: {
    // ========== VENDEDOR ==========
    porcentajeVenta: { type: 'number', required: true },
    apellidoNombreVendedor: { type: 'text', required: true },
    estadoCivilVendedor: { type: 'radio', required: true, options: ['SOLTERO', 'CASADO', 'VIUDO', 'DIVORCIADO'] },
    nroNupciaVendedor: { type: 'date', required: false },

    // ========== APODERADO ==========
    apellidoNombreApoderado: { type: 'text', required: false },
    documentoTipoApoderado: { type: 'checkbox', required: false, options: ['DNI', 'LE', 'LC', 'CI', 'PASAPORTE'] },
    nroDocApoderado: { type: 'text', required: false },
    autoridadDocApoderado: { type: 'text', required: false },
    apellidoNombreConyugeApoderado: { type: 'text', required: false }
  },

  coords: {
    porcentajeVenta: { x: 50, y: 700 },
    apellidoNombreVendedor: { x: 50, y: 680 },
    estadoCivilVendedor: { x: 50, y: 660 },
    nroNupciaVendedor: { x: 50, y: 640 },
    apellidoNombreApoderado: { x: 50, y: 620 },
    documentoTipoApoderado: { x: 50, y: 600 },
    nroDocApoderado: { x: 50, y: 580 },
    autoridadDocApoderado: { x: 50, y: 560 },
    apellidoNombreConyugeApoderado: { x: 50, y: 540 }
  }
};