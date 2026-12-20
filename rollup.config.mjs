import { cpSync } from 'node:fs';
import lwc from '@lwc/rollup-plugin';
import replace from '@rollup/plugin-replace';
import terser from '@rollup/plugin-terser';

const production = !process.env.ROLLUP_WATCH;

// Copies index.html and images next to the bundle.
const copyStatic = {
    name: 'copy-static',
    writeBundle() {
        cpSync('src/index.html', 'dist/index.html');
        cpSync('src/assets', 'dist/assets', { recursive: true });
    }
};

export default {
    input: 'src/index.js',
    output: {
        file: 'dist/app.js',
        format: 'iife'
    },
    plugins: [
        replace({
            preventAssignment: true,
            'process.env.NODE_ENV': JSON.stringify(production ? 'production' : 'development')
        }),
        lwc({ rootDir: 'src/modules', disableSyntheticShadowSupport: true }),
        production && terser(),
        copyStatic
    ]
};
