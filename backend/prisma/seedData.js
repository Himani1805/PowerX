import bcrypt from 'bcryptjs';

export const DEMO_USERS = [
  { name: 'Admin User', email: 'admin@crm.com', password: 'admin123', role: 'ADMIN' },
  { name: 'Priya Mehta', email: 'manager@crm.com', password: 'manager123', role: 'MANAGER' },
  { name: 'Rahul Verma', email: 'sales@crm.com', password: 'sales123', role: 'SALES_EXECUTIVE' },
];

export const isDemoAccount = (email) =>
  process.env.DEMO_MODE !== 'false' && DEMO_USERS.some((user) => user.email === email);

const leadsData = [
  { firstName: "Aarav", lastName: "Sharma", email: "aarav.sharma@example.com", phone: "+91 98765 43210", organization: "Tech Innovations", status: "NEW" },
  { firstName: "Vivaan", lastName: "Patel", email: "vivaan.patel@example.com", phone: "+91 98765 43211", organization: "Global Solutions", status: "CONTACTED" },
  { firstName: "Aditya", lastName: "Verma", email: "aditya.verma@example.com", phone: "+91 98765 43212", organization: "Verma Enterprises", status: "QUALIFIED" },
  { firstName: "Vihaan", lastName: "Reddy", email: "vihaan.reddy@example.com", phone: "+91 98765 43213", organization: "Reddy Corp", status: "LOST" },
  { firstName: "Arjun", lastName: "Nair", email: "arjun.nair@example.com", phone: "+91 98765 43214", organization: "Nair Systems", status: "WON" },
  { firstName: "Sai", lastName: "Kumar", email: "sai.kumar@example.com", phone: "+91 98765 43215", organization: "Kumar & Co", status: "NEW" },
  { firstName: "Reyansh", lastName: "Gupta", email: "reyansh.gupta@example.com", phone: "+91 98765 43216", organization: "Gupta Traders", status: "CONTACTED" },
  { firstName: "Ayaan", lastName: "Singh", email: "ayaan.singh@example.com", phone: "+91 98765 43217", organization: "Singh Logistics", status: "QUALIFIED" },
  { firstName: "Krishna", lastName: "Iyer", email: "krishna.iyer@example.com", phone: "+91 98765 43218", organization: "Iyer Consulting", status: "LOST" },
  { firstName: "Ishaan", lastName: "Joshi", email: "ishaan.joshi@example.com", phone: "+91 98765 43219", organization: "Joshi Group", status: "WON" },
  { firstName: "Shaurya", lastName: "Mehta", email: "shaurya.mehta@example.com", phone: "+91 98765 43220", organization: "Mehta Finances", status: "NEW" },
  { firstName: "Atharva", lastName: "Malhotra", email: "atharva.malhotra@example.com", phone: "+91 98765 43221", organization: "Malhotra Tech", status: "CONTACTED" },
  { firstName: "Rohan", lastName: "Bhat", email: "rohan.bhat@example.com", phone: "+91 98765 43222", organization: "Bhat Design", status: "QUALIFIED" },
  { firstName: "Dhruv", lastName: "Saxena", email: "dhruv.saxena@example.com", phone: "+91 98765 43223", organization: "Saxena Exports", status: "LOST" },
  { firstName: "Kabir", lastName: "Desai", email: "kabir.desai@example.com", phone: "+91 98765 43224", organization: "Desai Industries", status: "WON" },
  { firstName: "Anika", lastName: "Roy", email: "anika.roy@example.com", phone: "+91 98765 43225", organization: "Roy Media", status: "NEW" },
  { firstName: "Diya", lastName: "Chopra", email: "diya.chopra@example.com", phone: "+91 98765 43226", organization: "Chopra Retail", status: "CONTACTED" },
  { firstName: "Myra", lastName: "Kapoor", email: "myra.kapoor@example.com", phone: "+91 98765 43227", organization: "Kapoor Services", status: "QUALIFIED" },
  { firstName: "Saanvi", lastName: "Jain", email: "saanvi.jain@example.com", phone: "+91 98765 43228", organization: "Jain Ventures", status: "LOST" },
  { firstName: "Aadhya", lastName: "Agarwal", email: "aadhya.agarwal@example.com", phone: "+91 98765 43229", organization: "Agarwal Solutions", status: "WON" },
];

const activitySamples = [
  { type: 'CALL', content: 'Intro call to understand the team requirements.' },
  { type: 'EMAIL', content: 'Sent the product overview and pricing proposal.' },
  { type: 'MEETING', content: 'Scheduled a product demo with the decision makers.' },
  { type: 'NOTE', content: 'Follow up next week after their internal review.' },
];

/**
 * Creates the demo accounts if they are missing and fills an empty pipeline
 * with sample leads. Existing data is left untouched.
 */
export const seedDemoData = async (prisma) => {
  const owners = [];
  for (const { password, ...user } of DEMO_USERS) {
    const existing = await prisma.user.findUnique({ where: { email: user.email } });
    owners.push(
      existing ||
        (await prisma.user.create({
          data: { ...user, password: await bcrypt.hash(password, 10) },
        }))
    );
  }

  if ((await prisma.lead.count()) > 0) return;

  const now = Date.now();
  const hour = 60 * 60 * 1000;

  for (const [index, lead] of leadsData.entries()) {
    const owner = owners[index % owners.length];
    const createdAt = new Date(now - (index + 1) * 9 * hour);
    await prisma.lead.create({
      data: {
        ...lead,
        ownerId: owner.id,
        createdAt,
        activities: {
          create: [0, 1].map((offset) => ({
            ...activitySamples[(index + offset) % activitySamples.length],
            userId: owner.id,
            createdAt: new Date(createdAt.getTime() + (offset + 1) * hour),
          })),
        },
      },
    });
  }
  console.log(`Seeded ${leadsData.length} sample leads.`);
};
