// Client-side form validation
// Real-time validation for each field as user types/changes

const VALIDATION_RULES = {
  patente: {
    pattern: /^[A-Z0-9]{6,7}$/,
    message: 'La patente debe tener entre 6 y 7 caracteres alfanuméricos'
  },
  nombre: {
    pattern: /^[A-ZÁÉÍÓÚÑ\s]*$/,
    message: 'Solo se permiten letras y espacios',
    minLength: 2
  },
  apellido: {
    pattern: /^[A-ZÁÉÍÓÚÑ\s]*$/,
    message: 'Solo se permiten letras y espacios',
    minLength: 2
  },
  dni: {
    pattern: /^[0-9]*$/,
    message: 'Solo se permiten números',
    minLength: 7,
    maxLength: 8
  },
  cuil: {
    pattern: /^[0-9]*$/,
    message: 'Solo se permiten números',
    minLength: 10,
    maxLength: 11
  },
  domicilio: {
    minLength: 3,
    message: 'El domicilio debe tener al menos 3 caracteres'
  }
};

class FormValidator {
  constructor(form) {
    this.form = form;
    this.errors = {};
    this.setupValidation();
  }

  // Attach validation listeners to all form fields
  setupValidation() {
    const inputs = this.form.querySelectorAll('input, select');
    
    inputs.forEach(input => {
      // Determine field type from name
      const fieldType = this.getFieldType(input.name);
      
      if (input.type === 'checkbox') {
        input.addEventListener('change', () => this.validateField(input));
      } else if (input.type === 'text' || input.tagName === 'INPUT') {
        input.addEventListener('blur', () => this.validateField(input));
        input.addEventListener('input', () => this.validateField(input));
      } else if (input.tagName === 'SELECT') {
        input.addEventListener('change', () => this.validateField(input));
      }
    });

    // Validate on form submit
    this.form.addEventListener('submit', (e) => {
      if (!this.validateForm()) {
        e.preventDefault();
      }
    });
  }

  // Extract validation rule from field name
  getFieldType(name) {
    // Extract: vehiculo_patente -> patente
    // Extract: vendedor_nombre -> nombre
    const parts = name.split('_');
    return parts[parts.length - 1];
  }

  // Validate single field
  validateField(input) {
    const fieldType = this.getFieldType(input.name);
    const value = input.value.trim().toUpperCase();
    const errors = [];

    // Special handling for required fields
    if (input.tagName === 'SELECT' && input.name.includes('estadoCivil')) {
      if (!value) {
        errors.push('Este campo es obligatorio');
      }
    }

    // Skip validation on empty non-required text fields (for now)
    if (!value && input.type === 'text') {
      this.clearFieldError(input);
      return true;
    }

    // Apply validation rules
    const rule = VALIDATION_RULES[fieldType];
    
    if (rule) {
      // Check pattern
      if (rule.pattern && value && !rule.pattern.test(value)) {
        errors.push(rule.message);
      }

      // Check min length
      if (rule.minLength && value.length < rule.minLength && value.length > 0) {
        errors.push(`Mínimo ${rule.minLength} caracteres`);
      }

      // Check max length
      if (rule.maxLength && value.length > rule.maxLength) {
        errors.push(`Máximo ${rule.maxLength} caracteres`);
      }
    }

    // Display errors
    if (errors.length > 0) {
      this.showFieldError(input, errors[0]);
      return false;
    } else {
      this.clearFieldError(input);
      return true;
    }
  }

  // Validate entire form and return true if valid
  validateForm() {
    let isValid = true;
    const inputs = this.form.querySelectorAll('input, select');

    inputs.forEach(input => {
      if (input.type === 'checkbox') return;
      
      // Validate required fields
      const value = input.value.trim();
      const isRequired = this.isFieldRequired(input.name);
      
      if (isRequired && !value) {
        this.showFieldError(input, 'Este campo es obligatorio');
        isValid = false;
      } else if (value) {
        if (!this.validateField(input)) {
          isValid = false;
        }
      }
    });

    return isValid;
  }

  // Determine if field is required
  isFieldRequired(fieldName) {
    // Vehicle fields are required
    if (fieldName.startsWith('vehiculo_')) return true;
    
    // Seller fields are required
    if (fieldName.startsWith('vendedor_')) return true;
    
    // Buyer fields are required
    if (fieldName.startsWith('comprador_')) return true;
    
    // Spouse fields only required if checkbox is checked
    if (fieldName.startsWith('conyuge_')) {
      const checkbox = document.getElementById('tieneConyuge');
      return checkbox?.checked || false;
    }

    return false;
  }

  // Display error message for field
  showFieldError(input, message) {
    const container = input.closest('.form-group') || input.closest('.grid > div');
    
    if (!container) {
      input.classList.add('error');
      return;
    }

    // Add error class to input
    input.classList.add('error');

    // Remove existing error message
    const existingError = container.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }

    // Add error message
    const errorEl = document.createElement('span');
    errorEl.className = 'error-message';
    errorEl.textContent = message;
    container.appendChild(errorEl);
  }

  // Clear error message for field
  clearFieldError(input) {
    input.classList.remove('error');
    const container = input.closest('.form-group') || input.closest('.grid > div');
    
    if (container) {
      const errorMessage = container.querySelector('.error-message');
      if (errorMessage) {
        errorMessage.remove();
      }
    }
  }
}

// Initialize validator when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  if (form) {
    new FormValidator(form);
  }
});
