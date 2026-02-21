#!/usr/bin/env ts-node

/**
 * Script to update the canonical data structure
 * 
 * Usage:
 *   npm run update-structure -- --version 1.1.0 --changes "Added new field X" --user system
 */

import { CanonicalStructureService } from '../src/services/canonical-structure-service';
import fs from 'fs/promises';
import path from 'path';

async function main() {
  const args = process.argv.slice(2);
  const versionIndex = args.indexOf('--version');
  const changesIndex = args.indexOf('--changes');
  const userIndex = args.indexOf('--user');

  if (versionIndex === -1 || changesIndex === -1) {
    console.error('Usage: --version <version> --changes "<description>" [--user <user>]');
    process.exit(1);
  }

  const version = args[versionIndex + 1];
  const changes = args[changesIndex + 1];
  const user = userIndex !== -1 ? args[userIndex + 1] : 'system';

  const service = new CanonicalStructureService();
  const docPath = path.join(process.cwd(), 'docs/canonical-structure/CANONICAL_DATA_STRUCTURE.md');

  try {
    // Read current document
    const currentContent = await fs.readFile(docPath, 'utf-8');

    // Update version in document
    const updatedContent = currentContent.replace(
      /\*\*Version:\*\*\s+[\d.]+/,
      `**Version:** ${version}`
    ).replace(
      /\*\*Last Updated:\*\*\s+[\d-]+/,
      `**Last Updated:** ${new Date().toISOString().split('T')[0]}`
    );

    // Add version history entry
    const versionHistoryMatch = currentContent.match(/## Version History\n\n([\s\S]*?)\n##/);
    if (versionHistoryMatch) {
      const versionTable = versionHistoryMatch[1];
      const newRow = `| ${version} | ${new Date().toISOString().split('T')[0]} | ${changes} | ${user} |`;
      const updatedTable = versionTable + '\n' + newRow;
      const finalContent = updatedContent.replace(
        /## Version History\n\n([\s\S]*?)\n##/,
        `## Version History\n\n${updatedTable}\n##`
      );

      // Update document
      await service.updateStructureDocument(finalContent, version, changes, user);
      console.log(`✅ Canonical structure updated to version ${version}`);
      console.log(`📝 Changes: ${changes}`);
    } else {
      // If version history section doesn't exist, just update version
      await service.updateStructureDocument(updatedContent, version, changes, user);
      console.log(`✅ Canonical structure updated to version ${version}`);
    }
  } catch (error) {
    console.error('❌ Failed to update canonical structure:', error);
    process.exit(1);
  }
}

main();
