"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { AppSidebar } from "@/components/app-sidebar";
import { UserRoleBadge } from "@/components/status-badges";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { ApiError, getCurrentUser } from "@/lib/api";

function AuthShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/login";

  const {
    data: user,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["auth-user"],
    queryFn: getCurrentUser,
    enabled: !isLoginPage,
    staleTime: 60_000,
  });

  const isUnauthenticated =
    isError && error instanceof ApiError && error.status === 401;

  useEffect(() => {
    if (!isLoginPage && isUnauthenticated) {
      router.replace("/login");
    }
  }, [isLoginPage, isUnauthenticated, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <>
      {(isLoading || isUnauthenticated) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}
      <SidebarProvider>
        <AppSidebar user={user} />
        <SidebarInset className="bg-muted/30">
          <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <span className="text-sm font-medium text-muted-foreground">
                Test Suite Dashboard — sc-frontend E2E
              </span>
            </div>
            {user && <UserRoleBadge role={user.role} />}
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-16 md:p-6 md:pb-16">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <AuthShellInner>{children}</AuthShellInner>
    </Suspense>
  );
}
