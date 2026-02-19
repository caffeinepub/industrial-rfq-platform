import { createRouter, createRoute, createRootRoute, RouterProvider, Outlet } from '@tanstack/react-router';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useGetCallerUserProfile } from './hooks/useQueries';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import ProfileSetupPage from './pages/ProfileSetupPage';
import RfqDashboard from './pages/RfqDashboard';
import CreateRfqPage from './pages/CreateRfqPage';
import RfqDetailPage from './pages/RfqDetailPage';
import SubmitQuotationPage from './pages/SubmitQuotationPage';
import MyQuotationsPage from './pages/MyQuotationsPage';

// Root component with proper naming for React hooks
function RootComponent() {
  const { identity, isInitializing } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading, isFetched } = useGetCallerUserProfile();
  
  const isAuthenticated = !!identity;
  
  // Show loading state during initialization
  if (isInitializing || (isAuthenticated && profileLoading)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }
  
  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <LoginPage />;
  }
  
  // Show profile setup if authenticated but no profile
  const showProfileSetup = isAuthenticated && isFetched && userProfile === null;
  if (showProfileSetup) {
    return <ProfileSetupPage />;
  }
  
  // Render layout with outlet for authenticated users with profile
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

// Root route with layout
const rootRoute = createRootRoute({
  component: RootComponent,
});

// Dashboard route
const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: RfqDashboard,
});

// Create RFQ route
const createRfqRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/rfqs/create',
  component: CreateRfqPage,
});

// RFQ detail route
const rfqDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/rfqs/$id',
  component: RfqDetailPage,
});

// Submit quotation route
const submitQuotationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/rfqs/$id/quote',
  component: SubmitQuotationPage,
});

// My quotations route
const myQuotationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/my-quotations',
  component: MyQuotationsPage,
});

// Create router
const routeTree = rootRoute.addChildren([
  dashboardRoute,
  createRfqRoute,
  rfqDetailRoute,
  submitQuotationRoute,
  myQuotationsRoute,
]);

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
