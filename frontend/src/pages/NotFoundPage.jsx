import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui';

/**
 * 404 Not Found page
 * @returns {JSX.Element} Not found page
 */
export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="text-center max-w-md">
        <h1 className="text-9xl font-mono font-bold text-brand-500">404</h1>
        
        <div className="mt-6 mb-8">
          <h2 className="text-2xl font-semibold text-ink-primary mb-3">
            Page Not Found
          </h2>
          <p className="text-ink-secondary">
            The page you're looking for doesn't exist or has been moved.
            Let's get you back on track.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            variant="primary"
            onClick={() => window.history.back()}
          >
            <ArrowLeft size={18} className="mr-2" />
            Go Back
          </Button>
          
          <Link to="/">
            <Button variant="ghost">
              <Home size={18} className="mr-2" />
              Go Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

NotFoundPage.propTypes = {
  // No props required
};