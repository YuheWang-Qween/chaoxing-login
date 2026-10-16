import type { NextConfig } from 'next';

// 构建期内联兜底：部署流水线在 build 之后才注入平台环境变量（secret/env_file 阶段），
// middleware 与服务端 bundle 在构建时拿不到运行时变量，会直接全站 500。
// 运行时仍有 dotenv(.env) 与平台注入通道，此处为构建期快照。
const nextConfig: NextConfig = {
  env: {
    COZE_SUPABASE_URL: "https://br-hunky-swan-df53bbee.supabase2.aidap-global.cn-beijing.volces.com",
    COZE_SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjMzNjkzNjcwMjEsInJvbGUiOiJhbm9uIn0.wVr4rHwP3BHzD4djwvZ6Dl_B0KpXzWm4BPDSwqO_V8M",
    COZE_SUPABASE_SERVICE_ROLE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjMzNjkzNjcwMjEsInJvbGUiOiJzZXJ2aWNlX3JvbGUifQ.AKncXIOQpzlaxRAlPi5Msr5EvUZXLbqC7PqvKfPKl98",
    CHAOXING_APPID: "e168f6c597e24286a0f929dd8b877fe6",
    CHAOXING_SECRET: "d2Ua6is4e6Xf048K",
    CHAOXING_FIDS: "1385",
    // 回调地址不内联固定值：预览由 .env 提供（超星后台登记的是预览域名），
    // 线上为空时在发起授权处按请求 origin 动态生成，避免写死单域名锁死其他环境。
    CHAOXING_REDIRECT_URI: process.env.CHAOXING_REDIRECT_URI ?? "",
  },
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
