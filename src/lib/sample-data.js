import { prisma } from "./db";
import { TYPES, thisMonth } from "./plans";

const PLANT_POST = `# How to choose your first house plant

Most house plants that die were the wrong plant for the room. A few minutes of looking around before you buy will save you money and guilt.

## Check how much light you have

Stand where the plant will live at midday. If you can read comfortably without a lamp, most leafy plants will cope. If you can't, look for one sold as "low light", such as a snake plant or a ZZ plant.

## Pick something that forgives you

You will forget to water it. Everyone does. Pothos, spider plants and snake plants all bounce back from a couple of dry weeks, which makes them kind first plants.

## Water less than you think

More plants are lost to too much water than too little. Push a finger into the soil. If it feels damp, wait a few days and check again.

## Start with one

Keep one plant happy for three months before you buy the next. By then you'll know your windows, your radiators and your own habits.`;

const SALE_EMAIL = `Subject: Our spring plant sale starts on Friday

Hi [first name],

Spring is nearly here, and the shop is full. From Friday there's 20% off every house plant.

A few things worth knowing:

- Buy a large plant and we'll add a pot for free.
- Subscribers can shop from 6pm on Thursday.
- The sale ends on Sunday evening.

Not sure what would suit your room? Reply with a photo and we'll suggest something.

Warm wishes,
[Your name]`;

const SALE_POST = `🌿 Your windowsill called. It's lonely.

Our spring sale starts on Friday:

→ 20% off every house plant
→ A free pot with large plants
→ Good advice, always free

Tag the friend who talks to their plants.

#SpringSale #HousePlants`;

const MONTH_EMAIL = `Subject: What to plant this month

Hi [first name],

The soil is warming up, so here are three jobs for this month.

Sow broad beans outdoors. Put them 5cm deep and 20cm apart, and cover them if frost is forecast.

Start tomatoes on a windowsill. They need warmth now and light later, so turn the pots every few days.

Feed the soil. A thin layer of compost today saves a lot of watering in July.

See you on the plot,
[Your name]`;

const WATER_POST = `Three ways to use less water in the garden:

→ Water in the evening, not at noon
→ Cover bare soil with mulch
→ Catch rain in a water butt

Which one are you trying first?

#Gardening #SaveWater`;

// When each example is planned for, in days from now.
const PLAN = [["ready", 2], ["ready", 4], ["draft", 4], ["published", -3], ["draft", 9]];

const PROJECTS = [
  ["Spring launch", [
    ["blog", "How to choose your first house plant", PLANT_POST, true],
    ["email", "Our spring plant sale starts on Friday", SALE_EMAIL],
    ["social", "Spring plant sale", SALE_POST],
  ]],
  ["Newsletter", [
    ["email", "What to plant this month", MONTH_EMAIL],
    ["social", "Saving water in the garden", WATER_POST, true],
  ]],
];

export async function addSampleData(userId) {
  let credits = 0;
  let age = 0;
  for (const [name, drafts] of PROJECTS) {
    const project = await prisma.project.create({ data: { userId, name } });
    for (const [type, title, body, favourite = false] of drafts) {
      const [status, inDays] = PLAN[age];
      credits += TYPES[type].credits;
      await prisma.content.create({
        data: {
          status, planDate: new Date(Date.now() + inDays * 86_400_000).toISOString().slice(0, 10),
          userId, projectId: project.id, type, title, brief: title, body, favourite,
          credits: TYPES[type].credits, source: "example", createdAt: new Date(Date.now() - ++age * 20 * 3_600_000),
        },
      });
    }
  }
  await prisma.user.update({ where: { id: userId }, data: {
      usageMonth: thisMonth(), creditsUsed: credits,
      voiceAbout: "A small plant shop that helps beginners.",
      voiceStyle: "Warm and a little funny. Short sentences.",
      voiceAvoid: "unlock, game-changer, elevate",
    } });
}
