import fs from 'fs';
import path from 'path';

const folders = [
  'src',
  'src/database',
  'src/database/entities',
  'src/database/migrations',
  'src/routes',
  'public',
  'dist'
];

folders.forEach(folder => {
  const fullPath = path.join(process.cwd(), folder);
  if (fs.existsSync(fullPath)) {
    } else {
    }
});
