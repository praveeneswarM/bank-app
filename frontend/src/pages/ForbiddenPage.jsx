import { Link } from 'react-router-dom';
import { Home, Shield } from 'lucide-react';

import { Button } from '@/components/ui';

/**
 * 403 Forbidden page
 * @returns {JSX.Element} Forbidden page
 */
export default function ForbiddenPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-status-error/10 rounded-full">
            <Shield size={64} className="text-status-error" />
          </div>
        </div>

        <h1 className="text-3xl font-semibold text-ink-primary mb-3">
          Access Denied
        </h1>
        
        <p className="text-ink-secondary mb-8">
          You don't have permission to access this page. 
          If you believe this is a mistake, please contact your administrator.
        </p>

        <Link to="/">
          <Button variant="primary">
            <Home size={18} className="mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}

ForbiddenPage.propTypes = {
  // No props required
};