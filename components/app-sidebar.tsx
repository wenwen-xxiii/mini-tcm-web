"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Boxes,
  FlaskConical,
  GitPullRequest,
  Globe,
  LayoutDashboard,
  LogOut,
  PlayCircle,
} from "lucide-react";
import { toast } from "sonner";

import { UserRoleBadge } from "@/components/status-badges";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { logout } from "@/lib/api";
import type { User } from "@/lib/types";

const navItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Components",
    href: "/components",
    icon: Boxes,
  },
  {
    title: "Reviews",
    href: "/reviews",
    icon: GitPullRequest,
  },
  {
    title: "Test Runs",
    href: "/runs",
    icon: PlayCircle,
  },
  {
    title: "Environments",
    href: "/environments",
    icon: Globe,
  },
];

function SidebarNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <SidebarMenu>
      {navItems.map((item) => {
        const isActive =
          pathname !== null &&
          (item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href));

        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              render={<Link href={item.href} />}
              isActive={isActive}
              tooltip={item.title}
            >
              <item.icon />
              <span>{item.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function ActiveSidebarNav() {
  const pathname = usePathname();
  return <SidebarNavLinks pathname={pathname} />;
}

export function AppSidebar({ user }: { user?: User }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      setConfirmOpen(false);
      queryClient.clear();
      toast.success("Signed out.");
      router.push("/login");
    },
    onError: () => {
      setConfirmOpen(false);
      queryClient.clear();
      router.push("/login");
    },
  });

  return (
    <Sidebar>
      <SidebarHeader className="border-b px-4 py-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <FlaskConical className="size-5 text-primary" />
          <div className="min-w-0">
            <span className="block truncate text-sm leading-tight">
              Test Suite Dashboard
            </span>
            <span className="block truncate text-[11px] font-normal text-muted-foreground">
              sc-frontend E2E
            </span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <Suspense fallback={<SidebarNavLinks pathname={null} />}>
              <ActiveSidebarNav />
            </Suspense>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {user && (
        <SidebarFooter className="border-t p-3 pb-8">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <UserRoleBadge role={user.role} />
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Sign out"
                    disabled={logoutMutation.isPending}
                  />
                }
              >
                <LogOut className="size-4" />
                <span className="sr-only">Sign out</span>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sign out?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to sign out of Test Suite Dashboard?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={logoutMutation.isPending}>
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={logoutMutation.isPending}
                    onClick={() => logoutMutation.mutate()}
                  >
                    {logoutMutation.isPending ? "Signing out..." : "Sign out"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
