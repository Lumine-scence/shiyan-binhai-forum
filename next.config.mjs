/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 原生 SQLite 模块必须声明为服务端外部包，不能被打包
  serverExternalPackages: [],
  // 生成自包含的服务端产物，便于在托管平台按 Node 服务运行
  output: 'standalone',
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  // 平台网关不接受静态资源路径里的方括号，因此页面不再使用动态段路由；
  // 这里把旧地址（/t/1、/u/1、/boards/1）重定向到新的查询参数地址
  async redirects() {
    return [
      { source: '/t/:id(\\d+)', destination: '/t?id=:id', permanent: false },
      { source: '/u/:number(\\d+)', destination: '/u?n=:number', permanent: false },
      { source: '/boards/:id(\\d+)', destination: '/boards/view?id=:id', permanent: false },
    ];
  },
};

export default nextConfig;
