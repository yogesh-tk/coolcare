import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewService } from '../../services/domainServices';
import { formatDate, getAssetUrl } from '../../utils/formatters';

const AdminReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reviewService
      .listReviews()
      .then((res) => setReviews(res.data || []))
      .catch(() => toast.error('Failed to load reviews.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Customer Reviews</h2>
        <p className="cc-text-muted text-sm">All verified post-service reviews submitted by customers.</p>
      </div>

      {loading ? (
        <p className="cc-text-muted py-10 text-center text-sm">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="cc-surface cc-border cc-text-muted rounded-2xl border py-12 text-center text-sm">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((rev) => (
            <div key={rev._id} className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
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
              {rev.image && (
                <img
                  src={getAssetUrl(rev.image)}
                  alt="Review attachment"
                  className="mt-3 h-28 rounded-xl border object-cover"
                />
              )}
              <div className="cc-text-muted mt-3 border-t pt-2.5 text-xs cc-border">
                <p>Customer: {rev.customerId?.fullName}</p>
                <p>Technician: {rev.workerId?.fullName || '-'}</p>
                <p>{formatDate(rev.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReviewsPage;
