import type { NextConfig } from 'next';

// 数据库与超星凭证一律运行时读取：平台部署（生产）由流水线在 secret/env_file 阶段
// 注入真实环境变量（指向 product 库），预览/本地由沙箱变量与 .env 提供。
// 勿在此处内联连接值字面量——构建期替换会屏蔽运行时注入，曾把生产切到开发库。
const nextConfig: NextConfig = {
  allowedDevOrigins: ['*.dev.coze.site'],
  images: {
    // 不要放开为 hostname: '*'：那会把 /_next/image 变成任意主机的开放图片代理
    // （带宽滥用 + 对内网可解析主机的 SSRF 面）。新增外部图源请逐个显式登记。
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'photo.chaoxing.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
