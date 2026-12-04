/** @type {import('next').NextConfig} */
const nextConfig = {
  // No basePath
  output: 'export',
  images: {
    unoptimized: true,
  },
}

module.exports = nextConfig