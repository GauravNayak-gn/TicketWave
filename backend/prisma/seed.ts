/**
 * Seeds the development database with demo users and a spread of upcoming
 * events so the UI has something to show right after setup.
 *
 * Run with: npm run seed
 */
import { config } from 'dotenv';

// Same precedence rule as the server: the backend's own .env wins.
config({ override: true });

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const daysFromNow = (days: number, hour: number, minute = 0): Date => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const ADMIN_EMAIL = 'admin@ticketwave.dev';
const DEMO_EMAIL = 'demo@ticketwave.dev';

async function seedUsers() {
  const password = await bcrypt.hash('Password123!', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: { name: 'Event Admin', email: ADMIN_EMAIL, password: adminPassword, role: 'ADMIN' },
  });

  const demo = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { name: 'Demo User', email: DEMO_EMAIL, password, role: 'USER' },
  });

  return { admin, demo };
}

async function seedEvents() {
  const events = [
    {
      eventCode: 'ARIJIT-LIVE-26',
      name: 'Arijit Singh Live in Concert',
      venue: 'DY Patil Stadium, Navi Mumbai',
      category: 'concert',
      dateTime: daysFromNow(3, 19),
      ticketPrice: 2500,
      seatsAvailable: 500,
    },
    {
      eventCode: 'FUTURESTACK-26',
      name: 'FutureStack Tech Conference 2026',
      venue: 'KTPO Convention Centre, Bengaluru',
      category: 'conference',
      dateTime: daysFromNow(7, 9, 30),
      ticketPrice: 1500,
      seatsAvailable: 300,
    },
    {
      eventCode: 'MI-VS-CSK-26',
      name: 'IPL: Mumbai Indians vs Chennai Super Kings',
      venue: 'Wankhede Stadium, Mumbai',
      category: 'sports',
      dateTime: daysFromNow(5, 15, 30),
      ticketPrice: 3200,
      seatsAvailable: 800,
    },
    {
      eventCode: 'HAMLET-PLAY-26',
      name: 'Hamlet — National Theatre Production',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      dateTime: daysFromNow(2, 18, 30),
      ticketPrice: 900,
      seatsAvailable: 200,
    },
    {
      eventCode: 'SUNBURN-PUNE-26',
      name: 'Sunburn EDM Night',
      venue: 'Mahalaxmi Lawns, Pune',
      category: 'concert',
      dateTime: daysFromNow(10, 20),
      ticketPrice: 2000,
      seatsAvailable: 1000,
    },
    {
      eventCode: 'PRODLEADS-MEET-26',
      name: 'Product Leaders Meetup: Shipping AI Features',
      venue: 'WeWork BKC, Mumbai',
      category: 'conference',
      dateTime: daysFromNow(1, 18),
      ticketPrice: 499,
      seatsAvailable: 120,
    },
    {
      eventCode: 'STANDUP-NEARLYFULL-26',
      name: 'An Evening of Stand-up Comedy',
      venue: 'Good Shepherd Auditorum, Bengaluru',
      category: 'theatre',
      dateTime: daysFromNow(4, 19),
      ticketPrice: 600,
      seatsAvailable: 6, // nearly sold out — exercises the low-seats badge
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }
}

async function main() {
  const { admin, demo } = await seedUsers();
  await seedEvents();

  console.log('Seed complete.');
  console.log(`  Admin:    ${admin.email} / Admin@123`);
  console.log(`  Demo user: ${demo.email} / Password123!`);
  console.log(`  Events:   ${await prisma.event.count()}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
