# Canonical Structure File Formats

## Overview

The canonical data structure is maintained in multiple formats to serve different purposes:

## File Formats

### 1. Markdown Documentation
**File:** `CANONICAL_DATA_STRUCTURE.md`

- **Purpose:** Human-readable documentation
- **Content:** 
  - Structure definition with descriptions
  - Validation rules
  - Examples
  - Version history
  - Update procedures
- **Audience:** Developers, documentation readers
- **Updated:** Manually when structure changes

### 2. JSON Schema
**File:** `canonical-structure-schema.json`

- **Purpose:** Machine-readable schema for validation
- **Content:**
  - Complete JSON Schema v7 definition
  - Field types, constraints, enums
  - Required fields
  - Format validations (UUID, date-time, etc.)
- **Audience:** Validation libraries, API tools, code generators
- **Updated:** Automatically or manually when structure changes
- **Usage:**
  - Runtime validation (Ajv)
  - API documentation (OpenAPI/Swagger)
  - Client SDK generation
  - IDE validation

### 3. TypeScript Types
**File:** `src/types/index.ts`

- **Purpose:** Type safety in TypeScript code
- **Content:**
  - TypeScript interfaces and types
  - Type definitions for all structures
- **Audience:** TypeScript developers
- **Updated:** Manually when structure changes
- **Usage:**
  - Compile-time type checking
  - IDE autocomplete
  - Type inference

### 4. Example JSON
**File:** `examples/canonical-note-complete.json`

- **Purpose:** Reference example
- **Content:**
  - Complete, valid example of canonical structure
  - Shows all fields populated
- **Audience:** Developers, testers
- **Updated:** When structure changes significantly
- **Usage:**
  - Testing
  - Documentation
  - Integration examples

## Which File to Use?

| Use Case | Use This File |
|----------|---------------|
| Understanding the structure | `CANONICAL_DATA_STRUCTURE.md` |
| Programmatic validation | `canonical-structure-schema.json` |
| TypeScript development | `src/types/index.ts` |
| Testing/Examples | `examples/canonical-note-complete.json` |
| API documentation | `canonical-structure-schema.json` |
| Client SDK generation | `canonical-structure-schema.json` |

## Keeping Files in Sync

When updating the canonical structure:

1. **Update Markdown** - Document the change in `CANONICAL_DATA_STRUCTURE.md`
2. **Update JSON Schema** - Modify `canonical-structure-schema.json`
3. **Update TypeScript Types** - Modify `src/types/index.ts`
4. **Update Example** - If needed, update `examples/canonical-note-complete.json`
5. **Record Version** - Run update script to record version

## Validation

The system uses the JSON Schema for validation:

```typescript
import { validateCanonicalStructure } from './validators/canonical-structure-validator';

const result = validateCanonicalStructure(data);
if (!result.valid) {
  console.error('Validation errors:', result.errors);
}
```

## Schema Version

The schema version is stored in:
- JSON Schema: `$id` field and `version` property
- Markdown: Version history table
- Database: `canonical_structure_versions` table

All should match the same version number.
