/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@filex/tax-schemas",
    "@filex/calc-engine",
    "@filex/efile-adapters",
  ],
};

module.exports = nextConfig;
