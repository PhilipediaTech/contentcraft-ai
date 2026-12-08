export const PLANS = {
  free: { name: "Free", price: "£0", credits: 30, note: "For trying things out" },
  pro: { name: "Pro", price: "£9", credits: 500, note: "For writing every week" },
};

export const TYPES = {
  social: { name: "Social post", plural: "Social posts", credits: 1, hint: "A short post for LinkedIn, Instagram or Facebook" },
  email: { name: "Email", plural: "Emails", credits: 2, hint: "A newsletter, announcement or message to customers" },
  blog: { name: "Blog post", plural: "Blog posts", credits: 5, hint: "A full article with headings" },
};

export const STATUSES = { draft: "Draft", ready: "Ready", published: "Published" };

export const TONES = ["Friendly", "Professional", "Playful", "Direct"];

export const thisMonth = () => new Date().toISOString().slice(0, 7);

export function creditsFor(user) {
  const total = PLANS[user.plan]?.credits ?? PLANS.free.credits;
  const used = user.usageMonth === thisMonth() ? user.creditsUsed : 0;
  return { total, used: Math.min(used, total), left: Math.max(0, total - used) };
}
