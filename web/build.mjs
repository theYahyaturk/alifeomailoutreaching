import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  outfile: 'dist/index.js',
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  minify: true,
});

console.log('Built dist/index.js');
