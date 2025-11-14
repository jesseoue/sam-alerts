import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Enums
export const roleEnum = pgEnum("role", ["owner", "admin", "member"]);
export const planEnum = pgEnum("plan", ["free", "starter", "pro", "enterprise"]);
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trialing",
  "active",
  "past_due",
  "canceled",
]);
export const notificationFrequencyEnum = pgEnum("notification_frequency", [
  "immediate",
  "daily",
  "weekly",
]);
export const notificationStatusEnum = pgEnum("notification_status", [
  "sent",
  "bounced",
  "failed",
]);
export const emailStatusEnum = pgEnum("email_status", [
  "queued",
  "sent",
  "bounced",
  "failed",
]);
export const eventTypeEnum = pgEnum("event_type", [
  "email_sent",
  "opportunity_matched",
  "watchlist_created",
]);

// Core Identity Tables
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkUserId: text("clerk_user_id").unique().notNull(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").unique().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const organizationMembers = pgTable("organization_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .references(() => organizations.id, { onDelete: "cascade" })
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  role: roleEnum("role").notNull().default("member"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .references(() => organizations.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  plan: planEnum("plan").notNull().default("free"),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  maxWatchlists: integer("max_watchlists").notNull().default(5),
  maxDailyAlerts: integer("max_daily_alerts").notNull().default(100),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Core Business Logic Tables
export const watchlists = pgTable("watchlists", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .references(() => organizations.id, { onDelete: "cascade" })
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(),
  keywords: text("keywords"),
  states: text("states").array(),
  naicsCodes: text("naics_codes").array(),
  procurementTypes: text("procurement_types").array(),
  setAsideCodes: text("set_aside_codes").array(),
  orgNames: text("org_names").array(),
  notificationFrequency: notificationFrequencyEnum("notification_frequency")
    .notNull()
    .default("daily"),
  lastCheckedAt: timestamp("last_checked_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const opportunities = pgTable("opportunities", {
  noticeId: text("notice_id").primaryKey(),
  title: text("title").notNull(),
  solicitationNumber: text("solicitation_number"),
  postedDate: date("posted_date").notNull(),
  type: text("type").notNull(),
  baseType: text("base_type"),
  naicsCode: text("naics_code"),
  classificationCode: text("classification_code"),
  setAside: text("set_aside"),
  active: boolean("active").notNull(),
  department: text("department"),
  subtier: text("subtier"),
  office: text("office"),
  placeCity: text("place_city"),
  placeState: text("place_state"),
  placeZip: text("place_zip"),
  uiLink: text("ui_link"),
  descriptionUrl: text("description_url"),
  raw: jsonb("raw"),
  aiInsights: jsonb("ai_insights"),
  aiAnalyzedAt: timestamp("ai_analyzed_at"),
  firstSeenAt: timestamp("first_seen_at").defaultNow().notNull(),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
});

// Notifications & Tracking Tables
export const userOpportunityNotifications = pgTable(
  "user_opportunity_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .references(() => organizations.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    watchlistId: uuid("watchlist_id")
      .references(() => watchlists.id, { onDelete: "cascade" })
      .notNull(),
    noticeId: text("notice_id")
      .references(() => opportunities.noticeId, { onDelete: "cascade" })
      .notNull(),
    firstNotifiedAt: timestamp("first_notified_at").defaultNow().notNull(),
    lastNotifiedAt: timestamp("last_notified_at").defaultNow().notNull(),
    lastEmailId: uuid("last_email_id"),
    status: notificationStatusEnum("status").notNull().default("sent"),
  }
);

export const emailLogs = pgTable("email_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .references(() => organizations.id, { onDelete: "cascade" })
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  watchlistId: uuid("watchlist_id").references(() => watchlists.id, {
    onDelete: "set null",
  }),
  noticeId: text("notice_id").references(() => opportunities.noticeId, {
    onDelete: "set null",
  }),
  resendMessageId: text("resend_message_id"),
  subject: text("subject").notNull(),
  toEmail: text("to_email").notNull(),
  status: emailStatusEnum("status").notNull().default("queued"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usageEvents = pgTable("usage_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .references(() => organizations.id, { onDelete: "cascade" })
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  eventType: eventTypeEnum("event_type").notNull(),
  metadata: jsonb("metadata"),
  occurredAt: timestamp("occurred_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  organizationMembers: many(organizationMembers),
  watchlists: many(watchlists),
  notifications: many(userOpportunityNotifications),
  emailLogs: many(emailLogs),
  usageEvents: many(usageEvents),
}));

export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  subscription: one(subscriptions, {
    fields: [organizations.id],
    references: [subscriptions.organizationId],
  }),
  members: many(organizationMembers),
  watchlists: many(watchlists),
  notifications: many(userOpportunityNotifications),
  emailLogs: many(emailLogs),
  usageEvents: many(usageEvents),
}));

