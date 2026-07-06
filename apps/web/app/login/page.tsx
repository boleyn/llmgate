'use client';

import {
  ArrowRight,
  BarChart3,
  EyeOff,
  Eye,
  Grid2X2,
  KeyRound,
  LockKeyhole,
  Loader2,
  Plug,
  Route,
  ScrollText,
  ShieldCheck,
  User
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import styles from './page.module.css';

const featureCards = [
  {
    icon: <Plug aria-hidden="true" />,
    title: '统一接入管理',
    text: '兼容多种模型与应用接入方式，降低接入与切换成本。'
  },
  {
    icon: <ShieldCheck aria-hidden="true" />,
    title: '权限与调用治理',
    text: '用户、密钥、策略与审计全链路管理，边界清晰可追踪。'
  },
  {
    icon: <BarChart3 aria-hidden="true" />,
    title: '配额与监控分析',
    text: '按用户、应用或模型配置额度，实时查看用量与趋势。'
  }
];

const particles = Array.from({ length: 26 }, (_, index) => index);

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const account = String(formData.get('account') ?? '');
    const password = String(formData.get('password') ?? '');

    setLoading(true);
    setError('');
    const response = await fetch('/api/internal/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account, password })
    });
    setLoading(false);

    if (!response.ok) {
      setError('账号或密码不正确');
      return;
    }

    router.push('/dashboard');
  };

  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-label="LLM Gate 产品介绍">
        <div className={styles.starField} aria-hidden="true">
          {particles.map((particle) => (
            <span key={particle} className={styles.particle} />
          ))}
        </div>
        <div className={styles.arcOne} aria-hidden="true" />
        <div className={styles.arcTwo} aria-hidden="true" />

        <div className={styles.brand}>
          <img src="/logo.png" alt="" className={styles.logo} />
          <div>
            <strong>LLM Gate</strong>
            <span>统一模型网关</span>
          </div>
        </div>

        <div className={styles.heroCopy}>
          <div className={styles.badge}>
            <ShieldCheck aria-hidden="true" />
            统一接入 · 安全治理 · 可观测运营
          </div>
          <h1>
            统一模型入口，
            <span>掌控每一次模型调用</span>
          </h1>
          <p>将模型接入、API Key、权限、配额、路由与调用审计收拢到一个清晰稳定的控制台，支撑团队安全、规范、高效地使用大模型。</p>
        </div>

        <div className={styles.constellation}>
          <div className={styles.orbitOuter} />
          <div className={styles.orbitInner} />
          <div className={styles.platformGlow} />
          <div className={styles.diamond}>
            <div className={styles.diamondFace}>
              <KeyRound aria-hidden="true" />
              <span>LLM</span>
              <strong>Gate</strong>
            </div>
          </div>

          <div className={`${styles.orbitItem} ${styles.orbitItemRoute}`} aria-hidden="true">
            <div className={styles.floatTag}>
              <Route />
              模型路由
            </div>
          </div>
          <div className={`${styles.orbitItem} ${styles.orbitItemAudit}`} aria-hidden="true">
            <div className={styles.floatTag}>
              <ScrollText />
              调用审计
            </div>
          </div>
          <div className={`${styles.orbitItem} ${styles.orbitItemAccess}`} aria-hidden="true">
            <div className={styles.floatTag}>
              <Grid2X2 />
              应用接入
            </div>
          </div>
          <div className={`${styles.orbitItem} ${styles.orbitItemPermission}`} aria-hidden="true">
            <div className={styles.floatTag}>
              <LockKeyhole />
              权限控制
            </div>
          </div>
          <div className={`${styles.orbitItem} ${styles.orbitItemQuota}`} aria-hidden="true">
            <div className={styles.floatTag}>
              <BarChart3 />
              配额策略
            </div>
          </div>
        </div>

        <div className={styles.featureGrid}>
          {featureCards.map((item) => (
            <article key={item.title} className={styles.featureCard}>
              <div className={styles.featureIcon}>{item.icon}</div>
              <div>
                <h2>{item.title}</h2>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.loginSide} aria-label="登录 LLM Gate 控制台">
        <div className={styles.loginPanel}>
          <div className={styles.loginHeader}>
            <span>控制台登录</span>
            <h2>欢迎回来</h2>
            <p>登录后可管理模型、用户、配额与 API Key。</p>
          </div>

          <form onSubmit={login} className={styles.form}>
            <label className={styles.field}>
              <span>账号</span>
              <div className={styles.inputWrap}>
                <User aria-hidden="true" />
                <input name="account" autoComplete="username" defaultValue="admin" placeholder="请输入账号" required suppressHydrationWarning />
              </div>
            </label>
            <label className={styles.field}>
              <span>密码</span>
              <div className={styles.inputWrap}>
                <LockKeyhole aria-hidden="true" />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="请输入密码"
                  required
                  suppressHydrationWarning
                />
                <button
                  type="button"
                  className={styles.eyeButton}
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                  title={showPassword ? '隐藏密码' : '显示密码'}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </label>

            {error && <p className={styles.error}>{error}</p>}

            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className={styles.spinner} aria-hidden="true" />
                  正在登录
                </>
              ) : (
                <>
                  登录控制台
                  <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className={styles.divider}>
            <span>或</span>
          </div>

          <a href="/api/internal/feishu/login" className={styles.secondaryButton}>
            <span className={styles.feishuMark} aria-hidden="true">
              <i />
            </span>
            飞书快捷登录
          </a>

          <p className={styles.loginHint}>支持本地账号与企业登录</p>
        </div>
      </section>
    </main>
  );
}
