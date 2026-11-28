import { useEffect, useState } from 'react';
import { ImagePlus, Star, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { complaintService, reviewService } from '../../services/domainServices';
import { formatDate, getAssetUrl } from '../../utils/formatters';

const ELIGIBLE_STATUSES = ['Work Completed', 'Bill Generated', 'Closed'];

const CustomerReviewsPage = () => {
  const [eligibleComplaints, setEligibleComplaints] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedComplaintId, setSelectedComplaintId] = useState('');
  const [rating, setRating] = useState(5);
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cmpRes, revRes] = await Promise.all([
        complaintService.getMyComplaints({ status: 'All' }),
        reviewService.listReviews()
      ]);
      const completed = (cmpRes.data || []).filter(
        (c) => ELIGIBLE_STATUSES.includes(c.status) && !c.review
      );
      setEligibleComplaints(completed);
      setReviews(revRes.data || []);
      if (completed.length && !selectedComplaintId) {
        setSelectedComplaintId(completed[0]._id);
      }
    } catch {
      toast.error('Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComplaintId) return toast.error('Select a completed service request.');
    if (description.trim().length < 5) return toast.error('Please enter at least 5 characters.');

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('complaintId', selectedComplaintId);
      fd.append('rating', String(rating));
      fd.append('description', description.trim());
      if (imageFile) fd.append('image', imageFile);

      const res = await reviewService.createReview(fd);
      toast.success(res.message);
      setDescription('');
      setImageFile(null);
      setSelectedComplaintId('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Service Reviews</h2>
        <p className="cc-text-muted text-sm">
          Share feedback once your AC service is completed. One review is allowed per service request.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Review Form */}
        <div className="cc-surface cc-border rounded-2xl border p-6 shadow-xs lg:col-span-5">
          <h3 className="font-display mb-4 text-base font-bold">Submit a Review</h3>
          {loading ? (
            <p className="cc-text-muted text-sm">Loading...</p>
          ) : eligibleComplaints.length === 0 ? (
            <div className="cc-surface-2 cc-border rounded-xl border p-4 text-sm cc-text-muted">
              No completed service requests awaiting a review right now. Reviews unlock only after service completion.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Completed Service Request</label>
                <select
                  className="cc-input"
                  value={selectedComplaintId}
                  onChange={(e) => setSelectedComplaintId(e.target.value)}
                  required
                >
                  <option value="">Select completed service</option>
                  {eligibleComplaints.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.complaintId} — {c.title} ({c.acBrandName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">Star Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="transition hover:scale-110"
                    >
                      <Star
                        className={`h-7 w-7 ${
                          star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold">{rating}/5</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Review Description</label>
                <textarea
                  rows="3"
                  className="cc-input"
                  placeholder="How was the technician's service and cooling performance?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Optional Image Upload</label>
                <label className="cc-surface-2 cc-border flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs">
                  <ImagePlus className="h-4 w-4 text-blue-600" />
                  <span>{imageFile ? imageFile.name : 'Choose an image (optional)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
              >
                <Send className="h-4 w-4" /> {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>

        {/* Submitted Reviews */}
        <div className="cc-surface cc-border rounded-2xl border p-6 shadow-xs lg:col-span-7">
          <h3 className="font-display mb-4 text-base font-bold">Your Submitted Reviews</h3>
          {reviews.length === 0 ? (
            <p className="cc-text-muted py-8 text-center text-sm">You have not submitted any reviews yet.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="cc-surface-2 cc-border rounded-xl border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-blue-600">{rev.complaintId?.complaintId}</span>
                      <h4 className="font-display text-sm font-bold">{rev.complaintId?.title}</h4>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm">{rev.description}</p>
                  {rev.image && (
                    <img
                      src={getAssetUrl(rev.image)}
                      alt="Review"
                      className="mt-2 h-24 rounded-lg border object-cover"
                    />
                  )}
                  <p className="cc-text-muted mt-2 text-xs">
                    Technician: {rev.workerId?.fullName || '-'} • {formatDate(rev.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerReviewsPage;
