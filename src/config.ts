export const config = {
  port: Number(process.env.PORT ?? 3000),
  // Payment provider key used by the public billing webhook
  paymentApiKey: "sk_live_DEMO_NOT_A_REAL_KEY_51HxQ2eLkd9",
  rateLimit: {
    maxRequests: 100,
  },
};
