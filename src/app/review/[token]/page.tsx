"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Star, CheckCircle2, AlertCircle, Wrench, Bike, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type JobData = {
  id: string;
  tokenNumber: string;
  status: string;
  bikeType: string;
  jobType: string;
  workDone: string | null;
  mechanic: { id: string; name: string; emoji: string } | null;
  customer: { name: string } | null;
  review: { id: string; rating: number; comment: string | null } | null;
};

export default function ReviewPage() {
  const { token } = useParams<{ token: string }>();
  const [job, setJob] = useState<JobData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch(`/api/services/reviews?token=${token}`)
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          setJob(data.job);
          if (data.job.review) setSubmitted(true);
        } else {
          setError("Job not found");
        }
      })
      .catch(() => setError("Something went wrong"))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async () => {
    if (rating === 0) return;
    setSubmitting(true);

    const res = await fetch("/api/services/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tokenNumber: token,
        rating,
        comment: comment.trim() || null,
      }),
    });

    if (res.ok) {
      setSubmitted(true);
    } else {
      const data = await res.json();
      setError(data.error || "Failed to submit");
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-500" aria-label="Loading review form" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-sm w-full">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-10 w-10 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <h1 className="text-lg font-bold text-slate-900">
              {error || "Job not found"}
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">Check the link and try again.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Already reviewed
  if (submitted || job.review) {
    const r = job.review;
    const finalRating = r ? r.rating : rating;
    const finalComment = r ? r.comment : comment;
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center">
        <Card className="max-w-sm w-full border-t-4 border-t-green-600">
          <CardContent className="p-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-3" aria-hidden="true" />
            <h1 className="text-xl font-bold text-slate-900 mb-1">Thank You!</h1>
            <p className="text-sm text-slate-500 mb-5">
              Your feedback for <strong className="font-mono text-slate-900 tabular-nums">{job.tokenNumber}</strong> has been recorded.
            </p>
            {finalRating > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div className="flex justify-center gap-1.5 mb-2" aria-label={`Rated ${finalRating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-6 w-6 ${
                        s <= finalRating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                {finalComment && (
                  <p className="text-slate-700 text-sm">&ldquo;{finalComment}&rdquo;</p>
                )}
              </div>
            )}
            <p className="text-xs text-slate-400 mt-5">
              Bharath Cycle Hub · Service Workshop
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="max-w-sm mx-auto space-y-4">
        {/* Header */}
        <div className="text-center py-3">
          <div className="h-11 w-11 rounded-lg bg-slate-900 text-white inline-flex items-center justify-center mb-2.5">
            <Bike className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Bharath Cycle Hub
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">How was your bicycle service?</p>
        </div>

        {/* Job info card */}
        <Card className="border-l-4 border-l-slate-900">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {job.tokenNumber}
              </span>
              <span className="text-xs font-medium text-slate-500">{job.bikeType}</span>
            </div>
            {job.mechanic && (
              <div className="text-xs text-slate-600">
                {job.mechanic.emoji} Serviced by{" "}
                <strong className="text-slate-900">{job.mechanic.name}</strong>
              </div>
            )}
            {job.workDone && (
              <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{job.workDone}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Star rating */}
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-sm font-bold text-slate-900 mb-3">
              Tap a star to rate
            </p>
            <div className="flex justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} out of 5 stars`}
                  aria-pressed={star === rating}
                  onClick={() => setRating(star)}
                  className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-lg hover:bg-slate-50 transition-colors focus-ring"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-slate-600 font-medium mt-2 text-xs">
                {rating === 5
                  ? "Excellent"
                  : rating === 4
                    ? "Great"
                    : rating === 3
                      ? "Good"
                      : rating === 2
                        ? "Could be better"
                        : "Needs improvement"}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Comment */}
        <div>
          <label htmlFor="review-comment" className="block text-xs font-semibold text-slate-700 mb-1">
            Additional Feedback (Optional)
          </label>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us more about your service experience..."
            rows={3}
            className="w-full border border-slate-300 bg-white rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
          />
        </div>

        {/* Submit */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={rating === 0 || submitting}
          className="w-full min-h-[48px] bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3.5 rounded-lg text-sm sm:text-base disabled:opacity-40 disabled:pointer-events-none transition-colors focus-ring"
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </button>
      </div>
    </div>
  );
}
