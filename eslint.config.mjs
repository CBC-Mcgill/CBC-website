import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

// public/hackathon-3d is the hand-written scene runtime (plain JS, vendored three.js), served as-is.
const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, { ignores: ['public/hackathon-3d/**'] }];

export default eslintConfig;
