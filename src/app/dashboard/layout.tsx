import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getOrCreateUserAndOrg } from "@/db";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, organization, subscription } = await getOrCreateUserAndOrg();

  return (
    <SidebarProvider>
      <AppSidebar user={user} organization={organization} subscription={subscription} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <h1 className="text-lg font-semibold">{organization.name}</h1>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

