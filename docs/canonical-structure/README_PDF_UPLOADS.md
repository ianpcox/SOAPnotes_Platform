# PDF Form Upload and Canonical Structure

## Overview

The system supports uploading PDF forms that are automatically parsed and mapped to the canonical SOAP note data structure. This ensures consistency across all data sources.

## Features

- **PDF Form Upload**: Upload PDF forms via API
- **Automatic Parsing**: Extract form fields from PDFs
- **Canonical Mapping**: Map PDF fields to standard structure
- **Structure Validation**: Validate against canonical structure
- **Version Tracking**: Track canonical structure versions
- **Template Support**: Support for multiple PDF form templates

## Quick Start

### 1. Upload a PDF Form

```bash
curl -X POST http://localhost:3000/api/v1/uploads \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@soap-note-form.pdf" \
  -F "category=form" \
  -F "description=Initial SOAP note"
```

### 2. Create SOAP Note from PDF

```bash
curl -X POST http://localhost:3000/api/v1/uploads/FILE_ID/create-note \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "patient-uuid",
    "status": "draft"
  }'
```

## API Endpoints

### POST /api/v1/uploads

Upload a file (PDF, image, etc.)

**Request:**
- `file` (multipart/form-data): File to upload
- `category` (optional): "form", "lab_result", "imaging", "other"
- `description` (optional): File description

**Response:**
```json
{
  "file": {
    "id": "uuid",
    "filename": "original-name.pdf",
    "mimeType": "application/pdf",
    "size": 12345,
    "category": "form",
    "uploadedAt": "2026-01-23T10:30:00Z",
    "extractedData": {
      "templateId": "soap-standard-v1",
      "fields": [...],
      "mappedData": {...}
    }
  }
}
```

### POST /api/v1/uploads/:fileId/create-note

Create a SOAP note from an uploaded PDF form

**Request:**
```json
{
  "patientId": "uuid",
  "status": "draft",
  "soap": {...}  // Optional overrides
}
```

### GET /api/v1/uploads/:fileId

Get file information

### GET /api/v1/uploads/:fileId/download

Download file

### DELETE /api/v1/uploads/:fileId

Delete file (soft delete)

## PDF Form Templates

### Supported Templates

1. **soap-standard-v1**: Standard SOAP note form
2. **lab-results-v1**: Lab results form
3. **medication-v1**: Medication form

### Adding New Templates

1. Create template record in database:
```sql
INSERT INTO form_templates (id, name, field_mappings, active)
VALUES ('my-template-v1', 'My Template', '{"field": "path"}', true);
```

2. Update `PDF_FORM_MAPPING.md` with field mappings

3. Test with sample PDF

## Canonical Structure

All data is validated against the canonical structure defined in `CANONICAL_DATA_STRUCTURE.md`.

### Updating the Structure

1. Edit `CANONICAL_DATA_STRUCTURE.md`
2. Update TypeScript types
3. Run update script:
```bash
npm run update-structure -- --version 1.1.0 --changes "Description" --user "user-id"
```

See [CANONICAL_STRUCTURE_UPDATE_GUIDE.md](./CANONICAL_STRUCTURE_UPDATE_GUIDE.md) for details.

## File Storage

Files are stored in:
- `./uploads/pdfs/` - PDF files
- `./uploads/images/` - Image files

Configure via `UPLOAD_DIR` environment variable.

## Database Schema

### file_attachments

Stores uploaded files and extracted data.

### form_templates

Stores PDF form template configurations.

### canonical_structure_versions

Tracks canonical structure version history.

## Validation

All data is validated against:
1. Canonical structure schema
2. Business rules
3. Required fields (for final notes)

Validation errors are logged and returned to the user.

## Error Handling

- **Invalid file type**: Returns 400 with error message
- **File too large**: Returns 400 with size limit
- **Parse failure**: Logs warning, upload succeeds but no extracted data
- **Mapping failure**: Returns 400 with mapping errors
- **Validation failure**: Returns 400 with validation errors

## Security

- File size limits enforced
- MIME type validation
- User authentication required
- Role-based access control
- Files stored securely on disk
- Soft delete for audit trail

## Related Documentation

- [CANONICAL_DATA_STRUCTURE.md](./CANONICAL_DATA_STRUCTURE.md) - Data structure definition
- [PDF_FORM_MAPPING.md](./PDF_FORM_MAPPING.md) - PDF field mappings
- [CANONICAL_STRUCTURE_UPDATE_GUIDE.md](./CANONICAL_STRUCTURE_UPDATE_GUIDE.md) - Update process
