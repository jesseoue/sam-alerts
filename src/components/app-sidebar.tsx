"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import type { User as DbUser, Organization, Subscription } from "@/db/schema";
import { UserButton } from "@clerk/nextjs";
import { AlertCircle, Building, Home, List, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    title: "Watchlists",
    href: "/dashboard/watchlists",
    icon: List,
  },
  {
    title: "Organization",
    href: "/dashboard/organization",
    icon: Building,
  },
  {
    title: "Account",
    href: "/dashboard/account",
    icon: User,
  },
];

interface AppSidebarProps {
  user: DbUser;
  organization: Organization;
  subscription: Subscription;
}

export function AppSidebar({ user, organization, subscription }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-2 py-2">
          <Link href="/dashboard" className="flex items-center gap-2">
            <AlertCircle className="h-6 w-6" />
            <span className="text-lg font-bold">SAM Bid Alerts</span>
          </Link>
          <p className="text-xs text-muted-foreground mt-1 px-2">
            {organization.name}
          </p>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={isActive}>
                      <Link href={item.href}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Subscription</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="px-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <p className="font-medium capitalize">{subscription.plan} Plan</p>
                {subscription.status === "trialing" && (
                  <Badge variant="secondary" className="text-xs">Trial</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {subscription.maxWatchlists} watchlists • {subscription.maxDailyAlerts} daily alerts
              </p>
              {subscription.status === "trialing" && subscription.currentPeriodEnd && (
                <p className="text-xs text-muted-foreground mt-1">
                  Trial ends {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </p>
              )}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="flex-1 text-sm">
            <p className="font-medium truncate">{user.email}</p>
          </div>
          <UserButton afterSignOutUrl="/" />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

