import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewService } from '../../services/domainServices';
import { formatDate } from '../../utils/formatters';

const WorkerReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reviewService
      .listReviews()
      .then((res) => setReviews(res.data || []))
      .catch(() => toast.error('Failed to load job reviews.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">My Job Reviews</h2>
        <p className="cc-text-muted text-sm">Customer ratings and feedback for your completed AC services.</p>
      </div>

      {loading ? (
        <p className="cc-text-muted py-10 text-center text-sm">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="cc-surface cc-border cc-text-muted rounded-2xl border py-12 text-center text-sm">
          No reviews received for your completed jobs yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((rev) => (
            <div key={rev._id} className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-600">{rev.complaintId?.complaintId}</span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                    />
                  ))}
                </div>
              </div>
              <h4 className="font-display mt-1.5 text-sm font-bold">{rev.complaintId?.title}</h4>
              <p className="mt-2 text-sm">{rev.description}</p>
              <p className="cc-text-muted mt-3 border-t pt-2.5 text-xs cc-border">
                By {rev.customerId?.fullName} • {formatDate(rev.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WorkerReviewsPage;
