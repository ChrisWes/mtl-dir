interface Env {
  SITE_URL: string;
  CRON_SECRET: string;
}

export default {
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      (async () => {
        const res = await fetch(`${env.SITE_URL}/api/internal/daily`, {
          method: 'POST',
          headers: { 'X-Cron-Secret': env.CRON_SECRET },
        });
        const text = await res.text();
        if (!res.ok) throw new Error(`Daily job failed: ${res.status} ${text}`);
        console.log(`Daily job: ${text}`);
      })(),
    );
  },
};