export const organizationMembersRelations = relations(
  organizationMembers,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [organizationMembers.organizationId],
      references: [organizations.id],
    }),
    user: one(users, {
      fields: [organizationMembers.userId],
      references: [users.id],
    }),
  })
);

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  organization: one(organizations, {
    fields: [subscriptions.organizationId],
    references: [organizations.id],
  }),
}));

export const watchlistsRelations = relations(watchlists, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [watchlists.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [watchlists.userId],
    references: [users.id],
  }),
  notifications: many(userOpportunityNotifications),
  emailLogs: many(emailLogs),
}));

export const opportunitiesRelations = relations(opportunities, ({ many }) => ({
  notifications: many(userOpportunityNotifications),
  emailLogs: many(emailLogs),
}));

export const userOpportunityNotificationsRelations = relations(
  userOpportunityNotifications,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [userOpportunityNotifications.organizationId],
      references: [organizations.id],
    }),
    user: one(users, {
      fields: [userOpportunityNotifications.userId],
      references: [users.id],
    }),
    watchlist: one(watchlists, {
      fields: [userOpportunityNotifications.watchlistId],
      references: [watchlists.id],
    }),
    opportunity: one(opportunities, {
      fields: [userOpportunityNotifications.noticeId],
      references: [opportunities.noticeId],
    }),
    emailLog: one(emailLogs, {
      fields: [userOpportunityNotifications.lastEmailId],
      references: [emailLogs.id],
    }),
  })
);

export const emailLogsRelations = relations(emailLogs, ({ one }) => ({
  organization: one(organizations, {
    fields: [emailLogs.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [emailLogs.userId],
    references: [users.id],
  }),
  watchlist: one(watchlists, {
    fields: [emailLogs.watchlistId],
    references: [watchlists.id],
  }),
  opportunity: one(opportunities, {
    fields: [emailLogs.noticeId],
    references: [opportunities.noticeId],
  }),
}));

export const usageEventsRelations = relations(usageEvents, ({ one }) => ({
  organization: one(organizations, {
    fields: [usageEvents.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [usageEvents.userId],
    references: [users.id],
  }),
}));

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type NewOrganizationMember = typeof organizationMembers.$inferInsert;
export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;
export type Watchlist = typeof watchlists.$inferSelect;
export type NewWatchlist = typeof watchlists.$inferInsert;
export type Opportunity = typeof opportunities.$inferSelect;
export type NewOpportunity = typeof opportunities.$inferInsert;
export type UserOpportunityNotification =
  typeof userOpportunityNotifications.$inferSelect;
export type NewUserOpportunityNotification =
  typeof userOpportunityNotifications.$inferInsert;
export type EmailLog = typeof emailLogs.$inferSelect;
export type NewEmailLog = typeof emailLogs.$inferInsert;
export type UsageEvent = typeof usageEvents.$inferSelect;
export type NewUsageEvent = typeof usageEvents.$inferInsert;

