#!/usr/bin/env node

/**
 * Ensure uploads directory structure exists and is properly configured
 * This script should be run during deployment to ensure file persistence
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = path.join(__dirname, 'uploads');
const subdirectories = [
  'logos',
  'chance-images',
  'chance-images/original',
  'chance-images/large',
  'chance-images/medium',
  'chance-images/small',
  'chance-images/thumb',
  'page-images'
];

console.log('🔧 Ensuring uploads directory structure...');

// Create main uploads directory
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ Created uploads directory');
} else {
  console.log('✅ Uploads directory exists');
}

// Create subdirectories
subdirectories.forEach(subdir => {
  const subdirPath = path.join(uploadsDir, subdir);
  if (!fs.existsSync(subdirPath)) {
    fs.mkdirSync(subdirPath, { recursive: true });
    console.log(`✅ Created ${subdir} directory`);
  } else {
    console.log(`✅ ${subdir} directory exists`);
  }
});

// Create .gitkeep files to ensure directories are tracked in git
subdirectories.forEach(subdir => {
  const gitkeepPath = path.join(uploadsDir, subdir, '.gitkeep');
  if (!fs.existsSync(gitkeepPath)) {
    fs.writeFileSync(gitkeepPath, '# Keep this directory in git\n');
    console.log(`✅ Created .gitkeep in ${subdir}`);
  }
});

// Set proper permissions (if on Unix-like system)
try {
  if (process.platform !== 'win32') {
    fs.chmodSync(uploadsDir, 0o755);
    subdirectories.forEach(subdir => {
      const subdirPath = path.join(uploadsDir, subdir);
      fs.chmodSync(subdirPath, 0o755);
    });
    console.log('✅ Set proper directory permissions');
  }
} catch (error) {
  console.warn('⚠️  Could not set directory permissions:', error.message);
}

console.log('🎉 Uploads directory structure is ready!');
