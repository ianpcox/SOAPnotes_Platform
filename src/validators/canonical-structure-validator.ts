import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import fs from 'fs';
import path from 'path';

// Load JSON Schema
const schemaPath = path.join(__dirname, '../../docs/canonical-structure/canonical-structure-schema.json');
const canonicalSchema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
import { logger } from '../utils/logger';
import { AppError } from '../middleware/error-handler';

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

// Compile schema once
const validate = ajv.compile(canonicalSchema as any);

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validate data against canonical structure JSON Schema
 */
export function validateCanonicalStructure(data: any): ValidationResult {
  const valid = validate(data);
  
  if (!valid && validate.errors) {
    const errors = validate.errors.map(err => {
      const path = err.instancePath || err.schemaPath;
      return `${path}: ${err.message}`;
    });
    
    logger.debug('Canonical structure validation failed', {
      errors: validate.errors,
      dataPath: data.id || 'unknown'
    });
    
    return {
      valid: false,
      errors
    };
  }
  
  return {
    valid: true,
    errors: []
  };
}

/**
 * Validate and throw if invalid
 */
export function validateCanonicalStructureOrThrow(data: any): void {
  const result = validateCanonicalStructure(data);
  
  if (!result.valid) {
    throw new AppError(
      'Data does not conform to canonical structure',
      400,
      'VALIDATION_ERROR',
      { errors: result.errors }
    );
  }
}

/**
 * Get schema version
 */
export function getSchemaVersion(): string {
  return (canonicalSchema as any).version || '1.0.0';
}
