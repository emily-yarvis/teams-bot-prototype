import Database from "better-sqlite3";
import path from "node:path";
import { MessageRecord } from "../storage/types";

const dbPath = process.env.CONVERSATIONS_DB_PATH
  ? path.resolve(process.env.CONVERSATIONS_DB_PATH)
  : path.resolve(__dirname, "../storage/conversations.db");

const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS conversations (
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    activity_id TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    blob TEXT NOT NULL
  )
`);

const conversationIdArg = process.argv.find((arg) => arg.startsWith("--conversation-id="));
const conversationId =
  conversationIdArg?.split("=")[1] ||
  (
    db
      .prepare(
        "SELECT conversation_id FROM conversations ORDER BY timestamp DESC LIMIT 1"
      )
      .get() as { conversation_id?: string } | undefined
  )?.conversation_id;

if (!conversationId) {
  console.error(
    "No conversation found. Send the bot one message in Teams first, then run this script again."
  );
  process.exit(1);
}

const now = Date.now();
const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

const seededMessages: Array<Pick<MessageRecord, "name" | "content" | "timestamp">> = [
  {
    name: "Emily",
    content: "We need to finalize the launch plan for the analytics dashboard by Friday.",
    timestamp: minutesAgo(28),
  },
  {
    name: "Jordan",
    content: "Engineering is mostly done, but the CSV export bug is still open.",
    timestamp: minutesAgo(26),
  },
  {
    name: "Priya",
    content: "Design is ready except for the empty state illustrations.",
    timestamp: minutesAgo(24),
  },
  {
    name: "Marco",
    content: "Contoso asked whether the dashboard supports weekly email reports.",
    timestamp: minutesAgo(22),
  },
  {
    name: "Sam",
    content: "Deployment will happen in West US 2 first, then East US.",
    timestamp: minutesAgo(20),
  },
  {
    name: "Emily",
    content: "Jordan, can you fix the CSV export bug by Thursday?",
    timestamp: minutesAgo(18),
  },
  {
    name: "Jordan",
    content: "Yes, I can take the CSV export fix and have it ready by Thursday afternoon.",
    timestamp: minutesAgo(16),
  },
  {
    name: "Priya",
    content: "I will finish the empty state illustrations by tomorrow afternoon.",
    timestamp: minutesAgo(14),
  },
  {
    name: "Marco",
    content: "I need someone to review the demo script before Monday.",
    timestamp: minutesAgo(12),
  },
  {
    name: "Emily",
    content: "I will review Marco's demo script by Friday morning.",
    timestamp: minutesAgo(10),
  },
  {
    name: "Sam",
    content: "I will draft the deployment checklist today and share it before 5 PM.",
    timestamp: minutesAgo(8),
  },
  {
    name: "Emily",
    content: "The launch date is June 28 unless the CSV issue slips.",
    timestamp: minutesAgo(6),
  },
  {
    name: "Priya",
    content: 'The empty state should say "No insights yet" instead of "No data found."',
    timestamp: minutesAgo(4),
  },
];

const insert = db.prepare(
  "INSERT INTO conversations (conversation_id, role, name, content, activity_id, timestamp, blob) VALUES (?, ?, ?, ?, ?, ?, ?)"
);

const insertMany = db.transaction(() => {
  seededMessages.forEach((message, index) => {
    const record: MessageRecord = {
      conversation_id: conversationId,
      role: "user",
      name: message.name,
      content: message.content,
      activity_id: `seed-${Date.now()}-${index}`,
      timestamp: message.timestamp,
    };

    insert.run(
      record.conversation_id,
      record.role,
      record.name,
      record.content,
      record.activity_id,
      record.timestamp,
      JSON.stringify(record)
    );
  });
});

insertMany();

console.log(`Seeded ${seededMessages.length} messages into conversation: ${conversationId}`);
console.log("Try: summarize the last hour");
console.log("Try: find action items from today");
console.log("Try: search for Contoso");
