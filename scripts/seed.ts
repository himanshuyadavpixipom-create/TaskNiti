/**
 * Loads two sample companies into an empty database.
 * Refuses to run when any company exists, so it can never touch real data.
 * `npm run db:seed -- --reset` first deletes only these sample companies and their .test users.
 * All sample people use the reserved .test domain, so no real inbox can receive mail.
 */
import 'dotenv/config';
import { hashPassword } from 'better-auth/crypto';
import { db, pool } from '../src/db/index';
import { eq, inArray, like } from 'drizzle-orm';
import { account, comments, memberships, notifications, projects, subtasks, tasks, user, workspaces } from '../src/db/schema';

type Role = 'owner' | 'manager' | 'member';
type Status = 'todo' | 'in_progress' | 'review' | 'done';
type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none';

interface Person {
  key: string;
  name: string;
  role: Role;
  designation: string;
}

interface SeedTask {
  title: string;
  status: Status;
  priority: Priority;
  assignee: string;
  dueInDays: number;
  subtasks?: string[];
  comment?: [author: string, body: string];
}

interface Company {
  name: string;
  slug: string;
  domain: string;
  industry: string;
  people: Person[];
  spaces: { name: string; description: string; color: 'lime' | 'mint' | 'info'; tasks: SeedTask[] }[];
}

const COMPANIES: Company[] = [
  {
    name: 'Demo Studio',
    slug: 'demostudio',
    domain: 'demostudio.test',
    industry: 'Software development',
    people: [
      { key: 'admin', name: 'Demo Studio Admin', role: 'owner', designation: 'Company admin' },
      { key: 'manager', name: 'Ananya Iyer', role: 'manager', designation: 'Manager' },
      { key: 'lead', name: 'Vikram Singh', role: 'manager', designation: 'Team lead' },
      { key: 'developer', name: 'Rahul Verma', role: 'member', designation: 'Developer' },
      { key: 'tester', name: 'Neha Gupta', role: 'member', designation: 'Tester' },
      { key: 'designer', name: 'Priya Sharma', role: 'member', designation: 'UI/UX designer' },
    ],
    spaces: [
      {
        name: 'Website redesign',
        description: 'New marketing site for a retail client.',
        color: 'lime',
        tasks: [
          { title: 'Finalise the homepage design', status: 'in_progress', priority: 'high', assignee: 'designer', dueInDays: 2, subtasks: ['Hero section', 'Pricing section'], comment: ['lead', 'Share the mobile version too.'] },
          { title: 'Build the contact form', status: 'todo', priority: 'medium', assignee: 'developer', dueInDays: 5 },
          { title: 'Test the checkout flow', status: 'review', priority: 'high', assignee: 'tester', dueInDays: 1 },
          { title: 'Set up analytics events', status: 'done', priority: 'low', assignee: 'developer', dueInDays: -2 },
        ],
      },
      {
        name: 'Mobile app',
        description: 'Android and iOS app for the same client.',
        color: 'info',
        tasks: [
          { title: 'Plan the sprint backlog', status: 'todo', priority: 'high', assignee: 'lead', dueInDays: 3 },
          { title: 'Fix the login crash', status: 'in_progress', priority: 'urgent', assignee: 'developer', dueInDays: 0 },
          { title: 'Write regression test cases', status: 'todo', priority: 'medium', assignee: 'tester', dueInDays: 4 },
          { title: 'Design the onboarding screens', status: 'review', priority: 'medium', assignee: 'designer', dueInDays: 2 },
        ],
      },
    ],
  },
  {
    name: 'Demo People',
    slug: 'demopeople',
    domain: 'demopeople.test',
    industry: 'HR software',
    people: [
      { key: 'admin', name: 'Demo People Admin', role: 'owner', designation: 'Company admin' },
      { key: 'manager', name: 'Meera Nair', role: 'manager', designation: 'Manager' },
      { key: 'lead', name: 'Arjun Kapoor', role: 'manager', designation: 'Team lead' },
      { key: 'developer', name: 'Rohit Das', role: 'member', designation: 'Developer' },
      { key: 'tester', name: 'Sana Khan', role: 'member', designation: 'Tester' },
      { key: 'designer', name: 'Pooja Reddy', role: 'member', designation: 'UI/UX designer' },
    ],
    spaces: [
      {
        name: 'HRMS portal',
        description: 'Employee self-service portal.',
        color: 'mint',
        tasks: [
          { title: 'Build the leave request API', status: 'in_progress', priority: 'high', assignee: 'developer', dueInDays: 2, subtasks: ['Create endpoint', 'Add validation'], comment: ['lead', 'Please finish this by Friday.'] },
          { title: 'Design the attendance dashboard', status: 'todo', priority: 'medium', assignee: 'designer', dueInDays: 4 },
          { title: 'Test the payslip download', status: 'review', priority: 'high', assignee: 'tester', dueInDays: 1 },
        ],
      },
      {
        name: 'Payroll module',
        description: 'Monthly payroll and statutory reports.',
        color: 'lime',
        tasks: [
          { title: 'Release payroll v2', status: 'done', priority: 'urgent', assignee: 'lead', dueInDays: -1 },
          { title: 'Fix PF calculation bug', status: 'todo', priority: 'urgent', assignee: 'developer', dueInDays: 6 },
          { title: 'Test salary slip edge cases', status: 'in_progress', priority: 'medium', assignee: 'tester', dueInDays: 1 },
        ],
      },
    ],
  },
];

