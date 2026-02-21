# Canonical Structure Update Guide

## Overview

This guide explains how to update the canonical data structure while maintaining backward compatibility and proper versioning.

## When to Update

Update the canonical structure when:
- Adding new optional fields
- Adding new array items
- Deprecating fields (with 2-version grace period)
- Changing field types (requires migration)
- Adding new top-level sections

## Update Process

### 1. Plan the Update

- Document what's changing and why
- Determine new version number (semantic versioning: MAJOR.MINOR.PATCH)
- Check for backward compatibility
- Plan data migration if needed

### 2. Update Documentation

Edit `CANONICAL_DATA_STRUCTURE.md`:
- Update version number
- Update last updated date
- Add entry to version history table
- Document new fields with examples
- Mark deprecated fields with `@deprecated`

### 3. Update Code

- Update TypeScript types in `src/types/index.ts`
- Update validators in `src/validators/soap-note-validator.ts`
- Update PDF form mappings in `PDF_FORM_MAPPING.md` if needed
- Update database schema if needed (new migration)

### 4. Record Version

Run the update script:

```bash
npm run update-structure -- --version 1.1.0 --changes "Added new field X for Y purpose" --user "your-user-id"
```

Or manually update the database:

```sql
INSERT INTO canonical_structure_versions (version, changes, updated_by, status)
VALUES ('1.1.0', 'Added new field X', 'user-id', 'active');
```

### 5. Test

- Test with existing data
- Test with new data
- Test PDF form parsing
- Test API endpoints
- Verify backward compatibility

### 6. Deploy

- Deploy database migrations
- Deploy code updates
- Monitor for issues
- Update API documentation

## Version Numbering

- **MAJOR** (1.0.0 → 2.0.0): Breaking changes, incompatible with previous versions
- **MINOR** (1.0.0 → 1.1.0): New features, backward compatible
- **PATCH** (1.0.0 → 1.0.1): Bug fixes, backward compatible

## Backward Compatibility Rules

1. **Never remove fields** - Mark as deprecated instead
2. **Never change field types** - Add new fields if type change needed
3. **Never make optional fields required** - Only add new required fields in major versions
4. **Always support old formats** - Use adapters/transformers if needed

## Deprecation Process

1. Mark field as `@deprecated` in documentation
2. Add deprecation notice in code comments
3. Keep field for 2 major versions
4. Remove in next major version

## Examples

### Adding a New Optional Field

**Version:** 1.0.0 → 1.1.0

```typescript
// Before
{
  soap: {
    subjective: {
      chiefComplaint?: string;
    }
  }
}

// After
{
  soap: {
    subjective: {
      chiefComplaint?: string;
      socialHistory?: {  // NEW
        smoking?: string;
        alcohol?: string;
      };
    }
  }
}
```

### Deprecating a Field

**Version:** 1.0.0 → 1.1.0 (deprecate) → 2.0.0 (remove)

```typescript
// Version 1.1.0 - Deprecate
{
  oldField?: string;  // @deprecated Use newField instead
  newField?: string;  // NEW
}

// Version 2.0.0 - Remove
{
  newField?: string;  // oldField removed
}
```

## Automated Updates

The system can automatically:
- Validate data against current canonical structure
- Transform data from old versions to new versions
- Log structure version mismatches
- Suggest updates based on PDF form analysis

## Monitoring

Track:
- Structure version usage in database
- Validation errors by version
- PDF form parsing success rates
- API response formats

## Related Documents

- [CANONICAL_DATA_STRUCTURE.md](./CANONICAL_DATA_STRUCTURE.md) - Current structure
- [PDF_FORM_MAPPING.md](./PDF_FORM_MAPPING.md) - PDF form mappings
- [API_Specification.md](./API_Specification.md) - API documentation
