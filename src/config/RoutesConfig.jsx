import React, { Suspense } from 'react';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import AdminRoute from '@/components/AdminRoute';
import PageTransition from '@/components/PageTransition';

/** Old /insights/<slug> addresses open the same post under /resources. */
function InsightsRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/resources/${slug}`} replace />;
}

const Home = React.lazy(() => import('@/pages/Home'));
const Services = React.lazy(() => import('@/pages/Services'));
const About = React.lazy(() => import('@/pages/About'));
const Proof = React.lazy(() => import('@/pages/Proof'));
const Resources = React.lazy(() => import('@/pages/Resources'));
const GetStarted = React.lazy(() => import('@/pages/GetStarted'));
const BlogPost = React.lazy(() => import('@/pages/BlogPost'));
const CartRecovery = React.lazy(() => import('@/pages/solutions/CartRecovery'));
const AIScorecard = React.lazy(() => import('@/pages/AIScorecard'));
const GrowthScorecard = React.lazy(() => import('@/pages/GrowthScorecard'));
const Privacy = React.lazy(() => import('@/pages/Privacy'));
const Terms = React.lazy(() => import('@/pages/Terms'));
const AdminLogin = React.lazy(() => import('@/pages/AdminLogin'));
const TrainingLanding = React.lazy(() => import('@/pages/training/TrainingLanding'));
const TrainingEnroll = React.lazy(() => import('@/pages/training/TrainingEnroll'));
const CertificateVerify = React.lazy(() => import('@/pages/training/CertificateVerify'));
const Assessment = React.lazy(() => import('@/pages/training/Assessment'));
const NotFound = React.lazy(() => import('@/pages/NotFound'));

// Admin pages
const AdminDashboard = React.lazy(() => import('@/components/admin/Dashboard'));
const BlogManager = React.lazy(() => import('@/components/admin/BlogManager'));
const SeoManager = React.lazy(() => import('@/components/admin/SeoManager'));
const CertManager = React.lazy(() => import('@/components/admin/CertManager'));
const DiscountManager = React.lazy(() => import('@/components/admin/DiscountManager'));
const QuestionManager = React.lazy(() => import('@/components/admin/QuestionManager'));
const SettingsManager = React.lazy(() => import('@/components/admin/SettingsManager'));
const ActivityLog = React.lazy(() => import('@/components/admin/ActivityLog'));

const AdminLoader = () => (
  <div className="flex flex-col justify-center items-center min-h-[40vh] w-full gap-4">
    <div className="w-10 h-10 rounded-full bg-soft-cloud animate-pulse"></div>
    <div className="w-24 h-3 rounded bg-soft-cloud animate-pulse"></div>
  </div>
);

const PageLoader = () => (
  <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] w-full gap-4">
    <div className="w-12 h-12 rounded-full bg-soft-cloud animate-pulse"></div>
    <div className="w-32 h-4 rounded bg-soft-cloud animate-pulse"></div>
    <div className="w-24 h-3 rounded bg-soft-cloud animate-pulse"></div>
  </div>
);

const RoutesConfig = () => {
  return (
    <ErrorBoundary>
    <Suspense fallback={<PageLoader />}>
      <PageTransition>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route path="/about" element={<About />} />
        <Route path="/proof" element={<Proof />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/resources/:slug" element={<BlogPost />} />
        <Route path="/get-started" element={<GetStarted />} />
        <Route path="/solutions/recover-abandoned-carts" element={<CartRecovery />} />
        <Route path="/ai-scorecard" element={<AIScorecard />} />
        <Route path="/growth-scorecard" element={<GrowthScorecard />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />

        {/* Training portal */}
        <Route path="/training/claude-practitioner" element={<TrainingLanding />} />
        <Route path="/training/claude-practitioner/enroll" element={<TrainingEnroll />} />
        <Route path="/training/claude-practitioner/verify" element={<CertificateVerify />} />
        <Route path="/training/claude-practitioner/assessment" element={<Assessment />} />

        {/* Admin routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute />}>
          <Route index element={<Suspense fallback={<AdminLoader />}><AdminDashboard /></Suspense>} />
          <Route path="blog" element={<Suspense fallback={<AdminLoader />}><BlogManager /></Suspense>} />
          <Route path="seo" element={<Suspense fallback={<AdminLoader />}><SeoManager /></Suspense>} />
          <Route path="certificates" element={<Suspense fallback={<AdminLoader />}><CertManager /></Suspense>} />
          <Route path="discounts" element={<Suspense fallback={<AdminLoader />}><DiscountManager /></Suspense>} />
          <Route path="questions" element={<Suspense fallback={<AdminLoader />}><QuestionManager /></Suspense>} />
          <Route path="settings" element={<Suspense fallback={<AdminLoader />}><SettingsManager /></Suspense>} />
          <Route path="activity" element={<Suspense fallback={<AdminLoader />}><ActivityLog /></Suspense>} />
        </Route>

        {/* Redirects from old routes */}
        <Route path="/case-studies" element={<Navigate to="/proof" replace />} />
        <Route path="/compare" element={<Navigate to="/proof" replace />} />
        <Route path="/insights" element={<Navigate to="/resources" replace />} />
        <Route path="/insights/:slug" element={<InsightsRedirect />} />
        <Route path="/pricing" element={<Navigate to="/get-started" replace />} />
        <Route path="/work-with-us" element={<Navigate to="/get-started" replace />} />
        <Route path="/past-projects" element={<Navigate to="/proof" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
      </PageTransition>
    </Suspense>
    </ErrorBoundary>
  );
};

export default RoutesConfig;
