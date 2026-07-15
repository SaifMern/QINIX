import { Suspense } from "react";
import { BrowserRouter, useRoutes } from "react-router-dom";
import PendingQuizNotification from "@/components/dashboard/PendingQuizNotification";
import { SessionTimeoutProvider } from "@/components/dashboard/SessionTimeoutProvider";
import { routeDefinitions } from "./routeDefinitions";

function RouteRenderer() {
  return useRoutes(routeDefinitions);
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <SessionTimeoutProvider>
        <PendingQuizNotification />
        <Suspense fallback={null}>
          <RouteRenderer />
        </Suspense>
      </SessionTimeoutProvider>
    </BrowserRouter>
  );
}
