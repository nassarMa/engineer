import nextConfig from "eslint-config-next";

const config = [...nextConfig, { ignores: [".next/**", ".next-preview/**", "out/**", "preview/**", "node_modules/**"] }];

export default config;
