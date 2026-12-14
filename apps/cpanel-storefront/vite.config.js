import {defineConfig} from 'vite';
export default defineConfig({base:'./',assetsInclude:['**/*.glb'],esbuild:{jsx:'automatic',jsxImportSource:'react'}});