const dueDate = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Deletes the sample companies, but only when every member uses a .test email. */
async function resetSampleCompanies() {
  const slugs = COMPANIES.map((c) => c.slug);
  const found = await db
    .select({ id: workspaces.id, email: user.email })
    .from(workspaces)
    .leftJoin(memberships, eq(memberships.workspaceId, workspaces.id))
    .leftJoin(user, eq(user.id, memberships.userId))
    .where(inArray(workspaces.slug, slugs));
  if (found.some((row) => row.email && !row.email.endsWith('.test'))) {
    throw new Error('A sample company has a real member. Not resetting.');
  }
  await db.transaction(async (tx) => {
    await tx.delete(workspaces).where(inArray(workspaces.slug, slugs));
    for (const company of COMPANIES) await tx.delete(user).where(like(user.email, `%@${company.domain}`));
  });
  console.log('Removed old sample companies.');
}

async function main() {
  const password = process.env.SEED_USER_PASSWORD;
  if (!password) throw new Error('SEED_USER_PASSWORD is missing in .env.');
  if (process.argv.includes('--reset')) await resetSampleCompanies();
  if ((await db.select({ id: workspaces.id }).from(workspaces).limit(1)).length) {
    throw new Error('Companies already exist. Seed runs only on an empty database.');
  }

  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    for (const company of COMPANIES) {
      const [workspace] = await tx
        .insert(workspaces)
        .values({ name: company.name, slug: company.slug, status: 'active', industry: company.industry, contactEmail: `admin@${company.domain}` })
        .returning();
      const workspaceId = workspace.id;
      const ids = new Map<string, string>();

      for (const person of company.people) {
        const userId = crypto.randomUUID();
        ids.set(person.key, userId);
        const email = `${person.key}@${company.domain}`;
        await tx.insert(user).values({ id: userId, name: person.name, email, emailVerified: true });
        await tx.insert(account).values({ id: crypto.randomUUID(), userId, accountId: userId, providerId: 'credential', password: passwordHash });
        await tx.insert(memberships).values({ workspaceId, userId, role: person.role, designation: person.designation });
      }

      const managers = company.people.filter((p) => p.role === 'manager');

      for (const space of company.spaces) {
        const [project] = await tx.insert(projects).values({ workspaceId, name: space.name, description: space.description, color: space.color }).returning();

        for (const [index, item] of space.tasks.entries()) {
          const [task] = await tx
            .insert(tasks)
            .values({
              workspaceId,
              projectId: project.id,
              title: item.title,
              status: item.status,
              priority: item.priority,
              assigneeId: ids.get(item.assignee),
              dueDate: dueDate(item.dueInDays),
              closedAt: item.status === 'done' ? new Date() : null,
              position: (index + 1) * 1000,
            })
            .returning();

          for (const [i, title] of (item.subtasks ?? []).entries()) {
            await tx.insert(subtasks).values({ workspaceId, taskId: task.id, title, completed: i === 0, position: (i + 1) * 1000 });
          }
          if (item.comment) {
            await tx.insert(comments).values({ workspaceId, taskId: task.id, authorId: ids.get(item.comment[0])!, body: item.comment[1] });
          }
          if (item.status === 'review') {
            for (const manager of managers) {
              await tx.insert(notifications).values({ workspaceId, userId: ids.get(manager.key)!, taskId: task.id, type: 'review_requested', title: 'Review requested', body: `"${item.title}" is ready for review.` });
            }
          }
        }
      }
      console.log(`${company.name}: ${company.people.length} people, ${company.spaces.length} spaces`);
    }
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
